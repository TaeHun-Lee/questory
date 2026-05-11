// Questory EXP rules pseudocode
// This file is intentionally framework-agnostic.

export type StatType = 'INT' | 'STR' | 'VIT' | 'WIS' | 'CHA' | 'CRE' | 'DEX';
export type HabitFrequency = 'daily' | 'weekly';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'epic';

export const BASE_EXP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  normal: 25,
  hard: 50,
  epic: 80,
};

export const FREQUENCY_MULTIPLIER: Record<HabitFrequency, number> = {
  daily: 1.0,
  weekly: 1.2,
};

export function getStreakBonusMultiplier(streakCountBeforeCompletion: number): number {
  if (streakCountBeforeCompletion >= 30) return 1.20;
  if (streakCountBeforeCompletion >= 14) return 1.15;
  if (streakCountBeforeCompletion >= 7) return 1.10;
  if (streakCountBeforeCompletion >= 3) return 1.05;
  return 1.00;
}

export function calculateEarnedExp(input: {
  difficulty: Difficulty;
  frequency: HabitFrequency;
  streakCountBeforeCompletion: number;
  remainingDailyExpCap: number;
}): number {
  const baseExp = BASE_EXP_BY_DIFFICULTY[input.difficulty];
  const frequencyMultiplier = FREQUENCY_MULTIPLIER[input.frequency];
  const streakMultiplier = getStreakBonusMultiplier(input.streakCountBeforeCompletion);
  const rawExp = Math.floor(baseExp * frequencyMultiplier * streakMultiplier);
  return Math.max(0, Math.min(rawExp, input.remainingDailyExpCap));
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

export function getUnlockedClasses(statLevels: Record<StatType, number>): string[] {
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
