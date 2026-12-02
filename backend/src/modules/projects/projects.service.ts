import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MANAGER_ROLES, OWNER_ROLES } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectResponseDto } from './dto/project-response.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import {
  PROJECT_DELETED,
  ProjectDeletedEvent,
} from './events/project-deleted.event';
import { ProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    private readonly projectsRepository: ProjectsRepository,
    private readonly access: WorkspaceAccessService,
    private readonly events: EventEmitter2,
  ) {}

  async create(workspaceId: string, userId: string, dto: CreateProjectDto) {
    await this.access.assertRole(workspaceId, userId, MANAGER_ROLES);

    const project = await this.projectsRepository.create({
      workspaceId,
      name: dto.name,
      description: dto.description,
    });
    this.logger.log(`Project created: ${project.id} by user ${userId}`);
    return ProjectResponseDto.from(project);
  }

  async findAllByWorkspace(workspaceId: string, userId: string) {
    await this.access.assertMember(workspaceId, userId);
    const projects =
      await this.projectsRepository.findAllByWorkspace(workspaceId);
    return projects.map((project) => ProjectResponseDto.from(project));
  }

  async findOne(projectId: string, userId: string) {
    return ProjectResponseDto.from(
      await this.findByIdAndAssertMember(projectId, userId),
    );
  }

  async update(projectId: string, userId: string, dto: UpdateProjectDto) {
    const project = await this.findByIdOrThrow(projectId);
    await this.access.assertRole(project.workspaceId, userId, MANAGER_ROLES);

    return ProjectResponseDto.from(
      await this.projectsRepository.update(projectId, {
        name: dto.name,
        description: dto.description,
      }),
    );
  }

  async remove(projectId: string, userId: string) {
    const project = await this.findByIdOrThrow(projectId);
    await this.access.assertRole(project.workspaceId, userId, OWNER_ROLES);

    await this.projectsRepository.delete(projectId);
    this.logger.log(`Project deleted: ${projectId} by user ${userId}`);
    this.events.emit(
      PROJECT_DELETED,
      new ProjectDeletedEvent(projectId, project.workspaceId),
    );
    return MessageResponseDto.of('Project deleted successfully');
  }

  async findByIdAndAssertMember(projectId: string, userId: string) {
    const project = await this.findByIdOrThrow(projectId);
    await this.access.assertMember(project.workspaceId, userId);
    return project;
  }

  private async findByIdOrThrow(projectId: string) {
    const project = await this.projectsRepository.findById(projectId);
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }
}
