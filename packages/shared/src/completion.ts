import { addDays, getUtcWeekday } from './date';

export function isHabitScheduledForDate(input: {
  frequency: 'daily' | 'weekly';
  weekdays: number[];
  startDate: string;
  endDate?: string | null;
  scheduledDate: string;
}): boolean {
  if (input.scheduledDate < input.startDate) return false;
  if (input.endDate && input.scheduledDate > input.endDate) return false;
  if (input.frequency === 'daily') return true;
  return input.weekdays.includes(getUtcWeekday(input.scheduledDate));
}

export function ensureCompletionIsNotDuplicate(existingLogId?: string | null): void {
  if (existingLogId) {
    throw new Error('이미 오늘 완료했습니다.');
  }
}

export function getPreviousScheduledDate(input: {
  frequency: 'daily' | 'weekly';
  weekdays: number[];
  startDate: string;
  scheduledDate: string;
}): string | null {
  let cursor = addDays(input.scheduledDate, -1);

  while (cursor >= input.startDate) {
    if (
      isHabitScheduledForDate({
        frequency: input.frequency,
        weekdays: input.weekdays,
        startDate: input.startDate,
        scheduledDate: cursor,
      })
    ) {
      return cursor;
    }
    cursor = addDays(cursor, -1);
  }

  return null;
}
