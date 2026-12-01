import { useState } from 'react';
import { Link } from 'react-router-dom';
import SubHeader from '../components/SubHeader.jsx';
import { ChevronRight } from '../components/Icons.jsx';
import { FONT_SIZES, isReducedMotion, resetSettings, updateSettings, useSettings } from '../settings.js';
import { buzz, canSpeak, canVibrate, sfx, speak } from '../sound.js';
import { authAvailable, logout, openLogin, useAuth } from '../api/auth.js';

// 마이 › 설정
//  글자 크기 / 화면 · 소리(조이스틱 · 동작 줄이기 · 효과음 · 진동) / 음성 / 고객 지원(공지 · FAQ · 1:1 문의) / 로그인 정보 · 로그아웃
const INK = '#2B2118';
const LINE = '#E6D9C2';
const PROVIDER = { kakao: '카카오', google: 'Google', dev: '개발용 테스트' };

export default function MySettings() {
  const s = useSettings();
  const set = (patch) => updateSettings(patch);
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const doLogout = async () => {
    setBusy(true);
    setErr('');
    try { await logout(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="screen">
      <SubHeader title="설정" />

      <div className="scroll" style={{ flex: 1, padding: '4px 20px 32px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card title="글자 크기">
          <Segment value={s.fontSize} onChange={(v) => set({ fontSize: v })} options={FONT_SIZES.map((f) => ({ id: f.id, name: f.name }))} />
          <p style={{ margin: '12px 0 0', padding: '12px 14px', borderRadius: 12, background: '#FBF7F0', fontSize: 15, lineHeight: 1.6 }}>
            3층 접수처에서 번호표를 뽑고 기다려요.
          </p>
        </Card>

        {/* 효과음 · 진동 · 동작 줄이기 · 조이스틱 위치 */}
        <section style={box}>
          <Row label="효과음" desc="정답, 오답, 돌발 상황 소리">
            <Toggle on={s.sfx} label="효과음" onChange={(v) => { set({ sfx: v }); if (v) sfx('ok', { force: true }); }} />
          </Row>
          <Row label="진동" desc={canVibrate ? '순서를 틀리면 살짝 진동' : '이 기기에서는 진동을 쓸 수 없어요'}>
            <Toggle on={canVibrate && s.vibrate} disabled={!canVibrate} label="진동" onChange={(v) => { set({ vibrate: v }); if (v) buzz('ok', { force: true }); }} />
          </Row>
          <Row label="동작 줄이기" desc="흔들림과 튀는 효과를 끄고 페이드만">
            <Toggle on={isReducedMotion()} label="동작 줄이기" onChange={(v) => set({ motion: v ? 'reduce' : 'full' })} />
          </Row>
          <Row label="조이스틱 위치" last>
            <HandSwitch value={s.joystick} onChange={(v) => set({ joystick: v })} />
          </Row>
        </section>

        <Card title="음성" desc="상황극에서 사람들의 대사를 소리 내어 읽어줘요." right={<Toggle on={s.voice} onChange={(v) => set({ voice: v })} label="음성 읽어주기" />}>
          {!canSpeak && <p style={{ margin: '0 0 10px', fontSize: 13, color: '#B23A2E' }}>이 브라우저는 음성 읽기를 지원하지 않아요.</p>}
          <div style={{ opacity: s.voice ? 1 : 0.45, pointerEvents: s.voice ? 'auto' : 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Slider label="속도" value={s.rate} min={0.5} max={2} step={0.1} show={(v) => `${v.toFixed(1)}배`} onChange={(v) => set({ rate: v })} />
            <Slider label="높낮이" value={s.pitch} min={0.5} max={2} step={0.1} show={(v) => (v < 0.95 ? '낮게' : v > 1.05 ? '높게' : '보통')} onChange={(v) => set({ pitch: v })} />
            <Slider label="음량" value={s.volume} min={0} max={1} step={0.05} show={(v) => `${Math.round(v * 100)}%`} onChange={(v) => set({ volume: v })} />
            <button type="button" onClick={() => speak('3층 접수처에서 번호표를 뽑고 기다려 주세요.', { force: true })}
              style={{ height: 44, borderRadius: 12, border: `1px solid ${INK}`, background: '#FFFFFF', color: INK, fontSize: 14, fontWeight: 800 }}>▶ 들어보기</button>
          </div>
        </Card>

        {/* 관리자 계정에만 보여요 */}
        {user?.isAdmin && (
          <section style={box}>
            <Link to="/app/my/admin" style={{ ...rowLink, fontWeight: 800 }}>
              <span>🛠 관리자 <span style={{ ...rowValue, marginLeft: 6 }}>문의 답변 · 공지 · 신고 글</span></span><ChevronRight />
            </Link>
          </section>
        )}

        {/* 자주 묻는 질문 · 1:1 문의하기 · 공지사항 */}
        <section style={box}>
          {[['/app/my/faq', '자주 묻는 질문'], ['/app/my/inquiry', '1:1 문의하기'], ['/app/my/notice', '공지사항']].map(([to, name], k) => (
            <Link key={to} to={to} style={{ ...rowLink, borderTop: k ? `1px solid ${LINE}` : 'none' }}>
              {name}<ChevronRight />
            </Link>
          ))}
        </section>

        {/* 계정 */}
        {authAvailable && (
          <section style={box}>
            {user ? (
              <>
                <div style={rowInfo}><span>로그인 정보</span><span style={rowValue}>{PROVIDER[user.provider] || user.provider} 계정</span></div>
                <button type="button" onClick={doLogout} disabled={busy}
                  style={{ ...rowInfo, width: '100%', borderTop: `1px solid ${LINE}`, borderLeft: 'none', borderRight: 'none', borderBottom: 'none', background: 'none', color: '#B23A2E', textAlign: 'left' }}>
                  {busy ? '로그아웃 중…' : '로그아웃'}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => openLogin('')} style={{ ...rowLink, width: '100%', border: 'none', background: 'none', textAlign: 'left' }}>
                <span>로그인 정보 <span style={{ ...rowValue, marginLeft: 6 }}>게스트로 이용 중</span></span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 14, color: '#2F6BFF' }}>로그인하기<ChevronRight color="#2F6BFF" /></span>
              </button>
            )}
          </section>
        )}

        <button type="button" onClick={resetSettings} style={{ alignSelf: 'center', minHeight: 40, padding: '0 16px', border: 'none', background: 'none', fontSize: 13, fontWeight: 700, color: '#8E7357', textDecoration: 'underline' }}>
          설정 기본값으로 되돌리기
        </button>
        {err && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#B23A2E', textAlign: 'center' }}>{err}</p>}
      </div>
    </div>
  );
}

const box = { borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}`, overflow: 'hidden' };
const rowLink = { minHeight: 54, padding: '0 12px 0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: INK, fontSize: 15, fontWeight: 600 };
const rowInfo = { minHeight: 54, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 15, fontWeight: 600 };
const rowValue = { fontSize: 14, fontWeight: 500, color: '#8E7357' };

// 왼손 / 오른손 슬라이스 버튼
function HandSwitch({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="조이스틱 위치" style={{ display: 'flex', padding: 4, borderRadius: 14, background: '#F3ECE0', flexShrink: 0 }}>
      {[['left', '왼손'], ['right', '오른손']].map(([id, name]) => {
        const on = value === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} onClick={() => onChange(id)}
            style={{ minWidth: 64, height: 36, padding: '0 12px', borderRadius: 10, border: 'none', background: on ? '#FFFFFF' : 'transparent', color: on ? INK : '#8E7357', fontSize: 14, fontWeight: on ? 800 : 600, boxShadow: on ? '0 1px 4px rgba(43,33,24,0.15)' : 'none', transition: 'background .2s ease-out' }}>{name}</button>
        );
      })}
    </div>
  );
}

function Card({ title, desc, right, children }) {
  return (
    <section style={{ ...box, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{title}</h2>
          {desc && <p style={{ margin: '3px 0 0', fontSize: 12, lineHeight: 1.5, color: '#8E7357' }}>{desc}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

// 한 박스 안의 한 줄: 왼쪽 이름·설명, 오른쪽 조작
function Row({ label, desc, last, children }) {
  return (
    <div style={{ minHeight: 58, padding: '10px 16px', borderBottom: last ? 'none' : `1px solid ${LINE}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>{label}</div>
        {desc && <div style={{ marginTop: 2, fontSize: 12, lineHeight: 1.4, color: '#8E7357' }}>{desc}</div>}
      </div>
      {children}
    </div>
  );
}

function Segment({ value, options, onChange, small }) {
  return (
    <div role="radiogroup" style={{ display: 'flex', padding: small ? 3 : 4, borderRadius: small ? 12 : 14, background: '#F3ECE0', gap: small ? 2 : 4, flexShrink: 0 }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)}
            style={{ flex: small ? 'none' : 1, minWidth: small ? 60 : 0, minHeight: small ? 34 : 40, padding: small ? '0 10px' : 0, borderRadius: small ? 9 : 10, border: 'none', background: on ? INK : 'transparent', color: on ? '#FFFFFF' : '#6B5A48', fontSize: 13, fontWeight: on ? 800 : 600, transition: 'background .2s ease-out' }}>{o.name}</button>
        );
      })}
    </div>
  );
}

function Toggle({ on, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      style={{ position: 'relative', width: 52, height: 30, flexShrink: 0, borderRadius: 15, border: 'none', background: on ? INK : '#D9CBB4', opacity: disabled ? 0.4 : 1, transition: 'background .2s ease-out' }}>
      <span style={{ position: 'absolute', top: 4, left: on ? 26 : 4, width: 22, height: 22, borderRadius: 11, background: '#FFFFFF', transition: 'left .2s ease-out' }} />
    </button>
  );
}

function Slider({ label, value, min, max, step, show, onChange }) {
  return (
    <label style={{ display: 'block' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700 }}>
        <span>{label}</span><span style={{ color: '#8E7357' }}>{show(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: '100%', marginTop: 6, accentColor: INK }} />
    </label>
  );
}
