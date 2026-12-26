# CLAUDE.md — AI 어시스턴트 협업 규칙

이 파일은 Claude, Cursor 등 AI 도구가 이 레포에서 작업할 때 반드시 따라야 하는 규칙을 정의합니다.
코드를 생성하기 전에 이 파일을 먼저 읽으세요.

---

## AI Behavioral Guidelines

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

---

## AI가 하면 안 되는 것

- `any` 타입 사용 금지 → `unknown` 또는 정확한 타입 사용 (기존 코드의 `any`도 모두 정리됨)
- `useEffect`로 데이터 패칭 금지 → `react-query`(`useQuery`/`useMutation`) 사용
- `React.FC` 타입 사용 금지 → 명시적 props 타입 + function declaration/화살표 함수 (현재 컨벤션 그대로 유지, 이미 `React.FC` 미사용)
- `src/` 외부에 파일 생성 금지 (루트 설정 파일 제외)
- PR 설명 없이 새 의존성 추가 금지
- `console.log` commit 금지 → `console.warn` / `console.error`만 허용
- `tsconfig.json`의 `paths` alias와 `next.config.js`의 webpack alias 중 한쪽만 수정 금지 → 두 파일 항상 동기화
- `next.config.js`의 이미지 `remotePatterns` 목록 임의 삭제 금지 (S3/CloudFront 캐시 전략과 연결되어 있음)
- `release:major` / `release:minor` / `release:patch` / `release:skip` 라벨 없이 `main` PR 머지 금지 (`release-label-check.yml`이 라벨 없으면 CI를 막음)
- `next/image`에 `unoptimized` prop 누락 금지 (ESLint `no-restricted-syntax` 규칙이 차단, Vercel 무료 플랜 이미지 변환 한도와 연결됨)

---

## 프로젝트 개요

- **스택**: Next.js 16 (Pages Router, dev·build 모두 webpack 고정 — Turbopack은 SVG 컴포넌트 변환이 안 돼 사용 안 함) + TypeScript 5
- **스타일링**: styled-components v5
- **전역 상태**: Zustand (`src/store/`) — Recoil 마이그레이션 완료
- **서버 상태**: TanStack Query(react-query) v5 + axios (커스텀 `authAxios` 인터셉터)
- **에러 모니터링**: Sentry (`@sentry/nextjs`, `src/lib/errorReporter.ts`에서 지연 로드)
- **사용자 분석**: Amplitude (`src/lib/amplitude.ts`에서 지연 로드, 개발 모드에서는 전송 안 함) — 새 이벤트는 `src/lib/amplitudeEvents.ts`에 이름과 속성을 먼저 등록한 뒤 `track()`으로 보낸다
- **컴포넌트 문서**: Storybook (`npm run storybook`, 포트 6006) — 스토리는 공용 컴포넌트 옆에 `*.stories.tsx`로 둔다
- **테스트**: Vitest (유닛 테스트, `npm test`) — 컨벤션은 아래 "테스트" 섹션 참고
- **배포**: Vercel (Git 기반 CI/CD) — `main` push 시 GitHub Actions로 빌드 검증(`.github/workflows/deploy.yml`), `dev` push 시 AWS EC2 스테이징에 Docker 이미지로 배포(`.github/workflows/deploy-aws-staging.yml`)

---

## 폴더 구조

```
src/
├── pages/               # Pages Router
├── apis/                # API 함수 + axios 인스턴스 (도메인별: account, attendance, blog, gallery, project, score 등)
├── components/          # 공용 UI / 기능별 컴포넌트 (기능 단위 하위 폴더)
├── hooks/               # 공용 훅
├── assets/              # 폰트, 이미지, Lottie, SVG
├── lib/                 # 환경변수(env), Sentry(errorReporter), Amplitude, Firebase 푸시(pushNotification) 등 외부 연동 설정
├── store/                # Zustand 스토어 (클라이언트 전역 상태)
├── utils/               # 공용 유틸, localStorage 래퍼
├── styles/              # 전역 스타일
└── types/               # 전역 타입 정의
```

**`src/components` 폴더 규칙**: 폴더는 페이지(라우트)를 따른다.

