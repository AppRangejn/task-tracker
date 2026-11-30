import { Injectable, NotFoundException } from '@nestjs/common';
import { WorkspaceRole } from '../../generated/prisma/client';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly projectsRepository: ProjectsRepository,
    private readonly workspacesService: WorkspacesService,
  ) {}

  async create(workspaceId: string, userId: string, dto: CreateProjectDto) {
    await this.workspacesService.assertRole(workspaceId, userId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    return this.projectsRepository.create({
      workspaceId,
      name: dto.name.trim(),
      description: dto.description?.trim(),
    });
  }

  async findAllByWorkspace(workspaceId: string, userId: string) {
    await this.workspacesService.assertMember(workspaceId, userId);
    return this.projectsRepository.findAllByWorkspace(workspaceId);
  }

  async findOne(projectId: string, userId: string) {
    return this.findByIdAndAssertMember(projectId, userId);
  }

  async update(projectId: string, userId: string, dto: UpdateProjectDto) {
    const project = await this.findByIdOrThrow(projectId);
    await this.workspacesService.assertRole(project.workspaceId, userId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    return this.projectsRepository.update(projectId, {
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.description !== undefined && {
        description: dto.description.trim(),
      }),
    });
  }

  async remove(projectId: string, userId: string) {
    const project = await this.findByIdOrThrow(projectId);
    await this.workspacesService.assertRole(project.workspaceId, userId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    await this.projectsRepository.delete(projectId);
    return { message: 'Project deleted successfully' };
  }

  async findByIdOrThrow(projectId: string) {
    const project = await this.projectsRepository.findById(projectId);
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  async findByIdAndAssertMember(projectId: string, userId: string) {
    const project = await this.findByIdOrThrow(projectId);
    await this.workspacesService.assertMember(project.workspaceId, userId);
    return project;
  }
}
