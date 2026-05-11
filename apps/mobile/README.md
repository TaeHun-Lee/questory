# Questory Mobile MVP

P0 모바일 화면 골격입니다. 현재는 의존성 없는 TypeScript 정적 앱이며, 기본 데이터 소스는 mock adapter입니다.

## 실행

```bash
pnpm --filter @questory/mobile build
pnpm --filter @questory/mobile serve
```

브라우저에서 `http://localhost:5173`을 엽니다.

## API 모드

기본값은 mock입니다. 실제 API를 붙일 때는 브라우저 콘솔에서 아래 값을 설정한 뒤 새로고침합니다.

```js
localStorage.setItem('questory.apiBaseUrl', 'http://localhost:3000');
```

mock으로 되돌리려면 값을 삭제합니다.

```js
localStorage.removeItem('questory.apiBaseUrl');
```