- `common/<컴포넌트명>/`: 여러 기능에서 함께 쓰는 공용 UI
- `<기능>/`: 그 기능의 여러 페이지에서 함께 쓰는 부품 (예: `mypage/MyPageShell.tsx`)
- `<기능>/<하위 페이지>/`: 한 페이지에서만 쓰는 부품. `src/pages`의 하위 경로와 같은 이름을 쓴다 (예: `pages/mypage/attendance` → `components/mypage/attendance/`)
- 한 페이지가 여러 섹션으로 나뉘면 섹션별 폴더에 섹션과 그 부품을 함께 둔다 (예: `home/hero/`, `about/curriculum/`)
- `component/` 같은 중간 층은 만들지 않는다
- 다른 기능 폴더의 파일을 가져다 써야 하면, 그 파일을 `common`으로 옮기는 것부터 검토한다
  - 예외: 다른 페이지의 섹션을 그대로 다시 보여줄 때는 원래 페이지 폴더에서 가져다 쓴다 (예: `/recruit`가 `about/talent`, `about/curriculum`, `about/roadmap` 섹션을 그대로 사용)

**`src/pages` 파일 규칙**: 하위 경로가 없으면 파일 하나(`about.tsx`), 하위 경로가 있으면 폴더 + `index.tsx`(`signup/index.tsx`, `signup/success.tsx`)로 둔다.

**import alias**: 단일 `@/`가 아니라 **기능별로 세분화된 alias**를 사용합니다: `@common`, `@home`, `@about`, `@gallery`, `@blog`, `@project`, `@signup`, `@login`, `@mypage`, `@recruit`, `@styles`, `@utils`, `@@types`, `@image`, `@assets`.
alias는 `tsconfig.json`의 `paths`와 `next.config.js`의 webpack `resolve.alias` **두 곳에 동일하게** 등록되어 있으므로, alias를 추가/변경할 때는 두 파일을 함께 수정합니다.

```ts
import LayoutDefault from '@common/layout/LayoutDefault';
import useTokenStore from 'src/store/useTokenStore';
import { getAttendanceList } from 'src/apis/attendance';
```

---

## 코드 스타일 규칙

- 컴포넌트는 화살표 함수 또는 `function` 선언 모두 사용 중 (`React.FC`는 사용하지 않음) — 신규 컴포넌트는 명시적 props 타입 선언 필수
- default export: 이 프로젝트는 페이지뿐 아니라 일반 컴포넌트에도 default export를 광범위하게 사용 중인 기존 컨벤션 → 유지
- `console.log` 커밋 금지 (`console.warn`/`console.error`만 허용)
- Prettier 설정 그대로 따름: `singleQuote`, `semi`, `trailingComma: all`, `printWidth: 120`, `arrowParens: always`
- ESLint: `next/core-web-vitals` 기준
- styled 이름: 컴포넌트 최상위 요소는 `Wrapper`로 한다. 안쪽 요소나 요소가 실제로 그 역할일 때는 `Card`·`Overlay`·`Info` 같은 역할 이름을 쓰고, 뜻이 모호한 `Container`·`Root`는 쓰지 않는다 (단, 최대 폭으로 내용을 가운데 모으는 레이아웃 틀은 `Container`/`containerCss` 그대로)

---

## 상태 관리 원칙

### Zustand — 클라이언트/전역 상태

- 클라이언트 전역 상태는 `src/store/`에 Zustand 스토어로 작성 (예: `useTokenStore`)
- 서버에서 받아온 데이터를 그대로 스토어에 저장하지 않음 — 로그인 토큰, UI 플래그 등 클라이언트 상태만

### react-query — 서버 상태

- `src/apis/[도메인].ts`에 axios 기반 API 함수를 정의하고, 컴포넌트/훅에서 `useQuery`/`useMutation`으로 호출
- 인증이 필요한 요청은 `getAuthAxios(token)` 사용 (액세스 토큰 만료 10초 전부터는 요청을 보내기 전에 미리 재발급하고, 401 응답을 받으면 재발급 후 원래 요청을 다시 보냄. 재발급에 실패하면 로그아웃하고 `/login`으로 이동. 403은 재발급하지 않음)
- `src/hooks/`에는 순수 클라이언트 훅만 두고, 서버 상태 훅은 `src/apis/` 옆에 두거나 컴포넌트 내부에 정의

---

## 스타일링 규칙 (styled-components)

- 전역 리셋/스타일은 `src/styles/global.css`에 위치
- 컴포넌트 파일이 길어지면 (예: `HeroSection.tsx`처럼 styled 정의가 절반 이상을 차지하는 경우) 스타일을 별도 파일로 분리 고려
- SVG는 `@svgr/webpack`으로 컴포넌트화해서 사용 (webpack·Turbopack 양쪽에 동일하게 등록, `next.config.js` 참고). 장식용 큰 그래픽은 JS 번들에 넣지 않도록 `.svg?url`로 불러와 주소만 쓴다

