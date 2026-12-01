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
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import {
  WorkspaceDetailsDto,
  WorkspaceListItemDto,
  WorkspaceResponseDto,
  WorkspaceWithMembersDto,
} from './dto/workspace-response.dto';
import { WorkspacesService } from './workspaces.service';
import { ApiUuidParams } from '../../common/decorators/api-uuid-params.decorator';

@ApiTags('Workspaces')
@ApiBearerAuth()
@ApiErrors(HttpStatus.UNAUTHORIZED, HttpStatus.TOO_MANY_REQUESTS)
@UseGuards(JwtAuthGuard)
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @ApiOperation({ summary: 'Створити новий робочий простір (ви стаєте OWNER)' })
  @ApiCreatedResponse({ type: WorkspaceWithMembersDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  create(
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.workspacesService.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Отримати список усіх моїх робочих просторів' })
  @ApiOkResponse({ type: [WorkspaceListItemDto] })
  findAll(@CurrentUser() user: UserResponseDto) {
    return this.workspacesService.findMyWorkspaces(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Отримати деталі воркспейсу та список учасників' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: WorkspaceDetailsDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.workspacesService.findOne(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Оновити назву воркспейсу (OWNER / ADMIN)' })
  @ApiUuidParams('id')
  @ApiExtraModels(WorkspaceResponseDto, WorkspaceDetailsDto)
  @ApiOkResponse({
    description: 'З порожнім тілом повертає деталі воркспейсу',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(WorkspaceResponseDto) },
        { $ref: getSchemaPath(WorkspaceDetailsDto) },
      ],
    },
  })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: UpdateWorkspaceDto,
  ) {
    return this.workspacesService.update(id, user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Видалити воркспейс (тільки OWNER)' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.workspacesService.remove(id, user.id);
  }
}
