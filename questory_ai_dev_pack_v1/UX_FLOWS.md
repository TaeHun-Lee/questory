# UX Flows

## Navigation tabs

```text
Today | Character | Quests | Community | Profile
```

## Onboarding flow

```text
Welcome
→ Signup/Login
→ Choose nickname
→ Choose avatar seed
→ Choose first habit template or create custom habit
→ See first Today screen
```

## Habit creation flow

```text
Tap “새 습관 만들기”
→ Enter title
→ Select category
→ Select stat type
→ Select frequency
→ Select difficulty
→ Select visibility
→ Save
```

Required fields:

- title
- category
- stat_type
- frequency
- difficulty

Default values:

- visibility: `private`
- frequency: `daily`
- difficulty: `normal`

## Today screen

Primary content:

```text
- Today progress summary
- List of habits due today
- Active quest progress
- Complete button per habit
- Growth feedback after completion
```

Completion feedback copy example:

```text
책 20분 읽기 완료!
INT +25
전체 EXP +25
Lv. 3까지 40 EXP 남았습니다.
Scholar 해금까지 INT 레벨 1 남았습니다.
```

## Character screen

```text
- Avatar
- Level and total EXP progress bar
- Stat cards
- Active class
- Unlocked classes
- Locked classes with requirements
```

## Quest screen

```text
- Daily quests
- Weekly quests
- Progress bars
- Claim reward buttons
- Reward history placeholder
```

## Community screen

MVP feed items:

```text
A님이 독서 습관을 완료했습니다.
B님이 7일 연속 운동을 달성했습니다.
C님이 Scholar 직업을 해금했습니다.
```

Feed actions:

- Encourage reaction
- Report
- Block user

Do not include free-form comments in MVP.

## Profile/settings screen

```text
- Nickname
- Avatar
- Privacy settings
- Notification placeholder
- Account deletion/request
- Terms/privacy links placeholder
```

## Error states

| State | UX behavior |
|---|---|
| Duplicate completion | Show “이미 오늘 완료했습니다.” |
| No habits today | Suggest creating a small habit. |
| Network error | Preserve local state; retry safely. |
| Locked class | Show exact missing stat levels. |
| Private feed | Do not expose private posts. |
