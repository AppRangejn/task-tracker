import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { NormalizeEmail } from '../../../common/transformers/trim.transformer';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class LoginDto {
  @ApiProperty({
    example: 'demo@tasktracker.dev',
    format: 'email',
    maxLength: VALIDATION_LIMITS.emailMax,
  })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(VALIDATION_LIMITS.emailMax)
  email!: string;

  @ApiProperty({
    example: 'DemoPass123!',
    minLength: VALIDATION_LIMITS.passwordMin,
    maxLength: VALIDATION_LIMITS.passwordMax,
  })
  @IsString()
  @MinLength(VALIDATION_LIMITS.passwordMin)
  @MaxLength(VALIDATION_LIMITS.passwordMax)
  password!: string;
}
