import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const containsNullByte = (value: unknown): boolean => {
  if (typeof value === 'string') return value.includes('\u0000');
  if (typeof value !== 'object' || value === null) return false;
  return Object.values(value).some(containsNullByte);
};

@Injectable()
export class RejectNullBytesPipe implements PipeTransform {
  transform(value: unknown) {
    if (containsNullByte(value)) {
      throw new BadRequestException('Input must not contain null characters');
    }
    return value;
  }
}
