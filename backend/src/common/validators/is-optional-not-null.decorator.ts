import { ValidateIf } from 'class-validator';

/**
 * Like `@IsOptional()`, but only skips validation when the property is
 * omitted. An explicit `null` is still validated (and rejected), which is
 * what we want for non-nullable columns in PATCH payloads.
 */
export const IsOptionalNotNull = () =>
  ValidateIf((_object, value) => value !== undefined);
