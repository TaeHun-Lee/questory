import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Habit,
  HabitSchedule,
  Prisma,
  VisibilityType,
} from '@prisma/client';
import {
  BASE_EXP_BY_DIFFICULTY,
  addDays,
  calculateEarnedExpFromBase,
  dateStringToDate,
  getCurrentDateStringForTimezone,
  getUtcWeekday,
  isHabitScheduledForDate,
  toDateString,
} from '@questory/shared';
import type { HabitFrequency, StatType } from '@questory/shared';
import {
  fromPrismaDifficulty,
  fromPrismaFrequency,
  fromPrismaVisibility,
  toPrismaDifficulty,
  toPrismaFrequency,
  toPrismaVisibility,
} from '../common/prisma-enum';
import { validateWeekdays } from '../common/validators';
import { ClassesService } from '../classes/classes.service';
import { EventsService } from '../events/events.service';
import { FeedService } from '../feed/feed.service';
import { GrowthService } from '../growth/growth.service';
import { PrismaService } from '../prisma/prisma.service';
import { QuestsService } from '../quests/quests.service';
import { assertNoExistingHabitLog } from './completion-policy';
import { CompleteHabitDto, CreateHabitDto, UpdateHabitDto } from './dto';

type HabitWithSchedule = Habit & { schedule: HabitSchedule | null };

