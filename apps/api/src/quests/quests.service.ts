import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Quest, QuestProgress, QuestStatus, QuestType } from '@prisma/client';
import { getCurrentDateStringForTimezone, getIsoWeekKey, StatType } from '@questory/shared';
import { fromPrismaQuestStatus } from '../common/prisma-enum';
import { EventsService } from '../events/events.service';
import { GrowthService } from '../growth/growth.service';
import { PrismaService } from '../prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;

type QuestMetadata = {
  period_key?: string;
  habit_log_ids?: string[];
  claimed_reward?: Prisma.InputJsonValue;
};

export type QuestCompletionUpdate = {
  questProgress: ReturnType<QuestsService['toQuestProgress']>;
  completedNow: boolean;
};

@Injectable()
export class QuestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly growthService: GrowthService,
    private readonly eventsService: EventsService,
  ) {}

  async listQuests(userId: string) {
    const scheduledDate = await this.getCurrentUserDate(userId);
    const quests = await this.prisma.quest.findMany({
      where: {
        isActive: true,
        questType: { in: [QuestType.DAILY_COMPLETION, QuestType.WEEKLY_STAT] },
      },
      orderBy: { questKey: 'asc' },
    });
    const items = [];

    for (const quest of quests) {
      const progress = await this.ensureProgress(userId, quest, scheduledDate, this.prisma);
      items.push(this.toQuestProgress(progress, quest));
    }

    return { items };
  }

  async applyHabitCompletion(
    userId: string,
    habitLogId: string,
    statType: StatType,
    scheduledDate: string,
    db: Db,
  ) {
    const quests = await db.quest.findMany({
      where: {
        isActive: true,
        questType: { in: [QuestType.DAILY_COMPLETION, QuestType.WEEKLY_STAT] },
      },
      orderBy: { questKey: 'asc' },
    });
    const updates: QuestCompletionUpdate[] = [];

    for (const quest of quests) {
      if (!this.isHabitEligibleForQuest(quest, statType)) continue;

      const current = await this.ensureProgress(userId, quest, scheduledDate, db);
      if (current.status !== QuestStatus.ACTIVE) {
        updates.push({ questProgress: this.toQuestProgress(current, quest), completedNow: false });
        continue;
      }

      const metadata = this.readMetadata(current.metadata);
      if (metadata.habit_log_ids?.includes(habitLogId)) {
        updates.push({ questProgress: this.toQuestProgress(current, quest), completedNow: false });
        continue;
      }

      const nextProgress = Math.min(current.target, current.progress + 1);
      const completed = nextProgress >= current.target;
      const nextMetadata: QuestMetadata = {
        ...metadata,
        habit_log_ids: [...(metadata.habit_log_ids ?? []), habitLogId],
      };
      const updated = await db.questProgress.update({
        where: { id: current.id },
        data: {
          progress: nextProgress,
          status: completed ? QuestStatus.COMPLETED : QuestStatus.ACTIVE,
          completedAt: completed ? new Date() : null,
          metadata: nextMetadata as Prisma.InputJsonObject,
        },
      });

      if (completed) {
        await this.eventsService.log(userId, 'quest_completed', {
          quest_id: quest.id,
          quest_key: quest.questKey,
        }, db);
      }

      updates.push({ questProgress: this.toQuestProgress(updated, quest), completedNow: completed });
    }

    return updates;
  }

  async claimReward(userId: string, questId: string) {
    return this.prisma.$transaction(async (tx) => {
      const progress = await tx.questProgress.findFirst({
        where: { userId, questId },
        include: { quest: true },
      });

      if (!progress) throw new NotFoundException('Quest progress not found.');
      if (progress.status === QuestStatus.CLAIMED) {
        throw new ConflictException('Quest reward is already claimed.');
      }
      if (progress.status !== QuestStatus.COMPLETED) {
        throw new ConflictException('Quest is not completed.');
      }

      const reward = progress.quest.reward as Prisma.JsonObject;
      const bonusExp = typeof reward.bonus_exp === 'number' ? reward.bonus_exp : 0;
      const gold = typeof reward.gold === 'number' ? reward.gold : 0;

      if (bonusExp > 0) {
        await this.growthService.applyBonusExp(userId, bonusExp, tx);
      }
      if (gold > 0) {
        await tx.userGrowth.update({
          where: { userId },
          data: { gold: { increment: gold } },
        });
      }

      const metadata = this.readMetadata(progress.metadata);
      const updated = await tx.questProgress.update({
        where: { id: progress.id },
        data: {
          status: QuestStatus.CLAIMED,
          claimedAt: new Date(),
          metadata: { ...metadata, claimed_reward: reward } as Prisma.InputJsonObject,
        },
      });

      await this.eventsService.log(userId, 'reward_claimed', {
        quest_id: questId,
        quest_key: progress.quest.questKey,
        reward,
      }, tx);

      return {
        quest_progress: this.toQuestProgress(updated, progress.quest),
        reward,
      };
    });
  }

  private async ensureProgress(userId: string, quest: Quest, scheduledDate: string, db: Db) {
    const periodKey = this.getPeriodKey(quest.questType, scheduledDate);
    const target = this.getTarget(quest);
    const existing = await db.questProgress.findUnique({
      where: { userId_questId: { userId, questId: quest.id } },
    });

    if (!existing) {
      return db.questProgress.create({
        data: {
          userId,
          questId: quest.id,
          target,
          metadata: { period_key: periodKey, habit_log_ids: [] },
        },
      });
    }

    const metadata = this.readMetadata(existing.metadata);
    if (metadata.period_key !== periodKey) {
      return db.questProgress.update({
        where: { id: existing.id },
        data: {
          progress: 0,
          target,
          status: QuestStatus.ACTIVE,
          startedAt: new Date(),
          completedAt: null,
          claimedAt: null,
          metadata: { period_key: periodKey, habit_log_ids: [] },
        },
      });
    }

    if (existing.target !== target) {
      return db.questProgress.update({
        where: { id: existing.id },
        data: { target },
      });
    }

    return existing;
  }

  private isHabitEligibleForQuest(quest: Quest, statType: StatType) {
    if (quest.questType === QuestType.DAILY_COMPLETION) return true;
    if (quest.questType !== QuestType.WEEKLY_STAT) return false;
    const requirements = quest.requirements as Prisma.JsonObject;
    return requirements.target_stat === statType;
  }

  private getPeriodKey(questType: QuestType, scheduledDate: string) {
    if (questType === QuestType.WEEKLY_STAT) return getIsoWeekKey(scheduledDate);
    return scheduledDate;
  }

  private getTarget(quest: Quest): number {
    const requirements = quest.requirements as Prisma.JsonObject;
    return typeof requirements.target_count === 'number' ? requirements.target_count : 1;
  }

  private readMetadata(metadata: Prisma.JsonValue): QuestMetadata {
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      return {};
    }
    return metadata as QuestMetadata;
  }

  private async getCurrentUserDate(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    return getCurrentDateStringForTimezone(profile?.timezone ?? 'Asia/Seoul');
  }

  toQuestProgress(progress: QuestProgress, quest: Quest) {
    return {
      id: progress.id,
      quest_id: quest.id,
      quest_key: quest.questKey,
      title: quest.title,
      progress: progress.progress,
      target: progress.target,
      status: fromPrismaQuestStatus(progress.status),
      reward: quest.reward,
    };
  }
}
