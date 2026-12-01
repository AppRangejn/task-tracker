import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { NormalizeEmail } from '../../../common/transformers/trim.transformer';

export class LoginDto {
  @ApiProperty({ example: 'demo@tasktracker.dev' })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'DemoPass123!' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
