import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { RealtimeEventsService } from '../../realtime/realtime-events.service';
import { TaskAccessService } from '../task-access.service';
import { CommentsRepository } from './comments.repository';
import { CommentsService } from './comments.service';

describe('CommentsService', () => {
  const comment = {
    id: 'comment-id',
    taskId: 'task-id',
    authorId: 'author-id',
    content: 'Text',
    createdAt: new Date(),
    updatedAt: new Date(),
    author: {
      id: 'author-id',
      email: 'a@example.com',
      name: 'Author',
      passwordHash: 'must-not-leak',
    },
  };
  const repository = {
    create: jest.fn(),
    findAllByTask: jest.fn(),
    findInTask: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const access = {
    findTaskForMember: jest
      .fn()
      .mockResolvedValue({ task: { projectId: 'project-id' } }),
  };
  const events = {
    commentAdded: jest.fn(),
    commentUpdated: jest.fn(),
    commentDeleted: jest.fn(),
  };
  const service = new CommentsService(
    repository as unknown as CommentsRepository,
    access as unknown as TaskAccessService,
    events as unknown as RealtimeEventsService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('publishes a new comment without private user fields', async () => {
    repository.create.mockResolvedValue(comment);

    const result = await service.create('task-id', 'author-id', {
      content: 'Text',
    });

    expect(JSON.stringify(result)).not.toContain('passwordHash');
    expect(events.commentAdded).toHaveBeenCalledWith(
      'project-id',
      'task-id',
      result,
    );
  });

  it.each(['update', 'remove'] as const)(
    'does not let another user %s a comment',
    async (action) => {
      repository.findInTask.mockResolvedValue(comment);
      const call =
        action === 'update'
          ? service.update('task-id', 'comment-id', 'other', { content: 'x' })
          : service.remove('task-id', 'comment-id', 'other');

      await expect(call).rejects.toBeInstanceOf(ForbiddenException);
      expect(repository.update).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
    },
  );

  it('returns 404 for a comment of another task', async () => {
    repository.findInTask.mockResolvedValue(null);

    await expect(
      service.remove('task-id', 'comment-id', 'author-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lets the author delete and publishes the deletion', async () => {
    repository.findInTask.mockResolvedValue(comment);

    await service.remove('task-id', 'comment-id', 'author-id');

    expect(repository.delete).toHaveBeenCalledWith('comment-id');
    expect(events.commentDeleted).toHaveBeenCalledWith(
      'project-id',
      'task-id',
      'comment-id',
    );
  });
});
