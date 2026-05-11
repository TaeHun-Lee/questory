import {
  ApiError,
  AuthResponse,
  ClassState,
  CompleteHabitRequest,
  CompleteHabitResponse,
  CreateReportRequest,
  CreateHabitRequest,
  Difficulty,
  FeedPost,
  FeedScope,
  Frequency,
  GrowthSummary,
  Habit,
  LoginRequest,
  MeResponse,
  Profile,
  QuestClaimResponse,
  QuestProgress,
  QuestoryApi,
  Reaction,
  ReactionType,
  SignUpRequest,
  StatType,
  TodayHabit,
  UpdateProfileRequest,
  Visibility,
} from './types.js';

const STORAGE_KEY = 'questory.mobile.mock';
const MOCK_TOKEN = 'mock-access-token';
const STAT_KEYS: StatType[] = ['INT', 'STR', 'VIT', 'WIS', 'CHA', 'CRE', 'DEX'];
const BASE_EXP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  normal: 25,
  hard: 50,
  epic: 80,
};

type ClassStateWithoutProgress = Omit<ClassState, 'missing' | 'progress_summary'>;

type HabitLog = {
  id: string;
  habit_id: string;
  scheduled_date: string;
  completed_at: string;
  exp_gained: number;
};

type MockState = {
  authenticated: boolean;
  user: MeResponse['user'];
  profile: Profile;
  growth: GrowthSummary;
  habits: Habit[];
  habitLogs: HabitLog[];
  classes: ClassState[];
  quests: QuestProgress[];
  feedPosts: FeedPost[];
  reports: CreateReportRequest[];
  blockedUserIds: string[];
  counters: Record<string, number>;
};

export function createMockAdapter(): QuestoryApi {
  return new MockAdapter();
}

class MockAdapter implements QuestoryApi {
  private state = loadState();

  async signUp(input: SignUpRequest): Promise<AuthResponse> {
    if (input.password.length < 8) {
      throw new ApiError(400, '비밀번호는 8자 이상이어야 합니다.');
    }
    this.state = createInitialState({
      email: input.email,
      nickname: input.nickname,
      authenticated: true,
      withStarterHabit: false,
    });
    saveState(this.state);
    return delay({
      access_token: MOCK_TOKEN,
      user: this.state.user,
    });
  }

  async login(input: LoginRequest): Promise<AuthResponse> {
    if (!input.email || !input.password) {
      throw new ApiError(401, '이메일과 비밀번호를 확인해주세요.');
    }
    this.state = createInitialState({
      email: input.email,
      nickname: this.state.profile.nickname || '하루모험가',
      authenticated: true,
      withStarterHabit: true,
    });
    saveState(this.state);
    return delay({
      access_token: MOCK_TOKEN,
      user: this.state.user,
    });
  }

  async me(): Promise<MeResponse> {
    this.ensureAuthenticated();
    return delay(this.toMe());
  }

  async updateProfile(input: UpdateProfileRequest): Promise<Profile> {
    this.ensureAuthenticated();
    this.state.profile = {
      ...this.state.profile,
      ...input,
      default_visibility: input.default_visibility ?? this.state.profile.default_visibility,
    };
    this.state.user = {
      ...this.state.user,
      nickname: this.state.profile.nickname,
      avatar_seed: this.state.profile.avatar_seed,
    };
    saveState(this.state);
    return delay(this.state.profile);
  }

  async listTodayHabits(date = currentDateForTimezone(this.state.profile.timezone)) {
    this.ensureAuthenticated();
    const items = this.state.habits
      .filter((habit) => isDue(habit, date))
      .map((habit): TodayHabit => {
        const log = this.findHabitLog(habit.id, date);
        return {
          ...habit,
          scheduled_date: date,
          completed: Boolean(log),
          completed_at: log?.completed_at ?? null,
        };
      });
    return delay({ date, items });
  }

  async createHabit(input: CreateHabitRequest): Promise<Habit> {
    this.ensureAuthenticated();
    if (!input.title.trim()) {
      throw new ApiError(400, '습관 이름을 입력해주세요.');
    }
    const now = new Date().toISOString();
    const habit: Habit = {
      id: this.nextId('habit'),
      title: input.title.trim(),
      category: input.category.trim() || 'routine',
      stat_type: input.stat_type,
      frequency: input.frequency,
      difficulty: input.difficulty,
      visibility: input.visibility ?? 'private',
      weekdays: resolveWeekdays(input.frequency, input.weekdays),
      created_at: now,
    };
    this.state.habits.push(habit);
    saveState(this.state);
    return delay(habit);
  }

