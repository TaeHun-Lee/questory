# Questory AI Development Pack v1

이 패키지는 **습관 RPG/Gamification 앱**을 Codex, Claude Code, 또는 다른 코딩 에이전트가 바로 읽고 작업할 수 있도록 재구성한 개발 착수용 명세입니다.

작업명은 임시로 **Questory**로 둡니다. 실제 서비스명은 변경 가능합니다.

## 이 패키지의 목적

기존 DOCX/PDF 설계서는 사람이 읽기 좋게 작성되어 있습니다. 이 패키지는 AI 코딩 에이전트가 다음 작업을 더 잘 수행하도록 파일을 분리했습니다.

- 제품 범위 파악
- MVP/P0 기능만 우선 구현
- DB 스키마 생성
- API 명세 생성
- 백엔드/프론트엔드 모듈 분리
- EXP/레벨/직업/퀘스트 로직 구현
- 테스트와 수용 기준 확인
- 개인정보/커뮤니티 안전 기준 준수

## 권장 사용법

### Codex에 넘길 때

프로젝트 루트에서 다음 파일들을 먼저 읽게 하세요.

```text
AGENTS.md
MVP_SCOPE.md
REQUIREMENTS.md
GAME_SYSTEM.md
DATA_MODEL.md
api/openapi.yaml
database/schema.sql
CODEX_TASKS.md
```

추천 첫 프롬프트:

```text
이 저장소는 Questory라는 습관 RPG 앱의 MVP 구현을 위한 개발 패키지입니다.
먼저 AGENTS.md를 읽고, MVP_SCOPE.md와 REQUIREMENTS.md를 기준으로 P0 범위만 구현 계획을 세워주세요.
기존 코드베이스가 없다면 IMPLEMENTATION_TARGET.md의 권장 모노레포 구조를 생성하세요.
작업 전에는 구현 계획과 수정할 파일 목록을 제안하고, 작업 후에는 변경 요약과 테스트 방법을 알려주세요.
```

### Claude Code에 넘길 때

프로젝트 루트에서 다음 파일들을 먼저 읽게 하세요.

```text
CLAUDE.md
.claude/rules/*.md
PRODUCT_SPEC.md
MVP_SCOPE.md
REQUIREMENTS.md
GAME_SYSTEM.md
DATA_MODEL.md
CLAUDE_TASKS.md
```

추천 첫 프롬프트:

```xml
<task>
  <goal>Questory MVP 구현 계획 수립</goal>
  <context_files>
    <file>CLAUDE.md</file>
    <file>PRODUCT_SPEC.md</file>
    <file>MVP_SCOPE.md</file>
    <file>REQUIREMENTS.md</file>
    <file>GAME_SYSTEM.md</file>
    <file>DATA_MODEL.md</file>
    <file>api/openapi.yaml</file>
    <file>database/schema.sql</file>
  </context_files>
  <constraints>
    <constraint>P0 범위만 구현한다.</constraint>
    <constraint>실시간 멀티플레이, 결제, 외부 상품 보상, 자유 채팅은 구현하지 않는다.</constraint>
    <constraint>모든 구현은 테스트 가능한 단위로 나눈다.</constraint>
  </constraints>
  <output>
    <item>구현 계획</item>
    <item>모듈 구조</item>
    <item>1차 작업 목록</item>
    <item>리스크와 확인 질문</item>
  </output>
</task>
```

## 파일 구성

```text
questory_ai_dev_pack_v1/
├── README.md
├── AGENTS.md
├── CLAUDE.md
├── CODEX_TASKS.md
├── CLAUDE_TASKS.md
├── IMPLEMENTATION_TARGET.md
├── PRODUCT_SPEC.md
├── MVP_SCOPE.md
├── REQUIREMENTS.md
├── GAME_SYSTEM.md
├── UX_FLOWS.md
├── ARCHITECTURE.md
├── DATA_MODEL.md
├── PRIVACY_SAFETY.md
├── ACCEPTANCE_CRITERIA.md
├── DECISIONS_AND_ASSUMPTIONS.md
├── package.manifest.json
├── api/
│   └── openapi.yaml
├── database/
│   ├── schema.sql
│   └── seed.sql
├── events/
│   └── EVENT_TRACKING.md
├── prompts/
│   ├── 00_project_bootstrap.md
│   ├── codex_backend.md
│   ├── codex_frontend.md
│   ├── codex_database.md
│   ├── claude_architecture_review.xml
│   ├── claude_implementation_plan.xml
│   ├── claude_product_review.xml
│   └── qa_review.md
├── .claude/
│   └── rules/
│       ├── backend_rules.md
│       ├── frontend_rules.md
│       ├── product_rules.md
│       └── safety_rules.md
├── .codex/
│   └── agents/
│       ├── backend_implementer.toml
│       ├── frontend_implementer.toml
│       └── reviewer.toml
├── tasks/
│   ├── sprint_0.md
│   ├── sprint_1.md
│   └── backlog.csv
├── reference/
│   ├── domain_events.json
│   └── exp_rules.pseudocode.ts
└── original_docs/
    ├── habit_gamification_app_design_v1.docx
    └── habit_gamification_app_design_v1.pdf
```

## 단일 기준 문서 우선순위

AI가 문서 간 충돌을 발견하면 아래 우선순위를 따르세요.

1. `MVP_SCOPE.md`
2. `REQUIREMENTS.md`
3. `GAME_SYSTEM.md`
4. `DATA_MODEL.md`
5. `api/openapi.yaml`
6. `database/schema.sql`
7. `UX_FLOWS.md`
8. `PRIVACY_SAFETY.md`
9. `original_docs/*`

## MVP 핵심 루프

```text
회원가입/프로필 생성
→ 습관 생성
→ 오늘 습관 목록 확인
→ 습관 완료 체크
→ EXP/능력치 상승
→ 레벨업/직업 해금
→ 퀘스트 진행
→ 피드/응원/보상
→ 다음 날 반복
```

## 이번 패키지에서 의도적으로 제외한 것

- 실시간 멀티플레이
- 자유 채팅
- 유료 재화와 결제
- 거래소
- 전체 경쟁 랭킹
- 사진 인증 기반 공개 커뮤니티
- 외부 상품권/현금성 보상
- 고도화된 AI 코치
- 웨어러블/헬스 데이터 연동

## 권장 구현 스택

기존 코드베이스가 없다면 `IMPLEMENTATION_TARGET.md`의 권장 스택을 사용하세요.

- Mobile: Expo + React Native + TypeScript
- Backend: NestJS + TypeScript
- Database: PostgreSQL
- ORM: Prisma 또는 SQL-first 마이그레이션
- Auth: JWT access/refresh token
- Analytics: 서버 이벤트 로그 테이블 우선

기존 코드베이스가 있다면 이 스택을 강제하지 말고, 기존 구조에 맞춰 명세만 반영하세요.
