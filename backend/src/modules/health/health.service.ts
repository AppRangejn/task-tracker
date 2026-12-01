import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DEPENDENCY_REDIS_PING_REPLY } from '../../common/constants';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { HealthResponseDto } from './dto/health-response.dto';
import { HealthRepository } from './health.repository';

@Injectable()
export class HealthService {
  constructor(
    private readonly healthRepository: HealthRepository,
    private readonly redis: RedisService,
  ) {}

  async check(): Promise<HealthResponseDto> {
    const [database, redis] = await Promise.all([
      this.healthRepository.pingDatabase().then(
        () => true,
        () => false,
      ),
      this.redis.ping().then(
        (reply) => reply === DEPENDENCY_REDIS_PING_REPLY,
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