@Injectable()
export class HabitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly growthService: GrowthService,
    private readonly classesService: ClassesService,
    private readonly questsService: QuestsService,
    private readonly feedService: FeedService,
    private readonly eventsService: EventsService,
  ) {}

  async createHabit(userId: string, dto: CreateHabitDto) {
    const timezone = await this.getUserTimezone(userId);
    const currentDate = getCurrentDateStringForTimezone(timezone);
    const weekdays = this.resolveWeekdays(dto.frequency, validateWeekdays(dto.weekdays), timezone);
    const habit = await this.prisma.habit.create({
      data: {
        userId,
        title: dto.title,
        category: dto.category,
        statType: dto.stat_type,
        frequency: toPrismaFrequency(dto.frequency),
        difficulty: toPrismaDifficulty(dto.difficulty),
        visibility: toPrismaVisibility(dto.visibility ?? 'private'),
        baseExp: BASE_EXP_BY_DIFFICULTY[dto.difficulty],
        schedule: {
          create: {
            weekdays,
            startDate: dateStringToDate(currentDate),
          },
        },
      },
      include: { schedule: true },
    });

    await this.eventsService.log(userId, 'habit_created', { habit_id: habit.id });
    return this.toHabit(habit);
  }

  async listHabits(userId: string) {
    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null },
      include: { schedule: true },
      orderBy: { createdAt: 'asc' },
    });
    return { items: habits.map((habit) => this.toHabit(habit)) };
  }

  async listTodayHabits(userId: string, date?: string) {
    const timezone = await this.getUserTimezone(userId);
    const scheduledDate = date ?? getCurrentDateStringForTimezone(timezone);
    const scheduledDateAsDate = dateStringToDate(scheduledDate);
    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null },
      include: {
        schedule: true,
        logs: {
          where: { userId, scheduledDate: scheduledDateAsDate },
          take: 1,
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const items = habits
      .filter((habit) => this.isDue(habit, scheduledDate))
      .map((habit) => {
        const log = habit.logs[0];
        return {
          ...this.toHabit(habit),
          scheduled_date: scheduledDate,
          completed: Boolean(log),
          completed_at: log?.completedAt.toISOString() ?? null,
        };
      });

    return { date: scheduledDate, items };
  }

  async updateHabit(userId: string, habitId: string, dto: UpdateHabitDto) {
    const timezone = await this.getUserTimezone(userId);
    const existing = await this.prisma.habit.findFirst({
      where: { id: habitId, userId, archivedAt: null },
      include: { schedule: true },
    });
    if (!existing) throw new NotFoundException('Habit not found.');

    const nextFrequency = dto.frequency ?? fromPrismaFrequency(existing.frequency);
    const weekdays = dto.weekdays
      ? validateWeekdays(dto.weekdays)
      : dto.frequency
        ? this.resolveWeekdays(nextFrequency, undefined, timezone)
        : undefined;

    const habit = await this.prisma.habit.update({
      where: { id: habitId },
      data: {
        title: dto.title,
        category: dto.category,
        statType: dto.stat_type,
        frequency: dto.frequency ? toPrismaFrequency(dto.frequency) : undefined,
        difficulty: dto.difficulty ? toPrismaDifficulty(dto.difficulty) : undefined,
        visibility: dto.visibility ? toPrismaVisibility(dto.visibility) : undefined,
        baseExp: dto.difficulty ? BASE_EXP_BY_DIFFICULTY[dto.difficulty] : undefined,
        schedule: weekdays
          ? {
              upsert: {
                create: { weekdays },
                update: { weekdays },
              },
            }
          : undefined,
      },
      include: { schedule: true },
    });

    return this.toHabit(habit);
  }

  async archiveHabit(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId, archivedAt: null },
      select: { id: true },
    });
    if (!habit) throw new NotFoundException('Habit not found.');

    await this.prisma.habit.update({
      where: { id: habitId },
      data: { archivedAt: new Date() },
    });
  }

  async completeHabit(userId: string, habitId: string, dto: CompleteHabitDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const timezone = await this.getUserTimezone(userId);
        const scheduledDate = this.resolveCompletionDate(dto.scheduled_date, timezone);
        const scheduledDateAsDate = dateStringToDate(scheduledDate);
        const habit = await tx.habit.findFirst({
          where: { id: habitId, userId, archivedAt: null },
          include: { schedule: true },
        });

        if (!habit) throw new NotFoundException('Habit not found.');
        if (!this.isDue(habit, scheduledDate)) {
          throw new BadRequestException('Habit is not scheduled for this date.');
        }

        const existingLog = await tx.habitLog.findUnique({
          where: {
            userId_habitId_scheduledDate: {
              userId,
              habitId,
              scheduledDate: scheduledDateAsDate,
            },
          },
          select: { id: true },
        });
        assertNoExistingHabitLog(existingLog);

        const statType = habit.statType as StatType;
        await this.growthService.lockUserGrowth(userId, tx);
        const streakCountBeforeCompletion = await this.growthService.countStreakBeforeCompletion(
          {
            userId,
            habitId,
            scheduledDate,
            frequency: fromPrismaFrequency(habit.frequency),
            weekdays: habit.schedule?.weekdays ?? [],
            startDate: habit.schedule ? toDateString(habit.schedule.startDate) : scheduledDate,
          },
          tx,
        );
        const caps = await this.growthService.getDailyExpSums(userId, scheduledDate, statType, tx);
        const expGained = calculateEarnedExpFromBase({
          baseExp: habit.baseExp,
          frequency: fromPrismaFrequency(habit.frequency),
          streakCountBeforeCompletion,
          ...caps,
        });

        const habitLog = await tx.habitLog.create({
          data: {
            userId,
            habitId,
            scheduledDate: scheduledDateAsDate,
            expGained,
            statType: habit.statType,
            clientNote: dto.client_note,
            metadata: { streak_count_before_completion: streakCountBeforeCompletion },
          },
        });

        const { growth, levelUps } = await this.growthService.applyCompletionExp(
          userId,
          statType,
          expGained,
          tx,
        );
        const unlockedClasses = await this.classesService.recalculateUnlocks(userId, growth, tx);
        const questUpdateResults = await this.questsService.applyHabitCompletion(
          userId,
          habitLog.id,
          statType,
          scheduledDate,
          tx,
        );

        if (habit.visibility !== VisibilityType.PRIVATE) {
          await this.feedService.createHabitCompletionPost(
            userId,
            habit,
            habitLog.id,
            tx,
          );
        }

        for (const level of levelUps) {
          await this.feedService.createLevelUpPost(userId, level, habitLog.id, tx);
        }

        for (const classState of unlockedClasses) {
          await this.feedService.createClassUnlockedPost(
            userId,
            classState.id,
            classState.name,
            habitLog.id,
            tx,
          );
        }

        for (const questUpdate of questUpdateResults) {
          if (questUpdate.completedNow) {
            await this.feedService.createQuestCompletedPost(
              userId,
              questUpdate.questProgress.quest_id,
              questUpdate.questProgress.title,
              habitLog.id,
              tx,
            );
          }
        }

        const questUpdates = questUpdateResults.map((update) => update.questProgress);

        await this.eventsService.log(userId, 'habit_completed', {
          habit_id: habitId,
          habit_log_id: habitLog.id,
          scheduled_date: scheduledDate,
          exp_gained: expGained,
          stat_type: statType,
        }, tx);

        return {
          habit_log: {
            id: habitLog.id,
            habit_id: habitLog.habitId,
            scheduled_date: toDateString(habitLog.scheduledDate),
            completed_at: habitLog.completedAt.toISOString(),
            exp_gained: habitLog.expGained,
          },
          exp_gained: expGained,
          stat_type: statType,
          growth: this.growthService.toGrowthSummary(growth),
          unlocked_classes: unlockedClasses,
          quest_updates: questUpdates,
        };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('이미 오늘 완료했습니다.');
      }
      throw error;
    }
  }

  private async getUserTimezone(userId: string): Promise<string> {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    return profile?.timezone ?? 'Asia/Seoul';
  }

  private resolveCompletionDate(requestedDate: string | undefined, timezone: string): string {
    const serverToday = getCurrentDateStringForTimezone(timezone);
    const allowedDates = new Set([serverToday, addDays(serverToday, -1)]);
    const scheduledDate = requestedDate ?? serverToday;

    if (!allowedDates.has(scheduledDate)) {
      throw new BadRequestException('scheduled_date must be today or yesterday in your timezone.');
    }

    return scheduledDate;
  }

  private resolveWeekdays(
    frequency: HabitFrequency,
    weekdays: number[] | undefined,
    timezone: string,
  ): number[] {
    if (frequency === 'daily') return [0, 1, 2, 3, 4, 5, 6];
    return weekdays ?? [getUtcWeekday(getCurrentDateStringForTimezone(timezone))];
  }

  private isDue(habit: HabitWithSchedule, scheduledDate: string): boolean {
    const schedule = habit.schedule;
    if (!schedule) return false;
    return isHabitScheduledForDate({
      frequency: fromPrismaFrequency(habit.frequency),
      weekdays: schedule.weekdays,
      startDate: toDateString(schedule.startDate),
      endDate: schedule.endDate ? toDateString(schedule.endDate) : null,
      scheduledDate,
    });
  }

  private toHabit(habit: HabitWithSchedule) {
    return {
      id: habit.id,
      title: habit.title,
      category: habit.category,
      stat_type: habit.statType,
      frequency: fromPrismaFrequency(habit.frequency),
      difficulty: fromPrismaDifficulty(habit.difficulty),
      visibility: fromPrismaVisibility(habit.visibility),
      weekdays: habit.schedule?.weekdays ?? [],
      created_at: habit.createdAt.toISOString(),
    };
  }
}
