# Implementation Target

이 문서는 코드베이스가 아직 없을 때 AI 에이전트가 어떤 구조로 프로젝트를 시작할지 정하는 기준입니다.

## Preferred stack

```text
Language: TypeScript
Mobile: Expo + React Native
Backend: NestJS
Database: PostgreSQL
ORM: Prisma or SQL-first migrations
Auth: JWT access token + refresh token
Testing: Jest for backend, React Native Testing Library for app-level components
Package manager: pnpm
```

## Preferred monorepo structure

```text
questory/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── habits/
│   │   │   ├── growth/
│   │   │   ├── classes/
│   │   │   ├── quests/
│   │   │   ├── feed/
│   │   │   ├── reports/
│   │   │   ├── events/
│   │   │   └── common/
│   │   └── test/
│   └── mobile/
│       ├── app/
│       ├── src/
│       │   ├── screens/
│       │   ├── components/
│       │   ├── api/
│       │   ├── state/
│       │   └── theme/
│       └── assets/
├── packages/
│   └── shared/
│       └── src/
├── database/
├── docs/
└── package.json
```

## Backend modules

| Module | Responsibility |
|---|---|
| `auth` | signup, login, token refresh, password hashing |
| `users` | current user, profile, privacy settings |
| `habits` | habit CRUD, schedule logic, completion |
| `growth` | EXP/stat/level calculation |
| `classes` | class definitions, unlocks, selection |
| `quests` | quest definitions and progress |
| `feed` | feed post creation, visibility checks, reactions |
| `reports` | report/block primitives |
| `events` | analytics/domain event logging |
| `common` | validation, errors, guards, config |

## Mobile tabs

```text
Today
Character
Quests
Community
Profile
```

## Implementation order

1. Repository bootstrap
2. Database schema/migration
3. Auth/profile
4. Habit CRUD
5. Today habits
6. Habit completion transaction
7. Growth summary
8. Class unlock/selection
9. Quest progress
10. Feed/reaction/report primitives
11. Mobile MVP screens
12. Tests and release checklist
