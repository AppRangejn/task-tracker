import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenPayload } from './interfaces/jwt-payload.interface';

const BCRYPT_ROUNDS = 10;

export interface AuthResult {
  user: UserResponseDto;
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  /**
   * Hash compared against when the e-mail is unknown, so a failed login takes
   * the same time whether or not the account exists (no user enumeration).
   */
  private readonly dummyPasswordHash = bcrypt.hashSync(
    randomUUID(),
    BCRYPT_ROUNDS,
  );

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    // A concurrent registration with the same e-mail fails on the unique
    // index (P2002) and is mapped to 409 by the global exception filter.
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
    });

    this.logger.log(`User registered: ${user.id}`);
    return { user, ...(await this.generateTokens(user)) };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const credentials = await this.usersService.findAuthCredentialsByEmail(
      dto.email,
    );
    const isPasswordValid = await bcrypt.compare(
      dto.password,
      credentials?.passwordHash ?? this.dummyPasswordHash,
    );
    if (!credentials || !isPasswordValid) {
      this.logger.warn('Failed login attempt');
      throw new UnauthorizedException('Invalid email or password');
    }

    const user = await this.usersService.findByIdOrThrow(credentials.id);
    this.logger.log(`User logged in: ${user.id}`);
    return { user, ...(await this.generateTokens(user)) };
  }

  /**
   * Rotates the refresh token: the presented token is atomically removed from
   * Redis (GETDEL), so each refresh token can be used only once.
   */
  async refresh(refreshToken: string): Promise<AuthResult> {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const stored = await this.redisService.getAndDelete(
      this.getRefreshKey(payload.sub, payload.jti),
    );
    if (!stored) {
      throw new UnauthorizedException('Refresh token revoked or already used');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return { user, ...(await this.generateTokens(user)) };
  }

  async logout(refreshToken: string) {
    const payload = await this.verifyRefreshToken(refreshToken);
    if (payload) {
      await this.redisService.del(this.getRefreshKey(payload.sub, payload.jti));
    }
    return { message: 'Logged out successfully' };
  }

  private async verifyRefreshToken(
    token: string,
  ): Promise<RefreshTokenPayload | null> {
    try {
      return await this.jwtService.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
      });
    } catch {
      return null;
    }
  }

  private async generateTokens(user: { id: string; email: string }) {
    const jti = randomUUID();
    const payload = { sub: user.id, email: user.email };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        expiresIn: this.configService.getOrThrow<JwtSignOptions['expiresIn']>(
          'jwt.accessExpiresIn',
        ),
      }),
      this.jwtService.signAsync(
        { ...payload, jti },
        {
          secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
          expiresIn: this.configService.getOrThrow<JwtSignOptions['expiresIn']>(
            'jwt.refreshExpiresIn',
          ),
        },
      ),
    ]);

    // The token was just signed by us, so decoding (without verifying) is safe.
    const { exp } = this.jwtService.decode<RefreshTokenPayload>(refreshToken);
    await this.redisService.set(
      this.getRefreshKey(user.id, jti),
      '1',
      Math.max(1, exp - Math.floor(Date.now() / 1000)),
    );

    return { accessToken, refreshToken };
  }

  private getRefreshKey(userId: string, jti: string): string {
    return `refresh_token:${userId}:${jti}`;
  }
}
