import { Injectable } from '@nestjs/common';
import { Prisma, UserGrowth } from '@prisma/client';
import {
  calculateStatLevel,
  calculateUserLevel,
  dateStringToDate,
  getPreviousScheduledDate,
  requiredTotalExpForLevel,
  STAT_TYPES,
  StatType,
} from '@questory/shared';
import { EventsService } from '../events/events.service';
import { PrismaService } from '../prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;
type StatExpField = 'intExp' | 'strExp' | 'vitExp' | 'wisExp' | 'chaExp' | 'creExp' | 'dexExp';

const STAT_FIELD: Record<StatType, StatExpField> = {
  INT: 'intExp',
  STR: 'strExp',
  VIT: 'vitExp',
  WIS: 'wisExp',
  CHA: 'chaExp',
  CRE: 'creExp',
  DEX: 'dexExp',
};

@Injectable()
export class GrowthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async getSummary(userId: string) {
    const growth = await this.prisma.userGrowth.findUniqueOrThrow({ where: { userId } });
    return this.toGrowthSummary(growth);
  }

  async getDailyExpSums(userId: string, scheduledDate: string, statType: StatType, db: Db) {
    const date = dateStringToDate(scheduledDate);
    const [total, stat] = await Promise.all([
      db.habitLog.aggregate({
        where: { userId, scheduledDate: date },
        _sum: { expGained: true },
      }),
      db.habitLog.aggregate({
        where: { userId, scheduledDate: date, statType },
        _sum: { expGained: true },
      }),
    ]);

    return {
      expAlreadyEarnedToday: total._sum.expGained ?? 0,
      statExpAlreadyEarnedToday: stat._sum.expGained ?? 0,
    };
  }

  async countStreakBeforeCompletion(
    input: {
      userId: string;
      habitId: string;
      scheduledDate: string;
      frequency: 'daily' | 'weekly';
      weekdays: number[];
      startDate: string;
    },
    db: Db,
  ): Promise<number> {
    let streak = 0;
    let cursor = getPreviousScheduledDate(input);

    while (streak < 365) {
      if (!cursor) break;
      const log = await db.habitLog.findUnique({
        where: {
          userId_habitId_scheduledDate: {
            userId: input.userId,
            habitId: input.habitId,
            scheduledDate: dateStringToDate(cursor),
          },
        },
        select: { id: true },
      });

      if (!log) break;
      streak += 1;
      cursor = getPreviousScheduledDate({ ...input, scheduledDate: cursor });
    }

    return streak;
  }

  async applyCompletionExp(
    userId: string,
    statType: StatType,
    expGained: number,
    db: Db,
  ): Promise<{
    growth: UserGrowth;
    levelUps: number[];
    statLevelUps: number[];
  }> {
    await this.lockUserGrowth(userId, db);
    const current = await db.userGrowth.findUniqueOrThrow({ where: { userId } });
    const statField = STAT_FIELD[statType];
    const previousLevel = current.level;
    const previousStatLevel = calculateStatLevel(current[statField]);
    const nextTotalExp = current.totalExp + expGained;
    const nextStatExp = current[statField] + expGained;
    const nextLevel = calculateUserLevel(nextTotalExp);
    const nextStatLevel = calculateStatLevel(nextStatExp);

    const data: Prisma.UserGrowthUpdateInput = {
      totalExp: { increment: expGained },
      level: nextLevel,
      [statField]: { increment: expGained },
    } as Prisma.UserGrowthUpdateInput;

    const growth = await db.userGrowth.update({
      where: { userId },
      data,
    });

    const levelUps = this.range(previousLevel + 1, nextLevel);
    const statLevelUps = this.range(previousStatLevel + 1, nextStatLevel);

    for (const level of levelUps) {
      await this.eventsService.log(userId, 'level_up', { level }, db);
    }

    for (const level of statLevelUps) {
      await this.eventsService.log(userId, 'stat_level_up', { stat_type: statType, level }, db);
    }

    return { growth, levelUps, statLevelUps };
  }

  async applyBonusExp(userId: string, bonusExp: number, db: Db) {
    await this.lockUserGrowth(userId, db);
    const current = await db.userGrowth.findUniqueOrThrow({ where: { userId } });
    const nextTotalExp = current.totalExp + bonusExp;
    const nextLevel = calculateUserLevel(nextTotalExp);
    const growth = await db.userGrowth.update({
      where: { userId },
      data: {
        totalExp: { increment: bonusExp },
        level: nextLevel,
      },
    });

    for (const level of this.range(current.level + 1, nextLevel)) {
      await this.eventsService.log(userId, 'level_up', { level, source: 'quest_reward' }, db);
    }

    return growth;
  }

  toGrowthSummary(growth: UserGrowth) {
    const stats = Object.fromEntries(
      STAT_TYPES.map((stat) => {
        const exp = growth[STAT_FIELD[stat]];
        return [stat, { exp, level: calculateStatLevel(exp) }];
      }),
    );

    return {
      level: growth.level,
      total_exp: growth.totalExp,
      next_level_exp: requiredTotalExpForLevel(growth.level + 1),
      exp_to_next_level: Math.max(0, requiredTotalExpForLevel(growth.level + 1) - growth.totalExp),
      stats,
      gold: growth.gold,
    };
  }

  toStatLevelMap(growth: UserGrowth): Record<StatType, number> {
    return Object.fromEntries(
      STAT_TYPES.map((stat) => [stat, calculateStatLevel(growth[STAT_FIELD[stat]])]),
    ) as Record<StatType, number>;
  }

  private range(start: number, end: number) {
    const values: number[] = [];
    for (let value = start; value <= end; value += 1) {
      values.push(value);
    }
    return values;
  }

  async lockUserGrowth(userId: string, db: Db) {
    await db.$queryRaw(
      Prisma.sql`SELECT user_id FROM user_growth WHERE user_id = ${userId}::uuid FOR UPDATE`,
    );
  }
}
