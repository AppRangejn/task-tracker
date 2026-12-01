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
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { ProjectResponseDto } from './dto/project-response.dto';
import { ApiUuidParams } from '../../common/decorators/api-uuid-params.decorator';

@ApiTags('Projects')
@ApiBearerAuth()
@ApiErrors(
  HttpStatus.BAD_REQUEST,
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.TOO_MANY_REQUESTS,
)
@UseGuards(JwtAuthGuard)
@Controller()
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post('workspaces/:workspaceId/projects')
  @ApiOperation({ summary: 'Створити проєкт у воркспейсі (OWNER / ADMIN)' })
  @ApiUuidParams('workspaceId')
  @ApiCreatedResponse({ type: ProjectResponseDto })
  create(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateProjectDto,
  ) {
    return this.projectsService.create(workspaceId, user.id, dto);
  }

  @Get('workspaces/:workspaceId/projects')
  @ApiOperation({ summary: 'Отримати список проєктів воркспейсу' })
  @ApiUuidParams('workspaceId')
  @ApiOkResponse({ type: [ProjectResponseDto] })
  findAllByWorkspace(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.projectsService.findAllByWorkspace(workspaceId, user.id);
  }

  @Get('projects/:id')
  @ApiOperation({ summary: 'Отримати деталі проєкту за ID' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiErrors(HttpStatus.NOT_FOUND)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.projectsService.findOne(id, user.id);
  }

  @Patch('projects/:id')
  @ApiOperation({ summary: 'Оновити проєкт (OWNER / ADMIN)' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiErrors(HttpStatus.NOT_FOUND)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(id, user.id, dto);
  }

  @Delete('projects/:id')
  @ApiOperation({ summary: 'Видалити проєкт (тільки OWNER)' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiErrors(HttpStatus.NOT_FOUND)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.projectsService.remove(id, user.id);
  }
}
