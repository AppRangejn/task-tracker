import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import {
  JWT_ALGORITHM,
  MIN_REDIS_TTL_SECONDS,
  REFRESH_TOKEN_KEY_PREFIX,
} from '../../common/constants';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { IssuedTokens } from './dto/auth-response.dto';
import { RefreshTokenPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}


  async issue(
    user: { id: string; email: string },
    familyId: string = randomUUID(),
  ): Promise<IssuedTokens> {
    const jti = randomUUID();
    const payload = { sub: user.id, email: user.email };

    const [accessToken, refreshToken] = await Promise.all([
      this.sign(payload, 'access'),
      this.sign({ ...payload, jti, fid: familyId }, 'refresh'),
    ]);

    const { exp } = this.jwtService.decode<RefreshTokenPayload>(refreshToken);
    await this.redisService.set(
      this.getKey(user.id, familyId),
      jti,
      Math.max(MIN_REDIS_TTL_SECONDS, exp - Math.floor(Date.now() / 1000)),
    );

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt: new Date(exp * 1000),
    };
  }

  async verifyRefresh(token: string): Promise<RefreshTokenPayload | null> {
    try {
      const payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        token,
        {
          secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
          algorithms: [JWT_ALGORITHM],
        },
      );
      return typeof payload.jti === 'string' && typeof payload.fid === 'string'
        ? payload
        : null;
    } catch {
      return null;
    }
  }


  async consume({
    sub,
    jti,
    fid,
  }: RefreshTokenPayload): Promise<'ok' | 'reused' | 'revoked'> {
    const current = await this.redisService.getAndDelete(this.getKey(sub, fid));
    if (current === null) return 'revoked';
    return current === jti ? 'ok' : 'reused';
  }

  async revoke({ sub, fid }: RefreshTokenPayload): Promise<void> {
    await this.redisService.del(this.getKey(sub, fid));
  }

  private sign(payload: object, kind: 'access' | 'refresh') {
    return this.jwtService.signAsync(payload, {
      algorithm: JWT_ALGORITHM,
      secret: this.configService.getOrThrow<string>(`jwt.${kind}Secret`),
      expiresIn: this.configService.getOrThrow<JwtSignOptions['expiresIn']>(
        `jwt.${kind}ExpiresIn`,
      ),
    });
  }

  private getKey(userId: string, familyId: string): string {
    return `${REFRESH_TOKEN_KEY_PREFIX}:${userId}:${familyId}`;
  }
}
