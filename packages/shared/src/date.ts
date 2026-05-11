const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function assertDateString(value: string): string {
  if (!DATE_PATTERN.test(value)) {
    throw new Error('Date must use YYYY-MM-DD format.');
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || toDateString(parsed) !== value) {
    throw new Error('Date is invalid.');
  }
  return value;
}

export function toDateString(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function dateStringToDate(value: string): Date {
  assertDateString(value);
  return new Date(`${value}T00:00:00.000Z`);
}

export function getUtcWeekday(value: string): number {
  return dateStringToDate(value).getUTCDay();
}

export function addDays(value: string, days: number): string {
  const date = dateStringToDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateString(date);
}

export function getIsoWeekKey(value: string): string {
  const date = dateStringToDate(value);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getTodayDateString(): string {
  return toDateString(new Date());
}

export function getCurrentDateStringForTimezone(timezone: string, now = new Date()): string {
  assertValidTimezone(timezone);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function assertValidTimezone(timezone: string): string {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return timezone;
  } catch {
    throw new Error('Timezone must be a valid IANA timezone.');
  }
}