---

## 환경변수 / 개발용 프록시

- `NEXT_PUBLIC_*` 환경변수는 `src/lib/env.ts`에 등록하고 `env`로만 읽는다 (다른 파일에서 `process.env.NEXT_PUBLIC_*`를 직접 참조하지 않음)
- 백엔드에 localhost용 CORS 설정이 없어서, 개발 모드에서는 `next.config.js`의 `rewrites`가 `/api/*` 요청을 백엔드로 넘긴다 (프로덕션에는 적용되지 않음). 쓰려면 `API_PROXY_TARGET`에 백엔드 주소를, `NEXT_PUBLIC_API_KEY`(API 기본 주소)에 `http://localhost:3000`을 넣는다

---

## 커밋 컨벤션

기존 로그는 `fix:`, `FEAT:`, `DESIGN:` 등 대소문자가 혼재되어 있습니다. 앞으로는 Conventional Commits 소문자 규칙으로 통일합니다.

형식: `<type>: <subject>` (scope는 선택)

| type     | 사용 시점                                    |
| -------- | -------------------------------------------- |
| feat     | 새로운 기능                                  |
| fix      | 버그 수정                                    |
| chore    | 빌드, 툴링, 패키지 (프로덕션 코드 변경 없음) |
| refactor | 동작 변경 없는 리팩터링                      |
| style    | 포매팅/디자인 변경                           |
| docs     | 문서 변경                                    |
| ci       | CI/CD 파이프라인 변경                        |

예시:

```
fix: 출석 생성 대상 인원을 14기 회장단으로 수정
feat: 아카이빙 갤러리 탭 노출
chore: sharp 0.31.3으로 업그레이드
```

커밋할 때 husky가 두 가지를 검사한다.

- `pre-commit`: lint-staged가 바뀐 파일에 `eslint --fix`와 `prettier --write` 실행
- `commit-msg`: commitlint(`config-conventional`)가 메시지 형식 검사. subject를 대문자 영어로 시작하면 막히므로(예: `chore: Amplitude 정리`) 한글이나 소문자로 시작한다

---

## 브랜치 네이밍

```
main              ← 프로덕션 (main push/merge 시 Vercel 자동 빌드+배포)
dev               ← 스테이징 / 통합
feat/#123         ← 기능 브랜치 (123 = GitHub 이슈 번호)
fix/설명          ← 버그 수정 브랜치 (이슈 번호 없이 설명형으로도 사용, 예: fix/attendance)
refactor/설명     ← 리팩토링 브랜치 (예: refactor/token)
```

`dev`에 작업 PR을 올리고, `main`에는 릴리즈 시 병합합니다.

---

## CI 체크 및 릴리즈 절차

### 릴리즈 라벨 (필수, main PR만 해당)

- `main`으로 향하는 PR은 `release:major` / `release:minor` / `release:patch` / `release:skip` 중 **정확히 하나**의 라벨이 있어야 머지 가능 (`release-label-check.yml`)
- 배포로 이어지지 않는 변경(문서, CI 설정 등)은 `release:skip`
- 라벨이 없거나 2개 이상이면 CI가 실패하므로, `main` PR을 열 때 가장 먼저 라벨부터 붙인다
- 머지되면 `release.yml`이 라벨에 따라 semver 태그(`v{major}.{minor}.{patch}`)를 계산하고, 번들 사이즈 diff가 포함된 릴리즈 노트를 자동 생성 (`skip`이면 릴리즈 생성 안 함)
- `main` merge 직후 **Vercel이 자동 배포**하므로, `main`에 머지하는 순간 곧바로 프로덕션에 반영된다는 것을 전제로 작업

### 번들 예산 (Bundle Budget)

- `main`, `dev`로 가는 모든 PR에서 `bundle-budget.yml`이 프로덕션 빌드 후 `.github/scripts/bundle-budget.js check`로 예산(`.github/bundle-budget.json`) 초과 여부를 검사
- 초과하면 CI 실패 + PR에 초과 내역 코멘트 자동 등록/갱신
- 공유 청크나 특정 라우트 번들이 크게 늘어나는 변경(신규 라이브러리 추가, 동적 import 제거 등)을 할 때는 로컬에서 `npm run build` 후 예산 초과 여부를 먼저 확인

