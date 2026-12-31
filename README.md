# 플플 · 처음 가는 곳 (앱)

디자인 시안(처음가는곳 웹사이트 시안)의 앱 화면을 React + Vite로 옮긴 프로젝트입니다.

```bash
npm install
npm run dev      # http://localhost:5173 (같은 와이파이 휴대폰은 터미널에 뜨는 Network 주소로 접속)
npm run build    # dist/ 에 배포용 파일 생성 (서버 /api 사용)
```

## 폴더 구성
```
frontend/          화면 (React + Vite)
  index.html
  vite.config.js   빌드 설정 (결과는 루트 dist/)
  src/             화면 코드 · 데이터(src/data)
  scripts/         inline-artifact.mjs (아티팩트 한 파일 만들기)
backend/           서버
  api/             API 코드 (handler.js가 입구)
  server/          로컬 Express 서버 + SQLite
  db/              schema.sql · migrations/ · seed.sql
  scripts/         make-seed.mjs (처음 공지 → db/seed.sql)
functions/         Cloudflare Pages Functions 입구 (Pages가 루트의 functions/를 찾기 때문에 여기 있어요)
wrangler.jsonc     Cloudflare 설정
```
모든 npm 명령은 프로젝트 루트에서 실행해요.

## 화면 (라우트)
장소 id: `funeral` `airport` `er` `court` `vote` `license`

앱만 있어요 (390×844 휴대폰 화면, PC에서는 폰 프레임). `/`와 그 밖의 주소는 `/app`으로 이동해요.

| 주소 | 화면 |
|---|---|
| `/app/start` | 처음 인사, 방문 만들기 |
| `/app` | 방문 홈 |
| `/app/visit/:id/pack` · `/steps` · `/go` | 챙기기 · 순서와 3D 지도 · 당일 따라가기 |
| `/app/practice` · `/app/practice/:place` · `/app/practice/again` | 연습 홈 · 장소별 연습 · 다시 볼 것만 연습 |
| `/app/records` · `/retry` · `/cards` | 기록 · 다시 볼 것 · 돌발 카드 |
| `/app/settings` · `/news` · `/faq` · `/inquiry` | 설정 · 소식 · 자주 묻는 질문 · 문의 |
| `/app/admin` | 관리자 로그인, 문의 답변, 공지. 관리자로 로그인한 기기의 설정에만 링크가 보여요 |

## 저장과 서버
- 방문·연습·기록은 브라우저 localStorage의 `peulpeul.v2`에만 있어요(`frontend/src/store.js`). 사용자 로그인은 없어요.
- 서버(`/api`)는 소식, 문의, 주변 찾기, 관리자 기능에만 써요. 연결 코드는 `frontend/src/api/client.js` 한 곳에 있어요.
- `npm run build`는 `VITE_API_URL=/api`로 빌드해요. `npm run dev`·`npm run build:local`은 루트 `.env`에 `VITE_API_URL`이 없으면 서버 없이 돌아가고, 문의와 관리자 화면은 쓸 수 없어요.
- 개발 중 CORS 없이 붙이려면 `VITE_API_URL=/api`, `VITE_API_PROXY=http://localhost:8080`처럼 설정하세요.

## 구조
- `frontend/src/v2/` — 화면. `map/`은 3D 지도(three.js), `tasks/`는 손으로 해보기
- `frontend/src/data/` — 장소·절차·대화·돌발 상황 데이터
- `frontend/src/components/DeviceFrame.jsx` — 390×844 앱 화면을 기기 크기에 맞춰 확대/축소 (PC에선 폰 프레임)

## Claude 아티팩트로 공개하기
```bash
npm run build:artifact   # dist-artifact/artifact.html (JS·CSS를 한 파일에 넣은 버전)
```
- 이 파일을 Claude 아티팩트로 올리면 claude.ai 링크로 열 수 있어요. 공개 범위는 아티팩트 페이지의 공유(Share) 메뉴에서 정해요.
- 아티팩트 안에서는 주소 대신 메모리로 화면을 바꿔서, 새로고침하면 첫 화면으로 돌아가요.
- 기록(오답 노트·내 기록)은 보는 사람 각자의 브라우저에 저장돼요.

## DB 저장 + 배포 (Cloudflare Pages + D1)

> 2026-12-31 개편: 방문·체크·연습 기록은 사용자 브라우저에만 저장해요. 서버는 공지, 문의, 주변 장소 찾기, 관리자 기능만 맡아요.

| 테이블 | 내용 |
|---|---|
| `notices` | 소식 (관리자가 쓴 공지) |
| `inquiries` | 1:1 문의와 "안내가 달라요" (`kind`: inquiry / correction). 보낸 브라우저의 익명 ID로 답변을 보여줘요 |
| `users`, `sessions`, `oauth_states` | 관리자 계정과 로그인 |

