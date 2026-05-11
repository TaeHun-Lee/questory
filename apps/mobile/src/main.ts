import { createApiClient } from './api.js';
import {
  ApiError,
  ClassState,
  CompleteHabitResponse,
  Difficulty,
  FeedPost,
  Frequency,
  GrowthSummary,
  MeResponse,
  QuestProgress,
  ReactionType,
  StatType,
  TodayHabit,
  Visibility,
} from './types.js';

type Screen =
  | 'onboarding'
  | 'today'
  | 'create'
  | 'result'
  | 'character'
  | 'classes'
  | 'quests'
  | 'community'
  | 'profile';

type AppState = {
  screen: Screen;
  authMode: 'login' | 'signup';
  loading: boolean;
  error: string | null;
  notice: string | null;
  me: MeResponse | null;
  today: { date: string; items: TodayHabit[] } | null;
  growth: GrowthSummary | null;
  classes: ClassState[] | null;
  quests: QuestProgress[] | null;
  feed: FeedPost[] | null;
  completion: CompleteHabitResponse | null;
};

const api = createApiClient();
const appElement = document.querySelector<HTMLDivElement>('#app');

if (!appElement) throw new Error('App root not found.');

const app = appElement;

const state: AppState = {
  screen: 'onboarding',
  authMode: 'login',
  loading: true,
  error: null,
  notice: null,
  me: null,
  today: null,
  growth: null,
  classes: null,
  quests: null,
  feed: null,
  completion: null,
};

const statLabels: Record<StatType, string> = {
  INT: '지성',
  STR: '근력',
  VIT: '체력',
  WIS: '통찰',
  CHA: '매력',
  CRE: '창의',
  DEX: '민첩',
};

const categoryOptions = [
  ['learning', '학습'],
  ['fitness', '운동'],
  ['health', '건강'],
  ['routine', '루틴'],
  ['reflection', '회고'],
];

void boot();

async function boot() {
  state.loading = true;
  render();

  try {
    state.me = await api.me();
    state.screen = 'today';
    await refreshDashboard();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) {
      state.error = messageForError(error);
    }
    state.screen = 'onboarding';
  } finally {
    state.loading = false;
    render();
  }
}

async function refreshDashboard() {
  const [today, growth, classes, quests, feed] = await Promise.all([
    api.listTodayHabits(),
    api.getGrowthSummary(),
    api.listClasses(),
    api.listQuests(),
    api.listFeed('public'),
  ]);
  state.today = today;
  state.growth = growth;
  state.classes = classes.items;
  state.quests = quests.items;
  state.feed = feed.items;
}

async function runAction(action: () => Promise<void>) {
  state.loading = true;
  state.error = null;
  state.notice = null;
  render();
  try {
    await action();
  } catch (error) {
    state.error = messageForError(error);
  } finally {
    state.loading = false;
    render();
  }
}

function render() {
  if (state.screen === 'onboarding') {
    app.innerHTML = renderOnboarding();
  } else {
    app.innerHTML = renderShell(renderCurrentScreen());
  }
  bindEvents();
}

function renderShell(content: string): string {
  const title = screenTitle(state.screen);
  return `
    <div class="mobile-shell">
      <header class="topbar">
        <div>
          <p class="eyebrow">Questory</p>
          <h1>${title}</h1>
        </div>
        <button class="ghost icon-button" type="button" data-screen="create" aria-label="새 습관 만들기">+</button>
      </header>
      ${state.notice ? `<div class="notice" role="status">${escapeHtml(state.notice)}</div>` : ''}
      <main class="screen">${content}</main>
      <nav class="tabbar" aria-label="주요 화면">
        ${tabButton('today', '오늘')}
        ${tabButton('character', '성장')}
        ${tabButton('quests', '퀘스트')}
        ${tabButton('community', '커뮤니티')}
        ${tabButton('profile', '내 정보')}
      </nav>
    </div>
  `;
}