### 코드 검사 / 이미지 최적화 한도

- 타입 체크는 `typecheck.yml`에서 `npm run typecheck`로 실행 (`main`, `dev`로 가는 모든 PR). `next build`에서도 한 번 더 검사하므로 타입 오류가 있으면 빌드와 배포가 실패한다 (`next.config.js`의 `ignoreBuildErrors: false` 유지)
- 유닛 테스트는 `test.yml`에서 `npm test`로 실행 (`main`, `dev`로 가는 모든 PR)
- 린트는 `lint.yml`에서 저장소 전체를 `npm run lint -- --max-warnings 0`으로 검사 (`main`, `dev`로 가는 모든 PR, 경고가 하나라도 있으면 실패)
- `gitleaks.yml`이 커밋 이력에 키·토큰 같은 비밀값이 있는지 검사 (`main`, `dev`로 가는 모든 PR과 `main` push)
- `eslint.config.mjs`의 `no-restricted-syntax` 규칙이 `unoptimized` 속성이 없는 `<Image>`를 오류로 막음 (lint-staged와 `lint.yml`의 `main`, `dev` PR 검사) — Vercel Hobby의 이미지 변환 한도(월 5,000회)를 넘기면 이미지 최적화가 멈추므로 S3 이미지는 최적화 없이 직접 받는다 (업로드 전에 프론트 `uploadImage`가 WebP 변환과 긴 변 2400px 이하 리사이징을 하고, 백엔드도 업로드할 때 리사이징한다. 그 전에 PNG로 올라간 이미지는 백엔드가 WebP로 일괄 변환했다). 공용 `Thumbnail`은 항상 `unoptimized`로 그린다
- ISR 페이지(`/project/[id]`, 파일은 `src/pages/project/[[...id]].tsx`)로 가는 카드 링크에는 `prefetch={false}`를 붙인다 (화면에 보이는 링크마다 `/_next/data` 요청이 나가 Vercel 사용량이 늘어남)

---

## PR 규칙

- PR 작성 시 `.github/PULL_REQUEST_TEMPLATE.md` 형식 준수: 한 줄 요약 → 상세(바꾼거 / 같이 상의할 만한 것) → 작업리스트
- 새 의존성을 추가하는 PR은 설명에 사유를 반드시 명시
- `main`으로 향하는 PR은 위 "CI 체크 및 릴리즈 절차"의 `release:*` 라벨을 함께 붙인다

---

## 테스트

- **러너**: Vitest (`npm test` = `vitest run`, 개발 중에는 `npx vitest`로 watch, 커버리지는 `npm run test:coverage`). 설정은 루트 `vitest.config.ts`
- **파일 위치**: 테스트 대상 옆에 `*.test.ts(x)`로 둔다 (예: `src/apis/authAxios.ts` → `src/apis/authAxios.test.ts`). 단, `src/pages/` 안에는 두지 않는다 (Pages Router가 라우트로 취급)
- **import alias**: `vitest.config.ts`가 `tsconfig.json`의 `paths`를 읽어 그대로 쓰므로 alias를 따로 등록하지 않는다
- **환경**: 기본 `node`. DOM이 필요한 테스트(훅, `localStorage`/`sessionStorage`/`window` 사용 코드)는 파일 맨 위에 `// @vitest-environment jsdom`을 적는다
- **훅 테스트**: `@testing-library/react`의 `renderHook`/`act`를 쓰고, globals를 쓰지 않으므로 `afterEach(cleanup)`을 파일마다 직접 등록한다. 컴포넌트 렌더링 테스트는 아직 대상이 아니다
- **작성 규칙**: `describe`/`it`/`expect`는 `vitest`에서 명시적으로 import하고(globals 미사용), 테스트 이름은 한글로 동작을 서술한다. 네트워크는 실제로 호출하지 않고 axios adapter나 `vi.mock`으로 대체한다
- **커버리지 범위**: `src/{apis,hooks,lib,store,utils}`만 집계한다 (컴포넌트·페이지와 스타일 토큰 상수는 제외). 수치 목표는 두지 않고, 이 범위에 로직을 새로 추가하거나 분기를 바꿀 때 테스트를 함께 추가한다. URL만 넘기는 단순 API 호출 함수는 숫자를 채우기 위한 테스트를 쓰지 않는다
