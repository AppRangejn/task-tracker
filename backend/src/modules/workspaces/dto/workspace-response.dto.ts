import { ApiProperty } from '@nestjs/swagger';
import { WorkspaceRole } from '../../../generated/prisma/client';
import {
  WorkspaceMemberResponseDto,
  type MemberSource,
} from './workspace-member-response.dto';

interface WorkspaceSource {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export class WorkspaceResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Engineering' })
  name!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  static from(source: WorkspaceSource): WorkspaceResponseDto {
    return Object.assign(new WorkspaceResponseDto(), pickWorkspace(source));
  }
}

const pickWorkspace = ({
  id,
  name,
  createdAt,
  updatedAt,
}: WorkspaceSource) => ({ id, name, createdAt, updatedAt });

export class WorkspaceWithMembersDto extends WorkspaceResponseDto {
  @ApiProperty({ type: [WorkspaceMemberResponseDto] })
  members!: WorkspaceMemberResponseDto[];

  static from(
    source: WorkspaceSource & { members: MemberSource[] },
  ): WorkspaceWithMembersDto {
    return Object.assign(new WorkspaceWithMembersDto(), {
      ...pickWorkspace(source),
      members: source.members.map((member) =>
        WorkspaceMemberResponseDto.from(member),
      ),
    });
  }
}

export class ProjectCountDto {
  @ApiProperty()
  projects!: number;
}

export class WorkspaceDetailsDto extends WorkspaceWithMembersDto {
  @ApiProperty({ type: ProjectCountDto })
  _count!: ProjectCountDto;

  static from(
    source: WorkspaceSource & {
      members: MemberSource[];
      _count: ProjectCountDto;
    },
  ): WorkspaceDetailsDto {
    return Object.assign(new WorkspaceDetailsDto(), {
      ...WorkspaceWithMembersDto.from(source),
      _count: { projects: source._count.projects },
    });
  }
}

export class WorkspaceCountDto extends ProjectCountDto {
  @ApiProperty()
  members!: number;
}

export class WorkspaceListItemDto extends WorkspaceResponseDto {
  @ApiProperty({ type: WorkspaceCountDto })
  _count!: WorkspaceCountDto;

  @ApiProperty({ enum: WorkspaceRole, nullable: true })
  myRole!: WorkspaceRole | null;

  static from(
    source: WorkspaceSource & {
      _count: WorkspaceCountDto;
      members: Array<{ role: WorkspaceRole }>;
    },
  ): WorkspaceListItemDto {
    return Object.assign(new WorkspaceListItemDto(), {
      ...pickWorkspace(source),
      _count: {
        members: source._count.members,
        projects: source._count.projects,
      },
      myRole: source.members[0]?.role ?? null,
    });
  }
}
