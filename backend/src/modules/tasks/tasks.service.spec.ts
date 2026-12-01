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
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

type Repo = TasksRepository;
type FoundTask = NonNullable<Awaited<ReturnType<Repo['findById']>>>;
type Member = Awaited<ReturnType<WorkspacesService['assertMember']>>;

describe('TasksService', () => {
  let service: TasksService;
  let tasksRepository: jest.Mocked<
    Pick<
      Repo,
      | 'create'
      | 'findById'
      | 'findByIdForResponse'
      | 'updateWithHistory'
      | 'delete'
      | 'findComment'
      | 'updateComment'
      | 'deleteComment'
    >
  >;
  let projectsService: jest.Mocked<
    Pick<ProjectsService, 'findByIdAndAssertMember'>
  >;
  let workspacesService: jest.Mocked<
    Pick<WorkspacesService, 'assertMember' | 'isMember'>
  >;
  let realtimeGateway: jest.Mocked<
    Pick<
      RealtimeGateway,
      | 'emitTaskCreated'
      | 'emitTaskUpdated'
      | 'emitTaskDeleted'
      | 'emitCommentUpdated'
      | 'emitCommentDeleted'
    >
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
      findById: jest.fn().mockResolvedValue(task),
      findByIdForResponse: jest.fn(),
      updateWithHistory: jest.fn(),
      delete: jest.fn(),
      findComment: jest.fn(),
      updateComment: jest.fn(),
      deleteComment: jest.fn(),
    };
    projectsService = {
      findByIdAndAssertMember: jest
        .fn()
        .mockResolvedValue({ workspaceId: 'workspace-id' }),
    };
    workspacesService = {
      assertMember: jest.fn().mockResolvedValue(asMember(WorkspaceRole.MEMBER)),
      isMember: jest.fn().mockResolvedValue(true),
    };
    realtimeGateway = {
      emitTaskCreated: jest.fn(),
      emitTaskUpdated: jest.fn(),
      emitTaskDeleted: jest.fn(),
      emitCommentUpdated: jest.fn(),
      emitCommentDeleted: jest.fn(),
    };

    service = new TasksService(
      tasksRepository as unknown as TasksRepository,
      projectsService as unknown as ProjectsService,
      workspacesService as unknown as WorkspacesService,
      realtimeGateway as unknown as RealtimeGateway,
    );
  });

  describe('create', () => {
    it('creates a task and emits task.created', async () => {
      const created = { id: 'new-task' };
      tasksRepository.create.mockResolvedValue(
        created as Awaited<ReturnType<Repo['create']>>,
      );

      await expect(
        service.create('project-id', 'user-id', {
          title: 'New task',
          deadline: '2026-12-15T18:00:00.000Z',
        }),
      ).resolves.toBe(created);

      expect(tasksRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 'project-id',
          title: 'New task',
          deadline,
        }),
      );
      expect(realtimeGateway.emitTaskCreated).toHaveBeenCalledWith(
        'project-id',
        created,
      );
    });

    it('rejects an assignee who is not a workspace member with 400', async () => {
      workspacesService.isMember.mockResolvedValue(false);

      await expect(
        service.create('project-id', 'user-id', {
          title: 'Task',
          assigneeId: 'outside-user-id',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(tasksRepository.create).not.toHaveBeenCalled();
      expect(realtimeGateway.emitTaskCreated).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('records changed fields in history and emits task.updated', async () => {
      const updated = { id: 'task-id' };
      tasksRepository.updateWithHistory.mockResolvedValue(
        updated as Awaited<ReturnType<Repo['updateWithHistory']>>,
      );

      await expect(
        service.update('task-id', 'user-id', {
          status: TaskStatus.IN_PROGRESS,
          priority: TaskPriority.LOW, // unchanged -> no history entry
        }),
      ).resolves.toBe(updated);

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
      expect(realtimeGateway.emitTaskUpdated).toHaveBeenCalledWith(
        'project-id',
        updated,
      );
    });

    it('clears nullable fields when null is sent', async () => {
      tasksRepository.updateWithHistory.mockResolvedValue(
        {} as Awaited<ReturnType<Repo['updateWithHistory']>>,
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
      // Unassigning must not require a membership check.
      expect(workspacesService.isMember).not.toHaveBeenCalled();
    });

    it('does not write or emit when nothing changed', async () => {
      await service.update('task-id', 'user-id', {
        title: 'Initial title',
        status: TaskStatus.TODO,
      });

      expect(tasksRepository.updateWithHistory).not.toHaveBeenCalled();
      expect(tasksRepository.findByIdForResponse).toHaveBeenCalledWith(
        'task-id',
      );
      expect(realtimeGateway.emitTaskUpdated).not.toHaveBeenCalled();
    });

    it('returns 404 for a missing task', async () => {
      tasksRepository.findById.mockResolvedValue(null);

      await expect(
        service.update('missing', 'user-id', { title: 'X1' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns 403 for a user outside the workspace', async () => {
      workspacesService.assertMember.mockRejectedValue(
        new ForbiddenException(),
      );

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
      expect(realtimeGateway.emitTaskDeleted).not.toHaveBeenCalled();
    });

    it.each([WorkspaceRole.OWNER, WorkspaceRole.ADMIN])(
      'allows %s to delete a task',
      async (role) => {
        workspacesService.assertMember.mockResolvedValue(asMember(role));

        await expect(service.remove('task-id', 'user-id')).resolves.toEqual({
          message: 'Task deleted successfully',
        });

        expect(tasksRepository.delete).toHaveBeenCalledWith('task-id');
        expect(realtimeGateway.emitTaskDeleted).toHaveBeenCalledWith(
          'project-id',
          'task-id',
        );
      },
    );
  });

  describe('comments', () => {
    const foreignComment = {
      id: 'comment-id',
      taskId: 'task-id',
      authorId: 'another-user',
      content: 'Comment',
    } as Awaited<ReturnType<Repo['findComment']>>;

    it('does not allow editing another user’s comment', async () => {
      tasksRepository.findComment.mockResolvedValue(foreignComment);

      await expect(
        service.updateComment('task-id', 'comment-id', 'user-id', {
          content: 'Updated',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(tasksRepository.updateComment).not.toHaveBeenCalled();
      expect(realtimeGateway.emitCommentUpdated).not.toHaveBeenCalled();
    });

    it('does not allow deleting another user’s comment', async () => {
      tasksRepository.findComment.mockResolvedValue(foreignComment);

      await expect(
        service.removeComment('task-id', 'comment-id', 'user-id'),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(tasksRepository.deleteComment).not.toHaveBeenCalled();
      expect(realtimeGateway.emitCommentDeleted).not.toHaveBeenCalled();
    });

    it('returns 404 for a comment that belongs to another task', async () => {
      tasksRepository.findComment.mockResolvedValue(null);

      await expect(
        service.removeComment('task-id', 'comment-id', 'user-id'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
