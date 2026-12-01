import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import SubHeader from '../components/SubHeader.jsx';
import { useAuth } from '../api/auth.js';
import { ago } from '../api/community.js';
import { placeOf, catOf } from '../data/community.js';
import { GUIDES } from '../data/guides.js';
import {
  adminInquiries, adminNotices, adminPosts, adminSummary, answerInquiry, deleteNotice, moderatePost, saveNotice,
} from '../api/admin.js';

// 설정 › 관리자 (관리자 계정에만 보여요)
//   문의: 1:1 문의 · 정보 수정 요청에 답변  /  공지: 쓰기 · 고치기 · 지우기  /  신고: 숨기기 · 복구 · 삭제
const INK = '#2B2118';
const LINE = '#E6D9C2';
const TABS = [['inquiries', '문의'], ['notices', '공지'], ['posts', '신고 글']];

export default function MyAdmin() {
  const { user, ready } = useAuth();
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([id]) => id === sp.get('tab')) ? sp.get('tab') : 'inquiries';
  const [sum, setSum] = useState(null);
  const refreshSum = () => adminSummary().then(setSum).catch(() => {});
  useEffect(() => { if (user?.isAdmin) refreshSum(); }, [user?.isAdmin]);

  if (ready && !user?.isAdmin) return <Navigate to="/app/my/settings" replace />;

  return (
    <div className="screen">
      <SubHeader title="관리자" fallback="/app/my/settings" />
      <div style={{ display: 'flex', borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        {TABS.map(([id, name]) => {
          const on = id === tab;
          const n = id === 'inquiries' ? sum?.inquiries : id === 'posts' ? sum?.reported : 0;
          return (
            <button key={id} type="button" onClick={() => setSp(id === 'inquiries' ? {} : { tab: id }, { replace: true })}
              style={{ flex: 1, height: 46, border: 'none', background: 'none', fontSize: 15, fontWeight: on ? 800 : 500, color: on ? INK : '#8E7357', borderBottom: `2.5px solid ${on ? INK : 'transparent'}`, marginBottom: -1 }}>
              {name}{n ? <span style={{ marginLeft: 5, padding: '1px 7px', borderRadius: 999, background: '#B23A2E', color: '#FFFFFF', fontSize: 11, fontWeight: 800 }}>{n}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="scroll" style={{ flex: 1, padding: '14px 20px 28px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {!ready && <p style={muted}>불러오는 중…</p>}
        {ready && tab === 'inquiries' && <Inquiries onChange={refreshSum} />}
        {ready && tab === 'notices' && <Notices />}
        {ready && tab === 'posts' && <Posts onChange={refreshSum} />}
      </div>
    </div>
  );
}

// ---------- 문의 · 정보 수정 요청 ----------
function Inquiries({ onChange }) {
  const [status, setStatus] = useState('received');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const load = () => { setList(null); adminInquiries(status).then(setList).catch((e) => setErr(e.message)); };
  useEffect(load, [status]);

  return (
    <>
      <Chips value={status} onChange={setStatus} options={[['received', '답변 대기'], ['answered', '답변 완료'], ['all', '전체']]} />
      {err && <p style={errStyle}>{err}</p>}
      {!list && !err && <p style={muted}>불러오는 중…</p>}
      {list && list.length === 0 && <Empty>{status === 'received' ? '답변을 기다리는 문의가 없어요.' : '문의가 없어요.'}</Empty>}
      {list && list.map((it) => <InquiryCard key={it.id} it={it} onSaved={() => { onChange(); if (status === 'received') setList((l) => l.filter((x) => x.id !== it.id)); }} />)}
    </>
  );
}

function InquiryCard({ it, onSaved }) {
  const [answer, setAnswer] = useState(it.answer || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const save = async () => {
    if (!answer.trim()) return setMsg({ ok: false, text: '답변을 적어 주세요.' });
    setBusy(true);
    try { await answerInquiry(it.id, answer.trim()); setMsg({ ok: true, text: '답변을 저장했어요. 사용자의 "내 문의"에 보여요.' }); onSaved(); } catch (e) { setMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  };
  const correction = it.kind === 'correction';
  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={chip(correction ? ['#FBEAE7', '#B23A2E'] : ['#E6EEF6', '#2D5B8A'])}>{correction ? `정보 수정 · ${GUIDES[it.place]?.name || it.place}` : it.category}</span>
        {correction && <span style={{ fontSize: 12, color: '#8E7357' }}>{it.category}{it.target ? ` · ${it.target}` : ''}</span>}
        <span style={{ marginLeft: 'auto', ...chip(it.status === 'answered' ? [INK, '#F2B84B'] : ['#F3ECE0', '#6B5A48']) }}>{it.status === 'answered' ? '답변 완료' : '답변 대기'}</span>
      </div>
      <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{it.body}</div>
      <div style={{ marginTop: 6, fontSize: 12, color: '#8E7357' }}>{ago(it.createdAt)}{it.email ? ` · 답변 이메일 ${it.email}` : ''}</div>
      <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} maxLength={2000} placeholder="답변을 적어 주세요"
        style={{ ...field, marginTop: 10, height: 84, padding: 12, resize: 'none', lineHeight: 1.5 }} />
      {msg && <div style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: msg.ok ? '#1E7A4F' : '#B23A2E' }}>{msg.text}</div>}
      <button type="button" onClick={save} disabled={busy} style={{ ...btnDark, marginTop: 8 }}>{busy ? '저장 중…' : it.answer ? '답변 고치기' : '답변 저장'}</button>
    </div>
  );
}

// ---------- 공지사항 ----------
function Notices() {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null); // { id?, title, body, pinned }
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(null);
  const load = () => adminNotices().then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const save = async () => {
    setBusy(true);
    setErr('');
    try { await saveNotice(edit); setEdit(null); await load(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const remove = async (id) => {
    if (armed !== id) { setArmed(id); setTimeout(() => setArmed(null), 2500); return; }
    try { await deleteNotice(id); setArmed(null); await load(); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      {err && <p style={errStyle}>{err}</p>}
      {edit ? (
        <div style={card}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{edit.id ? '공지 고치기' : '새 공지'}</div>
          <input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} maxLength={80} placeholder="제목" style={{ ...field, marginTop: 10, height: 46 }} />
          <textarea value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} rows={6} maxLength={4000} placeholder="내용"
            style={{ ...field, marginTop: 8, height: 150, padding: 12, resize: 'none', lineHeight: 1.6 }} />
          <label style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700 }}>
            <input type="checkbox" checked={!!edit.pinned} onChange={(e) => setEdit({ ...edit, pinned: e.target.checked })} style={{ width: 18, height: 18, accentColor: INK }} />
            "중요"로 맨 위에 고정
          </label>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setEdit(null)} style={{ ...btnLight, flex: '0 0 90px' }}>취소</button>
            <button type="button" onClick={save} disabled={busy} style={{ ...btnDark, flex: 1 }}>{busy ? '저장 중…' : '저장'}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEdit({ title: '', body: '', pinned: false })} style={btnDark}>＋ 새 공지 쓰기</button>
      )}
      {!list && !err && <p style={muted}>불러오는 중…</p>}
      {list && list.length === 0 && <Empty>공지가 없어요.</Empty>}
      {list && list.map((n) => (
        <div key={n.id} style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {n.pinned && <span style={chip(['#F2B84B', INK])}>중요</span>}
            <span style={{ fontSize: 15, fontWeight: 800 }}>{n.title}</span>
          </div>
          <div style={{ marginTop: 4, fontSize: 12, color: '#8E7357' }}>{String(n.date).slice(0, 10).replace(/-/g, '.')}</div>
          <div className="clamp2" style={{ marginTop: 6, fontSize: 13, lineHeight: 1.6, color: '#4A3B2F' }}>{n.body}</div>
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setEdit({ id: n.id, title: n.title, body: n.body, pinned: n.pinned })} style={{ ...btnLight, flex: 1 }}>고치기</button>
            <button type="button" onClick={() => remove(n.id)} style={{ ...btnLight, flex: 1, color: '#B23A2E', borderColor: '#F0C9C2' }}>{armed === n.id ? '한 번 더 누르면 삭제' : '삭제'}</button>
          </div>
        </div>
      ))}
      <p style={{ ...muted, fontSize: 12 }}>참고: 기본 공지(1~3번)는 npm run db:seed:remote 를 실행하면 src/data/notices.js 내용으로 돌아가요.</p>
    </>
  );
}

// ---------- 신고 · 숨긴 글 ----------
function Posts({ onChange }) {
  const [filter, setFilter] = useState('reported');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState(null);
  const load = () => { setList(null); adminPosts(filter).then(setList).catch((e) => setErr(e.message)); };
  useEffect(load, [filter]);

  const act = async (id, action) => {
    if (action === 'delete' && armed !== id) { setArmed(id); setTimeout(() => setArmed(null), 2500); return; }
    try { await moderatePost(id, action); setArmed(null); setList((l) => l.filter((p) => p.id !== id)); onChange(); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <Chips value={filter} onChange={setFilter} options={[['reported', '신고된 글'], ['hidden', '숨긴 글']]} />
      {err && <p style={errStyle}>{err}</p>}
      {!list && !err && <p style={muted}>불러오는 중…</p>}
      {list && list.length === 0 && <Empty>{filter === 'reported' ? '신고된 글이 없어요.' : '숨긴 글이 없어요.'}</Empty>}
      {list && list.map((p) => (
        <div key={p.id} style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={chip(placeOf(p.place).chip)}>{placeOf(p.place).name}</span>
            <span style={chip(catOf(p.category).chip)}>{catOf(p.category).name}</span>
            <span style={{ marginLeft: 'auto', ...chip(['#FBEAE7', '#B23A2E']) }}>신고 {p.reports}{p.hidden ? ' · 숨김' : ''}</span>
          </div>
          <Link to={`/app/community/${p.id}`} style={{ display: 'block', marginTop: 8, fontSize: 15, fontWeight: 800, color: INK }}>{p.title}</Link>
          <div className="clamp2" style={{ marginTop: 4, fontSize: 13, lineHeight: 1.6, color: '#4A3B2F' }}>{p.body}</div>
          <div style={{ marginTop: 6, fontSize: 12, color: '#8E7357' }}>{p.nickname} · {ago(p.createdAt)} · 댓글 {p.comments}</div>
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            {filter === 'reported'
              ? <button type="button" onClick={() => act(p.id, 'hide')} style={{ ...btnDark, flex: 1 }}>숨기기</button>
              : null}
            <button type="button" onClick={() => act(p.id, 'restore')} style={{ ...btnLight, flex: 1 }}>{filter === 'reported' ? '문제없음' : '다시 보이기'}</button>
            <button type="button" onClick={() => act(p.id, 'delete')} style={{ ...btnLight, flex: 1, color: '#B23A2E', borderColor: '#F0C9C2' }}>{armed === p.id ? '한 번 더' : '삭제'}</button>
          </div>
        </div>
      ))}
    </>
  );
}

function Chips({ value, onChange, options }) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {options.map(([id, name]) => {
        const on = id === value;
        return <button key={id} type="button" onClick={() => onChange(id)} style={{ height: 34, padding: '0 14px', borderRadius: 17, fontSize: 13, fontWeight: 700, border: `1px solid ${on ? INK : LINE}`, background: on ? INK : '#FFFFFF', color: on ? '#FFFFFF' : INK }}>{name}</button>;
      })}
    </div>
  );
}
const Empty = ({ children }) => <div style={{ padding: 20, borderRadius: 18, background: '#FFFFFF', fontSize: 14, color: '#6B5A48' }}>{children}</div>;

const card = { padding: 16, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}` };
const chip = ([bg, fg]) => ({ padding: '3px 8px', borderRadius: 8, fontSize: 12, fontWeight: 700, background: bg, color: fg, whiteSpace: 'nowrap' });
const field = { width: '100%', padding: '0 12px', borderRadius: 12, border: `1px solid ${LINE}`, background: '#FFFFFF', fontSize: 14, color: INK, outline: 'none', fontFamily: 'inherit' };
const btnDark = { minHeight: 44, borderRadius: 12, border: 'none', background: INK, color: '#FFFFFF', fontSize: 14, fontWeight: 800 };
const btnLight = { minHeight: 44, borderRadius: 12, border: `1px solid ${LINE}`, background: '#FFFFFF', color: INK, fontSize: 14, fontWeight: 700 };
const muted = { margin: 0, fontSize: 14, color: '#6B5A48' };
const errStyle = { margin: 0, fontSize: 13, color: '#B23A2E' };