  async completeHabit(
    habitId: string,
    input: CompleteHabitRequest,
  ): Promise<CompleteHabitResponse> {
    this.ensureAuthenticated();
    const habit = this.state.habits.find((item) => item.id === habitId);
    if (!habit) throw new ApiError(404, '습관을 찾을 수 없습니다.');

    const scheduledDate = input.scheduled_date ?? currentDateForTimezone(this.state.profile.timezone);
    if (!isDue(habit, scheduledDate)) {
      throw new ApiError(400, '오늘 예정된 습관이 아닙니다.');
    }
    if (this.findHabitLog(habitId, scheduledDate)) {
      throw new ApiError(409, '이미 오늘 완료했습니다.');
    }

    const expGained = BASE_EXP_BY_DIFFICULTY[habit.difficulty];
    const log: HabitLog = {
      id: this.nextId('habit-log'),
      habit_id: habit.id,
      scheduled_date: scheduledDate,
      completed_at: new Date().toISOString(),
      exp_gained: expGained,
    };
    this.state.habitLogs.push(log);
    this.state.growth = applyGrowth(this.state.growth, habit.stat_type, expGained);

    const unlockedClasses = recalculateClassUnlocks(this.state);
    const questUpdates = applyQuestProgress(this.state);
    createCompletionFeedPost(this.state, habit, expGained);
    this.syncUserFromGrowth();
    saveState(this.state);

    return delay({
      habit_log: log,
      exp_gained: expGained,
      stat_type: habit.stat_type,
      growth: this.state.growth,
      unlocked_classes: unlockedClasses,
      quest_updates: questUpdates,
    });
  }

  async getGrowthSummary(): Promise<GrowthSummary> {
    this.ensureAuthenticated();
    return delay(this.state.growth);
  }

  async listClasses(): Promise<{ items: ClassState[] }> {
    this.ensureAuthenticated();
    return delay({ items: this.state.classes });
  }

  async selectClass(classId: string): Promise<ClassState> {
    this.ensureAuthenticated();
    const selected = this.state.classes.find((item) => item.id === classId);
    if (!selected) throw new ApiError(404, '직업을 찾을 수 없습니다.');
    if (!selected.unlocked) throw new ApiError(403, '아직 해금되지 않은 직업입니다.');

    this.state.classes = this.state.classes.map((item) => ({
      ...item,
      selected: item.id === classId,
    }));
    this.state.user.active_class_key = selected.key;
    saveState(this.state);
    return delay({ ...selected, selected: true });
  }

  async listQuests(): Promise<{ items: QuestProgress[] }> {
    this.ensureAuthenticated();
    return delay({ items: this.state.quests });
  }

  async claimQuestReward(questId: string): Promise<QuestClaimResponse> {
    this.ensureAuthenticated();
    const quest = this.state.quests.find((item) => item.quest_id === questId || item.id === questId);
    if (!quest) throw new ApiError(404, '퀘스트를 찾을 수 없습니다.');
    if (quest.status !== 'completed') {
      throw new ApiError(409, '아직 수령할 수 없는 보상입니다.');
    }
    quest.status = 'claimed';
    const bonusExp = typeof quest.reward.bonus_exp === 'number' ? quest.reward.bonus_exp : 0;
    if (bonusExp > 0) {
      this.state.growth = applyGrowth(this.state.growth, 'WIS', bonusExp);
      this.syncUserFromGrowth();
      recalculateClassUnlocks(this.state);
    }
    saveState(this.state);
    return delay({
      quest_progress: quest,
      reward: quest.reward,
    });
  }

