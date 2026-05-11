import {
  ensureCompletionIsNotDuplicate,
  getPreviousScheduledDate,
  isHabitScheduledForDate,
} from './completion';

describe('habit completion rules', () => {
  it('accepts daily habits on every active date', () => {
    expect(
      isHabitScheduledForDate({
        frequency: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        startDate: '2026-05-01',
        scheduledDate: '2026-05-11',
      }),
    ).toBe(true);
  });

  it('checks weekly habit weekdays', () => {
    expect(
      isHabitScheduledForDate({
        frequency: 'weekly',
        weekdays: [1],
        startDate: '2026-05-01',
        scheduledDate: '2026-05-11',
      }),
    ).toBe(true);
  });

  it('rejects duplicate completions before EXP can be granted again', () => {
    expect(() => ensureCompletionIsNotDuplicate('habit-log-id')).toThrow(
      '이미 오늘 완료했습니다.',
    );
  });

  it('finds the previous daily scheduled occurrence', () => {
    expect(
      getPreviousScheduledDate({
        frequency: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        startDate: '2026-05-01',
        scheduledDate: '2026-05-11',
      }),
    ).toBe('2026-05-10');
  });

  it('finds the previous weekly scheduled occurrence instead of the previous day', () => {
    expect(
      getPreviousScheduledDate({
        frequency: 'weekly',
        weekdays: [1],
        startDate: '2026-04-01',
        scheduledDate: '2026-05-11',
      }),
    ).toBe('2026-05-04');
  });
});
