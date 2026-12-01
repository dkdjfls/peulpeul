import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  NICK_RULE, checkNickname, closeLogin, closeNickname, getAuth, loadAuth, openNickname, saveNickname, startLogin,
  useAuth, useLoginSheet, useNicknameSheet,
} from '../api/auth.js';
import { syncProgress } from '../progress.js';
import { CloseIcon } from './Icons.jsx';

// 앱 어디서든 뜨는 로그인 창 · 닉네임 정하기 창 (App.jsx 의 AppShell 에 한 번 넣어요)
const INK = '#2B2118';

export default function AuthSheets() {
  const loc = useLocation();
  const nav = useNavigate();
  const login = useLoginSheet();
  const nickOpen = useNicknameSheet();
  const [error, setError] = useState('');

  // 처음 열 때 로그인 상태 확인 + 카카오/구글에서 돌아왔을 때 처리
  useEffect(() => {
    const sp = new URLSearchParams(loc.search);
    const welcome = sp.has('welcome');
    const err = sp.get('login_error');
    if (welcome || err) {
      sp.delete('welcome');
      sp.delete('login_error');
      nav({ pathname: loc.pathname, search: sp.toString() ? `?${sp}` : '' }, { replace: true });
    }
    if (err) setError(err);
    loadAuth().then((s) => {
      if (s.user) syncProgress().catch(() => {});
      if (s.user && !s.user.nickname) openNickname();
    });
  }, []);

  return (
    <>
      {login && <LoginSheet reason={login.reason} onClose={closeLogin} />}
      {nickOpen && <NicknameSheet onClose={closeNickname} />}
      {error && (
        <Sheet onClose={() => setError('')} title="로그인하지 못했어요">
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#4A3B2F' }}>{error}</p>
          <button type="button" onClick={() => setError('')} style={{ ...primary, marginTop: 18 }}>확인</button>
        </Sheet>
      )}
    </>
  );
}

