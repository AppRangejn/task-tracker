import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { CSRF_HEADER } from '../constants';


@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (!request.get(CSRF_HEADER)) {
      throw new ForbiddenException(`Missing ${CSRF_HEADER} header`);
    }
    return true;
  }
}
