import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'refreshToken з відповіді login / register / refresh',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
