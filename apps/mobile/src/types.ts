export type StatType = 'INT' | 'STR' | 'VIT' | 'WIS' | 'CHA' | 'CRE' | 'DEX';
export type Frequency = 'daily' | 'weekly';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'epic';
export type Visibility = 'private' | 'party_only' | 'friends' | 'public';
export type QuestStatus = 'active' | 'completed' | 'claimed' | 'expired';
export type FeedScope = 'public' | 'friends' | 'party' | 'mine';
export type FeedEventType = 'habit_completed' | 'level_up' | 'class_unlocked' | 'quest_completed';
export type ReactionType = 'cheer' | 'respect' | 'fire';

export type UserSummary = {
  id: string;
  email: string;
  nickname: string;
  avatar_seed: string;
  level: number;
  active_class_key: string | null;
};

export type Profile = {
  nickname: string;
  avatar_seed: string;
  default_visibility: Visibility;
  timezone: string;
};

export type StatSummary = {
  exp: number;
  level: number;
};

export type GrowthSummary = {
  level: number;
  total_exp: number;
  next_level_exp: number;
  exp_to_next_level: number;
  stats: Record<StatType, StatSummary>;
};

export type MeResponse = {
  user: UserSummary;
  profile: Profile;
  growth: GrowthSummary;
};

export type Habit = {
  id: string;
  title: string;
  category: string;
  stat_type: StatType;
  frequency: Frequency;
  difficulty: Difficulty;
  visibility: Visibility;
  weekdays: number[];
  created_at: string;
};

export type TodayHabit = Habit & {
  scheduled_date: string;
  completed: boolean;
  completed_at: string | null;
};

export type CreateHabitRequest = {
  title: string;
  category: string;
  stat_type: StatType;
  frequency: Frequency;
  difficulty: Difficulty;
  visibility?: Visibility;
  weekdays?: number[];
};

export type CompleteHabitRequest = {
  scheduled_date?: string;
  client_note?: string;
};

export type HabitLog = {
  id: string;
  habit_id: string;
  scheduled_date: string;
  completed_at: string;
  exp_gained: number;
};

export type ClassState = {
  id: string;
  key: string;
  name: string;
  unlocked: boolean;
  selected: boolean;
  requirements: Partial<Record<StatType, number>>;
  missing: Partial<Record<StatType, number>>;
  progress_summary: string;
};

export type QuestProgress = {
  id: string;
  quest_id: string;
  quest_key: string;
  title: string;
  progress: number;
  target: number;
  status: QuestStatus;
  reward: Record<string, unknown>;
};

export type CompleteHabitResponse = {
  habit_log: HabitLog;
  exp_gained: number;
  stat_type: StatType;
  growth: GrowthSummary;
  unlocked_classes: ClassState[];
  quest_updates: QuestProgress[];
};

export type AuthResponse = {
  access_token: string;
  refresh_token?: string;
  user: UserSummary;
};

export type SignUpRequest = {
  email: string;
  password: string;
  nickname: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type UpdateProfileRequest = {
  nickname?: string;
  avatar_seed?: string;
  default_visibility?: Visibility;
  timezone?: string;
};

export type QuestClaimResponse = {
  quest_progress: QuestProgress;
  reward: Record<string, unknown>;
};

export type PublicUser = {
  id: string;
  nickname: string;
  avatar_seed: string;
};

export type FeedPost = {
  id: string;
  user: PublicUser;
  event_type: FeedEventType;
  message: string;
  visibility: Visibility;
  created_at: string;
  reaction_counts: Partial<Record<ReactionType, number>>;
};

export type Reaction = {
  id: string;
  post_id: string;
  reaction_type: ReactionType;
  created_at: string;
};

export type CreateReportRequest = {
  target_user_id?: string;
  target_post_id?: string;
  reason: 'spam' | 'harassment' | 'privacy' | 'inappropriate' | 'other';
  description?: string;
};

export type QuestoryApi = {
  signUp(input: SignUpRequest): Promise<AuthResponse>;
  login(input: LoginRequest): Promise<AuthResponse>;
  me(): Promise<MeResponse>;
  updateProfile(input: UpdateProfileRequest): Promise<Profile>;
  listTodayHabits(date?: string): Promise<{ date: string; items: TodayHabit[] }>;
  createHabit(input: CreateHabitRequest): Promise<Habit>;
  completeHabit(habitId: string, input: CompleteHabitRequest): Promise<CompleteHabitResponse>;
  getGrowthSummary(): Promise<GrowthSummary>;
  listClasses(): Promise<{ items: ClassState[] }>;
  selectClass(classId: string): Promise<ClassState>;
  listQuests(): Promise<{ items: QuestProgress[] }>;
  claimQuestReward(questId: string): Promise<QuestClaimResponse>;
  listFeed(scope?: FeedScope): Promise<{ items: FeedPost[] }>;
  createReaction(postId: string, input: { reaction_type: ReactionType }): Promise<Reaction>;
  submitReport(input: CreateReportRequest): Promise<void>;
  blockUser(blockedUserId: string): Promise<void>;
  requestAccountDeletion(): Promise<void>;
  logout(): Promise<void>;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
