import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ProjectsModule } from '../projects/projects.module';
import { UsersModule } from '../users/users.module';
import { RealtimeEventsService } from './realtime-events.service';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeListener } from './realtime.listener';
import { SocketAuthService } from './socket-auth.service';

@Module({
  imports: [JwtModule.register({}), ProjectsModule, UsersModule],
  providers: [
    RealtimeGateway,
    RealtimeEventsService,
    SocketAuthService,
    RealtimeListener,
  ],
  exports: [RealtimeEventsService],
})
export class RealtimeModule {}
