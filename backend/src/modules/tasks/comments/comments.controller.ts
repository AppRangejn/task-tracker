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
import { ApiErrors } from '../../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { MessageResponseDto } from '../../../common/dto/message-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { UserResponseDto } from '../../users/dto/user-response.dto';
import { CommentResponseDto } from '../dto/comment-response.dto';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { CommentsService } from './comments.service';
import { ApiUuidParams } from '../../../common/decorators/api-uuid-params.decorator';

@ApiTags('Comments')
@ApiBearerAuth()
@ApiErrors(
  HttpStatus.BAD_REQUEST,
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.NOT_FOUND,
  HttpStatus.TOO_MANY_REQUESTS,
)
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post(':id/comments')
  @ApiOperation({ summary: 'Додати коментар до задачі' })
  @ApiUuidParams('id')
  @ApiCreatedResponse({ type: CommentResponseDto })
  create(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.create(id, user.id, dto);
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'Отримати коментарі до задачі' })
  @ApiUuidParams('id')
  @ApiOkResponse({ type: [CommentResponseDto] })
  findAll(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.commentsService.findAll(id, user.id);
  }

  @Patch(':taskId/comments/:commentId')
  @ApiOperation({ summary: 'Оновити власний коментар до задачі' })
  @ApiUuidParams('taskId', 'commentId')
  @ApiOkResponse({ type: CommentResponseDto })
  update(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser() user: UserResponseDto,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.update(taskId, commentId, user.id, dto);
  }

  @Delete(':taskId/comments/:commentId')
  @ApiOperation({ summary: 'Видалити власний коментар до задачі' })
  @ApiUuidParams('taskId', 'commentId')
  @ApiOkResponse({ type: MessageResponseDto })
  remove(
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser() user: UserResponseDto,
  ) {
    return this.commentsService.remove(taskId, commentId, user.id);
  }
}
