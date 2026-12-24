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
  scripts/         make-seed.mjs (frontend/src/data → db/seed.sql)
functions/         Cloudflare Pages Functions 입구 (Pages가 루트의 functions/를 찾기 때문에 여기 있어요)
wrangler.jsonc     Cloudflare 설정
```
모든 npm 명령은 프로젝트 루트에서 실행해요.

## 화면 (라우트)
장소 id: `funeral` `airport` `er` `court` `vote` `license`

앱만 있어요 (390×844 휴대폰 화면, PC에서는 폰 프레임). `/`와 그 밖의 주소는 `/app`으로 이동해요.

| 주소 | 화면 |
|---|---|
| `/app` | 앱 홈 (메인 · 장소 목록 · 이용 방법) |
| `/app/guide/:place` | 장소 안내 (이용 순서 · 준비물 체크리스트 · 정보 수정 요청) |
| `/app/places` | 장소 선택 (즐겨찾기) |
| `/app/learn/:place` | 절차 배우기 (평면도 위 단계별) |
| `/app/play/:place` | 상황극 테스트 (난이도 · 돌발 상황 · 침착함 게이지) |
| `/app/community` · `/app/community/:id` · `/app/community/write` | 커뮤니티 목록 · 글 보기 · 글쓰기 |
| `/app/my` | 마이 (내 기록 · 오답 노트 · 내 글) |
| `/app/my/settings` · `/app/my/dex` · `/app/my/faq` · `/app/my/inquiry` | 설정 · 도감과 배지 · 자주 묻는 질문 · 1:1 문의 |

## 사이트(백엔드) 연결
- 연결 코드는 `frontend/src/api/records.js` 한 곳에 있습니다. 상황극을 끝내면 결과가 저장됩니다.
- `npm run build`는 `VITE_API_URL=/api`로 빌드해서 `POST/GET /api/records`로 서버에 보냅니다. `npm run dev`·`npm run build:local`은 루트 `.env`에 `VITE_API_URL`이 없으면 브라우저 localStorage에 저장됩니다.
- 개발 중 CORS 없이 붙이려면 `VITE_API_URL=/api`, `VITE_API_PROXY=http://localhost:8080`처럼 설정하세요.
- 기존 웹사이트에 붙일 때는 `dist/`를 해당 서버의 정적 폴더에 올리고, 모든 경로를 `index.html`로 돌려주도록(SPA fallback) 설정하세요.

## 구조
- `frontend/src/components/DeviceFrame.jsx` — 390×844 앱 화면을 기기 크기에 맞춰 확대/축소 (PC에선 폰 프레임)
- `frontend/src/data/` — 장소 목록, 상황극 데이터, 평면도(`plans.json`, 시안에서 추출)
- `frontend/src/screens/` — 화면별 컴포넌트

## Claude 아티팩트로 공개하기
```bash
npm run build:artifact   # dist-artifact/artifact.html (JS·CSS를 한 파일에 넣은 버전)
```
- 이 파일을 Claude 아티팩트로 올리면 claude.ai 링크로 열 수 있어요. 공개 범위는 아티팩트 페이지의 공유(Share) 메뉴에서 정해요.
- 아티팩트 안에서는 주소 대신 메모리로 화면을 바꿔서, 새로고침하면 첫 화면(메인)으로 돌아가요.
- 기록(오답 노트·내 기록)은 보는 사람 각자의 브라우저에 저장돼요.

## DB 저장 + 배포 (Cloudflare Pages + D1)

상황극 문제, 기록, 오답은 DB에 저장돼요. 로그인 없이 브라우저마다 익명 ID(`X-User-Id`)를 만들어 내 기록만 보여줘요.

