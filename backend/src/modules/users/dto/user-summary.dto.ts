import { ApiProperty } from '@nestjs/swagger';

export class UserSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'jane@example.com' })
  email!: string;

  @ApiProperty({ example: 'Jane' })
  name!: string;

  static from(user: UserSummaryDto): UserSummaryDto {
    return Object.assign(new UserSummaryDto(), {
      id: user.id,
      email: user.email,
      name: user.name,
    });
  }
}