function renderCurrentScreen(): string {
  if (state.loading) return renderLoading(screenTitle(state.screen));
  if (state.error) return renderError(state.error);

  switch (state.screen) {
    case 'today':
      return renderToday();
    case 'create':
      return renderCreateHabit();
    case 'result':
      return renderCompletionResult();
    case 'character':
      return renderCharacter();
    case 'classes':
      return renderClasses();
    case 'quests':
      return renderQuests();
    case 'community':
      return renderCommunity();
    case 'profile':
      return renderProfile();
    case 'onboarding':
      return renderOnboarding();
  }
}

function renderOnboarding(): string {
  const isSignup = state.authMode === 'signup';
  return `
    <div class="mobile-shell auth-shell">
      <main class="screen auth-screen">
        <section class="brand-panel">
          <p class="eyebrow">Questory</p>
          <h1>오늘의 습관을 성장으로</h1>
          <p>작은 완료를 EXP와 직업 해금으로 연결합니다.</p>
        </section>
        ${state.loading ? renderLoading('로그인') : ''}
        ${state.error ? renderError(state.error) : ''}
        <section class="panel">
          <div class="segmented" role="tablist" aria-label="인증 방식">
            <button type="button" class="${state.authMode === 'login' ? 'active' : ''}" data-auth-mode="login" aria-label="로그인 선택">로그인</button>
            <button type="button" class="${isSignup ? 'active' : ''}" data-auth-mode="signup" aria-label="가입 선택">가입</button>
          </div>
          <form data-auth-form>
            <label>
              이메일
              <input name="email" type="email" autocomplete="email" required value="demo@questory.local" aria-label="이메일" />
            </label>
            <label>
              비밀번호
              <input name="password" type="password" autocomplete="${isSignup ? 'new-password' : 'current-password'}" required minlength="8" value="questory1" aria-label="비밀번호" />
            </label>
            ${
              isSignup
                ? `<label>
                    닉네임
                    <input name="nickname" type="text" required minlength="2" maxlength="24" value="하루모험가" aria-label="닉네임" />
                  </label>`
                : ''
            }
            <button class="primary full" type="submit" aria-label="${isSignup ? '가입하고 시작하기' : '로그인하고 시작하기'}">
              ${isSignup ? '가입하고 시작' : '로그인'}
            </button>
          </form>
        </section>
      </main>
    </div>
  `;
}

function renderToday(): string {
  if (!state.today || !state.growth || !state.quests) return renderLoading('오늘의 습관');

  const completed = state.today.items.filter((habit) => habit.completed).length;
  const total = state.today.items.length;
  const activeQuest = state.quests.find((quest) => quest.status === 'active' || quest.status === 'completed');

  return `
    <section class="summary-band">
      <div>
        <p class="muted">${escapeHtml(state.today.date)}</p>
        <strong>${completed}/${total} 완료</strong>
      </div>
      ${progressBar(total === 0 ? 0 : completed, Math.max(total, 1), '오늘 진행률')}
    </section>
    ${
      activeQuest
        ? `<section class="compact-section">
            <h2>진행 중 퀘스트</h2>
            ${questRow(activeQuest)}
          </section>`
        : ''
    }
    <section class="list-section">
      <div class="section-header">
        <h2>오늘의 습관</h2>
        <button class="secondary" type="button" data-screen="create" aria-label="새 습관 만들기">새 습관</button>
      </div>
      ${
        state.today.items.length === 0
          ? renderEmpty('오늘 예정된 습관이 없습니다.', '작은 습관을 하나 만들어 보세요.', 'create', '습관 만들기')
          : state.today.items.map(habitCard).join('')
      }
    </section>
  `;
}

function renderCreateHabit(): string {
  return `
    <form class="panel form-stack" data-create-habit-form>
      <label>
        습관 이름
        <input name="title" type="text" required maxlength="80" placeholder="예: 책 20분 읽기" aria-label="습관 이름" />
      </label>
      <label>
        카테고리
        <select name="category" aria-label="카테고리">
          ${categoryOptions.map(([value, label]) => option(value, label)).join('')}
        </select>
      </label>
      <label>
        능력치
        <select name="stat_type" aria-label="능력치">
          ${statOptions('INT')}
        </select>
      </label>
      <label>
        주기
        <select name="frequency" aria-label="주기">
          ${option('daily', '매일', true)}
          ${option('weekly', '매주')}
        </select>
      </label>
      <label>
        난이도
        <select name="difficulty" aria-label="난이도">
          ${difficultyOptions('normal')}
        </select>
      </label>
      <label>
        공개 범위
        <select name="visibility" aria-label="공개 범위">
          ${visibilityOptions('private')}
        </select>
      </label>
      <button class="primary full" type="submit" aria-label="습관 저장">습관 저장</button>
    </form>
  `;
}

