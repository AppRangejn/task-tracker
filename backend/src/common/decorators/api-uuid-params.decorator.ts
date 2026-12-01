import { applyDecorators } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';

export const ApiUuidParams = (...names: string[]) =>
  applyDecorators(
    ...names.map((name) => ApiParam({ name, format: 'uuid', type: String })),
  );
