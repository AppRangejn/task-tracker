import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersController } from './workspace-members.controller';
import { WorkspaceMembersRepository } from './workspace-members.repository';
import { WorkspaceMembersService } from './workspace-members.service';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesRepository } from './workspaces.repository';
import { WorkspacesService } from './workspaces.service';

@Module({
  imports: [UsersModule],
  controllers: [WorkspacesController, WorkspaceMembersController],
  providers: [
    WorkspacesRepository,
    WorkspacesService,
    WorkspaceMembersRepository,
    WorkspaceMembersService,
    WorkspaceAccessService,
  ],
  exports: [WorkspaceAccessService],
})
export class WorkspacesModule {}
