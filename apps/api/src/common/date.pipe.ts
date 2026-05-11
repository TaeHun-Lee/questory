import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { assertDateString } from '@questory/shared';

@Injectable()
export class DateStringPipe implements PipeTransform<string | undefined, string | undefined> {
  transform(value: string | undefined): string | undefined {
    if (value === undefined) return value;
    try {
      return assertDateString(value);
    } catch {
      throw new BadRequestException('Date must be a valid YYYY-MM-DD string.');
    }
  }
}
