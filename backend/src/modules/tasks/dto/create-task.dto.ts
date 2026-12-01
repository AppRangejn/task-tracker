import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Trim } from '../../../common/transformers/trim.transformer';
import { IsOptionalNotNull } from '../../../common/validators/is-optional-not-null.decorator';
import { TaskPriority, TaskStatus } from '../../../generated/prisma/client';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class CreateTaskDto {
  @ApiProperty({ example: 'Implement WebSocket gateway for Kanban board' })
  @Trim()
  @IsString()
  @MinLength(VALIDATION_LIMITS.taskTitleMin)
  @MaxLength(VALIDATION_LIMITS.taskTitleMax)
  title!: string;

  @ApiPropertyOptional({
    example: 'Emit task.updated event on status change',
    nullable: true,
  })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(VALIDATION_LIMITS.taskDescriptionMax)
  description?: string | null;

  @ApiPropertyOptional({ enum: TaskStatus, default: TaskStatus.TODO })
  @IsOptionalNotNull()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority, default: TaskPriority.MEDIUM })
  @IsOptionalNotNull()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({
    example: '2026-12-15T18:00:00.000Z',
    nullable: true,
  })
  @IsOptional()
  @IsDateString({ strict: true })
  deadline?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;
}