  async listFeed(scope: FeedScope = 'public'): Promise<{ items: FeedPost[] }> {
    this.ensureAuthenticated();
    const items = this.state.feedPosts
      .filter((post) => !this.state.blockedUserIds.includes(post.user.id))
      .filter((post) => isVisibleInScope(post, scope, this.state.user.id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return delay({ items });
  }

  async createReaction(
    postId: string,
    input: { reaction_type: ReactionType },
  ): Promise<Reaction> {
    this.ensureAuthenticated();
    const post = this.state.feedPosts.find((item) => item.id === postId);
    if (!post) throw new ApiError(404, '피드 항목을 찾을 수 없습니다.');
    post.reaction_counts[input.reaction_type] = (post.reaction_counts[input.reaction_type] ?? 0) + 1;
    const reaction: Reaction = {
      id: this.nextId('reaction'),
      post_id: postId,
      reaction_type: input.reaction_type,
      created_at: new Date().toISOString(),
    };
    saveState(this.state);
    return delay(reaction);
  }

  async submitReport(input: CreateReportRequest): Promise<void> {
    this.ensureAuthenticated();
    this.state.reports.push(input);
    saveState(this.state);
    return delay(undefined);
  }

  async blockUser(blockedUserId: string): Promise<void> {
    this.ensureAuthenticated();
    if (!this.state.blockedUserIds.includes(blockedUserId)) {
      this.state.blockedUserIds.push(blockedUserId);
      saveState(this.state);
    }
    return delay(undefined);
  }

  async requestAccountDeletion(): Promise<void> {
    this.ensureAuthenticated();
    this.state.authenticated = false;
    saveState(this.state);
    return delay(undefined);
  }

  async logout(): Promise<void> {
    this.state.authenticated = false;
    saveState(this.state);
    return delay(undefined);
  }

  private ensureAuthenticated() {
    if (!this.state.authenticated) {
      throw new ApiError(401, '로그인이 필요합니다.');
    }
  }

  private findHabitLog(habitId: string, scheduledDate: string) {
    return this.state.habitLogs.find(
      (log) => log.habit_id === habitId && log.scheduled_date === scheduledDate,
    );
  }

  private nextId(prefix: string) {
    const next = (this.state.counters[prefix] ?? 0) + 1;
    this.state.counters[prefix] = next;
    return `${prefix}-${next}`;
  }

  private syncUserFromGrowth() {
    this.state.user = {
      ...this.state.user,
      level: this.state.growth.level,
      active_class_key: this.state.classes.find((item) => item.selected)?.key ?? null,
    };
  }

  private toMe(): MeResponse {
    return {
      user: this.state.user,
      profile: this.state.profile,
      growth: this.state.growth,
    };
  }
}

function createInitialState(input: {
  email: string;
  nickname: string;
  authenticated: boolean;
  withStarterHabit: boolean;
}): MockState {
  const growth = createGrowth(80, { INT: 1160 });
  const today = currentDateForTimezone('Asia/Seoul');
  const starterHabit: Habit = {
    id: 'habit-1',
    title: '책 20분 읽기',
    category: 'learning',
    stat_type: 'INT',
    frequency: 'daily',
    difficulty: 'normal',
    visibility: 'private',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    created_at: new Date().toISOString(),
  };

  return {
    authenticated: input.authenticated,
    user: {
      id: 'mock-user-1',
      email: input.email,
      nickname: input.nickname,
      avatar_seed: 'seed-forest',
      level: growth.level,
      active_class_key: null,
    },
    profile: {
      nickname: input.nickname,
      avatar_seed: 'seed-forest',
      default_visibility: 'private',
      timezone: 'Asia/Seoul',
    },
    growth,
    habits: input.withStarterHabit ? [starterHabit] : [],
    habitLogs: [],
    classes: createClassStates(growth),
    quests: [
      {
        id: 'quest-progress-1',
        quest_id: 'quest-daily-first',
        quest_key: 'daily_first_steps',
        title: '오늘 습관 1개 완료',
        progress: 0,
        target: 1,
        status: 'active',
        reward: { bonus_exp: 5, gold: 20 },
      },
      {
        id: 'quest-progress-2',
        quest_id: 'quest-weekly-five',
        quest_key: 'weekly_builder',
        title: '이번 주 습관 5개 완료',
        progress: 2,
        target: 5,
        status: 'active',
        reward: { bonus_exp: 25, badge: 'weekly_builder' },
      },
    ],
    feedPosts: [
      {
        id: 'feed-1',
        user: {
          id: 'mock-user-2',
          nickname: '길벗',
          avatar_seed: 'seed-river',
        },
        event_type: 'habit_completed',
        message: '길벗님이 아침 산책 습관을 완료했습니다.',
        visibility: 'public',
        created_at: new Date().toISOString(),
        reaction_counts: { cheer: 2 },
      },
    ],
    reports: [],
    blockedUserIds: [],
    counters: {
      habit: input.withStarterHabit ? 1 : 0,
      'habit-log': 0,
      feed: 1,
      reaction: 0,
    },
  };
}

function loadState(): MockState {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const state = createInitialState({
      email: 'demo@questory.local',
      nickname: '하루모험가',
      authenticated: false,
      withStarterHabit: true,
    });
    saveState(state);
    return state;
  }

  try {
    return normalizeStoredState(JSON.parse(stored) as Partial<MockState>);
  } catch {
    const state = createInitialState({
      email: 'demo@questory.local',
      nickname: '하루모험가',
      authenticated: false,
      withStarterHabit: true,
    });
    saveState(state);
    return state;
  }
}

function normalizeStoredState(stored: Partial<MockState>): MockState {
  const fallback = createInitialState({
    email: 'demo@questory.local',
    nickname: '하루모험가',
    authenticated: false,
    withStarterHabit: true,
  });
  const growth = stored.growth ?? fallback.growth;
  return {
    ...fallback,
    ...stored,
    user: { ...fallback.user, ...stored.user },
    profile: { ...fallback.profile, ...stored.profile },
    growth,
    habits: stored.habits ?? fallback.habits,
    habitLogs: stored.habitLogs ?? fallback.habitLogs,
    classes: (stored.classes ?? fallback.classes).map((classState) =>
      toClassStateWithProgress(classState, growth),
    ),
    quests: stored.quests ?? fallback.quests,
    feedPosts: stored.feedPosts ?? fallback.feedPosts,
    reports: stored.reports ?? fallback.reports,
    blockedUserIds: stored.blockedUserIds ?? fallback.blockedUserIds,
    counters: { ...fallback.counters, ...stored.counters },
  };
}

function saveState(state: MockState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createGrowth(totalExp = 0, statExp: Partial<Record<StatType, number>> = {}): GrowthSummary {
  const stats = STAT_KEYS.reduce(
    (acc, key) => ({
      ...acc,
      [key]: {
        exp: statExp[key] ?? 0,
        level: statLevelFromExp(statExp[key] ?? 0),
      },
    }),
    {} as Record<StatType, { exp: number; level: number }>,
  );
  return normalizeGrowth({
    level: 1,
    total_exp: totalExp,
    next_level_exp: 100,
    exp_to_next_level: 100,
    stats,
  });
}

function applyGrowth(growth: GrowthSummary, statType: StatType, expGained: number): GrowthSummary {
  const next = clone(growth);
  next.total_exp += expGained;
  next.stats[statType].exp += expGained;
  next.stats[statType].level = statLevelFromExp(next.stats[statType].exp);
  return normalizeGrowth(next);
}

function normalizeGrowth(growth: GrowthSummary): GrowthSummary {
  let level = 1;
  while (growth.total_exp >= cumulativeNextLevelExp(level)) {
    level += 1;
  }
  const nextLevelExp = cumulativeNextLevelExp(level);
  return {
    ...growth,
    level,
    next_level_exp: nextLevelExp,
    exp_to_next_level: Math.max(0, nextLevelExp - growth.total_exp),
  };
}

function cumulativeNextLevelExp(level: number): number {
  return (level * (level + 1) * 100) / 2;
}

function statLevelFromExp(exp: number): number {
  return Math.floor(exp / 300) + 1;
}

function createClassStates(growth: GrowthSummary): ClassState[] {
  const definitions: Array<Pick<ClassState, 'id' | 'key' | 'name' | 'requirements'>> = [
    { id: 'class-scholar', key: 'scholar', name: 'Scholar', requirements: { INT: 5 } },
    { id: 'class-warrior', key: 'warrior', name: 'Warrior', requirements: { STR: 5 } },
    { id: 'class-sage', key: 'sage', name: 'Sage', requirements: { WIS: 5 } },
    { id: 'class-bard', key: 'bard', name: 'Bard', requirements: { CHA: 4, CRE: 3 } },
    { id: 'class-ranger', key: 'ranger', name: 'Ranger', requirements: { STR: 3, DEX: 4 } },
    { id: 'class-alchemist', key: 'alchemist', name: 'Alchemist', requirements: { INT: 3, VIT: 4 } },
    { id: 'class-architect', key: 'architect', name: 'Architect', requirements: { INT: 3, DEX: 5 } },
  ];

  return definitions.map((definition) =>
    toClassStateWithProgress({
      ...definition,
      unlocked: requirementsMet(definition.requirements, growth),
      selected: false,
    }, growth),
  );
}

function recalculateClassUnlocks(state: MockState): ClassState[] {
  const newlyUnlocked: ClassState[] = [];
  state.classes = state.classes.map((classState) => {
    if (classState.unlocked || !requirementsMet(classState.requirements, state.growth)) {
      return toClassStateWithProgress(classState, state.growth);
    }
    const unlocked = toClassStateWithProgress({ ...classState, unlocked: true }, state.growth);
    newlyUnlocked.push(unlocked);
    return unlocked;
  });
  if (!state.classes.some((item) => item.selected)) {
    const firstUnlocked = state.classes.find((item) => item.unlocked);
    if (firstUnlocked) {
      state.classes = state.classes.map((item) => ({
        ...item,
        selected: item.id === firstUnlocked.id,
      }));
      state.user.active_class_key = firstUnlocked.key;
    }
  }
  return newlyUnlocked;
}

function toClassStateWithProgress(
  classState: ClassStateWithoutProgress,
  growth: GrowthSummary,
): ClassState {
  const missing = classState.unlocked ? {} : missingRequirements(classState.requirements, growth);
  return {
    ...classState,
    missing,
    progress_summary: classState.unlocked
      ? `${classState.name} 해금됨`
      : progressSummary(classState.name, missing),
  };
}

function missingRequirements(
  requirements: Partial<Record<StatType, number>>,
  growth: GrowthSummary,
): Partial<Record<StatType, number>> {
  return Object.fromEntries(
    Object.entries(requirements).flatMap(([stat, required]) => {
      const key = stat as StatType;
      const missing = Math.max(0, (required ?? 0) - growth.stats[key].level);
      return missing > 0 ? [[key, missing]] : [];
    }),
  ) as Partial<Record<StatType, number>>;
}

function progressSummary(name: string, missing: Partial<Record<StatType, number>>): string {
  const parts = Object.entries(missing).map(([stat, level]) => `${stat} 레벨 ${level}`);
  return parts.length
    ? `${name} 해금까지 ${parts.join(', ')} 남았습니다.`
    : `${name} 해금 조건을 충족했습니다.`;
}

function requirementsMet(
  requirements: Partial<Record<StatType, number>>,
  growth: GrowthSummary,
): boolean {
  return Object.entries(requirements).every(([stat, required]) => {
    return growth.stats[stat as StatType].level >= (required ?? 0);
  });
}

function applyQuestProgress(state: MockState): QuestProgress[] {
  const updates: QuestProgress[] = [];
  state.quests = state.quests.map((quest) => {
    if (quest.status !== 'active') return quest;
    const progress = Math.min(quest.target, quest.progress + 1);
    const status: QuestProgress['status'] = progress >= quest.target ? 'completed' : 'active';
    const updated = { ...quest, progress, status };
    updates.push(updated);
    return updated;
  });
  return updates;
}

function createCompletionFeedPost(state: MockState, habit: Habit, expGained: number) {
  if (habit.visibility === 'private') return;

  state.feedPosts.push({
    id: `feed-${(state.counters.feed ?? 0) + 1}`,
    user: {
      id: state.user.id,
      nickname: state.profile.nickname,
      avatar_seed: state.profile.avatar_seed,
    },
    event_type: 'habit_completed',
    message: `${state.profile.nickname}님이 ${habit.title} 습관을 완료했습니다. ${habit.stat_type} +${expGained}`,
    visibility: habit.visibility,
    created_at: new Date().toISOString(),
    reaction_counts: {},
  });
  state.counters.feed = (state.counters.feed ?? 0) + 1;
}

function isVisibleInScope(post: FeedPost, scope: FeedScope, currentUserId: string): boolean {
  if (scope === 'mine') return post.user.id === currentUserId;
  if (scope === 'public') return post.visibility === 'public';
  if (scope === 'friends') return post.visibility === 'friends' || post.visibility === 'public';
  return (
    post.visibility === 'party_only' ||
    post.visibility === 'friends' ||
    post.visibility === 'public'
  );
}

function resolveWeekdays(frequency: Frequency, weekdays: number[] | undefined): number[] {
  if (frequency === 'daily') return [0, 1, 2, 3, 4, 5, 6];
  if (weekdays?.length) return weekdays;
  return [weekdayFromDate(currentDateForTimezone('Asia/Seoul'))];
}

function isDue(habit: Habit, date: string): boolean {
  if (habit.frequency === 'daily') return true;
  return habit.weekdays.includes(weekdayFromDate(date));
}

function weekdayFromDate(date: string): number {
  return new Date(`${date}T00:00:00.000Z`).getUTCDay();
}

function currentDateForTimezone(timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function clone<T>(value: T): T {
  if (value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(clone(value)), 180);
  });
}
