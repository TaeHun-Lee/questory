# Sprint 1 — Core Habit Growth Loop

Goal: implement the minimum complete user loop.

## Deliverables

```text
Signup/login
→ create habit
→ see today
→ complete habit
→ gain EXP/stat
→ see growth summary
```

## Backend tasks

| ID | Task | Acceptance |
|---|---|---|
| S1-01 | Signup/login | Creates user/profile/growth rows |
| S1-02 | Habit CRUD | User can create/list/update/archive habits |
| S1-03 | Today endpoint | Returns due habits with completion state |
| S1-04 | EXP module | Deterministic tests pass |
| S1-05 | Completion transaction | Duplicate completion does not grant EXP |
| S1-06 | Growth summary | Returns level/stat summary |

## Mobile tasks

| ID | Task | Acceptance |
|---|---|---|
| S1-07 | Auth screens | User can sign up/log in |
| S1-08 | Today screen | Shows due habits |
| S1-09 | Habit create screen | Can create daily habit |
| S1-10 | Completion feedback | Shows EXP/stat result |
| S1-11 | Character screen | Shows level/stat progress |

## Tests

- EXP formula
- level formula
- stat formula
- duplicate completion
- today list schedule
- default private visibility
