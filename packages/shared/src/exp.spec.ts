import {
  calculateEarnedExp,
  calculateStatLevel,
  calculateUserLevel,
  getUnlockedClassKeys,
  requiredTotalExpForLevel,
} from './exp';
import {
  BASE_EXP_BY_DIFFICULTY,
  DIFFICULTIES,
  FREQUENCY_MULTIPLIER,
  HABIT_FREQUENCIES,
  StatType,
} from './constants';

describe('EXP rules', () => {
  it('calculates deterministic earned EXP with frequency and streak multipliers', () => {
    expect(
      calculateEarnedExp({
        difficulty: 'hard',
        frequency: 'weekly',
        streakCountBeforeCompletion: 7,
      }),
    ).toBe(66);
  });

  it.each([
    ['easy', 10],
    ['normal', 25],
    ['hard', 50],
  ] as const)('calculates %s difficulty EXP for a daily habit without streak', (difficulty, exp) => {
    expect(
      calculateEarnedExp({
        difficulty,
        frequency: 'daily',
        streakCountBeforeCompletion: 0,
      }),
    ).toBe(exp);
  });

  it('applies daily and stat daily caps', () => {
    expect(
      calculateEarnedExp({
        difficulty: 'epic',
        frequency: 'weekly',
        streakCountBeforeCompletion: 30,
        expAlreadyEarnedToday: 490,
        statExpAlreadyEarnedToday: 290,
      }),
    ).toBe(10);
  });

  it.each([
    [{ expAlreadyEarnedToday: 500, statExpAlreadyEarnedToday: 0 }, 0],
    [{ expAlreadyEarnedToday: 499, statExpAlreadyEarnedToday: 0 }, 1],
    [{ expAlreadyEarnedToday: 0, statExpAlreadyEarnedToday: 300 }, 0],
    [{ expAlreadyEarnedToday: 0, statExpAlreadyEarnedToday: 299 }, 1],
    [{ expAlreadyEarnedToday: 520, statExpAlreadyEarnedToday: 350 }, 0],
  ])('clamps earned EXP at daily/stat cap boundaries %#', (caps, expected) => {
    expect(
      calculateEarnedExp({
        difficulty: 'epic',
        frequency: 'daily',
        streakCountBeforeCompletion: 0,
        ...caps,
      }),
    ).toBe(expected);
  });

  it('calculates total and stat levels from stored EXP', () => {
    expect(requiredTotalExpForLevel(4)).toBe(900);
    expect(calculateUserLevel(900)).toBe(4);
    expect(calculateStatLevel(1280)).toBe(5);
  });

  it('returns unlocked class keys from stat levels', () => {
    expect(
      getUnlockedClassKeys({
        INT: 5,
        STR: 3,
        VIT: 4,
        WIS: 1,
        CHA: 1,
        CRE: 1,
        DEX: 5,
      }),
    ).toEqual(['scholar', 'ranger', 'alchemist', 'architect']);
  });

  it('covers the difficulty, frequency, and streak multiplier matrix', () => {
    const streakCases = [
      { streakCountBeforeCompletion: 0, multiplier: 1 },
      { streakCountBeforeCompletion: 3, multiplier: 1.05 },
      { streakCountBeforeCompletion: 7, multiplier: 1.1 },
      { streakCountBeforeCompletion: 14, multiplier: 1.15 },
      { streakCountBeforeCompletion: 30, multiplier: 1.2 },
    ];

    for (const difficulty of DIFFICULTIES) {
      for (const frequency of HABIT_FREQUENCIES) {
        for (const streakCase of streakCases) {
          const expected = Math.floor(
            BASE_EXP_BY_DIFFICULTY[difficulty] *
              FREQUENCY_MULTIPLIER[frequency] *
              streakCase.multiplier,
          );

          expect(
            calculateEarnedExp({
              difficulty,
              frequency,
              streakCountBeforeCompletion: streakCase.streakCountBeforeCompletion,
            }),
          ).toBe(expected);
        }
      }
    }
  });

  it.each([
    [0, 1],
    [99, 1],
    [100, 2],
    [399, 2],
    [400, 3],
    [899, 3],
    [900, 4],
    [8099, 9],
    [8100, 10],
  ])('calculates user level at threshold boundary %i', (totalExp, expectedLevel) => {
    expect(calculateUserLevel(totalExp)).toBe(expectedLevel);
  });

  it.each([
    ['scholar', { INT: 4 }, { INT: 5 }],
    ['warrior', { STR: 4 }, { STR: 5 }],
    ['sage', { WIS: 4 }, { WIS: 5 }],
    ['bard', { CHA: 3, CRE: 3 }, { CHA: 4, CRE: 3 }],
    ['ranger', { STR: 3, DEX: 3 }, { STR: 3, DEX: 4 }],
    ['alchemist', { INT: 3, VIT: 3 }, { INT: 3, VIT: 4 }],
    ['architect', { INT: 3, DEX: 4 }, { INT: 3, DEX: 5 }],
  ])('unlocks %s only after stat threshold is met', (classKey, before, after) => {
    const base = makeStatLevels();
    expect(getUnlockedClassKeys({ ...base, ...before })).not.toContain(classKey);
    expect(getUnlockedClassKeys({ ...base, ...after })).toContain(classKey);
  });
});

function makeStatLevels(overrides: Partial<Record<StatType, number>> = {}) {
  return {
    INT: 1,
    STR: 1,
    VIT: 1,
    WIS: 1,
    CHA: 1,
    CRE: 1,
    DEX: 1,
    ...overrides,
  };
}
