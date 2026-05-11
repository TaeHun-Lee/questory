import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  FeedEventType,
  QuestStatus,
  QuestType,
  VisibilityType,
} from '@prisma/client';
import { ClassesService } from '../classes/classes.service';
import { EventsService } from '../events/events.service';
import { FeedService } from '../feed/feed.service';
import { GrowthService } from '../growth/growth.service';
import { QuestsService } from '../quests/quests.service';
import { HabitsService } from './habits.service';

describe('HabitsService P0 flow', () => {
  it('creates habits with private visibility and returns scheduled today items', async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);

    const dailyHabit = await service.createHabit('user-1', {
      title: '책 20분 읽기',
      category: 'learning',
      stat_type: 'INT',
      frequency: 'daily',
      difficulty: 'normal',
    });
    const weeklyHabit = await service.createHabit('user-1', {
      title: '주간 회고',
      category: 'reflection',
      stat_type: 'WIS',
      frequency: 'weekly',
      difficulty: 'easy',
      weekdays: [1],
    });

    expect(dailyHabit.visibility).toBe('private');
    expect(weeklyHabit.weekdays).toEqual([1]);
    expect(db.habits[0].baseExp).toBe(25);
    expect(db.eventLogs.map((event) => event.eventName)).toEqual([
      'habit_created',
      'habit_created',
    ]);

    const monday = await service.listTodayHabits('user-1', '2026-05-11');
    expect(monday.items.map((item: { title: string }) => item.title)).toEqual([
      '책 20분 읽기',
      '주간 회고',
    ]);
    expect(monday.items.every((item: { completed: boolean }) => item.completed === false)).toBe(
      true,
    );

    const tuesday = await service.listTodayHabits('user-1', '2026-05-12');
    expect(tuesday.items.map((item: { title: string }) => item.title)).toEqual(['책 20분 읽기']);
  });

  it('completes a habit once and updates EXP, stat EXP, level, class unlock, quest, and events', async () => {
    const db = new InMemoryQuestoryDb({
      growth: {
        userId: 'user-1',
        totalExp: 95,
        level: 1,
        intExp: 1200,
      },
    });
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '집중 독서',
      category: 'learning',
      stat_type: 'INT',
      frequency: 'daily',
      difficulty: 'epic',
    });

    const result = await service.completeHabit('user-1', habit.id, {
      scheduled_date: '2026-05-11',
    });

    expect(result.exp_gained).toBe(80);
    expect(result.stat_type).toBe('INT');
    expect(result.growth.total_exp).toBe(175);
    expect(result.growth.level).toBe(2);
    expect(result.growth.stats.INT.exp).toBe(1280);
    expect(result.growth.stats.INT.level).toBe(5);
    expect(result.unlocked_classes.map((item: { key: string }) => item.key)).toContain('scholar');
    expect(result.quest_updates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          quest_key: 'daily_first_steps',
          progress: 1,
          target: 1,
          status: 'completed',
        }),
      ]),
    );

    expect(db.habitLogs).toHaveLength(1);
    expect(db.userGrowthRows[0]).toEqual(
      expect.objectContaining({
        totalExp: 175,
        level: 2,
        intExp: 1280,
      }),
    );
    expect(db.classUnlocks).toEqual([
      expect.objectContaining({
        userId: 'user-1',
        classId: '00000000-0000-0000-0000-000000000101',
      }),
    ]);
    expect(db.eventLogs.map((event) => event.eventName)).toEqual(
      expect.arrayContaining([
        'habit_created',
        'level_up',
        'stat_level_up',
        'class_unlocked',
        'quest_completed',
        'habit_completed',
      ]),
    );
    expect(db.feedPosts.map((post) => post.eventType)).toEqual(
      expect.arrayContaining([
        FeedEventType.LEVEL_UP,
        FeedEventType.CLASS_UNLOCKED,
        FeedEventType.QUEST_COMPLETED,
      ]),
    );
    expect(db.feedPosts.map((post) => post.eventType)).not.toContain(
      FeedEventType.HABIT_COMPLETED,
    );
    expect(db.feedPosts.every((post) => post.visibility === VisibilityType.PRIVATE)).toBe(true);
  });

  it('prevents duplicate completion for the same habit and scheduled date', async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '물 마시기',
      category: 'health',
      stat_type: 'VIT',
      frequency: 'daily',
      difficulty: 'easy',
    });

    await service.completeHabit('user-1', habit.id, {
      scheduled_date: '2026-05-11',
    });

    await expect(
      service.completeHabit('user-1', habit.id, {
        scheduled_date: '2026-05-11',
      }),
    ).rejects.toMatchObject({
      response: expect.objectContaining({ message: '이미 오늘 완료했습니다.' }),
    });

    expect(db.habitLogs).toHaveLength(1);
    expect(db.userGrowthRows[0].totalExp).toBe(10);
    expect(db.userGrowthRows[0].vitExp).toBe(10);
  });

  it('increases STR stat EXP when completing a STR habit', async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '스쿼트',
      category: 'fitness',
      stat_type: 'STR',
      frequency: 'daily',
      difficulty: 'normal',
    });

    const result = await service.completeHabit('user-1', habit.id, {
      scheduled_date: '2026-05-11',
    });

    expect(result.exp_gained).toBe(25);
    expect(result.growth.total_exp).toBe(25);
    expect(result.growth.stats.STR.exp).toBe(25);
    expect(db.userGrowthRows[0].strExp).toBe(25);
  });

  it('does not expose private habit completion in the public feed', async () => {
    const db = new InMemoryQuestoryDb();
    const eventsService = new EventsService(db as never);
    const feedService = new FeedService(db as never, eventsService);
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '비공개 독서',
      category: 'learning',
      stat_type: 'INT',
      frequency: 'daily',
      difficulty: 'easy',
    });

    await service.completeHabit('user-1', habit.id, {
      scheduled_date: '2026-05-11',
    });

    const feed = await feedService.listFeed('user-2', 'public');
    expect(feed.items).toEqual([]);
    expect(db.feedPosts.every((post) => post.visibility !== VisibilityType.PUBLIC)).toBe(true);
  });

  it('fails when completing an unknown habit id', async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);

    await expect(
      service.completeHabit('user-1', 'missing-habit', {
        scheduled_date: '2026-05-11',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("fails when completing another user's habit id", async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '사용자 1 습관',
      category: 'learning',
      stat_type: 'INT',
      frequency: 'daily',
      difficulty: 'easy',
    });

    await expect(
      service.completeHabit('user-2', habit.id, {
        scheduled_date: '2026-05-11',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects backfilled or future scheduled dates outside the server grace window', async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '짧은 산책',
      category: 'health',
      stat_type: 'VIT',
      frequency: 'daily',
      difficulty: 'easy',
    });

    await expect(
      service.completeHabit('user-1', habit.id, {
        scheduled_date: '2026-05-09',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.completeHabit('user-1', habit.id, {
        scheduled_date: '2026-05-12',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('uses the Korean timezone date at the UTC date boundary when scheduled_date is omitted', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-10T15:01:00.000Z'));
    try {
      const db = new InMemoryQuestoryDb();
      const service = createHabitsService(db);
      const habit = await service.createHabit('user-1', {
        title: '오늘 할 일 정리',
        category: 'routine',
        stat_type: 'DEX',
        frequency: 'daily',
        difficulty: 'normal',
      });

      const result = await service.completeHabit('user-1', habit.id, {});

      expect(result.habit_log.scheduled_date).toBe('2026-05-11');
      expect(db.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        db.habitLog.aggregate.mock.invocationCallOrder[0],
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('counts weekly streak from the previous scheduled occurrence', async () => {
    const db = new InMemoryQuestoryDb();
    const service = createHabitsService(db);
    const habit = await service.createHabit('user-1', {
      title: '월요일 회고',
      category: 'reflection',
      stat_type: 'WIS',
      frequency: 'weekly',
      difficulty: 'easy',
      weekdays: [1],
    });
    const schedule = db.schedules.find((item) => item.habitId === habit.id);
    if (!schedule) throw new Error('Expected weekly habit schedule.');
    schedule.startDate = new Date('2026-04-01T00:00:00.000Z');
    db.habitLogs.push(
      makeHabitLog('user-1', habit.id, '2026-05-04', 12, 'WIS'),
      makeHabitLog('user-1', habit.id, '2026-04-27', 12, 'WIS'),
      makeHabitLog('user-1', habit.id, '2026-04-20', 12, 'WIS'),
    );

    const result = await service.completeHabit('user-1', habit.id, {
      scheduled_date: '2026-05-11',
    });

    expect(result.exp_gained).toBe(12);
    expect(result.habit_log.exp_gained).toBe(12);
  });
});

function createHabitsService(db: InMemoryQuestoryDb) {
  const eventsService = new EventsService(db as never);
  const growthService = new GrowthService(db as never, eventsService);
  const classesService = new ClassesService(db as never, growthService, eventsService);
  const questsService = new QuestsService(db as never, growthService, eventsService);
  const feedService = new FeedService(db as never, eventsService);

  return new HabitsService(
    db as never,
    growthService,
    classesService,
    questsService,
    feedService,
    eventsService,
  );
}

type GrowthSeed = {
  userId: string;
  totalExp?: number;
  level?: number;
  intExp?: number;
  strExp?: number;
  vitExp?: number;
  wisExp?: number;
  chaExp?: number;
  creExp?: number;
  dexExp?: number;
  gold?: number;
};

class InMemoryQuestoryDb {
  profiles = [
    {
      userId: 'user-1',
      nickname: '테스터',
      avatarSeed: 'default',
      timezone: 'Asia/Seoul',
      defaultVisibility: VisibilityType.PRIVATE,
      activeClassId: null,
      createdAt: new Date('2026-05-01T00:00:00.000Z'),
      updatedAt: new Date('2026-05-01T00:00:00.000Z'),
    },
  ];
  users = [
    {
      id: 'user-1',
      email: 'user1@example.com',
      profile: {
        userId: 'user-1',
        nickname: '테스터',
        avatarSeed: 'default',
      },
    },
    {
      id: 'user-2',
      email: 'user2@example.com',
      profile: {
        userId: 'user-2',
        nickname: '관찰자',
        avatarSeed: 'default',
      },
    },
  ];

  userGrowthRows: Array<Required<GrowthSeed> & { updatedAt: Date }> = [];
  habits: Array<Record<string, any>> = [];
  schedules: Array<Record<string, any>> = [];
  habitLogs: Array<Record<string, any>> = [];
  classDefinitions = [
    {
      id: '00000000-0000-0000-0000-000000000101',
      classKey: 'scholar',
      name: 'Scholar',
      description: 'Learning-focused class.',
      requirements: { INT: 5 },
      passiveBonus: {},
      createdAt: new Date('2026-05-01T00:00:00.000Z'),
    },
  ];
  classUnlocks: Array<Record<string, any>> = [];
  questDefinitions = [
    {
      id: '00000000-0000-0000-0000-000000000201',
      questKey: 'daily_first_steps',
      title: '첫 걸음',
      description: '오늘 습관 1개를 완료하세요.',
      questType: QuestType.DAILY_COMPLETION,
      requirements: { target_count: 1 },
      reward: { gold: 20, bonus_exp: 5 },
      startsAt: null,
      endsAt: null,
      isActive: true,
      createdAt: new Date('2026-05-01T00:00:00.000Z'),
    },
  ];
  questProgressRows: Array<Record<string, any>> = [];
  feedPosts: Array<Record<string, any>> = [];
  notifications: Array<Record<string, any>> = [];
  eventLogs: Array<Record<string, any>> = [];
  blocks: Array<Record<string, any>> = [];

  constructor(input: { growth?: GrowthSeed } = {}) {
    this.userGrowthRows = [makeGrowth(input.growth ?? { userId: 'user-1' })];
  }

  $transaction = async <T>(callback: (tx: this) => Promise<T>) => callback(this);
  $queryRaw = jest.fn(async () => []);

  profile = {
    findUnique: jest.fn(async ({ where }: { where: { userId: string } }) =>
      this.profiles.find((profile) => profile.userId === where.userId) ?? null,
    ),
  };

  habit = {
    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const habit = {
        id: `habit-${this.habits.length + 1}`,
        userId: data.userId,
        title: data.title,
        category: data.category,
        statType: data.statType,
        frequency: data.frequency,
        difficulty: data.difficulty,
        visibility: data.visibility,
        baseExp: data.baseExp,
        createdAt: new Date('2026-05-01T00:00:00.000Z'),
        updatedAt: new Date('2026-05-01T00:00:00.000Z'),
        archivedAt: null,
      };
      const schedule = {
        habitId: habit.id,
        weekdays: data.schedule.create.weekdays,
        startDate: data.schedule.create.startDate,
        endDate: null,
        createdAt: new Date('2026-05-01T00:00:00.000Z'),
      };
      this.habits.push(habit);
      this.schedules.push(schedule);
      return { ...habit, schedule };
    }),

    findMany: jest.fn(async ({ where, include }: { where: Record<string, any>; include?: any }) => {
      return this.habits
        .filter((habit) => matchesHabitWhere(habit, where))
        .map((habit) => this.decorateHabit(habit, include));
    }),

    findFirst: jest.fn(async ({ where, include }: { where: Record<string, any>; include?: any }) => {
      const habit = this.habits.find((row) => matchesHabitWhere(row, where));
      return habit ? this.decorateHabit(habit, include) : null;
    }),
  };

  habitLog = {
    aggregate: jest.fn(async ({ where }: { where: Record<string, any> }) => {
      const sum = this.habitLogs
        .filter((log) => matchesHabitLogWhere(log, where))
        .reduce((total, log) => total + log.expGained, 0);
      return { _sum: { expGained: sum } };
    }),

    findUnique: jest.fn(async ({ where }: { where: Record<string, any> }) => {
      const key = where.userId_habitId_scheduledDate;
      return (
        this.habitLogs.find(
          (log) =>
            log.userId === key.userId &&
            log.habitId === key.habitId &&
            sameDate(log.scheduledDate, key.scheduledDate),
        ) ?? null
      );
    }),

    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const log = {
        id: `habit-log-${this.habitLogs.length + 1}`,
        completedAt: new Date('2026-05-11T12:00:00.000Z'),
        ...data,
      };
      this.habitLogs.push(log);
      return log;
    }),
  };

  userGrowth = {
    findUniqueOrThrow: jest.fn(async ({ where }: { where: { userId: string } }) => {
      const growth = this.userGrowthRows.find((row) => row.userId === where.userId);
      if (!growth) throw new Error('User growth not found.');
      return { ...growth };
    }),

    update: jest.fn(async ({ where, data }: { where: { userId: string }; data: Record<string, any> }) => {
      const growth = this.userGrowthRows.find((row) => row.userId === where.userId);
      if (!growth) throw new Error('User growth not found.');
      applyGrowthUpdate(growth, data);
      return { ...growth };
    }),
  };

  classDefinition = {
    findMany: jest.fn(async ({ where }: { where?: Record<string, any> } = {}) => {
      const keys = where?.classKey?.in as string[] | undefined;
      return keys
        ? this.classDefinitions.filter((definition) => keys.includes(definition.classKey))
        : this.classDefinitions;
    }),
  };

  userClassUnlock = {
    findMany: jest.fn(async ({ where }: { where: Record<string, any> }) => {
      const classIds = where.classId?.in as string[] | undefined;
      return this.classUnlocks.filter(
        (unlock) =>
          unlock.userId === where.userId && (!classIds || classIds.includes(unlock.classId)),
      );
    }),

    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const unlock = { unlockedAt: new Date('2026-05-11T12:00:00.000Z'), ...data };
      this.classUnlocks.push(unlock);
      return unlock;
    }),
  };

  notification = {
    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const notification = { id: `notification-${this.notifications.length + 1}`, ...data };
      this.notifications.push(notification);
      return notification;
    }),
  };

  quest = {
    findMany: jest.fn(async ({ where }: { where: Record<string, any> }) => {
      const questTypes = where.questType?.in as QuestType[] | undefined;
      return this.questDefinitions.filter(
        (quest) => quest.isActive === where.isActive && (!questTypes || questTypes.includes(quest.questType)),
      );
    }),
  };

  questProgressModel = {
    findUnique: jest.fn(async ({ where }: { where: Record<string, any> }) => {
      const key = where.userId_questId;
      return (
        this.questProgressRows.find((row) => row.userId === key.userId && row.questId === key.questId) ??
        null
      );
    }),

    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const progress = {
        id: `quest-progress-${this.questProgressRows.length + 1}`,
        progress: 0,
        status: QuestStatus.ACTIVE,
        startedAt: new Date('2026-05-11T00:00:00.000Z'),
        completedAt: null,
        claimedAt: null,
        ...data,
      };
      this.questProgressRows.push(progress);
      return progress;
    }),

    update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, any> }) => {
      const progress = this.questProgressRows.find((row) => row.id === where.id);
      if (!progress) throw new Error('Quest progress not found.');
      Object.assign(progress, data);
      return progress;
    }),
  };

  feedPost = {
    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const post = {
        id: `feed-post-${this.feedPosts.length + 1}`,
        createdAt: new Date('2026-05-11T12:00:00.000Z'),
        deletedAt: null,
        ...data,
      };
      this.feedPosts.push(post);
      return post;
    }),

    findMany: jest.fn(async ({ where }: { where: Record<string, any> }) => {
      return this.feedPosts
        .filter((post) => matchesFeedPostWhere(post, where))
        .map((post) => ({
          ...post,
          user: this.users.find((user) => user.id === post.userId),
          reactions: [],
        }));
    }),
  };

  eventLog = {
    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const event = {
        id: `event-${this.eventLogs.length + 1}`,
        occurredAt: new Date('2026-05-11T12:00:00.000Z'),
        ...data,
      };
      this.eventLogs.push(event);
      return event;
    }),
  };

  block = {
    findMany: jest.fn(async () => this.blocks),
  };

  get questProgressDelegate() {
    return this.questProgressModel;
  }

  decorateHabit(habit: Record<string, any>, include?: Record<string, any>) {
    const result: Record<string, any> = { ...habit };
    if (include?.schedule) {
      result.schedule = this.schedules.find((schedule) => schedule.habitId === habit.id) ?? null;
    }
    if (include?.logs) {
      result.logs = this.habitLogs.filter(
        (log) =>
          log.userId === include.logs.where.userId &&
          log.habitId === habit.id &&
          sameDate(log.scheduledDate, include.logs.where.scheduledDate),
      );
    }
    return result;
  }
}

