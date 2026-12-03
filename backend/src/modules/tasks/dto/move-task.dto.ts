import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID, ValidateIf } from 'class-validator';
import { TaskStatus } from '../../../generated/prisma/client';

/** Where to put a card: its column and the card directly above it. */
export class MoveTaskDto {
  @ApiProperty({ enum: TaskStatus, description: 'Колонка призначення' })
  @IsEnum(TaskStatus)
  status!: TaskStatus;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'Задача в цій колонці, під якою стане картка; null — на самий верх',
  })
  @ValidateIf((_dto, value) => value !== null)
  @IsUUID()
  afterTaskId!: string | null;
}
