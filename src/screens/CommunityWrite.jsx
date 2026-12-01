import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CloseIcon } from '../components/Icons.jsx';
import { C_PLACES, CATEGORIES } from '../data/community.js';
import { createPost } from '../api/community.js';
import { openLogin, openNickname, requireLogin } from '../api/auth.js';

// 커뮤니티 글쓰기
const INK = '#2B2118';
const LINE = '#E6D9C2';
const PLACES = C_PLACES.filter((p) => p.id !== 'all');

export default function CommunityWrite() {
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const [place, setPlace] = useState(PLACES.some((p) => p.id === sp.get('place')) ? sp.get('place') : 'funeral');
  const [category, setCategory] = useState('oops');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pollOn, setPollOn] = useState(true);
  const [opts, setOpts] = useState(['', '', '']);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const filled = opts.map((o) => o.trim()).filter(Boolean);
  const ok = title.trim().length >= 2 && body.trim().length >= 2 && (!pollOn || filled.length >= 2);
  const close = () => (loc.key !== 'default' ? nav(-1) : nav('/app/community'));

  const submit = async () => {
    if (!ok || busy) {
      if (!ok) setErr(title.trim().length < 2 ? '제목을 2글자 이상 적어 주세요.' : body.trim().length < 2 ? '내용을 적어 주세요.' : '투표 선택지를 2개 이상 적어 주세요.');
      return;
    }
    if (!requireLogin('글을 올리려면')) return;
    setBusy(true);
    setErr('');
    try {
      const { id } = await createPost({ place, category, title: title.trim(), body: body.trim(), poll: pollOn ? filled : null });
      nav(`/app/community/${id}`, { replace: true });
    } catch (e) {
      if (e.needLogin) openLogin('글을 올리려면');
      if (e.needNickname) openNickname();
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <div style={{ height: 60, flexShrink: 0, padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button type="button" aria-label="닫기" onClick={close} style={{ width: 44, height: 44, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CloseIcon /></button>
        <span style={{ fontSize: 17, fontWeight: 800 }}>글쓰기</span>
        <button type="button" onClick={submit} disabled={busy}
          style={{ height: 40, padding: '0 16px', borderRadius: 20, border: 'none', background: INK, color: '#FFFFFF', fontSize: 15, fontWeight: 800, opacity: ok ? 1 : 0.45 }}>
          {busy ? '등록 중' : '등록'}
        </button>
      </div>

      <div className="scroll" style={{ flex: 1, padding: '6px 20px 28px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <section>
          <Label>1 · 어떤 장소 이야기인가요?</Label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {PLACES.map((p) => {
              const on = p.id === place;
              return (
                <button key={p.id} type="button" onClick={() => setPlace(p.id)}
                  style={{ height: 40, padding: '0 16px', borderRadius: 20, fontSize: 14, fontWeight: 700, border: `1px solid ${on ? INK : LINE}`, background: on ? INK : '#FFFFFF', color: on ? '#FFFFFF' : INK }}>
                  {p.name}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <Label>2 · 어떤 글인가요?</Label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {CATEGORIES.map((c) => {
              const on = c.id === category;
              return (
                <button key={c.id} type="button" onClick={() => { setCategory(c.id); setPollOn(c.id === 'oops'); }}
                  style={{ padding: '12px 14px', borderRadius: 14, textAlign: 'left', border: `${on ? 2 : 1}px solid ${on ? INK : LINE}`, background: '#FFFFFF', color: INK }}>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>{c.name}</div>
                  <div style={{ marginTop: 2, fontSize: 12, color: '#8E7357' }}>{c.desc}</div>
                </button>
              );
            })}
          </div>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Label style={{ margin: 0 }}>3 · 제목과 내용</Label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="제목을 입력하세요" style={field} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={6}
            placeholder="어떤 상황이었는지, 어떻게 했는지 편하게 적어주세요" style={{ ...field, height: 150, padding: 16, resize: 'none', lineHeight: 1.6 }} />
        </section>

        <section style={{ padding: '14px 16px', borderRadius: 14, background: '#FFFFFF', border: `1px solid ${LINE}` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>"어떻게 해야 했을까?" 투표 붙이기</div>
              <div style={{ marginTop: 2, fontSize: 12, color: '#8E7357' }}>다른 사람들이 답을 골라줘요</div>
            </div>
            <button type="button" role="switch" aria-checked={pollOn} aria-label="투표 붙이기" onClick={() => setPollOn(!pollOn)}
              style={{ position: 'relative', width: 52, height: 30, flexShrink: 0, borderRadius: 15, border: 'none', background: pollOn ? INK : '#D9CBB4', transition: 'background .2s ease-out' }}>
              <span style={{ position: 'absolute', top: 4, left: pollOn ? 26 : 4, width: 22, height: 22, borderRadius: 11, background: '#FFFFFF', transition: 'left .2s ease-out' }} />
            </button>
          </div>
          {pollOn && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {opts.map((o, i) => (
                <input key={i} value={o} maxLength={60} onChange={(e) => setOpts(opts.map((x, k) => (k === i ? e.target.value : x)))}
                  placeholder={i < 2 ? `선택지 ${i + 1}` : `선택지 ${i + 1} (선택)`} style={{ ...field, height: 44, background: '#FBF7F0' }} />
              ))}
            </div>
          )}
        </section>

        <div style={{ padding: '14px 16px', borderRadius: 14, background: '#FBEAE7', fontSize: 13, lineHeight: 1.6, color: '#7A2318' }}>
          <strong>개인정보 주의</strong> · 고인 이름, 사건번호, 병원 진료 내용처럼 나나 다른 사람을 알아볼 수 있는 정보는 적지 마세요.
        </div>

        {err && <div role="alert" style={{ fontSize: 14, fontWeight: 700, color: '#B23A2E' }}>{err}</div>}
      </div>
    </div>
  );
}

const Label = ({ children, style }) => <div style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 800, ...style }}>{children}</div>;
const field = { width: '100%', height: 50, padding: '0 16px', borderRadius: 14, border: `1px solid ${LINE}`, background: '#FFFFFF', fontSize: 15, color: INK, outline: 'none' };
