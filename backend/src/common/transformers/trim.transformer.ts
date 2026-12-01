import { Transform } from 'class-transformer';

/**
 * Trims string input before validation, so `@MinLength` / `@IsNotEmpty`
 * reject whitespace-only values instead of storing empty strings.
 */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

/** Trims and lower-cases e-mail addresses. */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
