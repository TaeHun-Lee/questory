# Prompt — Codex Backend Implementation

```text
Implement the P0 backend for Questory.

Read:
- AGENTS.md
- MVP_SCOPE.md
- REQUIREMENTS.md
- GAME_SYSTEM.md
- DATA_MODEL.md
- ARCHITECTURE.md
- api/openapi.yaml
- database/schema.sql
- reference/exp_rules.pseudocode.ts

Required backend modules:
- auth
- users/profile
- habits
- growth
- classes
- quests
- feed
- reports/blocks
- events

Critical rules:
- Server calculates EXP.
- Habit completion is transactional.
- Duplicate completion must not grant duplicate EXP.
- Default visibility is private.
- Do not add payments, real-time multiplayer, chat, rankings, or external rewards.

Add tests for:
- EXP calculation
- level calculation
- class unlock
- duplicate habit completion
- visibility filtering

Return changed files and commands to run tests.
```
