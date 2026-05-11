# Questory

Questory is a Korean-first habit RPG MVP. This repository starts with the P0 backend: auth/profile, habits, completion, growth, classes, quests, feed, reports, blocks, and event logging.

## Local setup

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:api
```

The API runs on `http://localhost:3000` by default.

For deployment, generate Prisma Client and apply committed migrations:

```bash
pnpm db:generate
pnpm --filter @questory/api exec prisma migrate deploy --schema prisma/schema.prisma
```

## Tests

```bash
pnpm test
```

## Scope

P0 only. Real-time multiplayer, chat, payments, global ranking, wearable integrations, photo proof, external rewards, and AI coach features are intentionally excluded.
# questory
