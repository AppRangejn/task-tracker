import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WorkspaceRole } from '../../generated/prisma/client';
import {
  WORKSPACE_ACCESS_REVOKED,
  WorkspaceAccessRevokedEvent,
} from './events/workspace-access-revoked.event';
import { UsersService } from '../users/users.service';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersRepository } from './workspace-members.repository';
import { WorkspaceMembersService } from './workspace-members.service';

describe('WorkspaceMembersService permissions', () => {
  const { OWNER, ADMIN, MEMBER } = WorkspaceRole;
  const roles: Record<string, WorkspaceRole> = {
    owner: OWNER,
    admin: ADMIN,
    otherAdmin: ADMIN,
    member: MEMBER,
    peer: MEMBER,
  };
  const repository = {
    find: jest.fn((_workspaceId: string, userId: string) =>
      Promise.resolve(roles[userId] ? { userId, role: roles[userId] } : null),
    ),
    add: jest.fn(),
    updateRole: jest.fn(),
    remove: jest.fn(),
  };
  const users = { findByEmail: jest.fn() };
  const events = { emit: jest.fn() };
  const typedRepository = repository as unknown as WorkspaceMembersRepository;
  const service = new WorkspaceMembersService(
    typedRepository,
    new WorkspaceAccessService(typedRepository),
    users as unknown as UsersService,
    events as unknown as EventEmitter2,
  );

  beforeEach(() => jest.clearAllMocks());

  it.each(['member', 'outsider'])('forbids %s to invite', async (actor) => {
    await expect(
      service.invite('ws', actor, { email: 'x@example.com' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.add).not.toHaveBeenCalled();
  });

  it('forbids an admin to invite another admin', async () => {
    await expect(
      service.invite('ws', 'admin', { email: 'x@example.com', role: ADMIN }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects inviting an existing member with 409', async () => {
    users.findByEmail.mockResolvedValue({ id: 'member' });

    await expect(
      service.invite('ws', 'owner', { email: 'x@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lets only the owner change roles', async () => {
    await expect(
      service.updateRole('ws', 'admin', 'member', { role: ADMIN }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.updateRole('ws', 'owner', 'owner', { role: MEMBER }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.updateRole).not.toHaveBeenCalled();
  });

  it('protects the owner from removal', async () => {
    await expect(service.remove('ws', 'admin', 'owner')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('forbids a member to remove others but allows leaving', async () => {
    await expect(service.remove('ws', 'member', 'peer')).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    await service.remove('ws', 'member', 'member');

    expect(repository.remove).toHaveBeenCalledWith('ws', 'member');
  });

  it('forbids an admin to remove another admin', async () => {
    await expect(service.remove('ws', 'admin', 'otherAdmin')).rejects.toThrow(
      new ForbiddenException('Admins can only remove members'),
    );
    expect(repository.remove).not.toHaveBeenCalled();
    expect(events.emit).not.toHaveBeenCalled();
  });

  it('lets an admin remove a member and the owner remove an admin', async () => {
    await service.remove('ws', 'admin', 'member');
    await service.remove('ws', 'owner', 'admin');

    expect(repository.remove).toHaveBeenNthCalledWith(1, 'ws', 'member');
    expect(repository.remove).toHaveBeenNthCalledWith(2, 'ws', 'admin');
  });

  it.each([
    ['owner', 'member', 'removed'],
    ['member', 'member', 'left'],
  ] as const)(
    'publishes access revocation when %s removes %s (%s)',
    async (actor, target, reason) => {
      await service.remove('ws', actor, target);

      expect(events.emit).toHaveBeenCalledWith(
        WORKSPACE_ACCESS_REVOKED,
        new WorkspaceAccessRevokedEvent('ws', [target], reason),
      );
    },
  );
});
