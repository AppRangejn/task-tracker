import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import request from 'supertest';
import type { Application } from 'express';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';

jest.setTimeout(30000);

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string };
}

const body = (response: request.Response) =>
  response.body as Record<string, unknown>;

const getRefreshTokenKey = (token: string): string => {
  const payload = JSON.parse(
    Buffer.from(token.split('.')[1], 'base64url').toString('utf8'),
  ) as { sub: string; fid: string };
  return `refresh_family:${payload.sub}:${payload.fid}`;
};

let clientCounter = 0;
const nextClientIp = () => `198.51.100.${++clientCounter}`;

describe('Task Tracker critical flow (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  const ownerEmail = `e2e-owner-${randomUUID()}@example.com`;
  const memberEmail = `e2e-member-${randomUUID()}@example.com`;
  const outsiderEmail = `e2e-outsider-${randomUUID()}@example.com`;
  const workspaceIds: string[] = [];
  const refreshTokens: string[] = [];

  const register = async (email: string, name: string) => {
    const response = await http
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextClientIp())
      .send({ email, password: 'StrongPass123!', name })
      .expect(201);
    const auth = response.body as AuthResponse;
    refreshTokens.push(auth.refreshToken);
    return auth;
  };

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
  });

  afterAll(async () => {
    if (!app) return;
    try {
      const prisma = app.get(PrismaService);
      const redis = app.get(RedisService);
      await Promise.all(
        refreshTokens.map((token) => redis.del(getRefreshTokenKey(token))),
      );
      await prisma.workspace.deleteMany({
        where: { id: { in: workspaceIds } },
      });
      await prisma.user.deleteMany({
        where: { email: { in: [ownerEmail, memberEmail, outsiderEmail] } },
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

  it('limits registration attempts per client address', async () => {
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
    const owner = await register(ownerEmail.toUpperCase(), 'E2E Owner');
    expect(owner.user.email).toBe(ownerEmail); 
    expect(owner.user).not.toHaveProperty('passwordHash');
    const ownerAuth = `Bearer ${owner.accessToken}`;

    await http
      .post('/api/auth/register')
      .set('X-Forwarded-For', nextClientIp())
      .send({ email: ownerEmail, password: 'StrongPass123!', name: 'Dup' })
      .expect(409);

    const workspace = await http
      .post('/api/workspaces')
      .set('Authorization', ownerAuth)
      .send({ name: 'E2E Workspace' })
      .expect(201);
    const workspaceId = body(workspace).id as string;
    workspaceIds.push(workspaceId);

    const project = await http
      .post(`/api/workspaces/${workspaceId}/projects`)
      .set('Authorization', ownerAuth)
      .send({ name: 'E2E Project' })
      .expect(201);
    const projectId = body(project).id as string;

    const member = await register(memberEmail, 'E2E Member');
    await http
      .post(`/api/workspaces/${workspaceId}/members`)
      .set('Authorization', ownerAuth)
      .send({ email: memberEmail })
      .expect(201);
    await http
      .post(`/api/workspaces/${workspaceId}/members`)
      .set('Authorization', ownerAuth)
      .send({ email: memberEmail })
      .expect(409);

    const memberAuth = `Bearer ${member.accessToken}`;
    const task = await http
      .post(`/api/projects/${projectId}/tasks`)
      .set('Authorization', memberAuth)
      .send({ title: 'E2E Task', assigneeId: member.user.id })
      .expect(201);
    const taskId = body(task).id as string;
    expect(body(task)).toEqual(
      expect.objectContaining({ status: 'TODO', priority: 'MEDIUM' }),
    );

    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', memberAuth)
      .send({ status: null })
      .expect(400);

    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', memberAuth)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    const details = await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', ownerAuth)
      .expect(200);
    const statusChange = expect.objectContaining({
      field: 'status',
      oldValue: 'TODO',
      newValue: 'IN_PROGRESS',
      changedBy: expect.objectContaining({ id: member.user.id }) as unknown,
    }) as unknown;
    expect(body(details).history).toEqual([statusChange]);
    expect(body(details).statusHistory).toEqual([statusChange]);
    expect(JSON.stringify(details.body)).not.toContain('passwordHash');

    const list = await http
      .get(`/api/projects/${projectId}/tasks?status=IN_PROGRESS&limit=5`)
      .set('Authorization', ownerAuth)
      .expect(200);
    expect(body(list).meta).toEqual({
      total: 1,
      page: 1,
      limit: 5,
      totalPages: 1,
    });

    await http
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', memberAuth)
      .expect(403);
    await http
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', memberAuth)
      .expect(403);

    const outsider = await register(outsiderEmail, 'E2E Outsider');
    const outsiderAuth = `Bearer ${outsider.accessToken}`;
    await http
      .get(`/api/projects/${projectId}`)
      .set('Authorization', outsiderAuth)
      .expect(403);
    await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', outsiderAuth)
      .expect(403);
    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', ownerAuth)
      .send({ assigneeId: outsider.user.id })
      .expect(400);

    await http
      .delete(`/api/workspaces/${workspaceId}/members/${member.user.id}`)
      .set('Authorization', ownerAuth)
      .expect(200);
    const afterRemoval = await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', ownerAuth)
      .expect(200);
    expect(body(afterRemoval).assigneeId).toBeNull();
    expect(body(afterRemoval).history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'assigneeId',
          oldValue: member.user.id,
          newValue: null,
          changedBy: expect.objectContaining({ id: owner.user.id }) as unknown,
        }),
      ]),
    );

    await http
      .get(`/api/tasks/${randomUUID()}`)
      .set('Authorization', ownerAuth)
      .expect(404);
  });

  it('answers malformed input with 4xx instead of 500', async () => {
    const user = await http
      .post('/api/auth/login')
      .send({ email: ownerEmail, password: 'StrongPass123!' })
      .expect(200);
    const { accessToken, refreshToken } = user.body as AuthResponse;
    refreshTokens.push(refreshToken);
    const auth = `Bearer ${accessToken}`;
    const projectId = randomUUID();

    await http
      .get(`/api/projects/${projectId}/tasks?page=100000000000000000000`)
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

  it('rotates refresh tokens and rejects reuse', async () => {
    const login = await http
      .post('/api/auth/login')
      .send({ email: ownerEmail, password: 'StrongPass123!' })
      .expect(200);
    const { refreshToken } = login.body as AuthResponse;
    refreshTokens.push(refreshToken);

    const refreshed = await http
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(200);
    refreshTokens.push((refreshed.body as AuthResponse).refreshToken);

    await http.post('/api/auth/refresh').send({ refreshToken }).expect(401);
    await http
      .post('/api/auth/refresh')
      .send({ refreshToken: (refreshed.body as AuthResponse).refreshToken })
      .expect(401);
  });
});
