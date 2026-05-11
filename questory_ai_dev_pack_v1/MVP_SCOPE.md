# MVP Scope

이 문서는 Questory MVP에서 반드시 구현할 것과 제외할 것을 정의합니다.

## MVP objective

첫 번째 목표는 다음을 검증하는 것입니다.

```text
사용자가 7일 동안 최소 1개의 습관을 반복 완료하고, 캐릭터 성장을 체감하는가?
```

## P0: Must have

### Account and profile

- User signup/login
- Current user endpoint
- Nickname
- Avatar seed or default avatar
- Privacy defaults
- Account deletion placeholder or request endpoint

### Habits

- Create habit
- Update habit
- Archive/delete habit
- List all active habits
- List today's habits
- Habit categories
- Stat mapping
- Frequency: daily, weekly
- Difficulty: easy, normal, hard, epic
- Visibility: private, party_only, friends, public

### Habit completion

- Complete a habit occurrence
- Prevent duplicate completion for the same scheduled date by default
- Create HabitLog
- Calculate EXP server-side
- Update user total EXP
- Update stat EXP
- Update level if threshold reached
- Update quest progress if applicable
- Create feed event if visibility allows
- Log analytics event

### Growth

- Total EXP
- Level
- Per-stat EXP
- Per-stat level or tier
- Streak summary
- Class unlock calculation

### Classes

- Class definitions
- Unlock conditions
- Select one active class
- MVP classes: Scholar, Warrior, Sage, Bard, Ranger, Alchemist, Architect

### Quests

- Daily quest
- Weekly quest
- Simple quest progress based on habit completions or stat completions
- Claim reward
- Reward types: EXP bonus, gold, badge, title

### Community

- Feed posts from positive completion events only
- Visibility filtering
- Encouragement reaction
- Report/block primitives

### Analytics/events

- User signed up
- Habit created
- Habit completed
- Level up
- Stat level up
- Class unlocked
- Class selected
- Quest started
- Quest completed
- Reward claimed
- Feed viewed
- Reaction created
- Report submitted

## P1: Should have later

- Party creation
- Party invite/join
- Asynchronous party boss progress
- Weekly party quest
- Simple friend relationship
- Achievement collection
- Recovery quest after missed streak
- Push notification scheduling

## P2: Later/advanced

- Real-time multiplayer
- Free chat
- Photo proof
- Timer proof
- Wearable integrations
- AI habit coach
- Payments
- Paid cosmetics
- Global seasons/rankings
- External rewards

## Anti-scope rule

If a feature is not listed under P0, do not implement it during MVP unless the human owner explicitly approves a scope change.
