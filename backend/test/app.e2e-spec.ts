import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomInt, randomUUID } from 'crypto';
import type { Application } from 'express';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { CSRF_HEADER, REFRESH_COOKIE } from '../src/common/constants';
import { configureApp } from '../src/configure-app';
import { MailQueueService } from '../src/infrastructure/mail/mail-queue.service';
import type { MailMessage } from '../src/infrastructure/mail/mail.types';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';

jest.setTimeout(30000);

interface AuthResponse {
  accessToken: string;
  user: { id: string; email: string; name: string };
}

interface Session extends AuthResponse {
  /** `refresh_token=…` to send back as a Cookie header. */
  cookie: string;
  auth: string;
}

const PASSWORD = 'StrongPass123!';

const body = (response: request.Response) =>
  response.body as Record<string, unknown>;

/** The refresh cookie set by a response, and its attributes. */
function refreshCookieOf(response: request.Response) {
  const header = response.headers['set-cookie'] as unknown as
    string[] | undefined;
  const raw = header?.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE}=`));
  if (!raw) throw new Error('No refresh cookie in the response');
  const [pair, ...attributes] = raw.split(';').map((part) => part.trim());
  return { pair, value: pair.split('=')[1], attributes, raw };
}

const familyKey = (token: string): string => {
  const payload = JSON.parse(
    Buffer.from(token.split('.')[1], 'base64url').toString('utf8'),
  ) as { sub: string; fid: string };
  return `refresh_family:${payload.sub}:${payload.fid}`;
};

/**
 * Each auth call comes from its own client address (trust proxy is on in this
 * suite), so tests share no rate limit. A random prefix keeps runs apart,
 * since the counters live in Redis.
 */
const ipPrefix = `10.${randomInt(256)}.${randomInt(256)}`;
let clientCounter = 0;
const nextClientIp = () => `${ipPrefix}.${++clientCounter % 256}`;

describe('Task Tracker critical flow (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  const emails = {
    owner: `e2e-owner-${randomUUID()}@example.com`,
    member: `e2e-member-${randomUUID()}@example.com`,
    outsider: `e2e-outsider-${randomUUID()}@example.com`,
    newcomer: `e2e-newcomer-${randomUUID()}@example.com`,
  };
  const workspaceIds: string[] = [];
  const refreshTokens: string[] = [];
  const sentMail: MailMessage[] = [];

  const sessionOf = (response: request.Response): Session => {
    const auth = response.body as AuthResponse;
    const cookie = refreshCookieOf(response);
    refreshTokens.push(cookie.value);
    return { ...auth, cookie: cookie.pair, auth: `Bearer ${auth.accessToken}` };
  };

  const register = async (email: string, name: string) =>
    sessionOf(
      await http
        .post('/api/auth/register')
        .set('X-Forwarded-For', nextClientIp())
        .send({ email, password: PASSWORD, name })
        .expect(201),
    );

  const login = async (email: string) =>
    sessionOf(
      await http
        .post('/api/auth/login')
        .set('X-Forwarded-For', nextClientIp())
        .send({ email, password: PASSWORD })
        .expect(200),
    );

  const refresh = (cookie: string) =>
    http
      .post('/api/auth/refresh')
      .set('Cookie', cookie)
      .set(CSRF_HEADER, '1')
      .set('X-Forwarded-For', nextClientIp());

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    (app.getHttpAdapter().getInstance() as Application).set(
      'trust proxy',
      true,
    );
    await app.init();
    http = request(app.getHttpServer());

    // Emails still go through the real queue; this only records them.
    const mailQueue = app.get(MailQueueService);
    const enqueue = mailQueue.enqueue.bind(mailQueue);
    jest.spyOn(mailQueue, 'enqueue').mockImplementation((message) => {
      sentMail.push(message);
      return enqueue(message);
    });
  });

  afterAll(async () => {
    if (!app) return;
    try {
      const prisma = app.get(PrismaService);
      const redis = app.get(RedisService);
      await Promise.all(
        refreshTokens.map((token) => redis.del(familyKey(token))),
      );
      await prisma.workspace.deleteMany({
        where: { id: { in: workspaceIds } },
      });
      await prisma.user.deleteMany({
        where: { email: { in: Object.values(emails) } },
      });
    } finally {
      await app.close();
    }
  });

  it('reports database and Redis health', async () => {
    const response = await http.get('/api/health').expect(200);
    expect(response.body).toEqual(
      expect.objectContaining({ status: 'ok', database: 'up', redis: 'up' }),
    );
  });

  it('validates input and rejects unauthenticated requests', async () => {
    await http
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextClientIp())
      .send({ email: 'not-an-email', password: 'short', name: '   ' })
      .expect(400);
    await http.get('/api/workspaces').expect(401);
  });

  it('limits registration attempts per client address (counters in Redis)', async () => {
    const ip = nextClientIp();
    const attempt = () =>
      http
        .post('/api/auth/register')
        .set('X-Forwarded-For', ip)
        .send({ email: 'not-an-email', password: 'x', name: 'x' });

    for (let i = 0; i < 5; i += 1) await attempt().expect(400);
    await attempt().expect(429);
    await http
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextClientIp())
      .send({ email: 'not-an-email', password: 'x', name: 'x' })
      .expect(400);
  });

  it('register → workspace → project → task → status change → history, with access control', async () => {
    const owner = await register(emails.owner.toUpperCase(), 'E2E Owner');
    expect(owner.user.email).toBe(emails.owner);
    expect(owner.user).not.toHaveProperty('passwordHash');

    await http
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextClientIp())
      .send({ email: emails.owner, password: PASSWORD, name: 'Dup' })
      .expect(409);

    const workspace = await http
      .post('/api/workspaces')
      .set('Authorization', owner.auth)
      .send({ name: 'E2E Workspace' })
      .expect(201);
    const workspaceId = body(workspace).id as string;
    workspaceIds.push(workspaceId);

    const project = await http
      .post(`/api/workspaces/${workspaceId}/projects`)
      .set('Authorization', owner.auth)
      .send({ name: 'E2E Project' })
      .expect(201);
    const projectId = body(project).id as string;

    // A registered user is invited and accepts inside the app.
    const member = await register(emails.member, 'E2E Member');
    await http
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', owner.auth)
      .send({ email: emails.member })
      .expect(201);
    const mine = await http
      .get('/api/invitations')
      .set('Authorization', member.auth)
      .expect(200);
    const [invitation] = mine.body as { id: string; workspace: unknown }[];
    expect(invitation.workspace).toEqual({
      id: workspaceId,
      name: 'E2E Workspace',
    });
    await http
      .post(`/api/invitations/${invitation.id}/accept`)
      .set('Authorization', member.auth)
      .expect(200);
    await http
      .post(`/api/invitations/${invitation.id}/accept`)
      .set('Authorization', member.auth)
      .expect(404);
    await http
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', owner.auth)
      .send({ email: emails.member })
      .expect(409);

    const task = await http
      .post(`/api/projects/${projectId}/tasks`)
      .set('Authorization', member.auth)
      .send({ title: 'E2E Task', assigneeId: member.user.id })
      .expect(201);
    const taskId = body(task).id as string;
    expect(body(task)).toEqual(
      expect.objectContaining({ status: 'TODO', priority: 'MEDIUM' }),
    );

    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', member.auth)
      .send({ status: null })
      .expect(400);

    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', member.auth)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    const details = await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(details).project).toEqual(
      expect.objectContaining({ id: projectId, name: 'E2E Project' }),
    );
    expect(JSON.stringify(details.body)).not.toContain('passwordHash');

    const history = await http
      .get(`/api/tasks/${taskId}/history?field=status`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(history).items).toEqual([
      expect.objectContaining({
        field: 'status',
        oldValue: 'TODO',
        newValue: 'IN_PROGRESS',
        changedBy: expect.objectContaining({ id: member.user.id }) as unknown,
      }),
    ]);
    expect(body(history).meta).toEqual({ limit: 20, nextCursor: null });

    const list = await http
      .get(`/api/projects/${projectId}/tasks?status=IN_PROGRESS&limit=5`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(list).meta).toEqual({ total: 1, limit: 5, nextCursor: null });

    await http
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', member.auth)
      .expect(403);
    await http
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', member.auth)
      .expect(403);

    const outsider = await register(emails.outsider, 'E2E Outsider');
    await http
      .get(`/api/projects/${projectId}`)
      .set('Authorization', outsider.auth)
      .expect(403);
    await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', outsider.auth)
      .expect(403);
    await http
      .get(`/api/tasks/${taskId}/history`)
      .set('Authorization', outsider.auth)
      .expect(403);
    await http
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', outsider.auth)
      .send({ email: emails.outsider })
      .expect(403);
    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', owner.auth)
      .send({ assigneeId: outsider.user.id })
      .expect(400);

    await http
      .delete(`/api/workspaces/${workspaceId}/members/${member.user.id}`)
      .set('Authorization', owner.auth)
      .expect(200);
    const afterRemoval = await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(afterRemoval).assigneeId).toBeNull();
    const assigneeHistory = await http
      .get(`/api/tasks/${taskId}/history?field=assigneeId`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(assigneeHistory).items).toEqual([
      expect.objectContaining({
        oldValue: member.user.id,
        newValue: null,
        changedBy: expect.objectContaining({ id: owner.user.id }) as unknown,
      }),
    ]);

    await http
      .get(`/api/tasks/${randomUUID()}`)
      .set('Authorization', owner.auth)
      .expect(404);
  });

  it('keeps the card order, moves cards and pages a column by cursor', async () => {
    const owner = await login(emails.owner);
    const workspaceId = workspaceIds[0];
    const project = await http
      .post(`/api/workspaces/${workspaceId}/projects`)
      .set('Authorization', owner.auth)
      .send({ name: 'E2E Board' })
      .expect(201);
    const projectId = body(project).id as string;

    const create = async (title: string) =>
      body(
        await http
          .post(`/api/projects/${projectId}/tasks`)
          .set('Authorization', owner.auth)
          .send({ title })
          .expect(201),
      ).id as string;
    const a = await create('Card A');
    const b = await create('Card B');
    const c = await create('Card C 100%');

    const column = async (status: string) =>
      (
        (
          await http
            .get(`/api/projects/${projectId}/tasks?status=${status}`)
            .set('Authorization', owner.auth)
            .expect(200)
        ).body as { items: { id: string }[] }
      ).items.map(({ id }) => id);

    // New cards go on top.
    expect(await column('TODO')).toEqual([c, b, a]);

    // Move C below A (to the bottom), then A to the top.
    const move = (id: string, status: string, afterTaskId: string | null) =>
      http
        .patch(`/api/tasks/${id}/position`)
        .set('Authorization', owner.auth)
        .send({ status, afterTaskId });
    await move(c, 'TODO', a).expect(200);
    expect(await column('TODO')).toEqual([b, a, c]);
    await move(a, 'TODO', null).expect(200);
    expect(await column('TODO')).toEqual([a, b, c]);

    // Into another column, below a given card.
    await move(b, 'DONE', null).expect(200);
    await move(c, 'DONE', b).expect(200);
    expect(await column('TODO')).toEqual([a]);
    expect(await column('DONE')).toEqual([b, c]);

    // Reorders are not history; status changes are.
    const historyOfC = await http
      .get(`/api/tasks/${c}/history`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(historyOfC).items).toEqual([
      expect.objectContaining({ field: 'status', newValue: 'DONE' }),
    ]);

    // The anchor must be a card of the target column.
    await move(a, 'DONE', a).expect(400);
    await move(a, 'IN_PROGRESS', b).expect(400);
    await move(a, 'DONE', randomUUID()).expect(400);
    await move(a, 'DONE', 'not-a-uuid').expect(400);

    // Cursor pagination over a column.
    await move(a, 'DONE', c).expect(200);
    const first = await http
      .get(`/api/projects/${projectId}/tasks?status=DONE&limit=2`)
      .set('Authorization', owner.auth)
      .expect(200);
    const page1 = first.body as {
      items: { id: string }[];
      meta: { total: number; nextCursor: string | null };
    };
    expect(page1.items.map(({ id }) => id)).toEqual([b, c]);
    expect(page1.meta.total).toBe(3);
    expect(page1.meta.nextCursor).toEqual(expect.any(String));
    const second = await http
      .get(
        `/api/projects/${projectId}/tasks?status=DONE&limit=2&cursor=${page1.meta.nextCursor}`,
      )
      .set('Authorization', owner.auth)
      .expect(200);
    expect(body(second).items).toEqual([expect.objectContaining({ id: a })]);
    expect(body(second).meta).toEqual(
      expect.objectContaining({ nextCursor: null }),
    );
    await http
      .get(`/api/projects/${projectId}/tasks?cursor=bm90LWEtY3Vyc29y`)
      .set('Authorization', owner.auth)
      .expect(400);

    // Search is case-insensitive and treats % literally.
    const search = async (term: string) =>
      (
        (
          await http
            .get(
              `/api/projects/${projectId}/tasks?search=${encodeURIComponent(term)}`,
            )
            .set('Authorization', owner.auth)
            .expect(200)
        ).body as { items: { id: string }[] }
      ).items.map(({ id }) => id);
    expect(await search('card c')).toEqual([c]);
    expect(await search('%')).toEqual([c]);
  });

  it('invites someone without an account by email', async () => {
    const owner = await login(emails.owner);
    const workspaceId = workspaceIds[0];
    sentMail.length = 0;

    const invited = await http
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', owner.auth)
      .send({ email: emails.newcomer.toUpperCase(), role: 'ADMIN' })
      .expect(201);
    expect(body(invited)).toEqual(
      expect.objectContaining({ email: emails.newcomer, role: 'ADMIN' }),
    );
    expect(body(invited)).not.toHaveProperty('tokenHash');

    const pending = await http
      .get(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', owner.auth)
      .expect(200);
    expect(pending.body).toEqual([
      expect.objectContaining({ email: emails.newcomer }),
    ]);

    const [mail] = sentMail;
    expect(mail.to).toBe(emails.newcomer);
    const token = /\/invitations\/([A-Za-z0-9_-]+)/.exec(mail.text)?.[1];
    expect(token).toBeDefined();

    const newcomer = await register(emails.newcomer, 'E2E Newcomer');
    await http
      .post('/api/invitations/accept')
      .set('Authorization', newcomer.auth)
      .send({ token: 'wrong-token' })
      .expect(404);
    const accepted = await http
      .post('/api/invitations/accept')
      .set('Authorization', newcomer.auth)
      .send({ token })
      .expect(200);
    expect(body(accepted)).toEqual({
      workspace: { id: workspaceId, name: 'E2E Workspace' },
      role: 'ADMIN',
    });

    // The link works once; the member now sees the workspace.
    await http
      .post('/api/invitations/accept')
      .set('Authorization', newcomer.auth)
      .send({ token })
      .expect(404);
    const workspaces = await http
      .get('/api/workspaces')
      .set('Authorization', newcomer.auth)
      .expect(200);
    expect(workspaces.body).toEqual([
      expect.objectContaining({ id: workspaceId, myRole: 'ADMIN' }),
    ]);
  });

  it('answers malformed input with 4xx instead of 500', async () => {
    const { auth } = await login(emails.owner);
    const projectId = randomUUID();

    await http
      .get(`/api/projects/${projectId}/tasks?limit=100000000000000000000`)
      .set('Authorization', auth)
      .expect(400);
    await http
      .post(`/api/projects/${projectId}/tasks`)
      .set('Authorization', auth)
      .send({ title: 'Date', deadline: '2027-02-30' })
      .expect(400);
    for (const deadline of ['20261215', '2026-W50-2', '2026-349']) {
      await http
        .post(`/api/projects/${projectId}/tasks`)
        .set('Authorization', auth)
        .send({ title: 'Date', deadline })
        .expect(400);
    }

    // Sent as a raw string: the JSON is too deep for the client to build.
    const depth = 10_000;
    await http
      .post('/api/workspaces')
      .set('Authorization', auth)
      .set('Content-Type', 'application/json')
      .send(`{"name":"Deep","extra":${'['.repeat(depth)}${']'.repeat(depth)}}`)
      .expect(400)
      .expect(({ body: error }: request.Response) =>
        expect((error as { message: string }).message).toBe(
          'Input is nested too deeply',
        ),
      );
    await http
      .post('/api/workspaces')
      .set('Authorization', auth)
      .send({ name: 'a\u0000b' })
      .expect(400);
    await http
      .post('/api/workspaces')
      .set('Authorization', auth)
      .send({ name: 'a'.repeat(200_000) })
      .expect(413);
  });

  describe('refresh cookie', () => {
    it('is httpOnly, SameSite=Strict, scoped to /api/auth and absent from the body', async () => {
      const response = await http
        .post('/api/auth/login')
        .set('X-Forwarded-For', nextClientIp())
        .send({ email: emails.owner, password: PASSWORD })
        .expect(200);
      const cookie = refreshCookieOf(response);
      refreshTokens.push(cookie.value);

      expect(cookie.attributes).toEqual(
        expect.arrayContaining([
          'HttpOnly',
          'SameSite=Strict',
          'Path=/api/auth',
        ]),
      );
      expect(cookie.attributes.some((a) => a.startsWith('Expires='))).toBe(
        true,
      );
      expect(response.body).not.toHaveProperty('refreshToken');
    });

    it('needs the CSRF header', async () => {
      const { cookie } = await login(emails.owner);

      await http.post('/api/auth/refresh').set('Cookie', cookie).expect(403);
      await refresh(cookie).expect(200);
    });

    it('rotates, and reuse of an old cookie ends the whole session', async () => {
      const { cookie } = await login(emails.owner);

      const rotated = refreshCookieOf(await refresh(cookie).expect(200));
      refreshTokens.push(rotated.value);
      expect(rotated.value).not.toBe(cookie.split('=')[1]);

      const reuse = await refresh(cookie).expect(401);
      // The rejected cookie is cleared in the browser.
      expect(refreshCookieOf(reuse).raw).toContain('Expires=Thu, 01 Jan 1970');
      await refresh(rotated.pair).expect(401);
    });

    it('logout revokes the session and clears the cookie', async () => {
      const { cookie } = await login(emails.owner);

      const logout = await http
        .post('/api/auth/logout')
        .set('Cookie', cookie)
        .set(CSRF_HEADER, '1')
        .expect(200);
      expect(refreshCookieOf(logout).value).toBe('');
      await refresh(cookie).expect(401);
    });

    it('rejects a refresh without a cookie', async () => {
      await refresh('').expect(401);
    });
  });
});
