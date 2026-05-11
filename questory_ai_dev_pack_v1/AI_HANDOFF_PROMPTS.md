# AI Handoff Prompts

이 파일은 Codex 또는 Claude Code에 바로 붙여넣을 수 있는 시작 프롬프트입니다.

## Codex — 첫 실행 프롬프트

```text
이 저장소는 Questory라는 습관 RPG/Gamification 앱의 MVP 구현을 위한 AI 개발 패키지입니다.

먼저 다음 파일을 읽어주세요:
- AGENTS.md
- README.md
- IMPLEMENTATION_TARGET.md
- MVP_SCOPE.md
- REQUIREMENTS.md
- GAME_SYSTEM.md
- DATA_MODEL.md
- ARCHITECTURE.md
- api/openapi.yaml
- database/schema.sql
- ACCEPTANCE_CRITERIA.md

목표:
P0 범위만 기준으로 구현 계획을 세워주세요.

반드시 지킬 것:
- 실시간 멀티플레이, 채팅, 결제, 외부 보상, 전체 랭킹은 구현하지 않습니다.
- 서버가 EXP/레벨/능력치/직업 해금을 계산합니다.
- 습관 완료 처리는 트랜잭션이어야 합니다.
- 중복 완료로 EXP가 중복 지급되면 안 됩니다.
- 습관/피드 공개 범위 기본값은 private입니다.

아직 코드를 수정하지 말고 먼저 다음 형식으로 답해주세요:
1. 현재 저장소 상태 요약
2. 구현해야 할 P0 모듈 목록
3. 권장 폴더 구조
4. 구현 순서
5. 테스트 계획
6. 수정/생성할 파일 목록
7. 확인이 필요한 결정사항
```

## Codex — 구현 시작 프롬프트

```text
위 구현 계획대로 1차 작업을 시작하세요.

우선순위:
1. 저장소/프로젝트 구조 생성
2. DB schema/migration/seed 준비
3. shared enum/type 정의
4. auth/profile API
5. habit CRUD
6. today habits API
7. habit completion transaction
8. growth/classes/quests/feed 기본 로직

작업 규칙:
- P0만 구현합니다.
- 변경은 작고 검토 가능하게 나눕니다.
- 비즈니스 로직에는 테스트를 추가합니다.
- 작업 후 실행한 명령과 테스트 결과를 보고합니다.
```

## Claude Code — 첫 실행 프롬프트

```xml
<task>
  <project>Questory Habit RPG MVP</project>
  <goal>Codex/Claude가 구현할 수 있도록 제공된 개발 패키지를 읽고 P0 구현 계획을 만든다.</goal>
  <read_first>
    <file>CLAUDE.md</file>
    <file>.claude/rules/product_rules.md</file>
    <file>.claude/rules/backend_rules.md</file>
    <file>.claude/rules/frontend_rules.md</file>
    <file>.claude/rules/safety_rules.md</file>
    <file>PRODUCT_SPEC.md</file>
    <file>MVP_SCOPE.md</file>
    <file>REQUIREMENTS.md</file>
    <file>GAME_SYSTEM.md</file>
    <file>DATA_MODEL.md</file>
    <file>ARCHITECTURE.md</file>
    <file>api/openapi.yaml</file>
    <file>database/schema.sql</file>
  </read_first>
  <scope>
    <include>auth, profile, habits, today list, habit completion, growth, stats, classes, quests, feed, reports, events</include>
    <exclude>real-time multiplayer, chat, payments, external rewards, global ranking, photo proof, AI coach</exclude>
  </scope>
  <constraints>
    <constraint>서버가 EXP와 레벨을 계산한다.</constraint>
    <constraint>습관 완료는 트랜잭션으로 처리한다.</constraint>
    <constraint>중복 완료는 중복 EXP를 지급하지 않는다.</constraint>
    <constraint>기본 공개 범위는 private이다.</constraint>
    <constraint>한국어 UI 카피, 영어 코드 식별자를 사용한다.</constraint>
  </constraints>
  <output_format>
    <section name="요약" />
    <section name="구현 범위" />
    <section name="모듈 구조" />
    <section name="작업 순서" />
    <section name="테스트 계획" />
    <section name="리스크" />
    <section name="다음에 수정/생성할 파일" />
  </output_format>
</task>
```

## Claude Code — 구현 프롬프트

```xml
<task>
  <role>Full-stack implementation agent</role>
  <goal>Questory MVP P0 기능을 구현한다.</goal>
  <implementation_order>
    <step>프로젝트 구조와 의존성 준비</step>
    <step>DB schema/migration/seed 구현</step>
    <step>공통 enum/type 구현</step>
    <step>Auth/profile API 구현</step>
    <step>Habit CRUD와 Today API 구현</step>
    <step>Habit completion transaction 구현</step>
    <step>Growth/classes/quests/feed/report API 구현</step>
    <step>Mobile MVP 화면 구현</step>
    <step>테스트와 수용 기준 검증</step>
  </implementation_order>
  <must_not_build>
    <item>실시간 멀티플레이</item>
    <item>자유 채팅</item>
    <item>결제</item>
    <item>외부 상품 보상</item>
    <item>전체 랭킹</item>
    <item>사진 인증</item>
    <item>AI 코치</item>
  </must_not_build>
  <definition_of_done>
    <item>첫 사용자가 습관을 만들고 완료할 수 있다.</item>
    <item>완료 후 EXP/능력치/레벨 변화가 보인다.</item>
    <item>중복 완료로 EXP가 중복 지급되지 않는다.</item>
    <item>직업 해금 조건이 계산된다.</item>
    <item>일일/주간 퀘스트 진행도가 갱신된다.</item>
    <item>비공개 데이터가 공개 피드에 노출되지 않는다.</item>
    <item>핵심 비즈니스 로직 테스트가 통과한다.</item>
  </definition_of_done>
</task>
```

## QA/review 프롬프트

```text
현재 구현을 다음 기준으로 리뷰하세요:
- ACCEPTANCE_CRITERIA.md
- PRIVACY_SAFETY.md
- MVP_SCOPE.md
- GAME_SYSTEM.md
- api/openapi.yaml

특히 다음을 확인하세요:
1. 중복 습관 완료 시 EXP 중복 지급 여부
2. 서버가 EXP/레벨/직업 해금을 계산하는지
3. habit completion이 트랜잭션인지
4. private feed/habit이 공개 API에서 노출되지 않는지
5. P1/P2 기능이 MVP에 섞이지 않았는지
6. 테스트가 충분한지

출력 형식:
- Severity: critical/major/minor
- Finding:
- Evidence:
- Recommended fix:
```
