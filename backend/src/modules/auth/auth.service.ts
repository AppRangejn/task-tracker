import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

interface RefreshPayload {
  sub: string;
  email: string;
  jti: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
    });

    const tokens = await this.generateTokens(user.id, user.email);
    return { user, ...tokens };
  }

  async login(dto: LoginDto) {
    const credentials = await this.usersService.findAuthCredentialsByEmail(
      dto.email,
    );
    if (!credentials) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      credentials.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const user = await this.usersService.findByIdOrThrow(credentials.id);
    const tokens = await this.generateTokens(user.id, user.email);
    return { user, ...tokens };
  }

  async refresh(refreshToken: string) {
    let payload: RefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const redisKey = this.getRefreshKey(payload.sub, payload.jti);
    const stored = await this.redisService.getAndDelete(redisKey);
    if (!stored) {
      throw new UnauthorizedException('Refresh token revoked or already used');
    }

    const user = await this.usersService.findByIdOrThrow(payload.sub);
    const tokens = await this.generateTokens(user.id, user.email);
    return { user, ...tokens };
  }

  async logout(refreshToken: string) {
    let payload: RefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        },
      );
    } catch {
      return { message: 'Logged out successfully' };
    }

    await this.redisService.del(this.getRefreshKey(payload.sub, payload.jti));
    return { message: 'Logged out successfully' };
  }

  private async generateTokens(userId: string, email: string) {
    const jti = randomUUID();

    const refreshSecret =
      this.configService.getOrThrow<string>('jwt.refreshSecret');
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId, email },
        {
          secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
          expiresIn: this.configService.getOrThrow<JwtSignOptions['expiresIn']>(
            'jwt.accessExpiresIn',
          ),
        },
      ),
      this.jwtService.signAsync(
        { sub: userId, email, jti },
        {
          secret: refreshSecret,
          expiresIn: this.configService.getOrThrow<JwtSignOptions['expiresIn']>(
            'jwt.refreshExpiresIn',
          ),
        },
      ),
    ]);

    const refreshPayload = await this.jwtService.verifyAsync<
      RefreshPayload & { exp: number }
    >(refreshToken, { secret: refreshSecret });
    await this.redisService.set(
      this.getRefreshKey(userId, jti),
      '1',
      Math.max(1, refreshPayload.exp - Math.floor(Date.now() / 1000)),
    );

    return { accessToken, refreshToken };
  }

  private getRefreshKey(userId: string, jti: string): string {
    return `refresh_token:${userId}:${jti}`;
  }
}
