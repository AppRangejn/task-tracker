import { EventEmitter2 } from '@nestjs/event-emitter';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { MANAGER_ROLES, OWNER_ROLES } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import {
  WorkspaceDetailsDto,
  WorkspaceListItemDto,
  WorkspaceResponseDto,
  WorkspaceWithMembersDto,
} from './dto/workspace-response.dto';
import {
  WORKSPACE_ACCESS_REVOKED,
  WorkspaceAccessRevokedEvent,
} from './events/workspace-access-revoked.event';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersRepository } from './workspace-members.repository';
import { WorkspacesRepository } from './workspaces.repository';

@Injectable()
export class WorkspacesService {
  private readonly logger = new Logger(WorkspacesService.name);

  constructor(
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly access: WorkspaceAccessService,
    private readonly membersRepository: WorkspaceMembersRepository,
    private readonly events: EventEmitter2,
  ) {}

  async create(userId: string, dto: CreateWorkspaceDto) {
    const workspace = await this.workspacesRepository.createWithOwner(
      dto.name,
      userId,
    );
    this.logger.log(`Workspace created: ${workspace.id} by user ${userId}`);
    return WorkspaceWithMembersDto.from(workspace);
  }

  async findMyWorkspaces(userId: string) {
    const workspaces = await this.workspacesRepository.findAllByUserId(userId);
    return workspaces.map((item) => WorkspaceListItemDto.from(item));
  }

  async findOne(workspaceId: string, userId: string) {
    await this.access.assertMember(workspaceId, userId);
    const workspace =
      await this.workspacesRepository.findByIdWithMembers(workspaceId);
    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }
    return WorkspaceDetailsDto.from(workspace);
  }

  async update(
    workspaceId: string,
    userId: string,
    dto: UpdateWorkspaceDto,
  ): Promise<WorkspaceResponseDto | WorkspaceDetailsDto> {
    await this.access.assertRole(workspaceId, userId, MANAGER_ROLES);
    if (dto.name === undefined) {
      return this.findOne(workspaceId, userId);
    }
    return WorkspaceResponseDto.from(
      await this.workspacesRepository.update(workspaceId, dto.name),
    );
  }

  async remove(workspaceId: string, userId: string) {
    await this.access.assertRole(workspaceId, userId, OWNER_ROLES);
    const memberIds = await this.membersRepository.findUserIds(workspaceId);
    await this.workspacesRepository.delete(workspaceId);
    this.logger.log(`Workspace deleted: ${workspaceId} by user ${userId}`);
    this.events.emit(
      WORKSPACE_ACCESS_REVOKED,
      new WorkspaceAccessRevokedEvent(workspaceId, memberIds, 'deleted'),
    );
    return MessageResponseDto.of('Workspace deleted successfully');
  }
}