function renderCompletionResult(): string {
  if (!state.completion) {
    return renderEmpty(
      '완료 결과가 아직 없습니다.',
      '오늘 화면에서 습관을 완료하면 성장 결과가 표시됩니다.',
      'today',
      '오늘로 이동',
    );
  }

  const habit = state.today?.items.find((item) => item.id === state.completion?.habit_log.habit_id);
  const growth = state.completion.growth;
  const stat = state.completion.stat_type;
  const unlocks = state.completion.unlocked_classes;

  return `
    <section class="result-panel">
      <p class="eyebrow">완료</p>
      <h2>${escapeHtml(habit?.title ?? '습관')} 완료!</h2>
      <div class="reward-grid">
        <div><span>${stat}</span><strong>+${state.completion.exp_gained}</strong></div>
        <div><span>전체 EXP</span><strong>+${state.completion.exp_gained}</strong></div>
        <div><span>레벨</span><strong>Lv. ${growth.level}</strong></div>
      </div>
      <p class="muted">다음 레벨까지 ${growth.exp_to_next_level} EXP 남았습니다.</p>
      ${progressBar(growth.total_exp, growth.next_level_exp, '레벨 진행률')}
    </section>
    <section class="compact-section">
      <h2>퀘스트 진행</h2>
      ${
        state.completion.quest_updates.length === 0
          ? '<p class="muted">업데이트된 퀘스트가 없습니다.</p>'
          : state.completion.quest_updates.map(questRow).join('')
      }
    </section>
    <section class="compact-section">
      <h2>직업 해금</h2>
      ${
        unlocks.length === 0
          ? `<p class="muted">${escapeHtml(nextClassHint(stat, state.classes ?? [], growth))}</p>`
          : unlocks.map((item) => `<article class="list-card"><strong>${escapeHtml(item.name)}</strong><span>새 직업이 해금되었습니다.</span></article>`).join('')
      }
    </section>
  `;
}

function renderCharacter(): string {
  const growth = state.growth;
  if (!growth || !state.me || !state.classes) return renderLoading('캐릭터 성장');
  const activeClass = state.classes.find((item) => item.selected);

  return `
    <section class="character-head">
      <div class="avatar" aria-label="아바타">${escapeHtml(state.me.profile.avatar_seed.slice(-2).toUpperCase())}</div>
      <div>
        <p class="muted">${escapeHtml(state.me.profile.nickname)}</p>
        <h2>Lv. ${growth.level}${activeClass ? ` · ${escapeHtml(activeClass.name)}` : ''}</h2>
        ${progressBar(growth.total_exp, growth.next_level_exp, '전체 EXP')}
      </div>
    </section>
    <section class="stat-grid" aria-label="능력치 목록">
      ${Object.entries(growth.stats)
        .map(([stat, summary]) => {
          const key = stat as StatType;
          return `
            <article class="stat-card">
              <span>${key}</span>
              <strong>Lv. ${summary.level}</strong>
              <small>${escapeHtml(statLabels[key])} · ${summary.exp} EXP</small>
            </article>
          `;
        })
        .join('')}
    </section>
    <section class="compact-section">
      <div class="section-header">
        <h2>직업</h2>
        <button class="secondary" type="button" data-screen="classes" aria-label="직업 해금 화면">직업 보기</button>
      </div>
      <p class="muted">${activeClass ? `${escapeHtml(activeClass.name)} 활성화 중` : '해금 조건을 충족하면 직업을 선택할 수 있습니다.'}</p>
    </section>
  `;
}

