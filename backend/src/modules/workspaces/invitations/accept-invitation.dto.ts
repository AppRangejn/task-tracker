import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';

export class AcceptInvitationDto {
  @ApiProperty({ description: 'Токен із посилання в листі' })
  @IsString()
  @MaxLength(128)
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'token must be base64url' })
  token!: string;
}
