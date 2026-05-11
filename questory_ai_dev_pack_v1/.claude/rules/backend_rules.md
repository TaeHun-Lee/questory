---
paths:
  - "apps/api/**/*.{ts,tsx}"
  - "packages/shared/**/*.ts"
  - "database/**/*.sql"
---

# Backend Rules

- Server is the source of truth for EXP, stats, levels, class unlocks, and quest progress.
- Habit completion must be transactional.
- Never trust client-submitted EXP.
- Enforce ownership for user resources.
- Enforce visibility server-side.
- Add tests for business logic.
- Keep P1/P2 modules as stubs only if needed; do not implement features outside P0.
