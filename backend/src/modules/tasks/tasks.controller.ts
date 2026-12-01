import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { TaskDetailsResponseDto } from './dto/task-details-response.dto';
import { TaskListResponseDto } from './dto/task-list-response.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { ApiUuidParams } from '../../common/decorators/api-uuid-params.decorator';

@ApiTags('Tasks')
@ApiBearerAuth()
@ApiErrors(
  HttpStatus.BAD_REQUEST,
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.NOT_FOUND,
  HttpStatus.TOO_MANY_REQUESTS,
)
@UseGuards(JwtAuthGuard)
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('projects/:projectId/tasks')
  @ApiOperation({ summary: 'Створити задачу в проєкті' })
  @ApiUuidParams('projectId')
  @ApiCreatedResponse({ type: TaskResponseDto })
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
  @ApiUuidParams('projectId')
  @ApiOkResponse({ type: TaskListResponseDto })
  findAllByProject(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser() user: UserResponseDto,
    @Query() filter: TaskFilterDto,
  ) {
    return this.tasksService.findAllByProject(projectId, user.id, filter);
  }

  @Get('tasks/:id')
  @ApiOperation({ summary: 'Отримати деталі задачі та історію її змін' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: TaskDetailsResponseDto })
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
  @ApiUuidParams('id')
  @ApiOkResponse({ type: TaskResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, user.id, dto);
  }

  @Delete('tasks/:id')
  @ApiOperation({ summary: 'Видалити задачу (тільки OWNER / ADMIN)' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: MessageResponseDto })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.tasksService.remove(id, user.id);
  }
}
