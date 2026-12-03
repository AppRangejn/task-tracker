import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { BCRYPT_ROUNDS } from '../../common/constants';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UsersService } from '../users/users.service';
import { AuthResponseDto, IssuedTokens } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  USER_LOGGED_OUT,
  UserLoggedOutEvent,
} from './events/user-logged-out.event';
import { TokenService } from './token.service';

export interface AuthSession {
  body: AuthResponseDto;
  refreshToken: string;
  refreshExpiresAt: Date;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly dummyPasswordHash = bcrypt.hashSync(
    randomUUID(),
    BCRYPT_ROUNDS,
  );

  constructor(
    private readonly usersService: UsersService,
    private readonly tokenService: TokenService,
    private readonly events: EventEmitter2,
  ) {}

  async register(dto: RegisterDto): Promise<AuthSession> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
    });

    this.logger.log(`User registered: ${user.id}`);
    return this.authenticate(user);
  }

  async login(dto: LoginDto): Promise<AuthSession> {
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
    return this.authenticate(user);
  }

  async refresh(refreshToken: string | undefined): Promise<AuthSession> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }
    const payload = await this.tokenService.verifyRefresh(refreshToken);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const result = await this.tokenService.consume(payload);
    if (result !== 'ok') {
      this.logger.warn(
        result === 'reused'
          ? `Refresh token reuse detected, session revoked: user ${payload.sub}`
          : `Revoked refresh token presented: user ${payload.sub}`,
      );
      throw new UnauthorizedException('Refresh token revoked or already used');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return this.authenticate(user, payload.fid);
  }

  async logout(refreshToken: string | undefined): Promise<MessageResponseDto> {
    const payload =
      refreshToken && (await this.tokenService.verifyRefresh(refreshToken));
    if (payload) {
      await this.tokenService.revoke(payload);
      this.events.emit(USER_LOGGED_OUT, new UserLoggedOutEvent(payload.sub));
      this.logger.log(`User logged out: ${payload.sub}`);
    }
    return MessageResponseDto.of('Logged out successfully');
  }

  private async authenticate(
    user: UserResponseDto,
    familyId?: string,
  ): Promise<AuthSession> {
    const tokens: IssuedTokens = await this.tokenService.issue(user, familyId);
    return {
      body: AuthResponseDto.from(user, tokens.accessToken),
      refreshToken: tokens.refreshToken,
      refreshExpiresAt: tokens.refreshExpiresAt,
    };
  }
}
