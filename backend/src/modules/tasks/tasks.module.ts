import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { CommentsController } from './comments/comments.controller';
import { CommentsRepository } from './comments/comments.repository';
import { CommentsService } from './comments/comments.service';
import { TaskAccessService } from './task-access.service';
import { TasksController } from './tasks.controller';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

@Module({
  imports: [ProjectsModule, WorkspacesModule, RealtimeModule],
  controllers: [TasksController, CommentsController],
  providers: [
    TasksRepository,
    TasksService,
    TaskAccessService,
    CommentsRepository,
    CommentsService,
  ],
})
export class TasksModule {}
