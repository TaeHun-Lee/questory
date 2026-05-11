# Prompt — Codex Database Work

```text
Convert database/schema.sql and database/seed.sql into the selected project's migration/seed format.

If Prisma is used:
- Create prisma/schema.prisma
- Preserve all enums
- Preserve unique constraints for habit completion
- Create seed script for class definitions and MVP quests

If SQL migrations are used:
- Create migration files with the schema and seed data
- Add rollback guidance if the framework supports it

Do not change product rules unless required by database constraints.
```
