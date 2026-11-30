import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateWorkspaceDto {
  @ApiProperty({ example: 'Insiders Engineering' })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;
}
