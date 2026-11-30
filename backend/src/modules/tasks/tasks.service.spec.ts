import { ForbiddenException } from '@nestjs/common';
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

describe('TasksService', () => {
  let service: TasksService;
  let tasksRepository: jest.Mocked<
    Pick<
      TasksRepository,
      | 'create'
      | 'findById'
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
  let workspacesService: jest.Mocked<Pick<WorkspacesService, 'assertMember'>>;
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

  const task = {
    id: 'task-id',
    projectId: 'project-id',
    title: 'Initial title',
    description: 'Initial description',
    status: TaskStatus.TODO,
    priority: TaskPriority.LOW,
    assigneeId: null,
    deadline: null,
    project: {
      id: 'project-id',
      workspaceId: 'workspace-id',
      name: 'Project',
    },
  };

  beforeEach(() => {
    tasksRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      updateWithHistory: jest.fn(),
      delete: jest.fn(),
      findComment: jest.fn(),
      updateComment: jest.fn(),
      deleteComment: jest.fn(),
    };
    projectsService = {
      findByIdAndAssertMember: jest.fn(),
    };
    workspacesService = {
      assertMember: jest.fn(),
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

  it('creates a task and emits task.created', async () => {
    const createdTask = { ...task };
    projectsService.findByIdAndAssertMember.mockResolvedValue({
      workspaceId: 'workspace-id',
    } as Awaited<ReturnType<ProjectsService['findByIdAndAssertMember']>>);
    tasksRepository.create.mockResolvedValue(
      createdTask as Awaited<ReturnType<TasksRepository['create']>>,
    );

    await expect(
      service.create('project-id', 'user-id', {
        title: '  New task  ',
      }),
    ).resolves.toBe(createdTask);

    expect(tasksRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: 'project-id',
        title: 'New task',
      }),
    );
    expect(realtimeGateway.emitTaskCreated).toHaveBeenCalledWith(
      'project-id',
      createdTask,
    );
  });

  it('rejects task creation when the assignee is not a workspace member', async () => {
    projectsService.findByIdAndAssertMember.mockResolvedValue({
      workspaceId: 'workspace-id',
    } as Awaited<ReturnType<ProjectsService['findByIdAndAssertMember']>>);
    workspacesService.assertMember.mockRejectedValue(new ForbiddenException());

    await expect(
      service.create('project-id', 'user-id', {
        title: 'Task',
        assigneeId: 'outside-user-id',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(tasksRepository.create).not.toHaveBeenCalled();
    expect(realtimeGateway.emitTaskCreated).not.toHaveBeenCalled();
  });

  it('records status and priority changes and emits task.updated', async () => {
    const updatedTask = {
      ...task,
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
    };
    tasksRepository.findById.mockResolvedValue(
      task as Awaited<ReturnType<TasksRepository['findById']>>,
    );
    workspacesService.assertMember.mockResolvedValue({
      role: WorkspaceRole.MEMBER,
    } as Awaited<ReturnType<WorkspacesService['assertMember']>>);
    tasksRepository.updateWithHistory.mockResolvedValue(
      updatedTask as Awaited<ReturnType<TasksRepository['updateWithHistory']>>,
    );

    await expect(
      service.update('task-id', 'user-id', {
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
      }),
    ).resolves.toBe(updatedTask);

    expect(tasksRepository.updateWithHistory).toHaveBeenCalledWith(
      'task-id',
      expect.objectContaining({
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
      }),
      expect.arrayContaining([
        {
          taskId: 'task-id',
          changedById: 'user-id',
          field: 'status',
          oldValue: TaskStatus.TODO,
          newValue: TaskStatus.IN_PROGRESS,
        },
        {
          taskId: 'task-id',
          changedById: 'user-id',
          field: 'priority',
          oldValue: TaskPriority.LOW,
          newValue: TaskPriority.HIGH,
        },
      ]),
    );
    expect(realtimeGateway.emitTaskUpdated).toHaveBeenCalledWith(
      'project-id',
      updatedTask,
    );
  });

  it('does not allow a regular workspace member to delete a task', async () => {
    tasksRepository.findById.mockResolvedValue(
      task as Awaited<ReturnType<TasksRepository['findById']>>,
    );
    workspacesService.assertMember.mockResolvedValue({
      role: WorkspaceRole.MEMBER,
    } as Awaited<ReturnType<WorkspacesService['assertMember']>>);

    await expect(service.remove('task-id', 'user-id')).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(tasksRepository.delete).not.toHaveBeenCalled();
    expect(realtimeGateway.emitTaskDeleted).not.toHaveBeenCalled();
  });

  it.each([WorkspaceRole.OWNER, WorkspaceRole.ADMIN])(
    'allows %s to delete a task',
    async (role) => {
      tasksRepository.findById.mockResolvedValue(
        task as Awaited<ReturnType<TasksRepository['findById']>>,
      );
      workspacesService.assertMember.mockResolvedValue({
        role,
      } as Awaited<ReturnType<WorkspacesService['assertMember']>>);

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

  it('does not allow editing another user’s comment', async () => {
    tasksRepository.findById.mockResolvedValue(
      task as Awaited<ReturnType<TasksRepository['findById']>>,
    );
    workspacesService.assertMember.mockResolvedValue({
      role: WorkspaceRole.MEMBER,
    } as Awaited<ReturnType<WorkspacesService['assertMember']>>);
    tasksRepository.findComment.mockResolvedValue({
      id: 'comment-id',
      taskId: 'task-id',
      authorId: 'another-user',
      content: 'Comment',
    } as Awaited<ReturnType<TasksRepository['findComment']>>);

    await expect(
      service.updateComment('task-id', 'comment-id', 'user-id', {
        content: 'Updated',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(tasksRepository.updateComment).not.toHaveBeenCalled();
    expect(realtimeGateway.emitCommentUpdated).not.toHaveBeenCalled();
  });

  it('does not allow deleting another user’s comment', async () => {
    tasksRepository.findById.mockResolvedValue(
      task as Awaited<ReturnType<TasksRepository['findById']>>,
    );
    workspacesService.assertMember.mockResolvedValue({
      role: WorkspaceRole.MEMBER,
    } as Awaited<ReturnType<WorkspacesService['assertMember']>>);
    tasksRepository.findComment.mockResolvedValue({
      id: 'comment-id',
      taskId: 'task-id',
      authorId: 'another-user',
      content: 'Comment',
    } as Awaited<ReturnType<TasksRepository['findComment']>>);

    await expect(
      service.removeComment('task-id', 'comment-id', 'user-id'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(tasksRepository.deleteComment).not.toHaveBeenCalled();
    expect(realtimeGateway.emitCommentDeleted).not.toHaveBeenCalled();
  });
});