function Sheet({ title, onClose, children, closable = true }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onClick={closable ? onClose : undefined}
      style={{ position: 'absolute', inset: 0, zIndex: 60, background: 'rgba(30,22,16,0.55)', display: 'flex', alignItems: 'flex-end' }}>
      <div className="toast" onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', padding: '18px 20px 28px', borderRadius: '24px 24px 0 0', background: '#F7EFE0', color: INK }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{title}</h2>
          {closable && <button type="button" aria-label="닫기" onClick={onClose} style={{ width: 44, height: 44, marginRight: -10, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CloseIcon /></button>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function LoginButtons({ returnTo }) {
  const { providers } = useAuth();
  const none = !providers.kakao && !providers.google && !providers.dev;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button type="button" disabled={!providers.kakao} onClick={() => startLogin('kakao', returnTo)}
        style={{ ...brandBtn, background: '#FEE500', color: 'rgba(0,0,0,0.85)', opacity: providers.kakao ? 1 : 0.45 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path fill="#000" d="M12 3C6.48 3 2 6.54 2 10.9c0 2.82 1.87 5.29 4.68 6.69l-.95 3.5c-.08.3.26.54.52.37l4.13-2.74c.53.06 1.07.1 1.62.1 5.52 0 10-3.54 10-7.92S17.52 3 12 3z" /></svg>
        카카오로 시작하기
      </button>
      <button type="button" disabled={!providers.google} onClick={() => startLogin('google', returnTo)}
        style={{ ...brandBtn, background: '#FFFFFF', color: '#1F1F1F', border: '1px solid #747775', opacity: providers.google ? 1 : 0.45 }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        Google로 시작하기
      </button>
      {providers.dev && (
        <button type="button" onClick={() => startLogin('dev', returnTo)}
          style={{ ...brandBtn, background: 'transparent', color: '#6B5A48', border: '1px dashed #C9B48E', fontSize: 14 }}>
          🧪 개발용 테스트 로그인 (로컬 전용)
        </button>
      )}
      {none && <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: '#8E7357' }}>아직 카카오·구글 로그인 키가 설정되지 않았어요. (관리자: .env 의 KAKAO_CLIENT_ID, GOOGLE_CLIENT_ID 확인)</p>}
    </div>
  );
}

function LoginSheet({ reason, onClose }) {
  return (
    <Sheet title="로그인이 필요해요" onClose={onClose}>
      <p style={{ margin: '0 0 16px', fontSize: 15, lineHeight: 1.6, color: '#4A3B2F' }}>
        {reason ? `${reason} 로그인해 주세요.` : '로그인하면 기록과 오답을 계속 보관하고, 다른 기기에서도 이어 볼 수 있어요.'}
      </p>
      <LoginButtons />
      <ul style={{ margin: '16px 0 0', paddingLeft: 18, fontSize: 12, lineHeight: 1.7, color: '#8E7357' }}>
        <li>이메일·전화번호는 받지 않아요. 닉네임만 정하면 돼요.</li>
        <li>지금까지 이 기기에서 쌓은 기록·오답·도감·배지는 계정으로 옮겨져요.</li>
      </ul>
    </Sheet>
  );
}

function NicknameSheet({ onClose }) {
  const { user } = useAuth();
  const first = !user?.nickname;
  const [nick, setNick] = useState(user?.nickname || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState(null); // { ok, reason } 다른 사람이 쓰는 닉네임인지
  const trimmed = nick.trim();
  const same = trimmed === (user?.nickname || '');
  const ok = NICK_RULE.test(trimmed) && !same && check?.ok !== false;

  // 입력을 멈추면 중복 확인
  useEffect(() => {
    setCheck(null);
    if (!NICK_RULE.test(trimmed) || same) return;
    const t = setTimeout(() => {
      checkNickname(trimmed).then((r) => setCheck({ ...r, nick: trimmed })).catch(() => {});
    }, 350);
    return () => clearTimeout(t);
  }, [trimmed]);

  const submit = async (e) => {
    e.preventDefault();
    if (!NICK_RULE.test(trimmed)) return setErr('한글·영문·숫자·_ 2~12자로 적어 주세요.');
    if (same) return onClose();
    if (check?.ok === false) return setErr(check.reason);
    setBusy(true);
    setErr('');
    try {
      await saveNickname(nick.trim());
      onClose();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  if (!getAuth().user) return null;
  return (
    <Sheet title={first ? '반가워요! 닉네임을 정해 주세요' : '닉네임 바꾸기'} onClose={onClose} closable={!first}>
      <form onSubmit={submit}>
        <p style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.6, color: '#4A3B2F' }}>커뮤니티 글과 댓글에 이 이름으로 보여요. 나중에 마이에서 바꿀 수 있어요.</p>
        <input autoFocus value={nick} maxLength={12} onChange={(e) => { setNick(e.target.value); setErr(''); }} placeholder="예) 첫조문러" aria-label="닉네임"
          style={{ width: '100%', height: 52, padding: '0 16px', borderRadius: 14, border: `1.5px solid ${err || check?.ok === false ? '#B23A2E' : check?.ok ? '#1E7A4F' : '#E6D9C2'}`, background: '#FFFFFF', fontSize: 17, color: INK, outline: 'none' }} />
        <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', fontSize: 12, color: err ? '#B23A2E' : '#8E7357' }}>
          <span style={{ color: err || check?.ok === false ? '#B23A2E' : check?.ok ? '#1E7A4F' : undefined, fontWeight: check ? 700 : 400 }}>
            {err || (check && check.nick === trimmed ? (check.ok ? '✓ ' : '') + check.reason : '한글·영문·숫자·_ 2~12자 · 다른 사람과 같은 닉네임은 안 돼요')}
          </span><span>{trimmed.length}/12</span>
        </div>
        <button type="submit" disabled={busy} style={{ ...primary, marginTop: 16, opacity: ok && !busy ? 1 : 0.5 }}>{busy ? '저장 중…' : first ? '시작하기' : '저장'}</button>
      </form>
    </Sheet>
  );
}

const brandBtn = { width: '100%', height: 52, borderRadius: 12, border: 'none', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 };
const primary = { width: '100%', minHeight: 52, border: 'none', borderRadius: 14, background: INK, color: '#FFFFFF', fontSize: 16, fontWeight: 800 };
