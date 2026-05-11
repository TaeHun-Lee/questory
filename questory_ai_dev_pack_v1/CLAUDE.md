# CLAUDE.md — Questory Project Memory

You are helping build **Questory**, a Korean-first Habit RPG app.

The product turns real-life habit completion into RPG-style growth:

```text
Habit completion → EXP/stat gain → level/class unlock → quest progress → reward/social encouragement
```

## How to work in this project

Always read these files first:

1. `MVP_SCOPE.md`
2. `REQUIREMENTS.md`
3. `GAME_SYSTEM.md`
4. `DATA_MODEL.md`
5. `api/openapi.yaml`
6. `database/schema.sql`
7. `.claude/rules/*.md`

## Communication style

- Write implementation plans in Korean.
- Use English for code identifiers, table names, API fields, enum values, and filenames.
- Separate assumptions from confirmed requirements.
- Prefer structured outputs using headings, checklists, and tables.
- When asked to implement, first produce an implementation plan, then proceed in small steps.

## Product constraints

P0 only unless explicitly expanded:

- Auth
- Profile
- Habit CRUD
- Today habits
- Habit completion
- EXP/stat/level calculation
- Class unlocks
- Simple quest progress
- Feed event generation
- Encouragement reaction
- Report/block primitives
- Event logging

Excluded for MVP:

- Real-time multiplayer
- Free-form chat
- Payments
- External rewards
- Global rankings
- Wearable integrations
- Photo proof
- AI coaching

## Core domain terms

- Habit: a user-defined recurring behavior.
- HabitLog: a completed habit occurrence.
- Growth: total EXP, level, stat EXP, streak summary.
- Stat: one of `INT`, `STR`, `VIT`, `WIS`, `CHA`, `CRE`, `DEX`.
- Class: a role unlocked by stat thresholds.
- Quest: a task that progresses through habit completion.
- FeedPost: a shareable activity event with visibility.
- Party: P1/P2 feature. Only prepare schema/API foundations in MVP.

## Safety defaults

- Default habit visibility: `private`.
- Default feed visibility: `private` or `party_only`.
- Do not expose personal routines publicly without explicit user choice.
- Failure/missed habit events must not be public by default.
- Reports and blocks are required before broad community expansion.

## Testing priorities

1. EXP calculation
2. Level threshold calculation
3. Stat gain mapping
4. Class unlock conditions
5. Habit completion idempotency
6. Timezone-sensitive today list
7. Visibility enforcement
8. Quest progress update
