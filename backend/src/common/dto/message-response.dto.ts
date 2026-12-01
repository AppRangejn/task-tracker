import { ApiProperty } from '@nestjs/swagger';

export class MessageResponseDto {
  @ApiProperty({ example: 'Deleted successfully' })
  message!: string;

  static of(message: string): MessageResponseDto {
    return Object.assign(new MessageResponseDto(), { message });
  }
}