function renderClasses(): string {
  if (!state.classes || !state.growth) return renderLoading('직업 해금');
  const classes = state.classes;
  const growth = state.growth;
  if (classes.length === 0) {
    return renderEmpty('직업 정의가 없습니다.', '성장 데이터가 준비되면 직업 상태가 표시됩니다.');
  }

  return `
    <section class="list-section">
      ${classes
        .map((classState) => {
          const missing = classState.progress_summary || missingRequirements(classState, growth);
          return `
            <article class="list-card class-card ${classState.unlocked ? 'unlocked' : 'locked'}">
              <div>
                <p class="muted">${classState.unlocked ? '해금됨' : '잠김'}</p>
                <h2>${escapeHtml(classState.name)}</h2>
                <span>${classState.unlocked ? '선택할 수 있습니다.' : escapeHtml(missing)}</span>
              </div>
              ${
                classState.unlocked
                  ? `<button class="${classState.selected ? 'secondary' : 'primary'}" type="button" data-select-class="${escapeHtml(classState.id)}" aria-label="${escapeHtml(classState.name)} 직업 선택" ${classState.selected ? 'disabled' : ''}>${classState.selected ? '활성' : '선택'}</button>`
                  : ''
              }
            </article>
          `;
        })
        .join('')}
    </section>
  `;
}

function renderQuests(): string {
  if (!state.quests) return renderLoading('퀘스트');
  if (state.quests.length === 0) {
    return renderEmpty('진행 중인 퀘스트가 없습니다.', '오늘 습관을 만들면 퀘스트가 준비됩니다.');
  }

  return `
    <section class="list-section">
      ${state.quests
        .map((quest) => `
          <article class="list-card quest-card">
            <div>
              <p class="muted">${statusLabel(quest.status)}</p>
              <h2>${escapeHtml(quest.title)}</h2>
              ${progressBar(quest.progress, quest.target, `${quest.title} 진행률`)}
            </div>
            <button class="secondary" type="button" data-claim-quest="${escapeHtml(quest.quest_id)}" aria-label="${escapeHtml(quest.title)} 보상 받기" ${quest.status !== 'completed' ? 'disabled' : ''}>보상</button>
          </article>
        `)
        .join('')}
    </section>
    <section class="compact-section">
      <h2>보상 기록</h2>
      <p class="muted">수령한 보상은 이 영역에 표시됩니다.</p>
    </section>
  `;
}

function renderCommunity(): string {
  if (!state.feed) return renderLoading('커뮤니티');
  if (state.feed.length === 0) {
    return renderEmpty(
      '볼 수 있는 피드가 없습니다.',
      '공개 가능한 완료 이벤트만 이곳에 표시됩니다.',
    );
  }

  return `
    <section class="list-section">
      ${state.feed
        .map((post) => `
          <article class="list-card feed-card">
            <div>
              <p class="muted">${escapeHtml(post.user.nickname)} · ${visibilityLabel(post.visibility)}</p>
              <h2>${escapeHtml(post.message)}</h2>
              <span>응원 ${post.reaction_counts.cheer ?? 0} · 존중 ${post.reaction_counts.respect ?? 0} · 불꽃 ${post.reaction_counts.fire ?? 0}</span>
            </div>
            <div class="feed-actions">
              <button class="secondary" type="button" data-react-post="${escapeHtml(post.id)}" data-reaction="cheer" aria-label="${escapeHtml(post.user.nickname)} 피드 응원">응원</button>
              <button class="secondary" type="button" data-report-post="${escapeHtml(post.id)}" aria-label="${escapeHtml(post.user.nickname)} 피드 신고">신고</button>
              <button class="secondary" type="button" data-block-user="${escapeHtml(post.user.id)}" aria-label="${escapeHtml(post.user.nickname)} 차단">차단</button>
            </div>
          </article>
        `)
        .join('')}
    </section>
  `;
}

