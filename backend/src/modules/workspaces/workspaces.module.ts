import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { InvitationsController } from './invitations/invitations.controller';
import { InvitationsRepository } from './invitations/invitations.repository';
import { InvitationsService } from './invitations/invitations.service';
import { WorkspaceAccessService } from './workspace-access.service';
import { WorkspaceMembersController } from './workspace-members.controller';
import { WorkspaceMembersRepository } from './workspace-members.repository';
import { WorkspaceMembersService } from './workspace-members.service';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesRepository } from './workspaces.repository';
import { WorkspacesService } from './workspaces.service';

@Module({
  imports: [UsersModule],
  controllers: [
    WorkspacesController,
    WorkspaceMembersController,
    InvitationsController,
  ],
  providers: [
    WorkspacesRepository,
    WorkspacesService,
    WorkspaceMembersRepository,
    WorkspaceMembersService,
    WorkspaceAccessService,
    InvitationsRepository,
    InvitationsService,
  ],
  exports: [WorkspaceAccessService],
})
export class WorkspacesModule {}
