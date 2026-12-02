import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { JWT_ALGORITHM, WS_ERRORS } from '../../common/constants';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UsersService } from '../users/users.service';

export interface AuthenticatedSocket extends Socket {
  data: {
    user?: JwtPayload;
    /** Expiry of the access token used for the handshake (epoch seconds). */
    expiresAt?: number;
    /** projectId → workspaceId of the project rooms joined. */
    projects?: Record<string, string>;
  };
}

@Injectable()
export class SocketAuthService {
  private readonly logger = new Logger(SocketAuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  middleware = (
    socket: AuthenticatedSocket,
    next: (error?: Error) => void,
  ): void => {
    this.authenticate(socket).then(
      ({ sub, email, exp }) => {
        socket.data.user = { sub, email };
        socket.data.expiresAt = exp;
        next();
      },
      () => {
        this.logger.warn(`Unauthorized socket rejected: ${socket.id}`);
        next(new Error(WS_ERRORS.unauthorized));
      },
    );
  };

  private async authenticate(
    socket: Socket,
  ): Promise<JwtPayload & { exp: number }> {
    const token = this.extractToken(socket);
    if (!token) throw new Error(WS_ERRORS.unauthorized);

    const { sub, email, exp } = await this.jwtService.verifyAsync<
      JwtPayload & { exp: number }
    >(token, {
      secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
      algorithms: [JWT_ALGORITHM],
    });
    if (!(await this.usersService.findById(sub))) {
      throw new Error(WS_ERRORS.unauthorized);
    }
    return { sub, email, exp };
  }

  private extractToken(socket: Socket): string | null {
    const authToken: unknown = socket.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken.replace(/^Bearer\s+/i, '');
    }

    const header = socket.handshake.headers?.authorization;
    return header?.startsWith('Bearer ') ? header.slice(7) : null;
  }
}
