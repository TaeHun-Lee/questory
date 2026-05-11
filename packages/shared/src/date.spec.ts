import {
  addDays,
  assertDateString,
  assertValidTimezone,
  getCurrentDateStringForTimezone,
  getIsoWeekKey,
} from './date';

describe('date helpers', () => {
  it('validates YYYY-MM-DD strings', () => {
    expect(assertDateString('2026-05-11')).toBe('2026-05-11');
    expect(() => assertDateString('2026-02-30')).toThrow('Date is invalid.');
    expect(() => assertDateString('05/11/2026')).toThrow('Date must use YYYY-MM-DD format.');
  });

  it('validates IANA timezones before date formatting', () => {
    expect(assertValidTimezone('Asia/Seoul')).toBe('Asia/Seoul');
    expect(() => assertValidTimezone('Mars/Olympus')).toThrow(
      'Timezone must be a valid IANA timezone.',
    );
  });

  it('formats a fixed instant for a timezone', () => {
    const instant = new Date('2026-05-10T15:01:00.000Z');
    expect(getCurrentDateStringForTimezone('Asia/Seoul', instant)).toBe('2026-05-11');
    expect(getCurrentDateStringForTimezone('UTC', instant)).toBe('2026-05-10');
  });

  it('calculates ISO week keys and date offsets', () => {
    expect(getIsoWeekKey('2026-01-01')).toBe('2026-W01');
    expect(getIsoWeekKey('2026-01-05')).toBe('2026-W02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });
});
