import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import {
  USER_LOGGED_OUT,
  UserLoggedOutEvent,
} from './events/user-logged-out.event';
import { TokenService } from './token.service';

const config: Record<string, string> = {
  'jwt.accessSecret': 'a'.repeat(32),
  'jwt.refreshSecret': 'r'.repeat(32),
  'jwt.accessExpiresIn': '15m',
  'jwt.refreshExpiresIn': '7d',
};

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;
  let usersService: jest.Mocked<
    Pick<
      UsersService,
      | 'findByEmail'
      | 'findAuthCredentialsByEmail'
      | 'findById'
      | 'findByIdOrThrow'
      | 'create'
    >
  >;
  let redis: Map<string, string>;
  let events: { emit: jest.Mock };

  const user = UserResponseDto.fromEntity({
    id: 'user-id',
    email: 'jane@example.com',
    name: 'Jane',
    createdAt: new Date(),
  });

  beforeEach(() => {
    redis = new Map();
    const redisService = {
      set: jest.fn((key: string, value: string) => {
        redis.set(key, value);
        return Promise.resolve();
      }),
      getAndDelete: jest.fn((key: string) => {
        const value = redis.get(key) ?? null;
        redis.delete(key);
        return Promise.resolve(value);
      }),
      del: jest.fn((key: string) => {
        redis.delete(key);
        return Promise.resolve();
      }),
    };
    usersService = {
      findByEmail: jest.fn().mockResolvedValue(null),
      findAuthCredentialsByEmail: jest.fn(),
      findById: jest.fn().mockResolvedValue(user),
      findByIdOrThrow: jest.fn().mockResolvedValue(user),
      create: jest.fn().mockResolvedValue(user),
    };
    jwtService = new JwtService({});

    const tokenService = new TokenService(
      jwtService,
      { getOrThrow: (key: string) => config[key] } as unknown as ConfigService,
      redisService as unknown as RedisService,
    );
    events = { emit: jest.fn() };
    service = new AuthService(
      usersService as unknown as UsersService,
      tokenService,
      events as unknown as EventEmitter2,
    );
  });

  it('registers a user, hashes the password and stores the refresh token', async () => {
    const result = await service.register({
      email: 'jane@example.com',
      password: 'StrongPass123!',
      name: 'Jane',
    });

    const { passwordHash } = usersService.create.mock.calls[0][0];
    expect(passwordHash).not.toBe('StrongPass123!');
    await expect(bcrypt.compare('StrongPass123!', passwordHash)).resolves.toBe(
      true,
    );
    expect(result.user).toBe(user);
    expect(redis.size).toBe(1);
  });

  it('rejects registration with an existing e-mail', async () => {
    usersService.findByEmail.mockResolvedValue(user);

    await expect(
      service.register({
        email: 'jane@example.com',
        password: 'StrongPass123!',
        name: 'Jane',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it.each([
    ['unknown e-mail', null],
    [
      'wrong password',
      {
        id: 'user-id',
        email: 'jane@example.com',
        passwordHash: bcrypt.hashSync('Other123!', 4),
      },
    ],
  ])('rejects login with %s using the same error', async (_, credentials) => {
    usersService.findAuthCredentialsByEmail.mockResolvedValue(credentials);

    await expect(
      service.login({ email: 'jane@example.com', password: 'StrongPass123!' }),
    ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
  });

  const register = () =>
    service.register({
      email: 'jane@example.com',
      password: 'StrongPass123!',
      name: 'Jane',
    });

  it('rotates refresh tokens and rejects reuse of an old one', async () => {
    const { refreshToken } = await register();

    const rotated = await service.refresh(refreshToken);
    expect(rotated.refreshToken).not.toBe(refreshToken);
    await expect(service.refresh(rotated.refreshToken)).resolves.toBeDefined();
  });

  it('revokes the whole token family when an old token is reused', async () => {
    const { refreshToken } = await register();
    const rotated = await service.refresh(refreshToken);

    await expect(service.refresh(refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    // The legitimate newer token of the same login is revoked too.
    await expect(service.refresh(rotated.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('keeps other logins working when one family is revoked', async () => {
    const first = await register();
    const second = await register();
    const rotated = await service.refresh(first.refreshToken);
    await expect(service.refresh(first.refreshToken)).rejects.toThrow();

    await expect(service.refresh(rotated.refreshToken)).rejects.toThrow();
    await expect(service.refresh(second.refreshToken)).resolves.toBeDefined();
  });

  it('rejects a stored refresh token re-signed with the access secret', async () => {
    const { refreshToken } = await register();
    const { sub, email, jti, fid } = jwtService.decode<{
      sub: string;
      email: string;
      jti: string;
      fid: string;
    }>(refreshToken);
    const resign = (secret: string) =>
      jwtService.signAsync(
        { sub, email, jti, fid },
        { secret, algorithm: 'HS256', expiresIn: '7d' },
      );

    await expect(
      service.refresh(await resign(config['jwt.accessSecret'])),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    // Control: the same payload signed with the refresh secret is accepted,
    // so the rejection above is caused by the secret alone.
    await expect(
      service.refresh(await resign(config['jwt.refreshSecret'])),
    ).resolves.toBeDefined();
  });

  it('revokes the session and disconnects sockets on logout', async () => {
    const { refreshToken } = await register();

    await service.logout(refreshToken);

    await expect(service.refresh(refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(events.emit).toHaveBeenCalledWith(
      USER_LOGGED_OUT,
      new UserLoggedOutEvent('user-id'),
    );
  });

  it('revokes the session on logout with an already rotated token', async () => {
    const { refreshToken } = await register();
    const rotated = await service.refresh(refreshToken);

    await service.logout(refreshToken);

    await expect(service.refresh(rotated.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