Object.defineProperty(InMemoryQuestoryDb.prototype, 'questProgress', {
  get(this: InMemoryQuestoryDb) {
    return this.questProgressDelegate;
  },
});

function makeGrowth(input: GrowthSeed): Required<GrowthSeed> & { updatedAt: Date } {
  return {
    userId: input.userId,
    totalExp: input.totalExp ?? 0,
    level: input.level ?? 1,
    intExp: input.intExp ?? 0,
    strExp: input.strExp ?? 0,
    vitExp: input.vitExp ?? 0,
    wisExp: input.wisExp ?? 0,
    chaExp: input.chaExp ?? 0,
    creExp: input.creExp ?? 0,
    dexExp: input.dexExp ?? 0,
    gold: input.gold ?? 0,
    updatedAt: new Date('2026-05-01T00:00:00.000Z'),
  };
}

function matchesHabitWhere(habit: Record<string, any>, where: Record<string, any>) {
  if (where.id !== undefined && habit.id !== where.id) return false;
  if (where.userId !== undefined && habit.userId !== where.userId) return false;
  if (where.archivedAt === null && habit.archivedAt !== null) return false;
  return true;
}

function matchesHabitLogWhere(log: Record<string, any>, where: Record<string, any>) {
  if (where.userId !== undefined && log.userId !== where.userId) return false;
  if (where.habitId !== undefined && log.habitId !== where.habitId) return false;
  if (where.statType !== undefined && log.statType !== where.statType) return false;
  if (where.scheduledDate !== undefined && !sameDate(log.scheduledDate, where.scheduledDate)) {
    return false;
  }
  return true;
}

