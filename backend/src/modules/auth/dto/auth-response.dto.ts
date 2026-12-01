import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class TokenPairDto {
  @ApiProperty({
    description: 'Короткоживучий JWT для заголовка Authorization: Bearer',
  })
  accessToken!: string;

  @ApiProperty({
    description: 'Одноразовий токен для POST /auth/refresh та /auth/logout',
  })
  refreshToken!: string;
}

export class AuthResponseDto extends TokenPairDto {
  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;

  static from(user: UserResponseDto, tokens: TokenPairDto): AuthResponseDto {
    return Object.assign(new AuthResponseDto(), {
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  }
}
