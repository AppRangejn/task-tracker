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
import { IsParsableDate } from '../../../common/validators/is-parsable-date.decorator';
import { TaskPriority, TaskStatus } from '../../../generated/prisma/client';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class CreateTaskDto {
  @ApiProperty({
    example: 'Implement WebSocket gateway for Kanban board',
    minLength: VALIDATION_LIMITS.taskTitleMin,
    maxLength: VALIDATION_LIMITS.taskTitleMax,
  })
  @Trim()
  @IsString()
  @MinLength(VALIDATION_LIMITS.taskTitleMin)
  @MaxLength(VALIDATION_LIMITS.taskTitleMax)
  title!: string;

  @ApiPropertyOptional({
    type: String,
    example: 'Emit task.updated event on status change',
    nullable: true,
    maxLength: VALIDATION_LIMITS.taskDescriptionMax,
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
    type: String,
    format: 'date-time',
    example: '2026-12-15T18:00:00.000Z',
    nullable: true,
  })
  @IsOptional()
  @IsDateString({ strict: true })
  @IsParsableDate()
  deadline?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Має бути учасником workspace',
  })
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;
}
