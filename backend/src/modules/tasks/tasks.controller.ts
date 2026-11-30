import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('projects/:projectId/tasks')
  @ApiOperation({ summary: 'Створити задачу в проєкті' })
  create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.create(projectId, user.id, dto);
  }

  @Get('projects/:projectId/tasks')
  @ApiOperation({
    summary: 'Отримати список задач проєкту з фільтрацією та пагінацією',
  })
  findAllByProject(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser() user: UserResponseDto,
    @Query() filter: TaskFilterDto,
  ) {
    return this.tasksService.findAllByProject(projectId, user.id, filter);
  }

  @Get('tasks/:id')
  @ApiOperation({ summary: 'Отримати деталі задачі та історію її змін' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.tasksService.findOne(id, user.id);
  }

  @Patch('tasks/:id')
  @ApiOperation({
    summary: 'Оновити задачу (статус, пріоритет, виконавець тощо)',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, user.id, dto);
  }

  @Delete('tasks/:id')
  @ApiOperation({ summary: 'Видалити задачу (тільки OWNER / ADMIN)' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.tasksService.remove(id, user.id);
  }

  @Post('tasks/:id/comments')
  @ApiOperation({ summary: 'Додати коментар до задачі' })
  addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateCommentDto,
  ) {
    return this.tasksService.addComment(id, user.id, dto);
  }

  @Get('tasks/:id/comments')
  @ApiOperation({ summary: 'Отримати коментарі до задачі' })
  getComments(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.tasksService.getComments(id, user.id);
  }

  @Patch('tasks/:taskId/comments/:commentId')
  @ApiOperation({ summary: 'Оновити власний коментар до задачі' })
  updateComment(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateCommentDto,
  ) {
    return this.tasksService.updateComment(taskId, commentId, user.id, dto);
  }

  @Delete('tasks/:taskId/comments/:commentId')
  @ApiOperation({ summary: 'Видалити власний коментар до задачі' })
  removeComment(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.tasksService.removeComment(taskId, commentId, user.id);
  }
}
