import { BadRequestException } from '@nestjs/common';

export type CursorKey = [number | string, string];

export const encodeCursor = (key: CursorKey): string =>
  Buffer.from(JSON.stringify(key)).toString('base64url');

export function decodeCursor<T extends number | string>(
  cursor: string,
  keyType: T extends number ? 'number' : 'string',
): [T, string] {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    );
    if (
      Array.isArray(value) &&
      value.length === 2 &&
      typeof value[0] === keyType &&
      (keyType !== 'number' || Number.isFinite(value[0])) &&
      typeof value[1] === 'string' &&
      value[1].length > 0
    ) {
      return value as [T, string];
    }
  } catch {
    // invalid cursor
  }
  throw new BadRequestException('Invalid cursor');
}
