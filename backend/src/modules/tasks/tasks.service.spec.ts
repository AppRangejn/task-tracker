import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from '../../generated/prisma/client';
import { ProjectsService } from '../projects/projects.service';
import { RealtimeEventsService } from '../realtime/realtime-events.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { TaskAccessService } from './task-access.service';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

type Repo = TasksRepository;
type FoundTask = NonNullable<Awaited<ReturnType<Repo['findWithWorkspace']>>>;
type Member = Awaited<ReturnType<WorkspaceAccessService['assertMember']>>;

describe('TasksService', () => {
  let service: TasksService;
  let tasksRepository: jest.Mocked<
    Pick<
      Repo,
      | 'create'
      | 'findWithWorkspace'
      | 'findByIdOrThrow'
      | 'updateWithHistory'
      | 'delete'
    >
  >;
  let projectsService: jest.Mocked<
    Pick<ProjectsService, 'findByIdAndAssertMember'>
  >;
  let workspaceAccess: jest.Mocked<
    Pick<WorkspaceAccessService, 'assertMember' | 'isMember'>
  >;
  let events: jest.Mocked<
    Pick<RealtimeEventsService, 'taskCreated' | 'taskUpdated' | 'taskDeleted'>
  >;

  const deadline = new Date('2026-12-15T18:00:00.000Z');
  const task = {
    id: 'task-id',
    projectId: 'project-id',
    title: 'Initial title',
    description: 'Initial description',
    status: TaskStatus.TODO,
    priority: TaskPriority.LOW,
    assigneeId: 'assignee-id',
    deadline,
    createdAt: new Date(),
    updatedAt: new Date(),
    assignee: null,
    _count: { comments: 0 },
    history: [],
    project: { id: 'project-id', workspaceId: 'workspace-id', name: 'P' },
  } as unknown as FoundTask;

  const asMember = (role: WorkspaceRole) => ({ role }) as Member;

  beforeEach(() => {
    tasksRepository = {
      create: jest.fn(),
      findWithWorkspace: jest.fn().mockResolvedValue(task),
      findByIdOrThrow: jest.fn().mockResolvedValue(task),
      updateWithHistory: jest.fn(),
      delete: jest.fn(),
    };
    projectsService = {
      findByIdAndAssertMember: jest
        .fn()
        .mockResolvedValue({ workspaceId: 'workspace-id' }),
    };
    workspaceAccess = {
      assertMember: jest.fn().mockResolvedValue(asMember(WorkspaceRole.MEMBER)),
      isMember: jest.fn().mockResolvedValue(true),
    };
    events = {
      taskCreated: jest.fn(),
      taskUpdated: jest.fn(),
      taskDeleted: jest.fn(),
    };

    service = new TasksService(
      tasksRepository as unknown as TasksRepository,
      new TaskAccessService(
        tasksRepository as unknown as TasksRepository,
        workspaceAccess as unknown as WorkspaceAccessService,
      ),
      projectsService as unknown as ProjectsService,
      workspaceAccess as unknown as WorkspaceAccessService,
      events as unknown as RealtimeEventsService,
    );
  });

  describe('create', () => {
    it('creates a task and emits task.created', async () => {
      const created = { ...task, id: 'new-task' };
      tasksRepository.create.mockResolvedValue(
        created as Awaited<ReturnType<Repo['create']>>,
      );

      await expect(
        service.create('project-id', 'user-id', {
          title: 'New task',
          deadline: '2026-12-15T18:00:00.000Z',
        }),
      ).resolves.toMatchObject({ id: 'new-task' });

      expect(tasksRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 'project-id',
          title: 'New task',
          deadline,
        }),
      );
      expect(events.taskCreated).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'new-task' }),
      );
    });

    it('rejects an assignee who is not a workspace member with 400', async () => {
      workspaceAccess.isMember.mockResolvedValue(false);

      await expect(
        service.create('project-id', 'user-id', {
          title: 'Task',
          assigneeId: 'outside-user-id',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(tasksRepository.create).not.toHaveBeenCalled();
      expect(events.taskCreated).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('records changed fields in history and emits task.updated', async () => {
      const updated = { ...task, status: TaskStatus.IN_PROGRESS };
      tasksRepository.updateWithHistory.mockResolvedValue(
        updated as Awaited<ReturnType<Repo['updateWithHistory']>>,
      );

      await expect(
        service.update('task-id', 'user-id', {
          status: TaskStatus.IN_PROGRESS,
          priority: TaskPriority.LOW, 
        }),
      ).resolves.toMatchObject({ status: TaskStatus.IN_PROGRESS });

      const [, data, history] = tasksRepository.updateWithHistory.mock.calls[0];
      expect(data).toEqual(
        expect.objectContaining({ status: TaskStatus.IN_PROGRESS }),
      );
      expect(history).toEqual([
        {
          taskId: 'task-id',
          changedById: 'user-id',
          field: 'status',
          oldValue: TaskStatus.TODO,
          newValue: TaskStatus.IN_PROGRESS,
        },
      ]);
      expect(events.taskUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ status: TaskStatus.IN_PROGRESS }),
      );
    });

    it('clears nullable fields when null is sent', async () => {
      tasksRepository.updateWithHistory.mockResolvedValue(
        task as Awaited<ReturnType<Repo['updateWithHistory']>>,
      );

      await service.update('task-id', 'user-id', {
        assigneeId: null,
        deadline: null,
      });

      const [, data, history] = tasksRepository.updateWithHistory.mock.calls[0];
      expect(data).toEqual(
        expect.objectContaining({ assigneeId: null, deadline: null }),
      );
      expect(history).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'assigneeId',
            oldValue: 'assignee-id',
            newValue: null,
          }),
          expect.objectContaining({
            field: 'deadline',
            oldValue: deadline.toISOString(),
            newValue: null,
          }),
        ]),
      );

      expect(workspaceAccess.isMember).not.toHaveBeenCalled();
    });

    it('does not write or emit when nothing changed', async () => {
      await service.update('task-id', 'user-id', {
        title: 'Initial title',
        status: TaskStatus.TODO,
      });

      expect(tasksRepository.updateWithHistory).not.toHaveBeenCalled();
      expect(tasksRepository.findByIdOrThrow).toHaveBeenCalledWith('task-id');
      expect(events.taskUpdated).not.toHaveBeenCalled();
    });

    it('returns 404 for a missing task', async () => {
      tasksRepository.findWithWorkspace.mockResolvedValue(null);

      await expect(
        service.update('missing', 'user-id', { title: 'X1' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns 403 for a user outside the workspace', async () => {
      workspaceAccess.assertMember.mockRejectedValue(new ForbiddenException());

      await expect(
        service.update('task-id', 'outsider', { title: 'X1' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(tasksRepository.updateWithHistory).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('does not allow a regular member to delete a task', async () => {
      await expect(service.remove('task-id', 'user-id')).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(tasksRepository.delete).not.toHaveBeenCalled();
      expect(events.taskDeleted).not.toHaveBeenCalled();
    });

    it.each([WorkspaceRole.OWNER, WorkspaceRole.ADMIN])(
      'allows %s to delete a task',
      async (role) => {
        workspaceAccess.assertMember.mockResolvedValue(asMember(role));

        await expect(service.remove('task-id', 'user-id')).resolves.toEqual({
          message: 'Task deleted successfully',
        });

        expect(tasksRepository.delete).toHaveBeenCalledWith('task-id');
        expect(events.taskDeleted).toHaveBeenCalledWith(
          'project-id',
          'task-id',
        );
      },
    );
  });
});
