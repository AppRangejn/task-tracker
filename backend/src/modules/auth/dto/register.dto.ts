import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import {
  NormalizeEmail,
  Trim,
} from '../../../common/transformers/trim.transformer';
import { VALIDATION_LIMITS } from '../../../common/constants';

export class RegisterDto {
  @ApiProperty({
    example: 'jane@example.com',
    format: 'email',
    maxLength: VALIDATION_LIMITS.emailMax,
  })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(VALIDATION_LIMITS.emailMax)
  email!: string;

  @ApiProperty({
    example: 'StrongPass123!',
    minLength: VALIDATION_LIMITS.passwordMin,
    maxLength: VALIDATION_LIMITS.passwordMax,
  })
  @IsString()
  @MinLength(VALIDATION_LIMITS.passwordMin)
  @MaxLength(VALIDATION_LIMITS.passwordMax)
  password!: string;

  @ApiProperty({
    example: 'Jane',
    minLength: VALIDATION_LIMITS.userNameMin,
    maxLength: VALIDATION_LIMITS.userNameMax,
  })
  @Trim()
  @IsString()
  @MinLength(VALIDATION_LIMITS.userNameMin)
  @MaxLength(VALIDATION_LIMITS.userNameMax)
  name!: string;
}
