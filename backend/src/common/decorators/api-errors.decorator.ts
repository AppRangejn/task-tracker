import { applyDecorators, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto';

const DESCRIPTIONS: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Некоректні дані',
  [HttpStatus.UNAUTHORIZED]: 'Немає або недійсний токен',
  [HttpStatus.FORBIDDEN]: 'Недостатньо прав',
  [HttpStatus.NOT_FOUND]: 'Не знайдено',
  [HttpStatus.CONFLICT]: 'Дублікат',
  [HttpStatus.GONE]: 'Термін дії минув',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Перевищено ліміт запитів',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'Залежність недоступна',
};

export const ApiErrors = (...statuses: HttpStatus[]) =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: DESCRIPTIONS[status],
        type: ErrorResponseDto,
      }),
    ),
  );
