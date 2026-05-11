import {
  FeedEventType,
  HabitDifficulty,
  HabitFrequency,
  QuestStatus,
  QuestType,
  VisibilityType,
} from '@prisma/client';
import type { Difficulty, HabitFrequency as ApiFrequency, Visibility } from '@questory/shared';

export function toPrismaDifficulty(value: Difficulty): HabitDifficulty {
  return value.toUpperCase() as HabitDifficulty;
}

export function fromPrismaDifficulty(value: HabitDifficulty): Difficulty {
  return value.toLowerCase() as Difficulty;
}

export function toPrismaFrequency(value: ApiFrequency): HabitFrequency {
  return value.toUpperCase() as HabitFrequency;
}

export function fromPrismaFrequency(value: HabitFrequency): ApiFrequency {
  return value.toLowerCase() as ApiFrequency;
}

export function toPrismaVisibility(value: Visibility): VisibilityType {
  if (value === 'party_only') return VisibilityType.PARTY_ONLY;
  return value.toUpperCase() as VisibilityType;
}

export function fromPrismaVisibility(value: VisibilityType): Visibility {
  if (value === VisibilityType.PARTY_ONLY) return 'party_only';
  return value.toLowerCase() as Visibility;
}

export function fromPrismaQuestStatus(value: QuestStatus): string {
  return value.toLowerCase();
}

export function fromPrismaQuestType(value: QuestType): string {
  return value.toLowerCase();
}

export function fromPrismaFeedEventType(value: FeedEventType): string {
  return value.toLowerCase();
}
