import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BottomNav from '../components/BottomNav.jsx';
import { CloseIcon, PlusIcon, SearchIcon } from '../components/Icons.jsx';
import { C_PLACES, CATEGORIES, catOf, placeOf } from '../data/community.js';
import { ago, listPosts } from '../api/community.js';
import { requireLogin } from '../api/auth.js';

// 커뮤니티 목록 — 장소 칩을 누르거나 목록을 옆으로 밀면 그 장소 커뮤니티로 넘어가요.
const INK = '#2B2118';
const LINE = '#E6D9C2';

export const Chip = ({ c, children, dark }) => (
  <span style={{ padding: '4px 9px', borderRadius: 8, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
    background: dark ? INK : c?.[0], color: dark ? '#F2B84B' : c?.[1] }}>{children}</span>
);

export const PostChips = ({ p }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
    <Chip c={placeOf(p.place).chip}>{placeOf(p.place).name}</Chip>
    <Chip c={catOf(p.category).chip}>{catOf(p.category).name}</Chip>
    {p.solved && <Chip dark>채택 완료</Chip>}
  </div>
);

export default function Community() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const place = C_PLACES.some((p) => p.id === sp.get('place')) ? sp.get('place') : 'all';
  const category = CATEGORIES.some((c) => c.id === sp.get('cat')) ? sp.get('cat') : 'all';
  const [searchOn, setSearchOn] = useState(false);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [dir, setDir] = useState('');
  const chipRow = useRef();
  const chipEls = useRef({});
  const swipe = useRef(null);
  const drag = useRef(null);      // 장소 칩 슬라이드 (마우스로 끌기)
  const dragged = useRef(false);
  const swiped = useRef(false);

  const setFilter = (next) => {
    const s = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(next)) (v && v !== 'all' ? s.set(k, v) : s.delete(k));
    setSp(s, { replace: true });
  };
  const goPlace = (id) => {
    const from = C_PLACES.findIndex((p) => p.id === place);
    const to = C_PLACES.findIndex((p) => p.id === id);
    setDir(to > from ? 'slide-r' : to < from ? 'slide-l' : '');
    setFilter({ place: id });
  };

  // 검색어는 잠깐 멈췄을 때 반영
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    setErr('');
    listPosts({ place, category, q: query }).then((d) => alive && setList(d)).catch((e) => alive && setErr(e.message));
    return () => { alive = false; };
  }, [place, category, query]);

  // 선택된 칩이 보이게 가로 스크롤
  useEffect(() => {
    const el = chipEls.current[place];
    if (el && chipRow.current) chipRow.current.scrollTo({ left: Math.max(0, el.offsetLeft - 20), behavior: 'smooth' });
  }, [place]);

  // 목록을 옆으로 밀면 이전/다음 장소
  const onDown = (e) => { swiped.current = false; swipe.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = C_PLACES.findIndex((p) => p.id === place);
    const next = C_PLACES[i + (dx < 0 ? 1 : -1)];
    swiped.current = true;
    if (next) goPlace(next.id);
  };

  // 이번 주 가장 도움 된 꿀팁
  const best = useMemo(() => {
    if (!list || query || (category !== 'all' && category !== 'tip')) return null;
    const tips = list.filter((p) => p.category === 'tip');
    const week = tips.filter((p) => Date.now() - new Date(p.createdAt) < 7 * 864e5);
    return (week.length ? week : tips).reduce((a, b) => (!a || b.helpful > a.helpful ? b : a), null);
  }, [list, category, query]);
  const rest = (list || []).filter((p) => p !== best);
  const P = placeOf(place);

  return (
    <div className="screen">
      <div style={{ padding: '22px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        {searchOn ? (
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="제목, 내용으로 찾기"
            style={{ flex: 1, height: 44, padding: '0 16px', borderRadius: 22, border: `1px solid ${LINE}`, background: '#FFFFFF', fontSize: 15, color: INK, outline: 'none' }} />
        ) : (
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>커뮤니티</h1>
        )}
        <button type="button" aria-label={searchOn ? '검색 닫기' : '검색'} onClick={() => { setSearchOn(!searchOn); setQ(''); }}
          style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 22, border: 'none', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {searchOn ? <CloseIcon /> : <SearchIcon />}
        </button>
      </div>

      {/* 장소 칩 슬라이드: 휴대폰은 손가락으로, PC는 마우스로 끌거나 휠로 넘겨요 */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
      <div ref={chipRow} className="chips chip-slider" style={{ padding: '0 20px 12px' }}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') return; // 터치는 브라우저 기본 스크롤
          const el = chipRow.current;
          const scale = el.getBoundingClientRect().width / el.offsetWidth || 1;
          drag.current = { x: e.clientX, left: el.scrollLeft, scale };
          dragged.current = false;
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = (e.clientX - d.x) / d.scale;
          if (Math.abs(dx) > 4) dragged.current = true;
          if (dragged.current) chipRow.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerLeave={() => { drag.current = null; }}
        onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; } }}
        onWheel={(e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) chipRow.current.scrollLeft += e.deltaY; }}>
        {C_PLACES.map((p) => {
          const on = p.id === place;
          return (
            <button key={p.id} ref={(el) => { chipEls.current[p.id] = el; }} type="button" onClick={() => goPlace(p.id)}
              style={{ flexShrink: 0, height: 38, padding: '0 16px', borderRadius: 19, fontSize: 14, fontWeight: 700,
                border: `1px solid ${on ? INK : LINE}`, background: on ? INK : '#FFFFFF', color: on ? '#FFFFFF' : INK }}>
              {p.name}
            </button>
          );
        })}
      </div>
        {/* 양 끝이 흐려져서 옆에 더 있다는 걸 알려줘요 */}
        <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 12, width: 20, background: 'linear-gradient(90deg, #F7EFE0, rgba(247,239,224,0))', pointerEvents: 'none' }} />
        <span aria-hidden="true" style={{ position: 'absolute', right: 0, top: 0, bottom: 12, width: 28, background: 'linear-gradient(270deg, #F7EFE0, rgba(247,239,224,0))', pointerEvents: 'none' }} />
      </div>

      <div style={{ display: 'flex', borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        {[{ id: 'all', name: '전체' }, ...CATEGORIES].map((c) => {
          const on = c.id === category;
          return (
            <button key={c.id} type="button" onClick={() => setFilter({ cat: c.id })}
              style={{ flex: c.id === 'oops' ? '1.6 1 0' : '1 1 0', height: 44, border: 'none', background: 'none', fontSize: 14, whiteSpace: 'nowrap',
                fontWeight: on ? 800 : 500, color: on ? INK : '#8E7357', borderBottom: `2.5px solid ${on ? INK : 'transparent'}`, marginBottom: -1 }}>
              {c.name}
            </button>
          );
        })}
      </div>

      <div className="scroll" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { swipe.current = null; }}
        onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }}
        style={{ flex: 1, touchAction: 'pan-y', padding: '14px 20px 96px' }}>
        <div key={place} className={dir} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {place !== 'all' && (
            <div style={{ padding: '12px 14px', borderRadius: 14, background: P.chip[0], color: P.chip[1], display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800 }}>{P.name} 커뮤니티</div>
                <div style={{ fontSize: 12, marginTop: 2, opacity: 0.85 }}>{P.intro}</div>
              </div>
              <Link to={`/app/play/${place}`} style={{ flexShrink: 0, fontSize: 12, fontWeight: 800, color: P.chip[1] }}>상황극 →</Link>
            </div>
          )}

          {err && <p style={{ margin: 0, color: '#7A2318', fontSize: 14 }}>{err}</p>}
          {!list && !err && <p style={{ margin: 0, color: '#6B5A48', fontSize: 14 }}>불러오는 중…</p>}

          {best && (
            <Link to={`/app/community/${best.id}`} style={{ display: 'block', padding: 18, borderRadius: 18, background: '#F2B84B', color: INK }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#6B4A12' }}>이번 주 가장 도움 된 꿀팁</div>
              <div style={{ marginTop: 8, fontSize: 17, fontWeight: 800, lineHeight: 1.45 }}>{best.title}</div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#5A4210' }}>도움돼요 {best.helpful} · 댓글 {best.comments}</div>
            </Link>
          )}

          {rest.map((p) => (
            <Link key={p.id} to={`/app/community/${p.id}`}
              style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}`, color: INK }}>
              <PostChips p={p} />
              <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.45 }}>{p.title}</div>
              {p.category === 'oops' && <div className="clamp2" style={{ fontSize: 13, lineHeight: 1.6, color: '#6B5A48' }}>{p.body}</div>}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, color: '#8E7357' }}>
                <span>{p.nickname}{p.badge ? ` · ${p.badge}` : ''} · {ago(p.createdAt)}</span>
                <span style={{ flexShrink: 0 }}>도움돼요 {p.helpful} · 댓글 {p.comments}</span>
              </div>
            </Link>
          ))}

          {list && list.length === 0 && (
            <div style={{ padding: 20, borderRadius: 18, background: '#FFFFFF', fontSize: 14, lineHeight: 1.6, color: '#6B5A48' }}>
              {query ? `"${query}"에 맞는 글이 없어요.` : '아직 글이 없어요. 첫 글을 남겨 보세요!'}
            </div>
          )}
        </div>
      </div>

      <button type="button" aria-label="글쓰기" onClick={() => { if (requireLogin('커뮤니티에 글을 쓰려면')) nav(`/app/community/write${place !== 'all' ? `?place=${place}` : ''}`); }}
        style={{ position: 'absolute', right: 18, bottom: 92, width: 58, height: 58, borderRadius: 29, border: 'none', background: INK,
          display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 18px rgba(43,33,24,0.3)' }}>
        <PlusIcon color="#F2B84B" />
      </button>

      <BottomNav />
    </div>
  );
}
