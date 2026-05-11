# Event Tracking

## Principles

- Track product learning, not surveillance.
- Do not store sensitive habit details in analytics payloads if not needed.
- Use user_id internally; avoid sending PII to third-party analytics in MVP.
- Event payloads should be stable and typed.

## Required events

| Event | Trigger | Key properties |
|---|---|---|
| `user_signed_up` | Signup success | user_id, method |
| `user_logged_in` | Login success | user_id |
| `habit_created` | Habit created | habit_id, stat_type, frequency, difficulty |
| `habit_updated` | Habit updated | habit_id, changed_fields |
| `habit_archived` | Habit archived | habit_id |
| `habit_completed` | Habit completion success | habit_id, habit_log_id, stat_type, exp_gained, scheduled_date |
| `duplicate_completion_attempted` | Duplicate completion | habit_id, scheduled_date |
| `level_up` | User level increased | old_level, new_level, total_exp |
| `stat_level_up` | Stat level increased | stat_type, old_level, new_level |
| `class_unlocked` | Class unlocked | class_key |
| `class_selected` | Class selected | class_key |
| `quest_progressed` | Quest progress changed | quest_id, progress, target |
| `quest_completed` | Quest target met | quest_id |
| `reward_claimed` | Quest reward claimed | quest_id, reward_type |
| `feed_post_created` | Feed post created | feed_post_id, event_type, visibility |
| `feed_viewed` | Feed opened | source |
| `reaction_created` | User reacted | feed_post_id, reaction_type |
| `report_submitted` | User submitted report | report_id, target_type, reason |

## Sample event payload

```json
{
  "event_name": "habit_completed",
  "user_id": "uuid",
  "occurred_at": "2026-05-11T00:00:00Z",
  "properties": {
    "habit_id": "uuid",
    "habit_log_id": "uuid",
    "stat_type": "INT",
    "difficulty": "normal",
    "exp_gained": 25,
    "scheduled_date": "2026-05-11"
  }
}
```

## Metrics to compute

| Metric | Formula |
|---|---|
| D1 retention | Users active day after signup / signups |
| D7 retention | Users active 7 days after signup / signups |
| Habit completion rate | Completed due habits / due habits |
| First completion conversion | Users completing 1 habit / users creating 1 habit |
| Streak recovery rate | Users returning after missed day / users who missed |
| Quest participation | Users progressing quests / active users |
| Feed engagement | Users reacting/viewing feed / active users |
