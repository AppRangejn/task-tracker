import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: 'ok';

  @ApiProperty({ example: 'up' })
  database!: 'up';

  @ApiProperty({ example: 'up' })
  redis!: 'up';

  @ApiProperty({ description: 'Секунди від старту процесу' })
  uptime!: number;

  @ApiProperty({ format: 'date-time' })
  timestamp!: string;
}
