import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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
import { ApiErrors } from '../../../common/decorators/api-errors.decorator';
import { ApiUuidParams } from '../../../common/decorators/api-uuid-params.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { MessageResponseDto } from '../../../common/dto/message-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { UserResponseDto } from '../../users/dto/user-response.dto';
import { InviteMemberDto } from '../dto/invite-member.dto';
import { AcceptInvitationDto } from './accept-invitation.dto';
import {
  AcceptedInvitationDto,
  InvitationResponseDto,
  MyInvitationResponseDto,
} from './invitation-response.dto';
import { InvitationsService } from './invitations.service';

@ApiTags('Invitations')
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
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post('workspaces/:id/invitations')
  @ApiOperation({
    summary: 'Запросити у workspace за email (OWNER / ADMIN)',
    description:
      'Працює і для ще не зареєстрованих: лист з одноразовим посиланням іде через чергу в Redis. Повторне запрошення оновлює посилання.',
  })
  @ApiUuidParams('id')
  @ApiCreatedResponse({ type: InvitationResponseDto })
  @ApiErrors(HttpStatus.CONFLICT)
  invite(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: InviteMemberDto,
  ) {
    return this.invitationsService.invite(id, user.id, dto);
  }

  @Get('workspaces/:id/invitations')
  @ApiOperation({ summary: 'Активні запрошення workspace (OWNER / ADMIN)' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: [InvitationResponseDto] })
  findForWorkspace(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.invitationsService.findForWorkspace(id, user.id);
  }

  @Delete('workspaces/:id/invitations/:invitationId')
  @ApiOperation({ summary: 'Скасувати запрошення (OWNER / ADMIN)' })
  @ApiUuidParams('id', 'invitationId')
  @ApiOkResponse({ type: MessageResponseDto })
  revoke(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.invitationsService.revoke(id, invitationId, user.id);
  }

  @Get('invitations')
  @ApiOperation({ summary: 'Мої запрошення (на email мого акаунта)' })
  @ApiOkResponse({ type: [MyInvitationResponseDto] })
  findMine(@CurrentUser() user: UserResponseDto) {
    return this.invitationsService.findMine(user.id);
  }

  @Post('invitations/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Прийняти запрошення за токеном із листа' })
  @ApiOkResponse({ type: AcceptedInvitationDto })
  @ApiErrors(HttpStatus.GONE)
  acceptByToken(
    @CurrentUser() user: UserResponseDto,
    @Body() dto: AcceptInvitationDto,
  ) {
    return this.invitationsService.acceptByToken(dto.token, user.id);
  }

  @Post('invitations/:invitationId/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Прийняти своє запрошення в застосунку' })
  @ApiUuidParams('invitationId')
  @ApiOkResponse({ type: AcceptedInvitationDto })
  @ApiErrors(HttpStatus.GONE)
  acceptMine(
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.invitationsService.acceptMine(invitationId, user.id);
  }

  @Delete('invitations/:invitationId')
  @ApiOperation({ summary: 'Відхилити своє запрошення' })
  @ApiUuidParams('invitationId')
  @ApiOkResponse({ type: MessageResponseDto })
  decline(
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.invitationsService.decline(invitationId, user.id);
  }
}
