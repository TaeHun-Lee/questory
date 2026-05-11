export const STAT_TYPES = ['INT', 'STR', 'VIT', 'WIS', 'CHA', 'CRE', 'DEX'] as const;
export type StatType = (typeof STAT_TYPES)[number];

export const HABIT_FREQUENCIES = ['daily', 'weekly'] as const;
export type HabitFrequency = (typeof HABIT_FREQUENCIES)[number];

export const DIFFICULTIES = ['easy', 'normal', 'hard', 'epic'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const VISIBILITIES = ['private', 'party_only', 'friends', 'public'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const REACTION_TYPES = ['cheer', 'respect', 'fire'] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export const REPORT_REASONS = ['spam', 'harassment', 'privacy', 'inappropriate', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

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

export const DAILY_EXP_CAP = 500;
export const STAT_DAILY_EXP_CAP = 300;

export const STAT_EXP_FIELD: Record<StatType, string> = {
  INT: 'intExp',
  STR: 'strExp',
  VIT: 'vitExp',
  WIS: 'wisExp',
  CHA: 'chaExp',
  CRE: 'creExp',
  DEX: 'dexExp',
};

export const CLASS_KEYS = [
  'scholar',
  'warrior',
  'sage',
  'bard',
  'ranger',
  'alchemist',
  'architect',
] as const;

export type ClassKey = (typeof CLASS_KEYS)[number];
