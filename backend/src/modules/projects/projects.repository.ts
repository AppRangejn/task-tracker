import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    workspaceId: string;
    name: string;
    description?: string;
  }) {
    return this.prisma.project.create({
      data,
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });
  }

  async findAllByWorkspace(workspaceId: string) {
    return this.prisma.project.findMany({
      where: { workspaceId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(projectId: string) {
    return this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });
  }

  async update(
    projectId: string,
    data: { name?: string; description?: string | null },
  ) {
    return this.prisma.project.update({
      where: { id: projectId },
      data,
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });
  }

  async delete(projectId: string) {
    return this.prisma.project.delete({
      where: { id: projectId },
    });
  }
}
