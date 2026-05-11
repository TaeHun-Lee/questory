import {
  BASE_EXP_BY_DIFFICULTY,
  DAILY_EXP_CAP,
  Difficulty,
  FREQUENCY_MULTIPLIER,
  HabitFrequency,
  STAT_DAILY_EXP_CAP,
  StatType,
} from './constants';

export type StatLevelMap = Record<StatType, number>;

export function getStreakBonusMultiplier(streakCountBeforeCompletion: number): number {
  if (streakCountBeforeCompletion >= 30) return 1.2;
  if (streakCountBeforeCompletion >= 14) return 1.15;
  if (streakCountBeforeCompletion >= 7) return 1.1;
  if (streakCountBeforeCompletion >= 3) return 1.05;
  return 1;
}

export function calculateRawEarnedExp(input: {
  difficulty: Difficulty;
  frequency: HabitFrequency;
  streakCountBeforeCompletion: number;
}): number {
  const baseExp = BASE_EXP_BY_DIFFICULTY[input.difficulty];
  return calculateRawEarnedExpFromBase({
    baseExp,
    frequency: input.frequency,
    streakCountBeforeCompletion: input.streakCountBeforeCompletion,
  });
}

export function calculateRawEarnedExpFromBase(input: {
  baseExp: number;
  frequency: HabitFrequency;
  streakCountBeforeCompletion: number;
}): number {
  const frequencyMultiplier = FREQUENCY_MULTIPLIER[input.frequency];
  const streakMultiplier = getStreakBonusMultiplier(input.streakCountBeforeCompletion);
  return Math.floor(input.baseExp * frequencyMultiplier * streakMultiplier);
}

export function calculateEarnedExp(input: {
  difficulty: Difficulty;
  frequency: HabitFrequency;
  streakCountBeforeCompletion: number;
  expAlreadyEarnedToday?: number;
  statExpAlreadyEarnedToday?: number;
}): number {
  const remainingDailyExpCap = Math.max(0, DAILY_EXP_CAP - (input.expAlreadyEarnedToday ?? 0));
  const remainingStatExpCap = Math.max(0, STAT_DAILY_EXP_CAP - (input.statExpAlreadyEarnedToday ?? 0));
  const rawExp = calculateRawEarnedExp(input);
  return Math.max(0, Math.min(rawExp, remainingDailyExpCap, remainingStatExpCap));
}

export function calculateEarnedExpFromBase(input: {
  baseExp: number;
  frequency: HabitFrequency;
  streakCountBeforeCompletion: number;
  expAlreadyEarnedToday?: number;
  statExpAlreadyEarnedToday?: number;
}): number {
  const remainingDailyExpCap = Math.max(0, DAILY_EXP_CAP - (input.expAlreadyEarnedToday ?? 0));
  const remainingStatExpCap = Math.max(0, STAT_DAILY_EXP_CAP - (input.statExpAlreadyEarnedToday ?? 0));
  const rawExp = calculateRawEarnedExpFromBase(input);
  return Math.max(0, Math.min(rawExp, remainingDailyExpCap, remainingStatExpCap));
}

export function calculateUserLevel(totalExp: number): number {
  return Math.floor(Math.sqrt(totalExp / 100)) + 1;
}

export function requiredTotalExpForLevel(level: number): number {
  return 100 * Math.pow(level - 1, 2);
}

export function calculateStatLevel(statExp: number): number {
  return Math.floor(Math.sqrt(statExp / 80)) + 1;
}

export function getUnlockedClassKeys(statLevels: StatLevelMap): string[] {
  const unlocked: string[] = [];

  if (statLevels.INT >= 5) unlocked.push('scholar');
  if (statLevels.STR >= 5) unlocked.push('warrior');
  if (statLevels.WIS >= 5) unlocked.push('sage');
  if (statLevels.CHA >= 4 && statLevels.CRE >= 3) unlocked.push('bard');
  if (statLevels.STR >= 3 && statLevels.DEX >= 4) unlocked.push('ranger');
  if (statLevels.INT >= 3 && statLevels.VIT >= 4) unlocked.push('alchemist');
  if (statLevels.INT >= 3 && statLevels.DEX >= 5) unlocked.push('architect');

  return unlocked;
}
