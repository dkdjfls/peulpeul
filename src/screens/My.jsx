import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BottomNav from '../components/BottomNav.jsx';
import { getRecords, getWrongNotes } from '../api/records.js';
import { ago, getNickname, listPosts, setNickname } from '../api/community.js';
import { PostChips } from './Community.jsx';
import { GearIcon, MegaphoneIcon, PencilIcon } from '../components/Icons.jsx';
import { authAvailable, openLogin, openNickname, useAuth } from '../api/auth.js';
import logo from '../assets/logo.png';
import { builtInSeen, getBadges, getSurpriseTotal, syncProgress, useProgress } from '../progress.js';

// 하단 탭 "마이" — 내 기록 · 오답 노트 · 내 글
const INK = '#2B2118';
const LINE = '#E6D9C2';
const TABS = [
  { id: 'records', name: '내 기록' },
  { id: 'notes', name: '오답 노트' },
  { id: 'posts', name: '내 글' },
];

export default function My() {
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some((t) => t.id === sp.get('tab')) ? sp.get('tab') : 'records';
  const [records, setRecords] = useState(null);
  const [wrongs, setWrongs] = useState(null);
  const [posts, setPosts] = useState(null);
  const [err, setErr] = useState('');
  const [nick, setNick] = useState(getNickname);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const { user, ready } = useAuth();
  const progress = useProgress();

  // 로그인/로그아웃하면 계정 기준으로 다시 불러와요
  useEffect(() => {
    if (!ready) return;
    const fail = (e) => setErr(e.message);
    setErr('');
    getRecords().then(setRecords).catch(fail);
    getWrongNotes().then(setWrongs).catch(fail);
    listPosts({ mine: true }).then(setPosts).catch(fail);
    syncProgress().catch(() => {});
  }, [ready, user?.id]);

  const PROVIDER = { kakao: '카카오 계정으로 로그인', google: 'Google 계정으로 로그인', dev: '개발용 테스트 계정' };

  const avg = records?.length ? Math.round(records.reduce((a, r) => a + (r.maxScore ? (r.score / r.maxScore) * 100 : 0), 0) / records.length) : null;
  const saveNick = () => { setNick(setNickname(draft)); setEditing(false); };
  const list = { records, notes: wrongs, posts }[tab];

  return (
    <div className="screen">
      <div style={{ padding: '22px 20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>마이</h1>
          <div style={{ display: 'flex', marginRight: -10 }}>
            <Link to="/app/my/notice" aria-label="공지사항" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MegaphoneIcon /></Link>
            <Link to="/app/my/settings" aria-label="설정" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><GearIcon /></Link>
          </div>
        </div>

        <div style={{ marginTop: 16, padding: 16, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}` }}>
          {/* 프로필: 기본 사진은 플플 로고, 닉네임 옆 연필로 수정 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 52, height: 52, borderRadius: 26, background: '#FBF3E2', border: `1px solid ${LINE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
              <img src={logo} alt="" width="38" height="40" style={{ display: 'block' }} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              {authAvailable ? (
                user ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <span style={{ fontSize: 18, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.nickname || '닉네임을 정해 주세요'}</span>
                      <button type="button" onClick={openNickname} aria-label="닉네임 수정" style={pencilBtn}><PencilIcon /></button>
                    </div>
                    <div style={{ fontSize: 12, color: '#8E7357' }}>{PROVIDER[user.provider] || '로그인됨'} · 기록이 계정에 보관돼요</div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 17, fontWeight: 800 }}>게스트로 이용 중</div>
                    <div style={{ fontSize: 12, lineHeight: 1.5, color: '#8E7357' }}>로그인하면 기록·오답을 계속 보관하고 다른 기기에서도 이어 볼 수 있어요.</div>
                  </>
                )
              ) : editing ? (
                <form onSubmit={(e) => { e.preventDefault(); saveNick(); }} style={{ display: 'flex', gap: 8 }}>
                  <input autoFocus value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} aria-label="닉네임"
                    style={{ flex: 1, minWidth: 0, height: 40, padding: '0 12px', borderRadius: 12, border: `1px solid ${LINE}`, fontSize: 15, outline: 'none' }} />
                  <button type="submit" style={smallBtn(true)}>저장</button>
                </form>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <span style={{ fontSize: 18, fontWeight: 800 }}>{nick}</span>
                    <button type="button" onClick={() => { setDraft(nick); setEditing(true); }} aria-label="닉네임 수정" style={pencilBtn}><PencilIcon /></button>
                  </div>
                  <div style={{ fontSize: 12, color: '#8E7357' }}>커뮤니티에서 쓰는 이름이에요</div>
                </>
              )}
            </div>
          </div>
          {authAvailable && !user && (
            <button type="button" onClick={() => openLogin('')} style={{ marginTop: 12, width: '100%', height: 44, borderRadius: 12, border: 'none', background: INK, color: '#FFFFFF', fontSize: 15, fontWeight: 800 }}>로그인하고 기록 지키기</button>
          )}
          <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center' }}>
            <Stat n={records ? new Set(records.map((r) => r.place)).size : '–'} label="완료한 장소" />
            <Stat n={avg == null ? '–' : `${avg}점`} label="평균" />
            <Stat n={wrongs?.length ?? '–'} label="오답" />
            <Stat n={posts?.length ?? '–'} label="내 글" />
          </div>

          {/* 도감 · 배지 (사용자 박스 안) */}
          <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Link to="/app/my/dex" style={dexBtn}>
              <span style={{ fontSize: 13, fontWeight: 800 }}>📒 돌발 상황 도감</span>
              <span style={{ fontSize: 12, color: '#8E7357' }}>{builtInSeen(progress)} / {getSurpriseTotal()} ›</span>
            </Link>
            <Link to="/app/my/dex?tab=badges" style={dexBtn}>
              <span style={{ fontSize: 13, fontWeight: 800 }}>🏅 배지</span>
              <span style={{ fontSize: 12, color: '#8E7357' }}>{Object.keys(progress.badges).length} / {getBadges().length} ›</span>
            </Link>
          </div>
        </div>

      </div>

      <div style={{ marginTop: 14, display: 'flex', borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <button key={t.id} type="button" onClick={() => setSp(t.id === 'records' ? {} : { tab: t.id }, { replace: true })}
              style={{ flex: '1 1 0', height: 44, border: 'none', background: 'none', fontSize: 15, fontWeight: on ? 800 : 500,
                color: on ? INK : '#8E7357', borderBottom: `2.5px solid ${on ? INK : 'transparent'}`, marginBottom: -1 }}>{t.name}</button>
          );
        })}
      </div>

      <div className="scroll" style={{ flexGrow: 1, padding: '14px 20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {err && <p style={{ margin: 0, color: '#7A2318', fontSize: 14 }}>{err}</p>}
        {!list && !err && <p style={{ margin: 0, color: '#6B5A48', fontSize: 14 }}>불러오는 중…</p>}

        {list && list.length === 0 && (
          <div style={{ flexShrink: 0, padding: 20, borderRadius: 18, background: '#FFFFFF', fontSize: 14, lineHeight: 1.6, color: '#6B5A48' }}>
            {tab === 'posts' ? <>아직 쓴 글이 없어요. <Link to="/app/community/write" style={{ fontWeight: 700, color: '#2F6BFF' }}>첫 글 쓰기</Link></>
              : <>{tab === 'notes' ? '아직 틀린 선택이 없어요.' : '아직 기록이 없어요.'} <Link to="/app/places" style={{ fontWeight: 700, color: '#2F6BFF' }}>장소 고르러 가기</Link></>}
          </div>
        )}

        {tab === 'records' && records && records.map((r, k) => (
          <div key={r.id ?? k} style={{ flexShrink: 0, padding: 16, borderRadius: 18, background: INK, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{r.placeName}</div>
              <div style={{ fontSize: 12, color: '#CDBBA0' }}>{fmt(r.at)} · 오답 {(r.wrong || []).length}개</div>
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#F2B84B' }}>{r.score}<span style={{ fontSize: 13, color: '#CDBBA0' }}> / {r.maxScore}</span></div>
          </div>
        ))}

        {tab === 'notes' && wrongs && wrongs.map((w, k) => (
          <div key={w.id ?? k} style={{ flexShrink: 0, padding: 16, borderRadius: 18, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#8E7357' }}>
              <span>{w.placeName} · {w.mission}</span><span>{fmt(w.at)}</span>
            </div>
            <div style={{ fontSize: 13, color: '#6B5A48' }}><strong style={{ color: INK }}>{w.who}</strong> {w.line}</div>
            <div style={{ padding: '10px 12px', borderRadius: 12, background: '#FBEAE7', color: '#7A2318', fontSize: 13, lineHeight: 1.6 }}><strong>내 선택</strong> {w.choice}</div>
            {w.best && <div style={{ padding: '10px 12px', borderRadius: 12, background: '#E4F3EB', color: '#134D31', fontSize: 13, lineHeight: 1.6 }}><strong>이렇게 해요</strong> {w.best}</div>}
            <div style={{ fontSize: 13, lineHeight: 1.6, color: '#4A3B2F' }}>{w.feedback}</div>
          </div>
        ))}

        {tab === 'posts' && posts && posts.map((p) => (
          <Link key={p.id} to={`/app/community/${p.id}`}
            style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8, padding: 16, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}`, color: INK }}>
            <PostChips p={p} />
            <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.45 }}>{p.title}</div>
            <div style={{ fontSize: 12, color: '#8E7357' }}>{ago(p.createdAt)} · 도움돼요 {p.helpful} · 댓글 {p.comments}</div>
          </Link>
        ))}
      </div>

      <BottomNav />
    </div>
  );
}

const Stat = ({ n, label }) => (
  <div>
    <div style={{ fontSize: 18, fontWeight: 800 }}>{n}</div>
    <div style={{ fontSize: 12, color: '#8E7357' }}>{label}</div>
  </div>
);
const dexBtn = { padding: '10px 12px', borderRadius: 12, background: '#FBF7F0', border: `1px solid ${LINE}`, color: INK, display: 'flex', flexDirection: 'column', gap: 2 };
const pencilBtn = { width: 32, height: 32, flexShrink: 0, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' };
const smallBtn = (dark) => ({ height: 36, padding: '0 14px', borderRadius: 18, border: `1px solid ${INK}`, background: dark ? INK : '#FFFFFF', color: dark ? '#FFFFFF' : INK, fontSize: 13, fontWeight: 700, flexShrink: 0 });
const fmt = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? '' : `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
