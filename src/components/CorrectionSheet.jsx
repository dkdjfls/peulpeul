import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CloseIcon } from './Icons.jsx';
import { sendInquiry } from '../api/support.js';

// 장소 안내 화면의 "정보 수정 요청" — 실제와 다른 정보를 바로 알려줘요 (DB inquiries 테이블, kind=correction)
const PARTS = ['이용 순서', '준비물 · 서류', '팁', '평면도', '기타'];
const INK = '#1B1E23';
const LINE = '#D5D2C9';

export default function CorrectionSheet({ place, placeName, steps = [], onClose }) {
  const [part, setPart] = useState(PARTS[0]);
  const [target, setTarget] = useState('');
  const [body, setBody] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (body.trim().length < 5) return setErr('어떻게 다른지 5글자 이상 적어 주세요.');
    setBusy(true);
    setErr('');
    try {
      await sendInquiry({ kind: 'correction', category: part, place, target: part === '이용 순서' ? target : '', body, email });
      setDone(true);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="정보 수정 요청" onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(27,30,35,0.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 560, maxHeight: '92%', overflowY: 'auto', padding: '18px 20px 24px', borderRadius: '22px 22px 0 0', background: '#FFFFFF', color: INK }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>정보 수정 요청</h2>
          <button type="button" aria-label="닫기" onClick={onClose} style={{ width: 44, height: 44, marginRight: -10, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CloseIcon /></button>
        </div>

        {done ? (
          <div style={{ padding: '12px 0 4px' }}>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7 }}>알려주셔서 고마워요! <strong>{placeName}</strong> 정보를 확인한 뒤 반영할게요.</p>
            {<p style={{ margin: '8px 0 0', fontSize: 13, color: '#5C616A' }}>진행 상황은 <Link to="/app/my/inquiry" style={{ fontWeight: 700 }}>마이 › 1:1 문의</Link>에서 볼 수 있어요.</p>}
            <button type="button" onClick={onClose} style={{ ...primary, marginTop: 18 }}>확인</button>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 6 }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#5C616A' }}>{placeName} 안내가 실제와 다르다면 알려 주세요. 확인 후 빠르게 고칠게요.</p>

            <div>
              <div style={label}>어느 부분인가요?</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {PARTS.map((p) => (
                  <button key={p} type="button" onClick={() => setPart(p)} aria-pressed={part === p}
                    style={{ height: 38, padding: '0 14px', borderRadius: 19, fontSize: 14, fontWeight: 700, border: `1px solid ${part === p ? INK : LINE}`, background: part === p ? INK : '#FFFFFF', color: part === p ? '#FFFFFF' : INK }}>{p}</button>
                ))}
              </div>
            </div>

            {part === '이용 순서' && steps.length > 0 && (
              <label style={{ display: 'block' }}>
                <div style={label}>몇 번째 단계인가요? (선택)</div>
                <select value={target} onChange={(e) => setTarget(e.target.value)} style={{ ...field, height: 46 }}>
                  <option value="">전체 순서 / 잘 모르겠어요</option>
                  {steps.map((s, i) => <option key={i} value={`${i + 1}. ${s}`}>{i + 1}. {s}</option>)}
                </select>
              </label>
            )}

            <label style={{ display: 'block' }}>
              <div style={label}>실제로는 어떻게 다른가요?</div>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={5}
                placeholder="예) ○○병원 응급실은 키오스크 대신 창구에서 접수했어요 (2026년 11월)" style={{ ...field, height: 120, padding: 14, resize: 'none', lineHeight: 1.6 }} />
            </label>

            <label style={{ display: 'block' }}>
              <div style={label}>답변 받을 이메일 (선택)</div>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} placeholder="you@example.com" style={{ ...field, height: 46 }} />
            </label>

            {err && <div role="alert" style={{ fontSize: 14, fontWeight: 700, color: '#B23A2E' }}>{err}</div>}
            <button type="submit" disabled={busy} style={{ ...primary, opacity: busy ? 0.6 : 1 }}>{busy ? '보내는 중…' : '수정 요청 보내기'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

const label = { marginBottom: 8, fontSize: 14, fontWeight: 800 };
const field = { width: '100%', padding: '0 14px', borderRadius: 12, border: `1px solid ${LINE}`, background: '#FFFFFF', fontSize: 15, color: INK, outline: 'none', fontFamily: 'inherit' };
const primary = { width: '100%', minHeight: 52, border: 'none', borderRadius: 14, background: '#1F4FD1', color: '#FFFFFF', fontSize: 16, fontWeight: 800 };
