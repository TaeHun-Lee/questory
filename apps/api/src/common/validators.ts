import { BadRequestException } from '@nestjs/common';

export function validateWeekdays(weekdays: number[] | undefined): number[] | undefined {
  if (weekdays === undefined) return undefined;
  const unique = [...new Set(weekdays)].sort((a, b) => a - b);
  if (unique.length === 0 || unique.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
    throw new BadRequestException('weekdays must contain integers from 0 to 6.');
  }
  return unique;
}
