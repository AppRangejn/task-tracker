import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import {
  PrismaClient,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be set to seed the database');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function seed() {
  const passwordHash = await bcrypt.hash('DemoPass123!', 12);

  const owner = await prisma.user.upsert({
    where: { email: 'demo@tasktracker.dev' },
    update: { name: 'Demo User' },
    create: {
      email: 'demo@tasktracker.dev',
      name: 'Demo User',
      passwordHash,
    },
  });

  const member = await prisma.user.upsert({
    where: { email: 'member@tasktracker.dev' },
    update: { name: 'Demo Member' },
    create: {
      email: 'member@tasktracker.dev',
      name: 'Demo Member',
      passwordHash,
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { id: '00000000-0000-4000-8000-000000000001' },
    update: { name: 'Demo Engineering Workspace' },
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
    update: { role: WorkspaceRole.OWNER },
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
    update: { role: WorkspaceRole.MEMBER },
    create: {
      workspaceId: workspace.id,
      userId: member.id,
      role: WorkspaceRole.MEMBER,
    },
  });

  const project = await prisma.project.upsert({
    where: { id: '00000000-0000-4000-8000-000000000002' },
    update: {
      workspaceId: workspace.id,
      name: 'Core Platform',
      description: 'Demonstration project for the Task Tracker',
    },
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
      position: 0,
    },
    {
      id: '00000000-0000-4000-8000-000000000012',
      title: 'Implement task workflow',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      assigneeId: member.id,
      position: 0,
    },
    {
      id: '00000000-0000-4000-8000-000000000013',
      title: 'Add workspace settings',
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
      assigneeId: owner.id,
      position: 0,
    },
    {
      id: '00000000-0000-4000-8000-000000000014',
      title: 'Review accessibility',
      status: TaskStatus.TODO,
      priority: TaskPriority.LOW,
      assigneeId: member.id,
      position: 1,
    },
  ];

  for (const task of tasks) {
    const { id, ...data } = task;
    await prisma.task.upsert({
      where: { id },
      update: { ...data, projectId: project.id },
      create: { ...data, id, projectId: project.id },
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
