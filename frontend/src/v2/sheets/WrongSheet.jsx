// "안내가 달라요": 관리자 화면의 문의로 보내요 (시안 03-08)
import { useState } from 'react';
import { Sheet } from '../ui.jsx';
import { api } from '../../api/client.js';

const PARTS = ['순서', '준비물', '팁', '지도', '기타'];
export default function WrongSheet({ place, target = '', part = '순서', onClose, onSent }) {
  const [p, setP] = useState(part);
  const [body, setBody] = useState('');
  const [s, setS] = useState({});
  const send = async (e) => {
    e.preventDefault();
    if (body.trim().length < 5) return setS({ err: '무엇이 달랐는지 5글자 이상 적어 주세요.' });
    setS({ busy: true });
    try { await api('/inquiries', { body: { kind: 'correction', category: p, place, target, body: body.trim() } }); setS({ done: true }); onSent?.(); }
    catch { setS({ err: '보내지 못했어요. 적은 내용은 그대로 있어요. 잠시 후 다시 보내 주세요.' }); }
    return undefined;
  };
  if (s.done) return <Sheet title="알려 주셔서 고마워요" sub="확인하고 고칠게요. 답변은 기록 탭의 설정에서 문의를 누르면 볼 수 있어요." onClose={onClose}><button type="button" className="cta" onClick={onClose}>확인</button></Sheet>;
  return (
    <Sheet title="무엇이 달랐나요?" sub="확인하고 고칠게요." onClose={onClose}>
      <form onSubmit={send}>
        <div className="chips2">{PARTS.map((x) => <button key={x} type="button" aria-pressed={p === x} onClick={() => setP(x)}>{x}</button>)}</div>
        <textarea className="area" value={body} maxLength={2000} aria-label="달랐던 점" placeholder="예: ○○병원 응급실은 키오스크 대신 창구에서 접수했어요" onChange={(e) => setBody(e.target.value)} />
        {s.err && <p className="note" role="alert" style={{ margin: '10px 0 0' }}>{s.err}</p>}
        <button type="submit" className="cta" style={{ marginTop: 14 }} disabled={s.busy}>{s.busy ? '보내고 있어요' : '보내기'}</button>
      </form>
    </Sheet>
  );
}
