import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class TokenPairDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty()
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
