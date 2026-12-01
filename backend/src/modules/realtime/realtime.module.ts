import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ProjectsModule } from '../projects/projects.module';
import { RealtimeEventsService } from './realtime-events.service';
import { RealtimeGateway } from './realtime.gateway';
import { SocketAuthService } from './socket-auth.service';
import { WorkspaceAccessListener } from './workspace-access.listener';

@Module({
  imports: [JwtModule.register({}), ProjectsModule],
  providers: [
    RealtimeGateway,
    RealtimeEventsService,
    SocketAuthService,
    WorkspaceAccessListener,
  ],
  exports: [RealtimeEventsService],
})
export class RealtimeModule {}
