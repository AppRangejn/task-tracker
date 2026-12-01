import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const withTaskCount = {
  _count: { select: { tasks: true } },
} satisfies Prisma.ProjectInclude;

@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    workspaceId: string;
    name: string;
    description?: string;
  }) {
    return this.prisma.project.create({ data, include: withTaskCount });
  }

  async findAllByWorkspace(workspaceId: string) {
    return this.prisma.project.findMany({
      where: { workspaceId },
      include: withTaskCount,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(projectId: string) {
    return this.prisma.project.findUnique({
      where: { id: projectId },
      include: withTaskCount,
    });
  }

  async update(
    projectId: string,
    data: { name?: string; description?: string | null },
  ) {
    return this.prisma.project.update({
      where: { id: projectId },
      data,
      include: withTaskCount,
    });
  }

  async delete(projectId: string) {
    await this.prisma.project.delete({ where: { id: projectId } });
  }
}
