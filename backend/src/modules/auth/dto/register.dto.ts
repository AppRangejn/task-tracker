import { ApiProperty } from '@nestjs/swagger';
import {
  IsByteLength,
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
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
    description: `До ${VALIDATION_LIMITS.passwordMaxBytes} байтів у UTF-8 (кирилична літера — 2 байти)`,
  })
  @IsString()
  @MinLength(VALIDATION_LIMITS.passwordMin)
  @MaxLength(VALIDATION_LIMITS.passwordMax)
  // bcrypt silently truncates at 72 bytes, so a longer password would be
  // stored shortened; a Cyrillic password reaches that at 36 characters.
  @IsByteLength(0, VALIDATION_LIMITS.passwordMaxBytes, {
    message: `password must be at most ${VALIDATION_LIMITS.passwordMaxBytes} bytes long`,
  })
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
