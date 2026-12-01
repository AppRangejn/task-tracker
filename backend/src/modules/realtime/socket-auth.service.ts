import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { JWT_ALGORITHM, WS_ERRORS } from '../../common/constants';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

export interface AuthenticatedSocket extends Socket {
  data: {
    user?: JwtPayload;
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
  ) {}

  middleware = (
    socket: AuthenticatedSocket,
    next: (error?: Error) => void,
  ): void => {
    this.authenticate(socket).then(
      (user) => {
        socket.data.user = user;
        next();
      },
      () => {
        this.logger.warn(`Unauthorized socket rejected: ${socket.id}`);
        next(new Error(WS_ERRORS.unauthorized));
      },
    );
  };

  private async authenticate(socket: Socket): Promise<JwtPayload> {
    const token = this.extractToken(socket);
    if (!token) throw new Error(WS_ERRORS.unauthorized);

    const { sub, email } = await this.jwtService.verifyAsync<JwtPayload>(
      token,
      {
        secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        algorithms: [JWT_ALGORITHM],
      },
    );
    return { sub, email };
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
