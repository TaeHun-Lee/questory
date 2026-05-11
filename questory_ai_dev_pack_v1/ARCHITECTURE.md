# Architecture

## System overview

```text
Mobile App
  ↕ REST API
Backend API
  ↕
PostgreSQL
  ↕
Event logs / analytics queries
```

## Backend principles

- Server is the source of truth for EXP, stats, levels, classes, and quests.
- Client never sends earned EXP as trusted input.
- Habit completion uses a single transaction.
- Event logs are append-only where possible.
- Visibility filters are enforced on the server.

## Habit completion transaction

```text
BEGIN
  1. Lock habit row or check ownership.
  2. Check scheduled_date and duplicate completion.
  3. Calculate EXP using GAME_SYSTEM.md.
  4. Insert habit_logs.
  5. Update user_growth total_exp and stat_exp.
  6. Calculate level/stat level changes.
  7. Upsert class unlocks.
  8. Update quest progress.
  9. Create feed post if eligible.
  10. Insert event_logs.
COMMIT
```

## API design

- REST for MVP.
- JSON request/response.
- Bearer auth for authenticated endpoints.
- Use `api/openapi.yaml` as the API contract.

## Database design

- PostgreSQL.
- UUID primary keys.
- UTC timestamps.
- Soft archive habits with `archived_at`.
- Use JSONB for flexible rewards and quest requirements in MVP.
- Normalize core user/habit/log/growth records.

## Security

- Hash passwords with a modern password hashing function.
- Do not store raw tokens.
- Validate all inputs.
- Rate-limit auth and habit completion endpoints.
- Use ownership checks for every user-specific resource.

## Observability

Minimum events:

- `user_signed_up`
- `habit_created`
- `habit_completed`
- `level_up`
- `class_unlocked`
- `quest_completed`
- `feed_reaction_created`
- `report_submitted`

## Deployment assumptions

MVP can start with:

- API: single backend service
- DB: managed PostgreSQL
- Mobile: Expo build
- Analytics: database event table first
- Admin: SQL/dashboard first, custom admin later
