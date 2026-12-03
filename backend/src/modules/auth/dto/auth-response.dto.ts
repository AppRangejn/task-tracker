import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export class AuthResponseDto {
  @ApiProperty({
    description:
      'Короткоживучий JWT для заголовка Authorization: Bearer. Refresh-токен приходить у httpOnly-cookie.',
  })
  accessToken!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;

  static from(user: UserResponseDto, accessToken: string): AuthResponseDto {
    return Object.assign(new AuthResponseDto(), { user, accessToken });
  }
}
