import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './infrastructure/prisma/prisma.service';
import { RedisService } from './infrastructure/redis/redis.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async check() {
    try {
      const [databaseResult, redisResult] = await Promise.all([
        this.prisma.$queryRaw<Array<{ result: number }>>`SELECT 1 AS result`,
        this.redis.ping(),
      ]);

      if (databaseResult[0]?.result !== 1 || redisResult !== 'PONG') {
        throw new ServiceUnavailableException('A dependency is unavailable');
      }

      return {
        status: 'ok',
        database: 'up',
        redis: 'up',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException('A dependency is unavailable');
    }
  }
}
