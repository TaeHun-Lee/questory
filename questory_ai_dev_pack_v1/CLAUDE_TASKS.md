# Claude Task Guide

Claude generally responds well to explicit XML-like task boundaries. Use the prompts below.

## 1. Architecture review

```xml
<task>
  <role>Senior product-minded software architect</role>
  <goal>Review the Questory MVP development package before implementation.</goal>
  <context_files>
    <file>CLAUDE.md</file>
    <file>PRODUCT_SPEC.md</file>
    <file>MVP_SCOPE.md</file>
    <file>REQUIREMENTS.md</file>
    <file>GAME_SYSTEM.md</file>
    <file>DATA_MODEL.md</file>
    <file>ARCHITECTURE.md</file>
    <file>api/openapi.yaml</file>
    <file>database/schema.sql</file>
  </context_files>
  <constraints>
    <constraint>Do not expand beyond P0.</constraint>
    <constraint>Focus on implementation clarity, privacy, transaction safety, and testability.</constraint>
  </constraints>
  <output_format>
    <section name="Summary" />
    <section name="Major risks" />
    <section name="Missing details" />
    <section name="Recommended implementation order" />
    <section name="Files to generate first" />
  </output_format>
</task>
```

## 2. Implementation plan

```xml
<task>
  <goal>Create a concrete MVP implementation plan for Questory.</goal>
  <must_use>
    <file>MVP_SCOPE.md</file>
    <file>REQUIREMENTS.md</file>
    <file>GAME_SYSTEM.md</file>
    <file>DATA_MODEL.md</file>
    <file>ACCEPTANCE_CRITERIA.md</file>
  </must_use>
  <output>
    <item>Work breakdown by backend/mobile/shared/database</item>
    <item>Dependency order</item>
    <item>Test plan</item>
    <item>What not to build</item>
    <item>First sprint deliverables</item>
  </output>
</task>
```

## 3. Backend implementation instruction

```xml
<task>
  <role>Backend engineer</role>
  <goal>Implement the P0 backend for Questory.</goal>
  <scope>
    <include>auth, profile, habits, habit completion, growth, classes, quests, feed, reports, event logs</include>
    <exclude>payments, real-time multiplayer, chat, external rewards, global ranking</exclude>
  </scope>
  <requirements>
    <requirement>Server calculates EXP and level.</requirement>
    <requirement>Habit completion is transactional.</requirement>
    <requirement>Visibility is enforced server-side.</requirement>
    <requirement>Tests cover EXP, level, class unlock, duplicate completion.</requirement>
  </requirements>
  <output>Code changes, tests, and a summary of validation commands.</output>
</task>
```

## 4. Product review after implementation

```xml
<task>
  <role>Product QA reviewer</role>
  <goal>Review implemented Questory MVP against the acceptance criteria.</goal>
  <context_files>
    <file>ACCEPTANCE_CRITERIA.md</file>
    <file>PRIVACY_SAFETY.md</file>
    <file>MVP_SCOPE.md</file>
  </context_files>
  <review_dimensions>
    <dimension>Functional completeness</dimension>
    <dimension>Privacy defaults</dimension>
    <dimension>Abuse prevention</dimension>
    <dimension>Recovery-oriented UX</dimension>
    <dimension>Test coverage</dimension>
  </review_dimensions>
  <output_format>
    <finding severity="critical|major|minor">
      <title></title>
      <evidence></evidence>
      <recommendation></recommendation>
    </finding>
  </output_format>
</task>
```
