import { createMockAdapter } from './mockAdapter.js';
import {
  ApiError,
  AuthResponse,
  CompleteHabitRequest,
  CompleteHabitResponse,
  CreateHabitRequest,
  GrowthSummary,
  Habit,
  LoginRequest,
  MeResponse,
  Profile,
  QuestClaimResponse,
  QuestProgress,
  QuestoryApi,
  SignUpRequest,
  TodayHabit,
  UpdateProfileRequest,
  ClassState,
  CreateReportRequest,
  FeedPost,
  FeedScope,
  Reaction,
  ReactionType,
} from './types.js';

const API_BASE_URL_KEY = 'questory.apiBaseUrl';
const TOKEN_KEY = 'questory.accessToken';

export function createApiClient(): QuestoryApi {
  const baseUrl = localStorage.getItem(API_BASE_URL_KEY);
  return baseUrl ? new HttpAdapter(baseUrl) : createMockAdapter();
}

class HttpAdapter implements QuestoryApi {
  private token = localStorage.getItem(TOKEN_KEY);

  constructor(private readonly baseUrl: string) {}

  async signUp(input: SignUpRequest): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: input,
      auth: false,
    });
    this.setToken(response.access_token);
    return response;
  }

  async login(input: LoginRequest): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      auth: false,
    });
    this.setToken(response.access_token);
    return response;
  }

  me(): Promise<MeResponse> {
    return this.request<MeResponse>('/me');
  }

  async updateProfile(input: UpdateProfileRequest): Promise<Profile> {
    return this.request<Profile>('/me/profile', {
      method: 'PATCH',
      body: input,
    });
  }

  listTodayHabits(date?: string): Promise<{ date: string; items: TodayHabit[] }> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.request<{ date: string; items: TodayHabit[] }>(`/habits/today${query}`);
  }

  createHabit(input: CreateHabitRequest): Promise<Habit> {
    return this.request<Habit>('/habits', {
      method: 'POST',
      body: input,
    });
  }

  completeHabit(
    habitId: string,
    input: CompleteHabitRequest,
  ): Promise<CompleteHabitResponse> {
    return this.request<CompleteHabitResponse>(`/habits/${habitId}/complete`, {
      method: 'POST',
      body: input,
    });
  }

  getGrowthSummary(): Promise<GrowthSummary> {
    return this.request<GrowthSummary>('/growth/summary');
  }

  listClasses(): Promise<{ items: ClassState[] }> {
    return this.request<{ items: ClassState[] }>('/classes');
  }

  selectClass(classId: string): Promise<ClassState> {
    return this.request<ClassState>(`/classes/${classId}/select`, {
      method: 'POST',
    });
  }

  listQuests(): Promise<{ items: QuestProgress[] }> {
    return this.request<{ items: QuestProgress[] }>('/quests');
  }

  claimQuestReward(questId: string): Promise<QuestClaimResponse> {
    return this.request<QuestClaimResponse>(`/quests/${questId}/claim`, {
      method: 'POST',
    });
  }

  listFeed(scope: FeedScope = 'public'): Promise<{ items: FeedPost[] }> {
    return this.request<{ items: FeedPost[] }>(`/feed?scope=${encodeURIComponent(scope)}`);
  }

  createReaction(postId: string, input: { reaction_type: ReactionType }): Promise<Reaction> {
    return this.request<Reaction>(`/feed/${postId}/reactions`, {
      method: 'POST',
      body: input,
    });
  }

  async submitReport(input: CreateReportRequest): Promise<void> {
    await this.request('/reports', {
      method: 'POST',
      body: input,
    });
  }

  async blockUser(blockedUserId: string): Promise<void> {
    await this.request('/blocks', {
      method: 'POST',
      body: { blocked_user_id: blockedUserId },
    });
  }

  async requestAccountDeletion(): Promise<void> {
    await this.request<void>('/me', { method: 'DELETE' });
  }

  async logout(): Promise<void> {
    this.setToken(null);
  }

  private setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      auth?: boolean;
    } = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (options.auth !== false && this.token) headers.Authorization = `Bearer ${this.token}`;

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    if (!response.ok) {
      throw new ApiError(response.status, await readErrorMessage(response));
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(payload.message)) return payload.message.join(', ');
    return payload.message ?? response.statusText;
  } catch {
    return response.statusText;
  }
}
