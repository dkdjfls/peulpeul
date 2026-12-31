// 관리자: 문의 답변, 공지 쓰기·고치기·지우기. 주소를 아는 관리자만 들어와요 (앱 메뉴에는 없어요)
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sheet } from './ui.jsx';
import { Page, day } from './Settings.jsx';
import { api, getUserId, hasApi, markAdmin } from '../api/client.js';
import { placeOf } from '../data/visitPlaces.js';

const LOGIN = `${import.meta.env.VITE_API_URL}/auth`;
const TABS = [['received', '답변 대기'], ['answered', '답변 완료'], ['notices', '공지']];

function Inquiry({ x, onSaved }) {
  const [text, setText] = useState(x.answer || '');
  const [s, setS] = useState({});
  const save = async () => {
    if (!text.trim()) { setS({ err: '답변을 적어 주세요.' }); return; }
    setS({ busy: true });
    try { await api(`/admin/inquiries/${x.id}/answer`, { body: { answer: text.trim() } }); setS({ ok: true }); onSaved(); } catch (e) { setS({ err: e.message }); }
  };
  return (
    <article className="card2" style={{ padding: 16, marginBottom: 12 }}>
      <p className="sub" style={{ fontSize: 13 }}>{x.kind === 'correction' ? `안내가 달라요, ${placeOf(x.place)?.name || x.place}, ${x.category}` : x.category}, {day(x.createdAt)}</p>
      {x.target && <p className="sub" style={{ fontSize: 13 }}>{x.target}</p>}
      <p style={{ margin: '6px 0', whiteSpace: 'pre-wrap', lineHeight: 1.55, overflowWrap: 'anywhere' }}>{x.body}</p>
      {x.email && <p className="sub" style={{ fontSize: 13 }}>답변 이메일 {x.email}</p>}
      <textarea className="area" aria-label="답변" style={{ minHeight: 90, marginTop: 8 }} maxLength={2000} value={text} placeholder="답변을 적어 주세요" onChange={(e) => setText(e.target.value)} />
      {s.err && <p className="note" role="alert" style={{ marginTop: 8 }}>{s.err}</p>}{s.ok && <p className="sub" role="status" style={{ marginTop: 8 }}>답변을 저장했어요. 보낸 휴대폰의 문의 화면에 보여요.</p>}
      <button type="button" className="cta" style={{ marginTop: 10, minHeight: 48 }} disabled={s.busy} onClick={save}>{x.answer ? '답변 고치기' : '답변 저장'}</button>
    </article>
  );
}

function NoticeForm({ n, onClose, onSaved }) {
  const [v, setV] = useState(n);
  const [s, setS] = useState({});
  const save = async (e) => {
    e.preventDefault(); setS({ busy: true });
    try { await api(n.id ? `/admin/notices/${n.id}` : '/admin/notices', { body: { title: v.title, body: v.body, pinned: !!v.pinned } }); onSaved(); } catch (x) { setS({ err: x.message }); }
  };
  return (
    <Sheet title={n.id ? '공지 고치기' : '새 공지'} onClose={onClose}><form onSubmit={save}>
      <label className="field"><input aria-label="제목" maxLength={80} value={v.title} placeholder="제목" onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
      <textarea className="area" aria-label="내용" style={{ minHeight: 190, marginTop: 10 }} maxLength={4000} value={v.body} placeholder="내용" onChange={(e) => setV({ ...v, body: e.target.value })} />
      <button type="button" role="switch" aria-checked={!!v.pinned} className="tgl" onClick={() => setV({ ...v, pinned: !v.pinned })}><span style={{ flex: 1 }}>맨 위에 고정</span><i /></button>
      {s.err && <p className="note" role="alert" style={{ marginBottom: 10 }}>{s.err}</p>}<button type="submit" className="cta" disabled={s.busy}>저장하기</button></form></Sheet>
  );
}

