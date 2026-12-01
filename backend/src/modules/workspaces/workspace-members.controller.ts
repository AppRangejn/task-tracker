import {
  Body,
  Controller,
  Delete,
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
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { WorkspaceMemberResponseDto } from './dto/workspace-member-response.dto';
import { WorkspaceMembersService } from './workspace-members.service';
import { ApiUuidParams } from '../../common/decorators/api-uuid-params.decorator';

@ApiTags('Workspace members')
@ApiBearerAuth()
@ApiErrors(
  HttpStatus.BAD_REQUEST,
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.NOT_FOUND,
  HttpStatus.TOO_MANY_REQUESTS,
)
@UseGuards(JwtAuthGuard)
@Controller('workspaces/:id/members')
export class WorkspaceMembersController {
  constructor(private readonly membersService: WorkspaceMembersService) {}

  @Post()
  @ApiOperation({ summary: 'Запросити користувача у воркспейс за email' })
  @ApiUuidParams('id')
  @ApiCreatedResponse({ type: WorkspaceMemberResponseDto })
  @ApiErrors(HttpStatus.CONFLICT)
  invite(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: InviteMemberDto,
  ) {
    return this.membersService.invite(id, user.id, dto);
  }

  @Patch(':userId')
  @ApiOperation({ summary: 'Змінити роль учасника (тільки OWNER)' })
  @ApiUuidParams('id', 'userId')
  @ApiOkResponse({ type: WorkspaceMemberResponseDto })
  updateRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.membersService.updateRole(id, user.id, targetUserId, dto);
  }

  @Delete(':userId')
  @ApiOperation({
    summary: 'Видалити учасника або вийти з воркспейсу',
    description:
      'OWNER видаляє будь-кого, крім себе; ADMIN — лише MEMBER; будь-хто, крім OWNER, може вийти сам. Видалений користувач одразу втрачає realtime-підписки.',
  })
  @ApiUuidParams('id', 'userId')
  @ApiOkResponse({ type: MessageResponseDto })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.membersService.remove(id, user.id, targetUserId);
  }
}
