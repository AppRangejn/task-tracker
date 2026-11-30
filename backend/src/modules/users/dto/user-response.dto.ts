import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ example: 'c1b2a3d4-e5f6-7890-abcd-ef1234567890' })
  id!: string;

  @ApiProperty({ example: 'kiril@example.com' })
  email!: string;

  @ApiProperty({ example: 'Kiril' })
  name!: string;

  @ApiProperty()
  createdAt!: Date;

  static fromEntity(user: {
    id: string;
    email: string;
    name: string;
    createdAt: Date;
  }): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.email = user.email;
    dto.name = user.name;
    dto.createdAt = user.createdAt;
    return dto;
  }
}
