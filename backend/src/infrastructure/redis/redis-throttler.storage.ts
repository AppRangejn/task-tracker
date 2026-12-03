import { ThrottlerStorage } from '@nestjs/throttler';
import type { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';
import { THROTTLE_KEY_PREFIX } from '../../common/constants';
import { RedisService } from './redis.service';


const INCREMENT_SCRIPT = `
local blockTtl = redis.call('PTTL', KEYS[2])
if blockTtl > 0 then
  local hits = tonumber(redis.call('GET', KEYS[1]) or '0') + 1
  return {hits, math.max(redis.call('PTTL', KEYS[1]), 0), 1, blockTtl}
end
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
if hits > tonumber(ARGV[2]) then
  redis.call('SET', KEYS[2], '1', 'PX', ARGV[3])
  return {hits, ttl, 1, tonumber(ARGV[3])}
end
return {hits, ttl, 0, 0}
`;

const toSeconds = (ms: number) => Math.max(0, Math.ceil(ms / 1000));

export class RedisThrottlerStorage implements ThrottlerStorage {
  constructor(private readonly redis: RedisService) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const base = `${THROTTLE_KEY_PREFIX}:${throttlerName}:${key}`;
    const [totalHits, expiresInMs, blocked, blockExpiresInMs] =
      await this.redis.evalNumbers(
        INCREMENT_SCRIPT,
        [`${base}:hits`, `${base}:blocked`],
        [ttl, limit, blockDuration || ttl],
      );
    return {
      totalHits,
      timeToExpire: toSeconds(expiresInMs),
      isBlocked: blocked === 1,
      timeToBlockExpire: toSeconds(blockExpiresInMs),
    };
  }
}
