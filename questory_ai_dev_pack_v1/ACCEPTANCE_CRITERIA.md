# Acceptance Criteria

## MVP acceptance overview

The MVP is acceptable when a test user can complete this full flow:

```text
Sign up
→ Create a habit
→ See it on Today
→ Complete it
→ Receive EXP/stat growth
→ See level/stat progress
→ Unlock a class when conditions are met
→ Progress a quest
→ See an eligible feed item
→ React/report safely
```

## Gherkin scenarios

### Habit creation

```gherkin
Given I am an authenticated user
When I create a habit with title "책 20분 읽기", stat_type "INT", frequency "daily", difficulty "normal"
Then the habit is saved
And its visibility defaults to "private"
And it appears in my active habit list
```

### Today list

```gherkin
Given I have a daily active habit
When I open the Today screen
Then I see the habit due for today's local date
And I see whether it has already been completed
```

### Habit completion

```gherkin
Given I have an incomplete daily habit due today
When I complete the habit
Then a HabitLog is created
And my total EXP increases
And my INT stat EXP increases if the habit stat_type is INT
And an event "habit_completed" is logged
```

### Duplicate completion

```gherkin
Given I already completed a habit for today's scheduled date
When I try to complete the same habit again
Then the system does not grant duplicate EXP
And it returns a clear duplicate/idempotent response
```

### Level up

```gherkin
Given my total EXP is just below the next level threshold
When I complete a habit that grants enough EXP
Then my level increases
And a "level_up" event is logged
```

### Class unlock

```gherkin
Given my INT stat level reaches 5
When class unlocks are recalculated
Then the Scholar class is unlocked
And I can select Scholar as my active class
```

### Feed visibility

```gherkin
Given my habit visibility is private
When I complete the habit
Then no public feed item is visible to other users
```

### Quest progress

```gherkin
Given I have an active daily quest requiring 1 habit completion
When I complete one eligible habit
Then the quest progress reaches its target
And I can claim the reward once
```

## Quality gates

| Gate | Required result |
|---|---|
| Unit tests | EXP, level, class unlock, duplicate completion pass |
| API contract | P0 endpoints match `api/openapi.yaml` |
| Privacy | Private feed items are not publicly returned |
| Transaction | Habit completion is atomic |
| UX | First completion shows growth feedback |
