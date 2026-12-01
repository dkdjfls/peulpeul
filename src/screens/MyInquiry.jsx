import { useEffect, useState } from 'react';
import SubHeader from '../components/SubHeader.jsx';
import { listInquiries, sendInquiry } from '../api/support.js';
import { GUIDES } from '../data/guides.js';
import { ago } from '../api/community.js';

// 마이 > 1:1 문의 — 문의 남기기 + 내 문의 내역(정보 수정 요청 포함)
const INK = '#2B2118';
const LINE = '#E6D9C2';
const KINDS = ['서비스 이용', '상황극 · 테스트', '정보 오류', '계정 · 기록', '기타'];

export default function MyInquiry() {
  const [tab, setTab] = useState('write');
  const [category, setCategory] = useState(KINDS[0]);
  const [body, setBody] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [list, setList] = useState(null);

  const load = () => listInquiries().then(setList).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (body.trim().length < 5) return setMsg({ ok: false, text: '문의 내용을 5글자 이상 적어 주세요.' });
    setBusy(true);
    setMsg(null);
    try {
      await sendInquiry({ kind: 'inquiry', category, body, email });
      setBody('');
      setMsg({ ok: true, text: '문의가 접수됐어요. 답변은 "내 문의"에서 볼 수 있어요.' });
      await load();
      setTab('list');
    } catch (e2) {
      setMsg({ ok: false, text: e2.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <SubHeader title="1:1 문의" fallback="/app/my/settings" />

      <div style={{ display: 'flex', borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        {[['write', '문의하기'], ['list', `내 문의${list ? ` ${list.length}` : ''}`]].map(([id, name]) => {
          const on = tab === id;
          return (
            <button key={id} type="button" onClick={() => setTab(id)}
              style={{ flex: 1, height: 46, border: 'none', background: 'none', fontSize: 15, fontWeight: on ? 800 : 500, color: on ? INK : '#8E7357', borderBottom: `2.5px solid ${on ? INK : 'transparent'}`, marginBottom: -1 }}>{name}</button>
          );
        })}
      </div>

      <div className="scroll" style={{ flex: 1, padding: '16px 20px 28px' }}>
        {msg && <div role="status" style={{ marginBottom: 14, padding: '12px 14px', borderRadius: 12, fontSize: 14, fontWeight: 700, background: msg.ok ? '#E4F3EB' : '#FBEAE7', color: msg.ok ? '#134D31' : '#7A2318' }}>{msg.text}</div>}

        {tab === 'write' && (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <div style={label}>어떤 문의인가요?</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {KINDS.map((k) => (
                  <button key={k} type="button" onClick={() => setCategory(k)} aria-pressed={category === k}
                    style={{ height: 38, padding: '0 14px', borderRadius: 19, fontSize: 14, fontWeight: 700, border: `1px solid ${category === k ? INK : LINE}`, background: category === k ? INK : '#FFFFFF', color: category === k ? '#FFFFFF' : INK }}>{k}</button>
                ))}
              </div>
            </div>
            <label style={{ display: 'block' }}>
              <div style={label}>문의 내용</div>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={7}
                placeholder="궁금한 점이나 불편했던 점을 자세히 적어 주세요." style={{ ...field, height: 170, padding: 14, resize: 'none', lineHeight: 1.6 }} />
              <div style={{ marginTop: 4, fontSize: 12, color: '#8E7357', textAlign: 'right' }}>{body.length} / 2000</div>
            </label>
            <label style={{ display: 'block' }}>
              <div style={label}>답변 받을 이메일 (선택)</div>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} placeholder="you@example.com" style={{ ...field, height: 48 }} />
              <div style={{ marginTop: 6, fontSize: 12, lineHeight: 1.5, color: '#8E7357' }}>적지 않으면 답변은 앱의 "내 문의"에서만 볼 수 있어요.</div>
            </label>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: '#FBEAE7', fontSize: 13, lineHeight: 1.6, color: '#7A2318' }}>
              <strong>개인정보 주의</strong> · 주민등록번호, 진료 내용, 사건번호 같은 민감한 정보는 적지 마세요.
            </div>
            <button type="submit" disabled={busy} style={{ minHeight: 52, border: 'none', borderRadius: 14, background: INK, color: '#FFFFFF', fontSize: 16, fontWeight: 800, opacity: busy ? 0.6 : 1 }}>{busy ? '보내는 중…' : '문의 보내기'}</button>
          </form>
        )}

        {tab === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {!list && <p style={{ margin: 0, fontSize: 14, color: '#6B5A48' }}>불러오는 중…</p>}
            {list && list.length === 0 && <div style={{ padding: 20, borderRadius: 18, background: '#FFFFFF', fontSize: 14, color: '#6B5A48' }}>아직 보낸 문의가 없어요.</div>}
            {list && list.map((it) => (
              <div key={it.id} style={{ padding: 16, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ padding: '3px 8px', borderRadius: 8, fontSize: 12, fontWeight: 700, background: it.kind === 'correction' ? '#FBEAE7' : '#E6EEF6', color: it.kind === 'correction' ? '#B23A2E' : '#2D5B8A' }}>
                    {it.kind === 'correction' ? `정보 수정 요청 · ${GUIDES[it.place]?.name || it.place}` : it.category}
                  </span>
                  {it.kind === 'correction' && <span style={{ fontSize: 12, color: '#8E7357' }}>{it.category}{it.target ? ` · ${it.target}` : ''}</span>}
                  <span style={{ marginLeft: 'auto', padding: '3px 8px', borderRadius: 8, fontSize: 12, fontWeight: 800, background: it.status === 'answered' ? INK : '#F3ECE0', color: it.status === 'answered' ? '#F2B84B' : '#6B5A48' }}>
                    {it.status === 'answered' ? '답변 완료' : '접수됨'}
                  </span>
                </div>
                <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{it.body}</div>
                <div style={{ marginTop: 6, fontSize: 12, color: '#8E7357' }}>{ago(it.createdAt)}</div>
                {it.answer && <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: '#E4F3EB', color: '#134D31', fontSize: 14, lineHeight: 1.6 }}><strong>답변</strong> {it.answer}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const label = { marginBottom: 8, fontSize: 15, fontWeight: 800 };
const field = { width: '100%', padding: '0 14px', borderRadius: 14, border: `1px solid ${LINE}`, background: '#FFFFFF', fontSize: 15, color: INK, outline: 'none' };