function matchesFeedPostWhere(post: Record<string, any>, where: Record<string, any>) {
  if (where.deletedAt === null && post.deletedAt !== null) return false;
  if (where.userId?.notIn?.includes(post.userId)) return false;
  if (where.visibility !== undefined && post.visibility !== where.visibility) return false;
  if (where.OR) {
    return where.OR.some((condition: Record<string, any>) => matchesFeedPostWhere(post, condition));
  }
  if (where.userId !== undefined && typeof where.userId === 'string' && post.userId !== where.userId) {
    return false;
  }
  return true;
}

function sameDate(left: Date, right: Date) {
  return left.toISOString().slice(0, 10) === right.toISOString().slice(0, 10);
}

function makeHabitLog(
  userId: string,
  habitId: string,
  scheduledDate: string,
  expGained: number,
  statType: string,
) {
  return {
    id: `seed-log-${scheduledDate}`,
    userId,
    habitId,
    scheduledDate: new Date(`${scheduledDate}T00:00:00.000Z`),
    completedAt: new Date(`${scheduledDate}T12:00:00.000Z`),
    expGained,
    statType,
    clientNote: null,
    metadata: {},
  };
}

function applyGrowthUpdate(growth: Record<string, any>, data: Record<string, any>) {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'object' && value && 'increment' in value) {
      growth[key] += value.increment;
    } else {
      growth[key] = value;
    }
  }
  growth.updatedAt = new Date('2026-05-11T12:00:00.000Z');
}
