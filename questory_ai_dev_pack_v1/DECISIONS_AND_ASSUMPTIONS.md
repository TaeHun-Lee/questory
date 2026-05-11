# Decisions and Assumptions

## Confirmed decisions

| Decision | Value |
|---|---|
| First app type | Habit RPG/gamification app |
| First goal | Habit completion and RPG growth loop validation |
| MVP scope | Habit, EXP, stats, level, class, quest, community feed basics |
| Default visibility | Private |
| First multiplayer type | Async party boss later, not MVP |
| First community type | Feed and encouragement, not chat |
| First reward type | In-app rewards only |

## Working assumptions

| Assumption | Rationale | Change impact |
|---|---|---|
| Korean-first product | User language and market context | Copy/localization |
| TypeScript stack | Easier full-stack consistency | Medium |
| PostgreSQL | Flexible and reliable for relational/event data | Low |
| No payment in MVP | Avoid legal/product complexity | Low |
| No public ranking in MVP | Avoid unhealthy comparison and abuse | Low |
| Email/password auth first | Simple MVP entry | Medium |

## Open decisions

| Topic | Options | Recommended default |
|---|---|---|
| Real service name | Questory / other | Questory as working title |
| Auth provider | Custom / Supabase / Firebase / Cognito | Custom JWT or managed auth |
| Mobile-first vs web-first | Mobile / web / both | Mobile-first |
| ORM | Prisma / Drizzle / SQL-first | Prisma if TS stack |
| Habit proof | self-check / timer / photo | self-check only MVP |
| Friend graph | none / follow / mutual friend | none MVP, prepare later |

## AI agent instruction

If an open decision blocks implementation, use the recommended default and state it clearly. Do not stop implementation unless the decision affects security, privacy, payment, or legal obligations.
