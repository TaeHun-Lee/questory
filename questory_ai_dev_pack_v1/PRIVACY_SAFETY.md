# Privacy, Safety, and Community Rules

## Privacy principles

- Habit data can reveal health, study, work, sleep, and lifestyle patterns.
- The safest MVP default is private data by default.
- Public sharing must be opt-in.
- Failed or missed habits must not be public by default.
- Users must be able to archive/delete habits.

## Visibility defaults

| Data | Default |
|---|---|
| Habit | `private` |
| HabitLog | Inherits habit visibility, but private if unsure |
| FeedPost | `private` unless user chooses otherwise |
| Profile | Public nickname/avatar only |
| Failure/missed data | Always private in MVP |

## Community MVP rules

Allowed:

- Positive achievement feed
- Encouragement reaction
- Report content
- Block user

Not allowed in MVP:

- Free-form public comments
- Direct messages
- Public shame/failure posts
- Global ranking by raw completions
- Public exact timestamps unless needed

## Moderation primitives

Minimum data to store:

- reporter_id
- target_user_id optional
- target_post_id optional
- reason
- description optional
- status
- created_at

## Safe copy guidelines

Prefer:

```text
다시 시작할 수 있어요.
작게 해도 완료입니다.
오늘의 한 걸음이 기록되었습니다.
```

Avoid:

```text
실패했습니다.
연속 기록이 망가졌습니다.
다른 사람보다 뒤처졌습니다.
```

## Account/data deletion

MVP should include at least a deletion request endpoint or placeholder process. Full deletion workflow can be implemented later, but the database model should not prevent deletion/anonymization.

## AI agent safety reminders

- Do not broaden default visibility.
- Do not create public leaderboards in MVP.
- Do not add chat unless explicitly approved.
- Do not add external rewards or payments unless explicitly approved.
