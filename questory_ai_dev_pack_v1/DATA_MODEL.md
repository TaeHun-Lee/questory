# Data Model

Use `database/schema.sql` as the executable starting point. This file explains intent and relationships.

## Core entities

| Entity | Purpose |
|---|---|
| `users` | Auth/account root |
| `profiles` | Nickname, avatar, privacy |
| `user_growth` | Total EXP, level, stat EXP |
| `habits` | User-defined habits |
| `habit_schedules` | Schedule detail for daily/weekly habits |
| `habit_logs` | Completed habit occurrences |
| `class_definitions` | Static class requirements |
| `user_class_unlocks` | User-specific class unlock state |
| `quests` | Static/dynamic quest definitions |
| `quest_progress` | User-specific quest progress |
| `feed_posts` | Shareable activity events |
| `reactions` | Encouragement reactions |
| `reports` | Reports for moderation |
| `blocks` | User blocking |
| `notifications` | In-app notification records |
| `event_logs` | Analytics/domain event logs |

## Important enum values

### stat_type

```text
INT, STR, VIT, WIS, CHA, CRE, DEX
```

### visibility

```text
private, party_only, friends, public
```

### habit_frequency

```text
daily, weekly
```

### difficulty

```text
easy, normal, hard, epic
```

## Relationship summary

```text
users 1—1 profiles
users 1—1 user_growth
users 1—N habits
habits 1—N habit_logs
users 1—N habit_logs
users N—N classes through user_class_unlocks
users 1—N quest_progress
users 1—N feed_posts
feed_posts 1—N reactions
users 1—N reports as reporter
users 1—N blocks as blocker
```

## Data integrity rules

- `habit_logs` should be unique by `(user_id, habit_id, scheduled_date)` for MVP.
- `user_growth` has exactly one row per user.
- `profiles.default_visibility` must default to `private`.
- `habit.visibility` must default to `private`.
- `feed_posts.visibility` must never be broader than the originating habit's visibility unless user explicitly changes it.

## Computed vs stored values

| Value | Store? | Reason |
|---|---|---|
| total_exp | Yes | Frequent display, level calculation |
| level | Yes | Frequent display, event comparison |
| stat_exp | Yes | Frequent display |
| stat_level | Optional/computed | Can compute from stat_exp |
| streak | Optional/computed | MVP can compute from logs |
| class unlocks | Yes | Needed for notifications/history |
| quest progress | Yes | Needed for claim/reward state |
