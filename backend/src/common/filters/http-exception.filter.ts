import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

const PRISMA_ERROR_MAP: Record<
  string,
  { status: HttpStatus; message: string }
> = {
  P2002: { status: HttpStatus.CONFLICT, message: 'Resource already exists' },
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    message: 'Related resource does not exist',
  },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'Resource not found' },
};

const isExposedClientError = (
  error: unknown,
): error is Error & { status: number } =>
  error instanceof Error &&
  'expose' in error &&
  error.expose === true &&
  'status' in error &&
  typeof error.status === 'number' &&
  error.status >= 400 &&
  error.status < 500;

export function resolveHttpError(exception: unknown): {
  status: number;
  message: string | string[];
} {
  if (exception instanceof HttpException) {
    const exceptionResponse = exception.getResponse();
    let message: string | string[] = exception.message;
    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    ) {
      message = (exceptionResponse as { message: string | string[] }).message;
    }
    return { status: exception.getStatus(), message };
  }
  if (
    exception instanceof Prisma.PrismaClientKnownRequestError &&
    PRISMA_ERROR_MAP[exception.code]
  ) {
    return PRISMA_ERROR_MAP[exception.code];
  }
  if (isExposedClientError(exception)) {
    return { status: exception.status, message: exception.message };
  }
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: 'Internal server error',
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message } = resolveHttpError(exception);

    if (status >= 500) {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
      message,
    });
  }
}
