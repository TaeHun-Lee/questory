# AGENTS.md — Codex Project Instructions

이 파일은 Codex가 프로젝트 작업을 시작하기 전에 읽어야 하는 루트 지시문입니다.

## Project

- Working title: Questory
- Product type: Habit RPG / Gamified habit formation app
- Primary market/language: Korean-first, but code identifiers and API fields must be English.
- First goal: Build an MVP that validates daily habit completion and visible RPG-style growth.

## Non-negotiable scope rules

Implement **P0 only** unless the user explicitly asks otherwise.

### P0 included

- Auth: signup, login, current user
- Profile: nickname, avatar seed, privacy defaults
- Habit CRUD: create, list, update, archive/delete
- Today list: daily/weekly scheduled habits for the current date
- Habit completion: one completion per scheduled occurrence by default
- Growth: total EXP, level, stat EXP
- Stats: INT, STR, VIT, WIS, CHA, CRE, DEX
- Class unlock calculation
- Simple class selection
- Single-player daily/weekly quest progress
- Feed event generation with visibility controls
- Reaction: encouragement only
- Report/block primitives
- Event logging
- Basic tests for EXP calculation and habit completion

### P0 excluded

- Real-time multiplayer
- Free-form chat
- Payments
- External monetary rewards
- Public global ranking
- Marketplace/trading
- Wearable integrations
- Photo proof workflow
- AI coach

## Source-of-truth order

When files conflict, follow this order:

1. `MVP_SCOPE.md`
2. `REQUIREMENTS.md`
3. `GAME_SYSTEM.md`
4. `DATA_MODEL.md`
5. `api/openapi.yaml`
6. `database/schema.sql`
7. `UX_FLOWS.md`
8. `PRIVACY_SAFETY.md`
9. `original_docs/*`

## Implementation behavior

Before making changes:

1. Inspect the repository structure.
2. Summarize the relevant source files.
3. State the exact implementation plan.
4. List files to create or modify.
5. Ask for confirmation only when the task would change product scope, security posture, payment behavior, or public data exposure.

When implementing:

- Prefer small, reviewable changes.
- Keep unrelated files untouched.
- Add tests for business logic.
- Do not invent hidden product requirements.
- Do not implement P1/P2 features when completing a P0 task.
- Use the exact stat keys: `INT`, `STR`, `VIT`, `WIS`, `CHA`, `CRE`, `DEX`.
- Use server-side calculation for EXP, level, stat EXP, class unlocks, and quest progress.
- Never trust client-submitted EXP values.
- Store timestamps in UTC; render for the user's timezone at the app layer.
- Default visibility for habit logs and feed posts must be `private` or `party_only`, never fully public by default.

## Suggested repo structure if no code exists

```text
questory/
├── apps/
│   ├── api/
│   └── mobile/
├── packages/
│   └── shared/
├── infra/
├── docs/
├── prisma/ or database/
└── README.md
```

## Expected final response after code work

Return:

```text
변경 요약
- ...

수정/생성 파일
- ...

테스트
- 실행한 명령:
- 결과:

다음 작업 제안
- ...
```

## Product principles

- Make the first habit small and easy.
- Encourage recovery after missed days.
- Reward identity-building, not only streaks.
- Avoid shame-based or punitive design.
- Privacy first for habit data.
- Community should emphasize encouragement, not comparison.