예전 테이블(`records`, `posts`, `user_*` 등)은 D1에 남아 있지만 코드에서 쓰지 않아요. 정리는 새 앱을 배포하고 확인한 뒤 따로 해요 (DESIGN.md 8절).

API 코드는 `backend/api/handler.js`가 입구예요. Cloudflare Pages Functions(`functions/api/[[path]].js`, D1)와 로컬 Express(`backend/server/index.js`, SQLite)가 같이 써요.
`GET /api/notices`, `GET /api/nearby`, `GET·POST /api/inquiries`, `/api/auth/...`, `/api/admin/(summary|inquiries|notices)`

### 처음 한 번 배포하기
```bash
npx wrangler login                      # 브라우저에서 Cloudflare 로그인
npx wrangler d1 create cheotgeoleum-db  # 나온 database_id를 wrangler.jsonc에 넣기
npm run db:migrate:remote               # 테이블 만들기
npm run db:seed:remote                  # 처음 공지 넣기 (공지가 없을 때만)
git push                                # GitHub 연결된 Pages가 자동 빌드·배포 → https://peulpeul.pages.dev
```

### 그다음부터
- 화면을 고쳤을 때: `npm run deploy`
- 절차·대화·돌발 상황(`frontend/src/data/`)은 화면에 들어 있어서 화면만 다시 배포하면 돼요
- DB 구조를 바꿀 때: `backend/db/migrations/`에 다음 번호 `.sql`을 추가하고 `npm run db:migrate:remote`

### 로컬에서 확인
- Cloudflare와 똑같이: `npm run db:migrate:local && npm run db:seed:local && npm run cf:dev` → http://localhost:8787
- Express로: `npm run build && npm start` → http://localhost:3000 (DB: `data/cheotgeoleum.db`)

## 로그인 (관리자만 · 카카오 / 구글)
- 일반 사용자는 로그인하지 않아요. 이미 있는 계정이고 `is_admin = 1`일 때만 로그인되고, 그 밖의 계정은 만들지 않아요.
- 코드: 서버 `backend/api/auth.js`. 로그인한 뒤에는 `/app/admin`으로 돌아가요.

### 키 발급
| | 어디서 | Redirect URI 등록 |
|---|---|---|
| 카카오 | developers.kakao.com › 내 애플리케이션 › 앱 키(REST API 키) · 카카오 로그인 활성화 | `<주소>/api/auth/kakao/callback` |
| 구글 | console.cloud.google.com › API 및 서비스 › 사용자 인증 정보 › OAuth 클라이언트 ID(웹) | `<주소>/api/auth/google/callback` |

`<주소>`는 로컬이면 `http://localhost:3000`, 배포하면 `https://peulpeul.pages.dev`.

- Express: 프로젝트 루트에 `.env` 파일을 만들고 (GitHub에는 올라가지 않아요) 아래처럼 적은 뒤 `npm start`
  ```
  KAKAO_CLIENT_ID=카카오 REST API 키          # 같은 키로 "내 주변 장소 찾기"도 해요 (카카오맵 사용 설정 ON 필요)
  KAKAO_CLIENT_SECRET=                         # 카카오 보안 > Client Secret 을 "사용함"으로 했다면
  # KAKAO_LOCAL_KEY=                           # (선택) 주변 찾기에 다른 REST API 키를 쓸 때
  GOOGLE_CLIENT_ID=
  GOOGLE_CLIENT_SECRET=
  # PUBLIC_URL=https://peulpeul.pages.dev      # 리다이렉트 URI용 배포 주소. 비우면 요청 주소
  # VITE_API_PROXY=http://localhost:3000       # npm run dev 에서 /api 를 넘길 서버
  ```
- Cloudflare Pages: `npx wrangler pages secret put KAKAO_CLIENT_ID --project-name peulpeul` 처럼 넣고 다시 배포 (+ `npm run db:migrate:remote`)

## 관리자
- 1:1 문의·"안내가 달라요" 답변, 공지 쓰기·고치기·지우기. 서버(`backend/api/admin.js`)가 요청마다 관리자인지 확인해요.
- 관리자를 새로 추가할 때는 계정 번호(카카오 회원번호 또는 구글 sub)를 DB에 직접 넣어요. 로그인만 해서는 계정이 생기지 않아요.
  `INSERT INTO users (id, provider, provider_id, nickname, is_admin, created_at, last_login_at) VALUES ('아무 고유 id', 'google', '계정 번호', '관리자', 1, datetime('now'), datetime('now'))`