function renderProfile(): string {
  if (!state.me) return renderLoading('내 정보');
  const profile = state.me.profile;

  return `
    <form class="panel form-stack" data-profile-form>
      <label>
        닉네임
        <input name="nickname" type="text" required minlength="2" maxlength="24" value="${escapeHtml(profile.nickname)}" aria-label="닉네임" />
      </label>
      <label>
        아바타 시드
        <input name="avatar_seed" type="text" value="${escapeHtml(profile.avatar_seed)}" aria-label="아바타 시드" />
      </label>
      <label>
        기본 공개 범위
        <select name="default_visibility" aria-label="기본 공개 범위">
          ${visibilityOptions(profile.default_visibility)}
        </select>
      </label>
      <label>
        시간대
        <input name="timezone" type="text" value="${escapeHtml(profile.timezone)}" aria-label="시간대" />
      </label>
      <button class="primary full" type="submit" aria-label="프로필 저장">프로필 저장</button>
    </form>
    <section class="compact-section">
      <h2>알림</h2>
      <p class="muted">알림 설정은 P0에서 자리만 준비합니다.</p>
    </section>
    <section class="compact-section danger-zone">
      <h2>계정</h2>
      <button class="secondary" type="button" data-action="logout" aria-label="로그아웃">로그아웃</button>
      <button class="danger" type="button" data-action="delete-account" aria-label="계정 삭제 요청">계정 삭제 요청</button>
      <p class="muted">약관 및 개인정보 처리방침 링크가 이 영역에 표시됩니다.</p>
    </section>
  `;
}

function habitCard(habit: TodayHabit): string {
  return `
    <article class="list-card habit-card ${habit.completed ? 'completed' : ''}">
      <div>
        <p class="muted">${escapeHtml(habit.category)} · ${visibilityLabel(habit.visibility)}</p>
        <h2>${escapeHtml(habit.title)}</h2>
        <span>${habit.stat_type} · ${difficultyLabel(habit.difficulty)} · ${habit.frequency === 'daily' ? '매일' : '매주'}</span>
      </div>
      <button class="${habit.completed ? 'secondary' : 'primary'}" type="button" data-complete-habit="${escapeHtml(habit.id)}" aria-label="${escapeHtml(habit.title)} 완료" ${habit.completed ? 'disabled' : ''}>
        ${habit.completed ? '완료됨' : '완료'}
      </button>
    </article>
  `;
}

function questRow(quest: QuestProgress): string {
  return `
    <article class="mini-row">
      <div>
        <strong>${escapeHtml(quest.title)}</strong>
        <span>${quest.progress}/${quest.target} · ${statusLabel(quest.status)}</span>
      </div>
      ${progressBar(quest.progress, quest.target, `${quest.title} 진행률`)}
    </article>
  `;
}

function renderLoading(label: string): string {
  return `
    <section class="state-block" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <h2>${escapeHtml(label)} 불러오는 중</h2>
    </section>
  `;
}

function renderError(message: string): string {
  return `
    <section class="state-block error-block" role="alert">
      <h2>문제가 발생했습니다.</h2>
      <p>${escapeHtml(message)}</p>
      <button class="secondary" type="button" data-action="retry" aria-label="다시 시도">다시 시도</button>
    </section>
  `;
}

function renderEmpty(title: string, message: string, screen?: Screen, actionLabel?: string): string {
  return `
    <section class="state-block">
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      ${screen && actionLabel ? `<button class="primary" type="button" data-screen="${screen}" aria-label="${escapeHtml(actionLabel)}">${escapeHtml(actionLabel)}</button>` : ''}
    </section>
  `;
}

