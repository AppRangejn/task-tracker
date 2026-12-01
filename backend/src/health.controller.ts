import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from './infrastructure/prisma/prisma.service';
import { RedisService } from './infrastructure/redis/redis.service';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Стан сервісу та залежностей (PostgreSQL, Redis)' })
  async check() {
    const [database, redis] = await Promise.all([
      this.prisma.$queryRaw`SELECT 1`.then(
        () => true,
        () => false,
      ),
      this.redis.ping().then(
        (reply) => reply === 'PONG',
        () => false,
      ),
    ]);

    if (!database || !redis) {
      throw new ServiceUnavailableException(
        `Dependency unavailable: database ${database ? 'up' : 'down'}, redis ${redis ? 'up' : 'down'}`,
      );
    }

    return {
      status: 'ok',
      database: 'up',
      redis: 'up',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