| 테이블 | 내용 |
|---|---|
| `questions` | 장소별 상황극 문제 (`frontend/src/data/gamePlaces.js`, `tasks.js`를 JSON으로) |
| `records` | 상황극을 끝낼 때마다 쌓이는 점수 기록 |
| `wrong_answers` | 기록별 오답 (오답 노트) |
| `posts`, `comments` | 커뮤니티 글과 댓글 (예시 글: `frontend/src/data/community.js`) |
| `post_helpful`, `poll_votes`, `post_reports` | 도움돼요, 투표, 신고 |
| `surprises`, `badges` | 상황극 돌발 상황과 배지 내용 (`frontend/src/data/surprises.js`, `badges.js` → seed) |
| `user_surprises`, `user_clears`, `user_badges` | 내 돌발 상황 도감, 장소·난이도별 최고 점수, 받은 배지 |
| `user_resume` | 이어서 하기 (절차 배우기를 어디까지 봤는지, 사용자마다 가장 최근 하나) |
| `user_plans` | 방문 계획 (장소별 내 상황, 방문 날짜, 내가 갈 곳). 로그인한 사용자만, 내 위치 좌표는 저장 안 함 |
| `user_checks` | 준비물 체크 상태 (장소·상황마다). 로그인한 사용자만 |
| `inquiries` | 1:1 문의와 장소 안내의 정보 수정 요청 (`kind`: inquiry / correction). 답변은 `status`=answered, `answer`에 적으면 앱 "내 문의"에 보여요 |

API 코드는 `backend/api/handler.js` 하나예요. Cloudflare Pages Functions(`functions/api/[[path]].js`, D1)와 로컬 Express(`backend/server/index.js`, SQLite)가 같이 써요.
`GET /api/questions/:place`, `GET·POST /api/records`, `GET /api/wrong`, 커뮤니티 `GET·POST /api/posts`, `GET /api/posts/:id`, `POST /api/posts/:id/(helpful|vote|comments|report)`, `POST /api/comments/:id/adopt` (backend/api/community.js), 문의 `GET·POST /api/inquiries`, 돌발 상황·배지 `GET /api/surprises`, `GET /api/badges`, `GET /api/progress`, `POST /api/progress/(surprise|run|badges)`, `GET·POST /api/progress/resume` (backend/api/game.js)

### 처음 한 번 배포하기
```bash
npx wrangler login                      # 브라우저에서 Cloudflare 로그인
npx wrangler d1 create cheotgeoleum-db  # 나온 database_id를 wrangler.jsonc에 넣기
npm run db:migrate:remote               # 테이블 만들기
npm run db:seed:remote                  # 문제 넣기
git push                                # GitHub 연결된 Pages가 자동 빌드·배포 → https://peulpeul.pages.dev
```

### 그다음부터
- 화면을 고쳤을 때: `npm run deploy`
- 문제(`frontend/src/data/*.js`)를 고쳤을 때: `npm run db:seed:remote`
- DB 구조를 바꿀 때: `backend/db/migrations/`에 다음 번호 `.sql`을 추가하고 `npm run db:migrate:remote`

### 로컬에서 확인
- Cloudflare와 똑같이: `npm run db:migrate:local && npm run db:seed:local && npm run cf:dev` → http://localhost:8787
- Express로: `npm run build && npm start` → http://localhost:3000 (DB: `data/cheotgeoleum.db`)

## 로그인 (선택 · 카카오 / 구글)
- 기본은 로그인 없이 써요. **커뮤니티 글쓰기·댓글·신고**를 할 때, 또는 마이의 "로그인하고 기록 지키기"를 누를 때만 로그인 창이 떠요.
- 이메일·전화번호·비밀번호는 받지 않아요. 로그인 후 **닉네임만** 정해요 (한글·영문·숫자·_ 2~12자, 중복 불가).
- 로그인하면 그 기기에서 게스트로 쌓은 기록·오답·도감·배지·글이 계정으로 옮겨지고, 다른 기기에서도 이어 볼 수 있어요.
- 코드: 서버 `backend/api/auth.js`, 화면 `frontend/src/api/auth.js` · `frontend/src/components/AuthSheets.jsx`. DB: `users`, `sessions`(쿠키 값의 해시만 저장), `oauth_states`.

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
- 설정 › 🛠 관리자 (관리자 계정에만 보여요): 1:1 문의·정보 수정 요청 답변, 공지 쓰기·고치기·지우기, 신고 글 숨기기·복구·삭제
- 서버(`backend/api/admin.js`)가 요청마다 관리자인지 확인해요. 앱에서 관리자를 신청하는 기능은 없어요.
- 관리자 지정: 그 계정으로 한 번 로그인한 뒤
  `npx wrangler d1 execute cheotgeoleum-db --remote --command "UPDATE users SET is_admin = 1 WHERE nickname = '닉네임'"`
