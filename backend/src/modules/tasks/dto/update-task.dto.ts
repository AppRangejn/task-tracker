import { ApiPropertyOptional } from '@nestjs/swagger';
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

/**
 * Partial update. `description`, `deadline` and `assigneeId` accept `null`
 * to clear the value; `title`, `status` and `priority` reject `null`.
 */
export class UpdateTaskDto {
  @ApiPropertyOptional({ example: 'Implement WebSocket gateway' })
  @Trim()
  @IsOptionalNotNull()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title?: string;

  @ApiPropertyOptional({ nullable: true })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({ enum: TaskStatus })
  @IsOptionalNotNull()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority })
  @IsOptionalNotNull()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({ example: '2026-12-15T18:00:00.000Z', nullable: true })
  @IsOptional()
  @IsDateString()
  deadline?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;
}