function bindEvents() {
  document.querySelectorAll<HTMLButtonElement>('[data-screen]').forEach((button) => {
    button.addEventListener('click', () => {
      navigate(button.dataset.screen as Screen);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-auth-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      state.authMode = button.dataset.authMode === 'signup' ? 'signup' : 'login';
      state.error = null;
      render();
    });
  });

  document.querySelector<HTMLFormElement>('[data-auth-form]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget as HTMLFormElement);
    void runAction(async () => {
      if (state.authMode === 'signup') {
        await api.signUp({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
          nickname: String(form.get('nickname') ?? ''),
        });
      } else {
        await api.login({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
        });
      }
      state.me = await api.me();
      await refreshDashboard();
      state.screen = 'today';
      state.notice = state.authMode === 'signup' ? '가입이 완료되었습니다.' : '로그인되었습니다.';
    });
  });

  document
    .querySelector<HTMLFormElement>('[data-create-habit-form]')
    ?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget as HTMLFormElement);
      void runAction(async () => {
        await api.createHabit({
          title: String(form.get('title') ?? ''),
          category: String(form.get('category') ?? 'routine'),
          stat_type: String(form.get('stat_type') ?? 'INT') as StatType,
          frequency: String(form.get('frequency') ?? 'daily') as Frequency,
          difficulty: String(form.get('difficulty') ?? 'normal') as Difficulty,
          visibility: String(form.get('visibility') ?? 'private') as Visibility,
        });
        await refreshDashboard();
        state.screen = 'today';
        state.notice = '습관을 만들었습니다.';
      });
    });

  document.querySelectorAll<HTMLButtonElement>('[data-complete-habit]').forEach((button) => {
    button.addEventListener('click', () => {
      const habitId = button.dataset.completeHabit;
      if (!habitId) return;
      void runAction(async () => {
        const result = await api.completeHabit(habitId, {});
        state.completion = result;
        await refreshDashboard();
        state.screen = 'result';
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-select-class]').forEach((button) => {
    button.addEventListener('click', () => {
      const classId = button.dataset.selectClass;
      if (!classId) return;
      void runAction(async () => {
        await api.selectClass(classId);
        state.me = await api.me();
        const classes = await api.listClasses();
        state.classes = classes.items;
        state.notice = '활성 직업을 변경했습니다.';
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-claim-quest]').forEach((button) => {
    button.addEventListener('click', () => {
      const questId = button.dataset.claimQuest;
      if (!questId) return;
      void runAction(async () => {
        await api.claimQuestReward(questId);
        await refreshDashboard();
        state.notice = '보상을 받았습니다.';
      });
    });
  });

  document.querySelector<HTMLFormElement>('[data-profile-form]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget as HTMLFormElement);
    void runAction(async () => {
      await api.updateProfile({
        nickname: String(form.get('nickname') ?? ''),
        avatar_seed: String(form.get('avatar_seed') ?? ''),
        default_visibility: String(form.get('default_visibility') ?? 'private') as Visibility,
        timezone: String(form.get('timezone') ?? 'Asia/Seoul'),
      });
      state.me = await api.me();
      state.notice = '프로필을 저장했습니다.';
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-react-post]').forEach((button) => {
    button.addEventListener('click', () => {
      const postId = button.dataset.reactPost;
      const reaction = (button.dataset.reaction ?? 'cheer') as ReactionType;
      if (!postId) return;
      void runAction(async () => {
        await api.createReaction(postId, { reaction_type: reaction });
        state.feed = (await api.listFeed('public')).items;
        state.notice = '응원을 보냈습니다.';
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-report-post]').forEach((button) => {
    button.addEventListener('click', () => {
      const postId = button.dataset.reportPost;
      if (!postId) return;
      void runAction(async () => {
        await api.submitReport({
          target_post_id: postId,
          reason: 'other',
          description: '모바일 MVP 신고',
        });
        state.notice = '신고가 접수되었습니다.';
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-block-user]').forEach((button) => {
    button.addEventListener('click', () => {
      const userId = button.dataset.blockUser;
      if (!userId) return;
      void runAction(async () => {
        await api.blockUser(userId);
        state.feed = (await api.listFeed('public')).items;
        state.notice = '사용자를 차단했습니다.';
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      if (action === 'retry') {
        void runAction(loadCurrentScreen);
      }
      if (action === 'logout') {
        void runAction(async () => {
          await api.logout();
          resetSession();
        });
      }
      if (action === 'delete-account') {
        void runAction(async () => {
          await api.requestAccountDeletion();
          resetSession();
        });
      }
    });
  });
}

function navigate(screen: Screen) {
  state.screen = screen;
  state.error = null;
  state.notice = null;
  void runAction(loadCurrentScreen);
}

async function loadCurrentScreen() {
  if (state.screen === 'today' || state.screen === 'result') {
    await refreshDashboard();
  }
  if (state.screen === 'character') {
    state.growth = await api.getGrowthSummary();
    state.me = await api.me();
    state.classes = (await api.listClasses()).items;
  }
  if (state.screen === 'classes') {
    state.growth = await api.getGrowthSummary();
    state.classes = (await api.listClasses()).items;
  }
  if (state.screen === 'quests') {
    state.quests = (await api.listQuests()).items;
  }
  if (state.screen === 'community') {
    state.feed = (await api.listFeed('public')).items;
  }
  if (state.screen === 'profile') {
    state.me = await api.me();
  }
}

function resetSession() {
  state.screen = 'onboarding';
  state.me = null;
  state.today = null;
  state.growth = null;
  state.classes = null;
  state.quests = null;
  state.feed = null;
  state.completion = null;
  state.notice = null;
}

function tabButton(screen: Screen, label: string): string {
  const active = state.screen === screen;
  return `<button type="button" class="${active ? 'active' : ''}" data-screen="${screen}" aria-label="${label} 화면">${label}</button>`;
}

function progressBar(value: number, max: number, label: string): string {
  const percent = Math.max(0, Math.min(100, Math.round((value / Math.max(max, 1)) * 100)));
  return `
    <div class="progress" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(value, max)}">
      <span style="width: ${percent}%"></span>
    </div>
  `;
}

function option(value: string, label: string, selected = false): string {
  return `<option value="${escapeHtml(value)}" ${selected ? 'selected' : ''}>${escapeHtml(label)}</option>`;
}

function statOptions(selected: StatType): string {
  return (Object.keys(statLabels) as StatType[])
    .map((stat) => option(stat, `${stat} · ${statLabels[stat]}`, stat === selected))
    .join('');
}

function difficultyOptions(selected: Difficulty): string {
  const options: Array<[Difficulty, string]> = [
    ['easy', '쉬움 · 10 EXP'],
    ['normal', '보통 · 25 EXP'],
    ['hard', '어려움 · 50 EXP'],
    ['epic', '에픽 · 80 EXP'],
  ];
  return options.map(([value, label]) => option(value, label, value === selected)).join('');
}

function visibilityOptions(selected: Visibility): string {
  const options: Array<[Visibility, string]> = [
    ['private', '나만 보기'],
    ['party_only', '파티만'],
    ['friends', '친구만'],
    ['public', '공개'],
  ];
  return options.map(([value, label]) => option(value, label, value === selected)).join('');
}

function visibilityLabel(value: Visibility): string {
  const labels: Record<Visibility, string> = {
    private: '나만 보기',
    party_only: '파티만',
    friends: '친구만',
    public: '공개',
  };
  return labels[value];
}

function difficultyLabel(value: Difficulty): string {
  const labels: Record<Difficulty, string> = {
    easy: '쉬움',
    normal: '보통',
    hard: '어려움',
    epic: '에픽',
  };
  return labels[value];
}

function statusLabel(status: QuestProgress['status']): string {
  const labels: Record<QuestProgress['status'], string> = {
    active: '진행 중',
    completed: '완료',
    claimed: '수령 완료',
    expired: '만료',
  };
  return labels[status];
}

function screenTitle(screen: Screen): string {
  const titles: Record<Screen, string> = {
    onboarding: '시작',
    today: '오늘',
    create: '습관 만들기',
    result: '완료 결과',
    character: '캐릭터 성장',
    classes: '직업 해금',
    quests: '퀘스트',
    community: '커뮤니티',
    profile: '내 정보',
  };
  return titles[screen];
}

function missingRequirements(classState: ClassState, growth: GrowthSummary): string {
  const missing = Object.entries(classState.requirements)
    .map(([stat, required]) => {
      const key = stat as StatType;
      const current = growth.stats[key].level;
      return current >= (required ?? 0)
        ? null
        : `${key} 레벨 ${(required ?? 0) - current} 부족`;
    })
    .filter(Boolean);
  return missing.length ? missing.join(' · ') : '조건 충족 대기 중';
}

function nextClassHint(stat: StatType, classes: ClassState[], growth: GrowthSummary): string {
  const locked = classes.find((item) => !item.unlocked && item.requirements[stat]);
  if (!locked) return '이번 완료로 새로 해금된 직업은 없습니다.';
  return locked.progress_summary || `${locked.name} 해금까지 ${missingRequirements(locked, growth)}.`;
}

function messageForError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return '이미 오늘 완료했습니다.';
  if (error instanceof Error) return error.message;
  return '요청을 처리하지 못했습니다.';
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
