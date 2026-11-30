import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    passwordHash?: string;
  };
}

function getProperty(value: unknown, key: string): unknown {
  if (typeof value !== 'object' || value === null || !(key in value)) {
    throw new Error(`Expected response field "${key}"`);
  }

  return (value as Record<string, unknown>)[key];
}

function getStringProperty(value: unknown, key: string): string {
  const field = getProperty(value, key);
  if (typeof field !== 'string') {
    throw new Error(`Expected response field "${key}" to be a string`);
  }

  return field;
}

function parseAuthResponse(value: unknown): AuthResponse {
  if (typeof value !== 'object' || value === null || !('user' in value)) {
    throw new Error('Expected an authentication response');
  }
  const user = value.user;
  if (typeof user !== 'object' || user === null) {
    throw new Error('Expected an authentication user');
  }

  return {
    accessToken: getStringProperty(value, 'accessToken'),
    refreshToken: getStringProperty(value, 'refreshToken'),
    user: {
      id: getStringProperty(user, 'id'),
      email: getStringProperty(user, 'email'),
      name: getStringProperty(user, 'name'),
      ...(typeof (user as Record<string, unknown>).passwordHash === 'string'
        ? {
            passwordHash: (user as Record<string, unknown>)
              .passwordHash as string,
          }
        : {}),
    },
  };
}

const getRefreshTokenKey = (token: string): string => {
  const payload = JSON.parse(
    Buffer.from(token.split('.')[1], 'base64url').toString('utf8'),
  ) as { sub: string; jti: string };
  return `refresh_token:${payload.sub}:${payload.jti}`;
};

describe('Task Tracker critical flow (e2e)', () => {
  let app: INestApplication<App> | undefined;
  const userEmails = [
    `e2e-owner-${randomUUID()}@example.com`,
    `e2e-outsider-${randomUUID()}@example.com`,
  ];
  const workspaceIds: string[] = [];
  const refreshTokens: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('reports database and Redis health', async () => {
    if (!app) {
      throw new Error('E2E application was not initialized');
    }

    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        database: 'up',
        redis: 'up',
      }),
    );
    expect(typeof getProperty(response.body, 'uptime')).toBe('number');
    expect(typeof getProperty(response.body, 'timestamp')).toBe('string');
  });

  afterAll(async () => {
    if (!app) {
      return;
    }

    try {
      const prisma = app.get(PrismaService);
      const redis = app.get(RedisService);
      await Promise.all(
        refreshTokens.map((token) => redis.del(getRefreshTokenKey(token))),
      );
      if (workspaceIds.length > 0) {
        await prisma.workspace.deleteMany({
          where: { id: { in: workspaceIds } },
        });
      }
      await prisma.user.deleteMany({
        where: { email: { in: userEmails } },
      });
    } finally {
      await app.close();
    }
  });

  it('registers users, creates and updates a task, and enforces workspace access', async () => {
    if (!app) {
      throw new Error('E2E application was not initialized');
    }
    const http = request(app.getHttpServer());

    const registration = await http
      .post('/api/auth/register')
      .send({
        email: userEmails[0],
        password: 'StrongPass123!',
        name: 'E2E Owner',
      })
      .expect(201);
    const owner = parseAuthResponse(registration.body);
    expect(owner.accessToken).toEqual(expect.any(String));
    expect(owner.refreshToken).toEqual(expect.any(String));
    expect(owner.user).not.toHaveProperty('passwordHash');
    refreshTokens.push(owner.refreshToken);

    const workspaceResponse = await http
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ name: 'E2E Workspace' })
      .expect(201);
    const workspaceId = getStringProperty(workspaceResponse.body, 'id');
    workspaceIds.push(workspaceId);

    const projectResponse = await http
      .post(`/api/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ name: 'E2E Project' })
      .expect(201);
    const projectId = getStringProperty(projectResponse.body, 'id');

    const taskResponse = await http
      .post(`/api/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'E2E Task', status: 'TODO' })
      .expect(201);
    const taskId = getStringProperty(taskResponse.body, 'id');

    await http
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    const taskDetails = await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(200);
    const taskDetailsBody = taskDetails.body as unknown;
    const taskDetailsRecord =
      typeof taskDetailsBody === 'object' && taskDetailsBody !== null
        ? (taskDetailsBody as Record<string, unknown>)
        : {};
    expect(taskDetailsRecord.history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'status',
          oldValue: 'TODO',
          newValue: 'IN_PROGRESS',
        }),
      ]),
    );
    expect(JSON.stringify(taskDetailsBody)).not.toContain('passwordHash');

    const outsiderRegistration = await http
      .post('/api/auth/register')
      .send({
        email: userEmails[1],
        password: 'StrongPass123!',
        name: 'E2E Outsider',
      })
      .expect(201);
    const outsider = parseAuthResponse(outsiderRegistration.body);
    refreshTokens.push(outsider.refreshToken);

    await http
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`)
      .expect(403);

    await http
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`)
      .expect(403);
  });
});