function Panel() {
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([k]) => k === sp.get('tab')) ? sp.get('tab') : 'received';
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);
  const [open, setOpen] = useState(null);
  const load = () => api(tab === 'notices' ? '/admin/notices' : `/admin/inquiries?status=${tab}`).then((l) => { setList(l); setErr(''); }).catch((e) => setErr(e.message));
  const sum = () => api('/admin/summary').then((r) => setWait(r.inquiries)).catch(() => {});
  useEffect(() => { let on = true; setList(null); setErr(''); api(tab === 'notices' ? '/admin/notices' : `/admin/inquiries?status=${tab}`).then((l) => on && setList(l)).catch((e) => on && setErr(e.message)); sum(); return () => { on = false; }; }, [tab]);
  const remove = async () => { try { await api(`/admin/notices/${open.n.id}/delete`, { method: 'POST' }); setOpen(null); load(); } catch (e) { setOpen(null); setErr(e.message); } };
  return (
    <>
      <div className="seg">{TABS.map(([k, name]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setSp({ tab: k }, { replace: true })}>{name}{k === 'received' && wait > 0 ? ` ${wait}` : ''}</button>)}</div>
      {err && <p className="note" role="alert">{err}</p>}{!list && !err && <p className="sub">불러오고 있어요.</p>}
      {tab === 'notices' && list && <button type="button" className="cta" style={{ marginBottom: 14 }} onClick={() => setOpen({ kind: 'edit', n: { title: '', body: '', pinned: false } })}>새 공지 쓰기</button>}
      {list?.length === 0 && <p className="sub" style={{ textAlign: 'center', padding: 20 }}>{tab === 'received' ? '답변을 기다리는 문의가 없어요.' : tab === 'answered' ? '답변한 문의가 없어요.' : '공지가 없어요.'}</p>}
      {list && tab !== 'notices' && list.map((x) => <Inquiry key={x.id} x={x} onSaved={sum} />)}
      {list && tab === 'notices' && list.map((n) => <article key={n.id} className="card2" style={{ padding: 16, marginBottom: 12 }}><b>{n.title}</b><p className="sub" style={{ fontSize: 13 }}>{day(n.date)}{n.pinned ? ', 맨 위에 고정' : ''}</p><p className="clamp2 sub" style={{ marginTop: 6 }}>{n.body}</p><div className="pair even" style={{ marginTop: 12 }}><button type="button" className="cta light" style={{ minHeight: 46 }} onClick={() => setOpen({ kind: 'del', n })}>지우기</button><button type="button" className="cta light" style={{ minHeight: 46 }} onClick={() => setOpen({ kind: 'edit', n })}>고치기</button></div></article>)}
      {open?.kind === 'edit' && <NoticeForm n={open.n} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />}
      {open?.kind === 'del' && <Sheet title="이 공지를 지울까요?" sub={`"${open.n.title}" 공지가 소식에서 사라지고, 되돌릴 수 없어요.`} onClose={() => setOpen(null)}><div className="pair"><button type="button" className="cta light" onClick={() => setOpen(null)}>그만두기</button><button type="button" className="cta" onClick={remove}>지우기</button></div></Sheet>}
    </>
  );
}

export default function Admin() {
  const [s, setS] = useState({ ready: !hasApi, err: hasApi ? '' : '서버에 연결된 앱에서만 쓸 수 있어요.' });
  const [sp, setSp] = useSearchParams();
  const denied = sp.get('login_error'); // 로그인이 거절되면 서버가 이유를 붙여 돌려보내요
  const load = () => Promise.all([api('/auth/me'), api('/auth/providers')]).then(([me, providers]) => { markAdmin(!!me.user?.isAdmin); setS({ ready: true, user: me.user, providers }); }).catch((e) => setS({ ready: true, err: e.message }));
  useEffect(() => { if (hasApi) load(); }, []);
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }); } finally { load(); } };
  const login = (p) => { window.location.href = `${LOGIN}/${p}/start?${new URLSearchParams({ return: '/app/admin', guest: getUserId() })}`; };
  return (
    <Page title="관리자" back="/app/settings">
      {!s.ready && <p className="sub">확인하고 있어요.</p>}{s.err && <p className="note" role="alert">{s.err}</p>}
      {denied && !s.user && <p className="note" role="alert" style={{ marginBottom: 14 }}>{denied.slice(0, 80)} <button type="button" className="mail" style={{ minHeight: 44 }} onClick={() => setSp({}, { replace: true })}>닫기</button></p>}
      {s.ready && !s.err && !s.user && <><p className="sub" style={{ marginBottom: 18 }}>관리자 계정으로 로그인해 주세요. 앱을 쓰는 데는 로그인이 필요 없어요.</p>
        {s.providers.google && <button type="button" className="cta" onClick={() => login('google')}>구글로 로그인</button>}{s.providers.kakao && <button type="button" className="cta light" style={{ marginTop: 10 }} onClick={() => login('kakao')}>카카오로 로그인</button>}
        {!s.providers.google && !s.providers.kakao && <p className="note">로그인 설정이 아직 없어요. 서버 환경변수를 확인해 주세요.</p>}</>}
      {s.user && !s.user.isAdmin && <p className="note">이 계정은 관리자가 아니에요.</p>}
      {s.user?.isAdmin && <Panel />}
      {s.user && <button type="button" className="link" style={{ marginTop: 16 }} onClick={logout}>로그아웃</button>}
    </Page>
  );
}
