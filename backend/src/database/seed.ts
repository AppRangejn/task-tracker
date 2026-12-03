import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import {
  PrismaClient,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from '../generated/prisma/client';
import { BCRYPT_ROUNDS, TASK_POSITION_GAP } from '../common/constants';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be set to seed the database');
}

if (
  process.env.NODE_ENV === 'production' &&
  process.env.SEED_ALLOW_PRODUCTION !== 'true'
) {
  console.error(
    'Refusing to seed demo users with a published password while NODE_ENV=production.\n' +
      'Only for a local, unreachable setup: rerun with SEED_ALLOW_PRODUCTION=true.',
  );
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function seed() {
  const passwordHash = await bcrypt.hash('DemoPass123!', BCRYPT_ROUNDS);

  const owner = await prisma.user.upsert({
    where: { email: 'demo@tasktracker.dev' },
    update: {},
    create: {
      email: 'demo@tasktracker.dev',
      name: 'Demo User',
      passwordHash,
    },
  });

  const member = await prisma.user.upsert({
    where: { email: 'member@tasktracker.dev' },
    update: {},
    create: {
      email: 'member@tasktracker.dev',
      name: 'Demo Member',
      passwordHash,
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { id: '00000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Demo Engineering Workspace',
    },
  });

  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: workspace.id,
        userId: owner.id,
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      userId: owner.id,
      role: WorkspaceRole.OWNER,
    },
  });

  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: workspace.id,
        userId: member.id,
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      userId: member.id,
      role: WorkspaceRole.MEMBER,
    },
  });

  const project = await prisma.project.upsert({
    where: { id: '00000000-0000-4000-8000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-4000-8000-000000000002',
      workspaceId: workspace.id,
      name: 'Core Platform',
      description: 'Demonstration project for the Task Tracker',
    },
  });

  const tasks = [
    {
      id: '00000000-0000-4000-8000-000000000011',
      title: 'Set up project foundations',
      status: TaskStatus.DONE,
      priority: TaskPriority.HIGH,
      assigneeId: owner.id,
    },
    {
      id: '00000000-0000-4000-8000-000000000012',
      title: 'Implement task workflow',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      assigneeId: member.id,
    },
    {
      id: '00000000-0000-4000-8000-000000000013',
      title: 'Add workspace settings',
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
      assigneeId: owner.id,
    },
    {
      id: '00000000-0000-4000-8000-000000000014',
      title: 'Review accessibility',
      status: TaskStatus.TODO,
      priority: TaskPriority.LOW,
      assigneeId: member.id,
    },
  ];

  for (const [index, task] of tasks.entries()) {
    const { id, ...data } = task;
    await prisma.task.upsert({
      where: { id },
      update: {},
      create: {
        ...data,
        id,
        projectId: project.id,
        position: (index + 1) * TASK_POSITION_GAP,
      },
    });
  }
}

seed()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
