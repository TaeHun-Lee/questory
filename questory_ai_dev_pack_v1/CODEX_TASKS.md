# Codex Task Guide

Use these prompts from the project root.

## Task 0 — Read and plan

```text
Read AGENTS.md, README.md, MVP_SCOPE.md, REQUIREMENTS.md, GAME_SYSTEM.md, DATA_MODEL.md, api/openapi.yaml, and database/schema.sql.
Summarize the MVP implementation plan.
Do not edit files yet.
Return:
1. inferred current repo state,
2. recommended repo structure,
3. P0 implementation sequence,
4. risks/questions,
5. first set of files you would create or modify.
```

## Task 1 — Bootstrap repository if empty

```text
If this repository has no app code yet, create the monorepo structure described in IMPLEMENTATION_TARGET.md.
Use TypeScript, pnpm, NestJS API, Expo React Native app, and a shared package.
Create only the minimal scaffolding needed for P0.
Do not implement P1/P2 features.
After changes, list created files and commands to run.
```

## Task 2 — Database and migrations

```text
Using database/schema.sql and DATA_MODEL.md, create the database migration files for the selected stack.
If Prisma is used, convert schema.sql into a Prisma schema while preserving enum values and relationships.
Add seed data for class definitions and MVP quests based on database/seed.sql.
Add tests or validation where appropriate.
```

## Task 3 — Auth/profile API

```text
Implement P0 auth and profile endpoints from api/openapi.yaml:
- POST /auth/signup
- POST /auth/login
- GET /me
- PATCH /me/profile

Follow AGENTS.md security rules.
Hash passwords, validate inputs, create profile and growth rows on signup.
Do not add OAuth unless explicitly requested.
```

## Task 4 — Habit CRUD and Today list

```text
Implement P0 habit endpoints:
- POST /habits
- GET /habits
- GET /habits/today
- PATCH /habits/{habitId}
- DELETE /habits/{habitId}

Enforce ownership and default visibility.
Use local date/timezone handling as described in REQUIREMENTS.md and ARCHITECTURE.md.
```

## Task 5 — Habit completion transaction

```text
Implement POST /habits/{habitId}/complete.
The operation must be transactional and server-calculated.
Use GAME_SYSTEM.md and reference/exp_rules.pseudocode.ts.
Update habit_logs, user_growth, class unlocks, quest progress, feed_posts, and event_logs.
Add unit tests for duplicate completion, EXP calculation, level-up, and class unlock.
```

## Task 6 — Growth/classes/quests APIs

```text
Implement:
- GET /growth/summary
- GET /classes
- POST /classes/{classId}/select
- GET /quests
- POST /quests/{questId}/claim

Only P0 daily/weekly solo quests are required.
```

## Task 7 — Feed/reactions/reports

```text
Implement:
- GET /feed
- POST /feed/{postId}/reactions
- POST /reports
- POST /blocks

Enforce visibility and privacy rules.
Do not add comments, chat, or global rankings.
```

## Task 8 — Mobile MVP screens

```text
Implement mobile screens for:
- Today
- Habit creation/editing
- Character/growth summary
- Classes
- Quests
- Community feed
- Profile/settings

Use UX_FLOWS.md for screen behavior.
Focus on functional MVP, not elaborate animations.
```

## Task 9 — Review

```text
Review the implementation against ACCEPTANCE_CRITERIA.md, PRIVACY_SAFETY.md, and api/openapi.yaml.
Find correctness, privacy, transaction, and test coverage issues.
Return concrete findings with file paths and suggested patches.
```
