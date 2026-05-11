import { ConflictException } from '@nestjs/common';
import { assertNoExistingHabitLog } from './completion-policy';

describe('habit completion policy', () => {
  it('allows a first completion', () => {
    expect(() => assertNoExistingHabitLog(null)).not.toThrow();
  });

  it('rejects a duplicate completion before EXP side effects run', () => {
    expect(() => assertNoExistingHabitLog({ id: 'existing-log' })).toThrow(ConflictException);
  });
});
