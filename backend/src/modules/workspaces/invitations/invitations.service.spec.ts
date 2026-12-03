import {
  ConflictException,
  ForbiddenException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { createHash } from 'crypto';
import { WorkspaceRole } from '../../../generated/prisma/client';
import { MailQueueService } from '../../../infrastructure/mail/mail-queue.service';
import { UsersService } from '../../users/users.service';
import {
  INVITATIONS_CHANGED,
  InvitationsChangedEvent,
  MEMBERSHIP_CHANGED,
} from '../events/membership-changed.event';
import { WorkspaceAccessService } from '../workspace-access.service';
import { WorkspaceMembersRepository } from '../workspace-members.repository';
import { InvitationsRepository } from './invitations.repository';
import { InvitationsService } from './invitations.service';

const { OWNER, ADMIN, MEMBER } = WorkspaceRole;
const inviter = { id: 'owner', name: 'Olena', email: 'olena@example.com' };
const users: Record<string, { id: string; email: string; name: string }> = {
  owner: inviter,
  admin: { id: 'admin', email: 'admin@example.com', name: 'Admin' },
  bob: { id: 'bob', email: 'bob@example.com', name: 'Bob' },
  eve: { id: 'eve', email: 'eve@example.com', name: 'Eve' },
};
const roles: Record<string, WorkspaceRole> = {
  owner: OWNER,
  admin: ADMIN,
  member: MEMBER,
};

describe('InvitationsService', () => {
  let service: InvitationsService;
  let stored: Map<string, Record<string, unknown>>;
  let mail: { enqueue: jest.Mock };
  let events: { emit: jest.Mock };
  let invitations: {
    [K in keyof InvitationsRepository]: jest.Mock;
  };

  const pending = (overrides: Record<string, unknown> = {}) => ({
    id: 'inv-1',
    workspaceId: 'ws',
    email: 'bob@example.com',
    role: MEMBER,
    expiresAt: new Date(Date.now() + 60_000),
    createdAt: new Date(),
    invitedBy: inviter,
    workspace: { id: 'ws', name: 'Core' },
    ...overrides,
  });

  beforeEach(() => {
    stored = new Map();
    mail = { enqueue: jest.fn() };
    events = { emit: jest.fn() };
    invitations = {
      upsert: jest.fn((data: Record<string, unknown>) => {
        const row = { ...pending(), ...data };
        stored.set('inv-1', row);
        return Promise.resolve(row);
      }),
      findById: jest.fn(() => Promise.resolve(stored.get('inv-1') ?? null)),
      findByTokenHash: jest.fn((hash: string) =>
        Promise.resolve(
          [...stored.values()].find((row) => row.tokenHash === hash) ?? null,
        ),
      ),
      findPendingByWorkspace: jest.fn().mockResolvedValue([]),
      findPendingForEmail: jest.fn().mockResolvedValue([]),
      delete: jest.fn((id: string) => {
        stored.delete(id);
        return Promise.resolve();
      }),
      accept: jest.fn().mockResolvedValue(true),
    };
    const members = {
      find: jest.fn((_ws: string, userId: string) =>
        Promise.resolve(roles[userId] ? { userId, role: roles[userId] } : null),
      ),
      findUserIds: jest.fn().mockResolvedValue(['owner', 'admin']),
    };
    const usersService = {
      findByEmail: jest.fn((email: string) =>
        Promise.resolve(
          Object.values(users).find((user) => user.email === email) ?? null,
        ),
      ),
      findByIdOrThrow: jest.fn((id: string) => Promise.resolve(users[id])),
    };

    service = new InvitationsService(
      invitations as unknown as InvitationsRepository,
      members as unknown as WorkspaceMembersRepository,
      new WorkspaceAccessService(
        members as unknown as WorkspaceMembersRepository,
      ),
      usersService as unknown as UsersService,
      mail as unknown as MailQueueService,
      events as unknown as EventEmitter2,
      {
        getOrThrow: () => 'http://app.test',
      } as unknown as ConfigService,
    );
  });

  describe('invite', () => {
    it('emails a one-time link and stores only the hash of its token', async () => {
      await service.invite('ws', 'owner', { email: 'new@example.com' });

      const [message] = mail.enqueue.mock.calls[0] as [
        { to: string; text: string },
      ];
      expect(message.to).toBe('new@example.com');
      const token = /invitations\/([A-Za-z0-9_-]+)/.exec(message.text)?.[1];
      expect(token).toHaveLength(43);

      const [[{ tokenHash }]] = invitations.upsert.mock.calls as [
        [{ tokenHash: string }],
      ];
      expect(tokenHash).toBe(
        createHash('sha256')
          .update(token ?? '')
          .digest('hex'),
      );
      expect(tokenHash).not.toContain(token);
    });

    it('notifies a registered invitee in the app', async () => {
      await service.invite('ws', 'owner', { email: 'bob@example.com' });

      expect(events.emit).toHaveBeenCalledWith(
        INVITATIONS_CHANGED,
        new InvitationsChangedEvent(['bob']),
      );
    });

    it.each(['member', 'outsider'])('forbids %s to invite', async (actor) => {
      await expect(
        service.invite('ws', actor, { email: 'x@example.com' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(mail.enqueue).not.toHaveBeenCalled();
    });

    it('forbids an admin to invite another admin', async () => {
      await expect(
        service.invite('ws', 'admin', { email: 'x@example.com', role: ADMIN }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects inviting an existing member with 409', async () => {
      await expect(
        service.invite('ws', 'owner', { email: 'admin@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(invitations.upsert).not.toHaveBeenCalled();
    });
  });

  describe('accept', () => {
    const inviteBob = async () => {
      await service.invite('ws', 'owner', { email: 'bob@example.com' });
      const [message] = mail.enqueue.mock.calls[0] as [{ text: string }];
      return /invitations\/([A-Za-z0-9_-]+)/.exec(message.text)?.[1] ?? '';
    };

    it('accepts with the emailed token and tells the workspace', async () => {
      const token = await inviteBob();
      events.emit.mockClear();

      await expect(service.acceptByToken(token, 'eve')).resolves.toEqual({
        workspace: { id: 'ws', name: 'Core' },
        role: MEMBER,
      });
      expect(invitations.accept).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'inv-1' }),
        'eve',
      );
      expect(events.emit).toHaveBeenCalledWith(
        MEMBERSHIP_CHANGED,
        expect.objectContaining({ workspaceId: 'ws' }),
      );
    });

    it('rejects an unknown token', async () => {
      await inviteBob();

      await expect(
        service.acceptByToken('not-the-token', 'bob'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects an expired invitation with 410', async () => {
      stored.set('inv-1', pending({ expiresAt: new Date(Date.now() - 1) }));

      await expect(service.acceptMine('inv-1', 'bob')).rejects.toBeInstanceOf(
        GoneException,
      );
      expect(invitations.accept).not.toHaveBeenCalled();
    });

    it('lets only the addressee accept in the app', async () => {
      stored.set('inv-1', pending());

      await expect(service.acceptMine('inv-1', 'eve')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.acceptMine('inv-1', 'bob')).resolves.toBeDefined();
    });

    it('reports an invitation used concurrently as not found', async () => {
      stored.set('inv-1', pending());
      invitations.accept.mockResolvedValue(false);

      await expect(service.acceptMine('inv-1', 'bob')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  it('lets managers revoke, and only in their workspace', async () => {
    stored.set('inv-1', pending());

    await expect(
      service.revoke('other-ws', 'inv-1', 'owner'),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.revoke('ws', 'inv-1', 'member'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await service.revoke('ws', 'inv-1', 'admin');

    expect(invitations.delete).toHaveBeenCalledWith('inv-1');
    expect(events.emit).toHaveBeenCalledWith(
      INVITATIONS_CHANGED,
      new InvitationsChangedEvent(['bob']),
    );
  });
});
