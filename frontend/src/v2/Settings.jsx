// 설정 · 소식 · 자주 묻는 질문 · 문의 (시안 09-06~09)
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, IconButton, Sheet } from './ui.jsx';
import { api, hasApi, wasAdmin } from '../api/client.js';
import { FONT_SIZES, isReducedMotion, updateSettings, useSettings } from '../settings.js';
import { canVibrate, sfx, speak, stopSpeaking } from '../sound.js';
import { cleanData, clearAll, getData, replaceAll, useData } from '../store.js';
import { NOTICES } from '../data/notices.js';
import { OFFICIAL, UPDATED } from '../data/official.js';
import { PLACES, placeOf } from '../data/visitPlaces.js';
import { todayKst } from '../nearby.js';

export const MAIL = 'ahvmffkf@gmail.com';
const OLD = ['community', 'inquiries', 'nick', 'progress', 'records', 'resume'].map((k) => `cheotgeoleum.${k}`); // 예전 버전이 남긴 기록
export const day = (d) => { const [, m, n] = String(d).slice(0, 10).split('-').map(Number); return `${m}월 ${n}일`; };
export const Page = ({ title, back = '/app/settings', white, children, foot }) => {
  const nav = useNavigate();
  return <main className={`screen v ${white ? 'white' : ''}`}><div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="prev" label="뒤로" onClick={() => nav(back)} /></div><div className="scroll v-body"><h1 style={{ fontSize: 21, marginBottom: 14 }}>{title}</h1>{children}</div>{foot}</main>;
};

