import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { resolveHttpError } from '../filters/http-exception.filter';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const { method, originalUrl } = request;
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log(
            `${method} ${originalUrl} ${response.statusCode} - ${Date.now() - startedAt}ms`,
          );
        },
        error: (error: unknown) => {
          const { status } = resolveHttpError(error);
          this.logger.warn(
            `${method} ${originalUrl} ${status} - ${Date.now() - startedAt}ms`,
          );
        },
      }),
    );
  }
}
