# Game System Design

## Core principle

현실 습관 수행이 게임 진행의 연료입니다. 게임은 사용자의 행동을 대신하지 않고, 행동 결과를 시각화하고 강화합니다.

## Stats

| Stat | Korean label | Meaning | Habit examples |
|---|---|---|---|
| `INT` | 지능 | 학습/지식 | 독서, 공부, 코딩 |
| `STR` | 힘 | 신체 활동 | 근력 운동, 러닝 |
| `VIT` | 체력 | 건강/회복 | 수면, 식단, 물 마시기 |
| `WIS` | 지혜 | 마음/성찰 | 명상, 일기, 회고 |
| `CHA` | 매력 | 관계/표현 | 발표, 대화, 네트워킹 |
| `CRE` | 창의성 | 창작 | 글쓰기, 그림, 음악 |
| `DEX` | 실행력 | 정리/루틴 | 시간관리, 정리, 계획 |

## Habit difficulty

| Difficulty | Base EXP | Intended use |
|---|---:|---|
| `easy` | 10 | 5분 이하 또는 매우 쉬운 행동 |
| `normal` | 25 | 15~30분 수준의 일반 습관 |
| `hard` | 50 | 1시간 이상 또는 난도 높은 습관 |
| `epic` | 80 | 고강도/장기 집중 습관 |

## EXP formula

MVP formula:

```text
earned_exp = floor(base_exp * frequency_multiplier * streak_bonus_multiplier)
stat_exp = earned_exp
```

### Frequency multiplier

| Frequency | Multiplier |
|---|---:|
| `daily` | 1.0 |
| `weekly` | 1.2 |

### Streak bonus multiplier

| Streak range | Multiplier |
|---|---:|
| 0-2 days | 1.00 |
| 3-6 days | 1.05 |
| 7-13 days | 1.10 |
| 14-29 days | 1.15 |
| 30+ days | 1.20 |

### Daily cap

To reduce abuse:

```text
daily_exp_cap = 500
stat_daily_cap_per_stat = 300
```

If the user exceeds the cap, the completion is still recorded, but excess EXP is not granted.

## Level formula

MVP uses a simple deterministic curve:

```text
required_total_exp_for_level(level) = 100 * (level - 1)^2
```

Examples:

| Level | Required total EXP |
|---:|---:|
| 1 | 0 |
| 2 | 100 |
| 3 | 400 |
| 4 | 900 |
| 5 | 1600 |
| 10 | 8100 |

Function:

```text
level = floor(sqrt(total_exp / 100)) + 1
```

## Stat level formula

```text
stat_level = floor(sqrt(stat_exp / 80)) + 1
```

This allows class unlocks to be based on stat levels instead of raw EXP.

## Class unlock rules

| Class | Unlock condition | Identity |
|---|---|---|
| Scholar | `INT >= 5` | Learner / reader / builder |
| Warrior | `STR >= 5` | Physical challenger |
| Sage | `WIS >= 5` | Reflective practitioner |
| Bard | `CHA >= 4 AND CRE >= 3` | Communicator / creator |
| Ranger | `STR >= 3 AND DEX >= 4` | Active explorer |
| Alchemist | `INT >= 3 AND VIT >= 4` | Health experimenter |
| Architect | `INT >= 3 AND DEX >= 5` | Planner / system builder |

## Quest types

| Type | Description | MVP? |
|---|---|---|
| `daily_completion` | Complete N habits today | Yes |
| `weekly_stat` | Complete N habits of a stat this week | Yes |
| `class_trial` | Unlock or use a class | P1 |
| `party_boss` | Async team boss battle | P1 |

## MVP quest examples

### Daily: First Steps

```json
{
  "key": "daily_first_steps",
  "type": "daily_completion",
  "target_count": 1,
  "reward": { "gold": 20, "bonus_exp": 5 }
}
```

### Daily: Triple Action

```json
{
  "key": "daily_triple_action",
  "type": "daily_completion",
  "target_count": 3,
  "reward": { "gold": 50, "bonus_exp": 15 }
}
```

### Weekly: Knowledge Tower

```json
{
  "key": "weekly_knowledge_tower",
  "type": "weekly_stat",
  "target_stat": "INT",
  "target_count": 5,
  "reward": { "badge": "apprentice_scholar", "gold": 120 }
}
```

## Reward types

| Type | MVP? | Notes |
|---|---|---|
| EXP bonus | Yes | Server-calculated only |
| Gold | Yes | In-app soft currency, no cash value |
| Badge | Yes | Collection reward |
| Title | Yes | Profile label |
| Item/equipment | P1 | Cosmetic first |
| External reward | No | Excluded |

## Failure and recovery design

- Missed habits are not posted publicly.
- Missing one day should not delete all progress.
- MVP may store streaks but should avoid punishing users heavily.
- P1 can add recovery quests.

## Abuse prevention

- Server calculates all EXP.
- Habit completion is unique by user/habit/scheduled_date.
- Daily EXP caps are enforced.
- Suspicious high-frequency completions are event-logged.
- Public/community rewards should not depend on unverifiable claims in MVP.
