// 관리자 로그인: 카카오 · 구글 계정 연동. 일반 사용자는 로그인하지 않아요 (PRD.md N14·N15).
// 이미 있는 계정이고 users.is_admin = 1 일 때만 로그인돼요. 아니면 계정도 세션도 만들지 않아요.
//
//   GET  /api/auth/providers            쓸 수 있는 로그인 { kakao, google }
//   GET  /api/auth/:provider/start?return=   로그인 페이지로 이동
//   GET  /api/auth/:provider/callback   로그인 후 돌아오는 곳 (세션 쿠키 발급)
//   GET  /api/auth/me                   { user: { id, nickname, provider, isAdmin } | null }  관리자가 아니면 null
//   POST /api/auth/logout
//
// 필요한 환경변수 (Cloudflare: wrangler secret / Express: .env)
//   KAKAO_CLIENT_ID      카카오 REST API 키
//   KAKAO_CLIENT_SECRET  (선택) 카카오 Client Secret을 켰다면
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
//   PUBLIC_URL           (선택) 배포 주소. 없으면 요청 주소를 써요

const COOKIE = 'pp_session';
const SESSION_DAYS = 60;
const ADMIN_PAGE = '/app/admin';
const enc = new TextEncoder();

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = async (s) => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));
const cookieOf = (req, name) => {
  for (const part of (req.headers.get('Cookie') || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
};
const originOf = (req, env) => (env.PUBLIC_URL || new URL(req.url).origin).replace(/\/$/, '');
const isHttps = (req, env) => originOf(req, env).startsWith('https://');
const sessionCookie = (req, env, token, maxAge) =>
  `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req, env) ? '; Secure' : ''}`;
const redirect = (to, headers = {}) => new Response(null, { status: 302, headers: { Location: to, ...headers } });
const safeReturn = (r) => (typeof r === 'string' && /^\/app(\/[\w\-/?=&%.#]*)?$/.test(r) ? r : ADMIN_PAGE);

export const PROVIDERS = {
  kakao: {
    name: '카카오',
    enabled: (env) => !!env.KAKAO_CLIENT_ID,
    authorize: (env, redirectUri, state) =>
      `https://kauth.kakao.com/oauth/authorize?${new URLSearchParams({ client_id: env.KAKAO_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code', state })}`,
    async profile(env, redirectUri, code) {
      const form = { grant_type: 'authorization_code', client_id: env.KAKAO_CLIENT_ID, redirect_uri: redirectUri, code };
      if (env.KAKAO_CLIENT_SECRET) form.client_secret = env.KAKAO_CLIENT_SECRET;
      const tok = await fetch('https://kauth.kakao.com/oauth/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body: new URLSearchParams(form),
      }).then((r) => r.json());
      if (!tok.access_token) throw new Error('카카오 토큰 발급 실패');
      const me = await fetch('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: `Bearer ${tok.access_token}` } }).then((r) => r.json());
      if (!me.id) throw new Error('카카오 사용자 정보 실패');
      return String(me.id);
    },
  },
  google: {
    name: '구글',
    enabled: (env) => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    authorize: (env, redirectUri, state) =>
      `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code', scope: 'openid', state, prompt: 'select_account' })}`,
    async profile(env, redirectUri, code) {
      const tok = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, code }),
      }).then((r) => r.json());
      if (!tok.id_token) throw new Error('구글 토큰 발급 실패');
      // 구글 토큰 서버에서 HTTPS로 직접 받은 id_token이라 sub(계정 고유번호)만 읽어요
      const payload = JSON.parse(atob(tok.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (!payload.sub || payload.aud !== env.GOOGLE_CLIENT_ID) throw new Error('구글 사용자 정보 실패');
      return String(payload.sub);
    },
  },
};

// 요청한 사람: 로그인했으면 계정, 아니면 익명 ID
export async function identify(req, db) {
  const token = cookieOf(req, COOKIE);
  if (token) {
    const row = await db.prepare(
      `SELECT u.id, u.nickname, u.provider, u.is_admin FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?`).bind(await sha256(token), new Date().toISOString()).first();
    if (row) return { id: `u:${row.id}`, account: row };
  }
  const anon = req.headers.get('X-User-Id') || '';
  return { id: /^[A-Za-z0-9-]{8,64}$/.test(anon) ? anon : null, account: null };
}

// 관리자 계정만 세션을 만들어요. 관리자가 아니면 null
async function login(req, db, env, provider, providerId, returnTo) {
  const now = new Date().toISOString();
  const user = await db.prepare('SELECT id FROM users WHERE provider = ? AND provider_id = ? AND is_admin = 1').bind(provider, providerId).first();
  if (!user) return null;
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await db.batch([
    db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now, user.id),
    db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256(token), user.id, now, expires),
  ]);
  return redirect(returnTo, { 'Set-Cookie': sessionCookie(req, env, token, SESSION_DAYS * 86400) });
}

export async function handleAuth(req, db, env, parts, json) {
  const [, action, step] = parts; // auth / :action / :step
  const url = new URL(req.url);

  if (action === 'providers') {
    return json(Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, p.enabled(env)])));
  }

  if (action === 'me') {
    const who = await identify(req, db);
    const a = who.account;
    return json({ user: a?.is_admin ? { id: a.id, nickname: a.nickname, provider: a.provider, isAdmin: true } : null });
  }

  if (action === 'logout' && req.method === 'POST') {
    const token = cookieOf(req, COOKIE);
    if (token) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json', 'Set-Cookie': sessionCookie(req, env, '', 0) } });
  }

  const P = PROVIDERS[action];
  if (!P || !P.enabled(env)) return json({ error: '지금은 쓸 수 없는 로그인 방법이에요.' }, 404);
  const redirectUri = `${originOf(req, env)}/api/auth/${action}/callback`;

  if (step === 'start') {
    const returnTo = safeReturn(url.searchParams.get('return'));
    const state = randomToken();
    await db.batch([
      db.prepare('DELETE FROM oauth_states WHERE created_at < ?').bind(new Date(Date.now() - 15 * 60e3).toISOString()),
      db.prepare('INSERT INTO oauth_states (state, provider, return_to, created_at) VALUES (?, ?, ?, ?)').bind(state, action, returnTo, new Date().toISOString()),
    ]);
    return redirect(P.authorize(env, redirectUri, state));
  }

  if (step === 'callback') {
    const state = url.searchParams.get('state') || '';
    const code = url.searchParams.get('code');
    const row = await db.prepare('SELECT provider, return_to, created_at FROM oauth_states WHERE state = ?').bind(state).first();
    if (row) await db.prepare('DELETE FROM oauth_states WHERE state = ?').bind(state).run();
    const fail = (why) => redirect(`${ADMIN_PAGE}?login_error=${encodeURIComponent(why)}`);
    if (!row || row.provider !== action || Date.now() - new Date(row.created_at) > 15 * 60e3) return fail('로그인 시간이 지났어요. 다시 시도해 주세요.');
    if (!code) return fail(`${P.name} 로그인을 취소했어요.`);
    try {
      const providerId = await P.profile(env, redirectUri, code);
      return (await login(req, db, env, action, providerId, row.return_to)) || fail('관리자 계정이 아니에요.');
    } catch (e) {
      console.error(e);
      return fail(`${P.name} 로그인에 실패했어요. 잠시 후 다시 시도해 주세요.`);
    }
  }

  return json({ error: '없는 API예요.' }, 404);
}
