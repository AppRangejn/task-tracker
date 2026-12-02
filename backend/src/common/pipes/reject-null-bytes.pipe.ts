import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { MAX_INPUT_DEPTH } from '../constants';

class TooDeepError extends Error {}

const containsNullByte = (value: unknown, depth = 0): boolean => {
  if (typeof value === 'string') return value.includes('\u0000');
  if (typeof value !== 'object' || value === null) return false;

  if (depth >= MAX_INPUT_DEPTH) throw new TooDeepError();
  return Object.values(value).some((item) => containsNullByte(item, depth + 1));
};

@Injectable()
export class RejectNullBytesPipe implements PipeTransform {
  transform(value: unknown) {
    let hasNullByte: boolean;
    try {
      hasNullByte = containsNullByte(value);
    } catch (error) {
      if (error instanceof TooDeepError) {
        throw new BadRequestException('Input is nested too deeply');
      }
      throw error;
    }
    if (hasNullByte) {
      throw new BadRequestException('Input must not contain null characters');
    }
    return value;
  }
}