function saveFile() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'peulpeul', savedAt: new Date().toISOString(), ...getData() }, null, 1)], { type: 'application/json' }));
  a.download = `플플 기록 ${todayKst()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const count = (d) => [[d.visits.length, '방문'], [Object.values(d.practice).filter((p) => p.done || p.on).length, '연습 기록'], [d.retry.length, '다시 볼 것'], [Object.keys(d.cards).length, '돌발 카드']].filter(([n]) => n).map(([n, k]) => `${k} ${n}개`).join(', ');

const Toggle = ({ name, note, on, onChange }) => <button type="button" role="switch" aria-checked={on} className="tgl" onClick={() => onChange(!on)}><span style={{ flex: 1 }}>{name}{note && <small>{note}</small>}</span><i /></button>;

export function Settings() {
  const nav = useNavigate();
  const s = useSettings();
  const data = useData();
  const file = useRef(null);
  const [open, setOpen] = useState('');
  const [next, setNext] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => stopSpeaking, []);
  const load = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    setMsg('');
    let d = null;
    if (f.size <= 1024 * 1024) { try { d = cleanData(JSON.parse(await f.text())); } catch { /* 우리 파일이 아니에요 */ } }
    if (!d) { setMsg('플플에서 보관한 파일이 아니에요. 지금 기록은 그대로예요.'); return; }
    setNext(d); setOpen('load');
  };
  const wipe = (keep) => { if (keep) saveFile(); OLD.forEach((k) => { try { localStorage.removeItem(k); } catch { /* 저장이 막힌 브라우저 */ } }); clearAll(); nav('/app/start', { replace: true }); };
  const now = count(data);
  return (
    <Page title="설정" back="/app/records">
      <section className="keep"><b>앱을 지우면 기록도 사라져요</b><p>방문, 체크, 연습 기록은 이 휴대폰에만 있고 되돌릴 수 없어요.</p>
        <div><button type="button" className="cta" onClick={() => { saveFile(); setMsg('파일로 보관했어요. 다운로드 폴더를 확인해 주세요.'); }}>파일로 보관</button><button type="button" className="cta light" onClick={() => file.current.click()}>불러오기</button></div>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label="보관 파일 고르기" onChange={load} /></section>
      {msg && <p className="sub" role="status" style={{ marginTop: 10 }}>{msg}</p>}
      <h2 className="set-h">글자 크기</h2>
      <div className="seg" style={{ margin: '0 0 10px' }}>{FONT_SIZES.map((f) => <button key={f.id} type="button" aria-pressed={s.fontSize === f.id} onClick={() => updateSettings({ fontSize: f.id })}>{f.name}</button>)}</div>
      <p className="sub" style={{ fontSize: 15 }}>3층 접수처에서 번호표를 뽑고 기다려요.</p>
      <div style={{ marginTop: 16 }}>
        <Toggle name="상대의 말 읽어 주기" on={s.voice} onChange={(v) => { updateSettings({ voice: v }); if (v) speak('안녕하세요. 어느 분 빈소를 찾으세요?'); else stopSpeaking(); }} />
        <Toggle name="소리" on={s.sfx} onChange={(v) => { updateSettings({ sfx: v }); if (v) sfx('ok'); }} />
        <Toggle name="진동" note={canVibrate ? '' : '이 휴대폰에서는 쓸 수 없어요'} on={s.vibrate && canVibrate} onChange={(v) => { if (!canVibrate) return; updateSettings({ vibrate: v }); if (v) sfx('ok'); }} />
        <Toggle name="움직임 줄이기" on={isReducedMotion()} onChange={(v) => updateSettings({ motion: v ? 'reduce' : 'full' })} />
      </div>
      <div style={{ marginTop: 18 }}>{[['소식', 'news'], ['자주 묻는 질문', 'faq'], ['문의', 'inquiry', MAIL]].map(([name, to, v]) => <button key={to} type="button" className="row" onClick={() => nav(`/app/settings/${to}`)}><span className="grow">{name}</span>{v ? <span className="sub">{v}</span> : null}<Icon n="next" size={18} /></button>)}
        {wasAdmin() && <button type="button" className="row" onClick={() => nav('/app/admin')}><span className="grow">관리자<small>관리자로 로그인한 이 기기에만 보여요</small></span><Icon n="next" size={18} /></button>}</div>
      <button type="button" className="link" style={{ marginTop: 22, color: 'var(--warn-text)' }} onClick={() => setOpen('wipe')}>기록 모두 지우기</button>
      {open === 'wipe' && <Sheet title="기록을 모두 지울까요?" sub={`${now ? `${now}가 사라지고,` : '이 휴대폰의 기록이 사라지고,'} 되돌릴 수 없어요. 글자 크기 같은 설정과 보낸 문의는 남아요.`} onClose={() => setOpen('')}><button type="button" className="cta" onClick={() => wipe(true)}>파일로 보관하고 지우기</button><button type="button" className="cta light" style={{ marginTop: 10 }} onClick={() => wipe(false)}>그냥 지우기</button></Sheet>}
      {open === 'load' && <Sheet title="이 파일로 바꿀까요?" sub={`파일에는 ${count(next) || '기록이 없어요'}${count(next) ? '가 있어요' : ''}.${now ? ` 지금 있는 ${now}는 사라져요.` : ''}`} onClose={() => setOpen('')}><div className="pair"><button type="button" className="cta light" onClick={() => setOpen('')}>그만두기</button><button type="button" className="cta" onClick={() => { replaceAll(next); setOpen(''); setMsg('기록을 불러왔어요.'); }}>바꾸기</button></div></Sheet>}
    </Page>
  );
}

// 접었다 펴는 줄
function Fold({ title, note, children, first }) {
  const [on, setOn] = useState(!!first);
  return <div className="fold"><button type="button" aria-expanded={on} onClick={() => setOn(!on)}><span><b>{title}</b>{note && <small>{note}</small>}</span><Icon n="down" size={18} /></button>{on && <div className="fold-in">{children}</div>}</div>;
}

// 맨 위 소식은 펼쳐 두고, 나머지는 눌러서 펴요 (시안 09-08)
function Notice({ n, first }) {
  const [on, setOn] = useState(false);
  if (first) return <article className="news"><b>{n.title}</b><p>{n.body}</p><small>{day(n.date)}</small></article>;
  return <article className="news fold"><button type="button" aria-expanded={on} onClick={() => setOn(!on)}><span><b>{n.title}</b>{on && <p>{n.body}</p>}<small>{day(n.date)}</small></span><Icon n="down" size={18} /></button></article>;
}

export function News() {
  const [list, setList] = useState(hasApi ? null : NOTICES);
  const [old, setOld] = useState(false);
  useEffect(() => { if (hasApi) api('/notices').then(setList).catch(() => { setOld(true); setList(NOTICES); }); }, []);
  return <Page title="소식">{old && <p className="note" style={{ marginBottom: 12 }}>지금은 새 소식을 불러오지 못했어요. 앱에 들어 있는 소식을 보여 드려요.</p>}{!list && <p className="sub">소식을 불러오고 있어요.</p>}{list?.length === 0 && <p className="sub">아직 소식이 없어요.</p>}{list?.map((n, i) => <Notice key={n.id} n={n} first={!i} />)}</Page>;
}

const FAQ = [
  ['가입 없이 쓸 수 있나요?', '네. 모든 기록은 지금 쓰는 휴대폰에만 저장돼요. 다른 휴대폰에서 이어 보려면 설정에서 파일로 보관한 뒤 불러와 주세요.'],
  ['어떤 장소를 연습할 수 있나요?', '장례식장, 공항, 응급실, 법원, 투표소, 운전면허시험장 6곳이에요. 연습은 분향하는 조문, 국제선 출국, 내가 아플 때, 증인 출석, 본투표, 처음 응시 순서로 해요.'],
  ['순서를 틀리면 어떻게 되나요?', '점수가 없어서 깎이는 것도 없어요. 먼저 들를 곳이 있다고 알려 드리고, 다시 고를 수 있어요.'],
  ['틀린 건 어디서 다시 보나요?', '기록 탭의 "다시 볼 것"에 모여요. 그것만 다시 연습할 수 있고, 잘 답하면 목록에서 빠져요.'],
  ['지도가 실제 장소와 똑같나요?', '아니요. 일반적인 구조를 단순하게 그렸어요. 실제 배치는 장소마다 다르니 현장 안내를 따라 주세요.'],
];
export function Faq() {
  return (
    <Page title="무엇이 궁금하세요?" white>
      {FAQ.map(([q, a], i) => <Fold key={q} title={q} first={!i}><p>{a}</p></Fold>)}
      <Fold title="준비물 정보는 믿을 수 있나요?"><p>공식 안내를 참고해 정리했어요. 제도나 기관에 따라 바뀔 수 있으니 가기 전에 공식 안내를 확인해 주세요. 다른 점이 있으면 설정의 문의로 알려 주세요.</p>
        <ul className="src">{PLACES.map((p) => <li key={p.id}><b>{p.name}</b> <span className="sub">{UPDATED[p.id]} 확인</span><br />{OFFICIAL[p.id].map((o) => <a key={o.url} href={o.url} target="_blank" rel="noopener noreferrer">{o.name}</a>)}</li>)}</ul></Fold>
      <Fold title="원하는 장소가 없어요"><p>설정의 문의로 알려 주세요. 많이 찾는 곳부터 만들게요.</p></Fold>
    </Page>
  );
}

const KINDS = ['이용 방법', '연습', '안내 내용', '장소 요청', '기타'];
export function Inquiry() {
  const [list, setList] = useState(null);
  const [bad, setBad] = useState('');
  const [kind, setKind] = useState(KINDS[0]);
  const [body, setBody] = useState('');
  const [email, setEmail] = useState('');
  const [s, setS] = useState({});
  const load = () => api('/inquiries').then((l) => { setList(l); setBad(''); }).catch((e) => setBad(e.message));
  useEffect(() => { load(); }, []);
  const send = async (e) => {
    e.preventDefault();
    if (body.trim().length < 5) { setS({ err: '내용을 5글자 이상 적어 주세요.' }); return; }
    setS({ busy: true });
    try { await api('/inquiries', { body: { kind: 'inquiry', category: kind, body: body.trim(), email: email.trim() } }); setBody(''); setS({ ok: true }); load(); }
    catch (x) { setS({ err: x.status === 400 ? x.message : '보내지 못했어요. 적은 내용은 그대로 있어요. 잠시 후 다시 보내 주세요.' }); }
  };
  return (
    <Page title="무엇을 도와드릴까요?" white>
      <form onSubmit={send}>
        <div className="chips3" style={{ marginTop: 0 }}>{KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
        <textarea className="area" style={{ marginTop: 14 }} aria-label="문의 내용" maxLength={2000} value={body} placeholder="궁금한 점이나 불편했던 점을 적어 주세요" onChange={(e) => setBody(e.target.value)} />
        <label className="field" style={{ marginTop: 10 }}><input type="email" aria-label="답변 받을 이메일, 적지 않아도 돼요" maxLength={120} value={email} placeholder="답변 받을 이메일 (안 적어도 돼요)" onChange={(e) => setEmail(e.target.value)} /></label>
        <p className="sub" style={{ margin: '10px 2px 14px', fontSize: 13 }}>주민등록번호, 진료 내용, 사건번호 같은 민감한 정보는 적지 마세요.</p>
        {s.err && <p className="note" role="alert" style={{ marginBottom: 10 }}>{s.err}</p>}
        {s.ok && <p className="verdict" role="status" style={{ marginBottom: 10 }}>문의를 보냈어요. 답변은 아래에서 볼 수 있어요.</p>}
        <button type="submit" className="cta" disabled={s.busy}>{s.busy ? '보내고 있어요' : '보내기'}</button>
        <p className="sub" style={{ textAlign: 'center', marginTop: 12 }}>메일로 보내기 <a className="mail" href={`mailto:${MAIL}`}>{MAIL}</a></p>
      </form>
      <h2 className="set-h">보낸 문의</h2>
      {bad && <p className="note">{bad} <button type="button" className="mail" style={{ minHeight: 44 }} onClick={load}>다시 불러오기</button></p>}
      {list?.length === 0 && <p className="sub">아직 보낸 문의가 없어요.</p>}
      {list?.map((x) => <article key={x.id} className="card2" style={{ padding: 16, marginBottom: 10 }}><p className="sub" style={{ fontSize: 13 }}>{x.kind === 'correction' ? `안내가 달라요, ${placeOf(x.place)?.name || ''}` : x.category}, {day(x.createdAt)}</p><p style={{ marginTop: 4, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{x.body}</p>{x.answer ? <div className="verdict" style={{ marginTop: 10, boxShadow: 'none', background: 'var(--amber-soft)' }}><b>답변</b><p style={{ whiteSpace: 'pre-wrap' }}>{x.answer}</p></div> : <p className="sub" style={{ marginTop: 8, fontSize: 13 }}>확인하고 있어요</p>}</article>)}
    </Page>
  );
}
