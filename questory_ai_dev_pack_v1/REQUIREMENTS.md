# Functional Requirements

## Requirement format

Each requirement uses this structure:

```text
REQ-[area]-[number]
Priority: P0/P1/P2
Actor: User/System/Admin
Description: ...
Acceptance: ...
```

## Auth

### REQ-AUTH-001

Priority: P0  
Actor: User  
Description: A user can sign up with email and password.  
Acceptance:

- Email must be unique.
- Password must be hashed before storage.
- On success, user profile and growth rows are created.
- Default privacy setting is `private`.

### REQ-AUTH-002

Priority: P0  
Actor: User  
Description: A user can log in and receive tokens.  
Acceptance:

- Invalid credentials return a safe error.
- Login event is logged.
- Response includes user summary and access token.

### REQ-AUTH-003

Priority: P0  
Actor: User  
Description: A user can fetch their current profile.  
Acceptance:

- Endpoint requires authentication.
- Response includes profile, level, total EXP, active class.

## Habits

### REQ-HABIT-001

Priority: P0  
Actor: User  
Description: A user can create a habit.  
Acceptance:

- Required fields: title, category, stat_type, frequency, difficulty.
- `stat_type` must be one of `INT`, `STR`, `VIT`, `WIS`, `CHA`, `CRE`, `DEX`.
- Default visibility is `private`.
- The server assigns base EXP from difficulty and duration hints.

### REQ-HABIT-002

Priority: P0  
Actor: User  
Description: A user can see today's habits.  
Acceptance:

- Daily habits appear every day.
- Weekly habits appear on configured weekdays.
- Archived habits do not appear.
- Completion state is included for the current local date.

### REQ-HABIT-003

Priority: P0  
Actor: User  
Description: A user can complete a habit occurrence.  
Acceptance:

- Completion is processed in a transaction.
- Duplicate completion for the same habit and scheduled date returns idempotent success or conflict based on API policy.
- EXP/stat/quest/feed/events are updated server-side.
- Client-submitted EXP is ignored.

### REQ-HABIT-004

Priority: P0  
Actor: User  
Description: A user can update or archive a habit.  
Acceptance:

- Ownership is enforced.
- Archived habits stop appearing in today's list.
- Historical logs remain.

## Growth

### REQ-GROWTH-001

Priority: P0  
Actor: System  
Description: The system calculates EXP when a habit is completed.  
Acceptance:

- Formula follows `GAME_SYSTEM.md`.
- EXP calculation is deterministic.
- EXP result is stored in `habit_logs.exp_gained`.

### REQ-GROWTH-002

Priority: P0  
Actor: System  
Description: The system updates total level after EXP gain.  
Acceptance:

- Level threshold is deterministic.
- Level-up events are emitted when the level changes.
- Multiple level gains from one completion are supported.

### REQ-GROWTH-003

Priority: P0  
Actor: System  
Description: The system updates stat EXP according to the habit's stat mapping.  
Acceptance:

- Primary stat receives 100% of stat EXP in MVP.
- Multi-stat mapping may be stored but not required in MVP.
- Stat level-up events are emitted when applicable.

## Classes

### REQ-CLASS-001

Priority: P0  
Actor: System  
Description: The system unlocks classes based on stat thresholds.  
Acceptance:

- Unlocks are recalculated after habit completion.
- Unlock records are persisted.
- User receives an event/notification when a new class unlocks.

### REQ-CLASS-002

Priority: P0  
Actor: User  
Description: A user can select an unlocked class.  
Acceptance:

- Locked classes cannot be selected.
- Only one active class is selected at a time.

## Quests

### REQ-QUEST-001

Priority: P0  
Actor: User  
Description: A user can view active daily and weekly quests.  
Acceptance:

- Quest progress is visible.
- Expired quests are marked expired.

### REQ-QUEST-002

Priority: P0  
Actor: System  
Description: Habit completion updates eligible quest progress.  
Acceptance:

- Progress update is idempotent per habit log.
- Completed quests can be claimed once.

## Feed/community

### REQ-FEED-001

Priority: P0  
Actor: System  
Description: The system creates positive feed posts for eligible completion events.  
Acceptance:

- Failed/missed habits are not posted.
- Visibility follows habit/user setting.
- Private events are not returned in public feed.

### REQ-FEED-002

Priority: P0  
Actor: User  
Description: A user can react with encouragement to visible posts.  
Acceptance:

- Reactions are limited to allowed reaction types.
- Duplicate reaction policy is enforced.

### REQ-FEED-003

Priority: P0  
Actor: User  
Description: A user can report content or block another user.  
Acceptance:

- Report is stored with reason and target.
- Blocked users' posts are hidden from the blocker.

## Non-functional requirements

| Area | Requirement |
|---|---|
| Security | Passwords are hashed; auth required for private data. |
| Privacy | Default visibility is private. |
| Reliability | Habit completion must be transactional. |
| Observability | Important domain events are logged. |
| Localization | UI copy should be Korean-first. |
| Testing | EXP and completion logic require automated tests. |
