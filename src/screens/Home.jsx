import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BottomNav from '../components/BottomNav.jsx';
import { ChevronRight, CloseIcon, PlaceIcon, StarIcon } from '../components/Icons.jsx';
import { PLACES } from '../data/places.js';
import { toggleFavorite, useSettings } from '../settings.js';
import { sfx } from '../sound.js';
import { clearResume, getResume, loadResume } from '../resume.js';
import { useAuth } from '../api/auth.js';

// 장소 선택
//  기본(A): 흰 카드 + 장소 색 포인트 아이콘
//  이어서 할 게 있으면(C): 맨 위 진한 "이어서 하기" 카드 + 나머지는 한 줄 목록
const INK = '#2B2118';
const LINE = '#E6D9C2';
const TONE = {
  funeral: ['#EFEAFA', '#6B4BB8'],
  airport: ['#E6EEF6', '#2D5B8A'],
  er: ['#FBEAE7', '#B23A2E'],
  court: ['#E9EAF0', '#4A5068'],
  vote: ['#E4F3EB', '#1E7A4F'],
  license: ['#FAF0E1', '#9A5A12'],
};
const btn = { flex: '1 1 0', minHeight: 46, borderRadius: 12, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' };

export default function Home() {
  const { favorites = [] } = useSettings();
  const [onlyFav, setOnlyFav] = useState(false);
  const [resume, setResume] = useState(getResume);
  const [open, setOpen] = useState(null);
  const { user } = useAuth();
  // DB에 저장된 이어서 하기 (로그인했으면 다른 기기에서 본 것도)
  useEffect(() => { loadResume().then(setResume); }, [user?.id]);

  const rank = (id) => (favorites.includes(id) ? favorites.indexOf(id) : 100);
  const sorted = PLACES.slice().sort((a, b) => rank(a.id) - rank(b.id)).filter((p) => !onlyFav || favorites.includes(p.id));
  const R = resume && PLACES.find((p) => p.id === resume.place);
  const list = R ? sorted.filter((p) => p.id !== R.id) : sorted;
  const toggle = (e, id) => { e.preventDefault(); e.stopPropagation(); sfx('tap'); toggleFavorite(id); };
  const tab = (on) => ({ height: 34, padding: '0 14px', borderRadius: 17, fontSize: 13, fontWeight: 700, border: `1px solid ${on ? INK : LINE}`, background: on ? INK : '#FFFFFF', color: on ? '#FFFFFF' : INK });

  const Star = ({ p, dark }) => {
    const fav = favorites.includes(p.id);
    return (
      <button type="button" onClick={(e) => toggle(e, p.id)} aria-pressed={fav} aria-label={`${p.name} 즐겨찾기${fav ? ' 해제' : ''}`}
        style={{ width: 40, height: 40, flexShrink: 0, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: dark && !fav ? 0.7 : 1 }}>
        <StarIcon on={fav} />
      </button>
    );
  };
  const Tile = ({ id, size = 56, solid }) => (
    <span style={{ width: size, height: size, flexShrink: 0, borderRadius: size * 0.28, background: solid ? '#F2B84B' : TONE[id][0], display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <PlaceIcon id={id} color={solid ? INK : TONE[id][1]} size={size * 0.46} />
    </span>
  );

  return (
    <div className="screen">
      <div style={{ padding: '26px 20px 6px' }}>
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.35, fontWeight: 800, letterSpacing: '-0.02em' }}>어디가 처음이세요?</h1>
        <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6, color: '#6B5A48' }}>절차를 먼저 배우고, 상황극으로 테스트해요.</p>
        <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setOnlyFav(false)} style={tab(!onlyFav)}>전체</button>
          <button type="button" onClick={() => setOnlyFav(true)} style={tab(onlyFav)}>★ 즐겨찾기 {favorites.length}</button>
        </div>
      </div>

      <div className="scroll" style={{ flexGrow: 1, padding: '12px 20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* C: 이어서 하기 */}
        {R && (
          <div style={{ flexShrink: 0, position: 'relative', padding: 18, borderRadius: 22, background: INK, color: '#FFFFFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ padding: '5px 11px', borderRadius: 999, background: '#4A3B2F', color: '#F2B84B', fontSize: 12, fontWeight: 800 }}>
                이어서 하기 · {resume.step}단계까지 했어요
              </span>
              <button type="button" aria-label="이어서 하기 닫기" onClick={() => { clearResume(); setResume(null); }}
                style={{ width: 36, height: 36, marginRight: -8, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.6 }}>
                <CloseIcon color="#FFFFFF" />
              </button>
            </div>
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 14 }}>
              <Tile id={R.id} solid />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{R.name}</div>
                <div style={{ marginTop: 2, fontSize: 13, color: '#CDBBA0' }}>{R.meta}</div>
              </div>
            </div>
            <div style={{ marginTop: 16, height: 6, borderRadius: 3, background: '#4A3B2F', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(resume.step / resume.total) * 100}%`, background: '#F2B84B', borderRadius: 3 }} />
            </div>
            <Link to={`/app/learn/${R.id}?step=${resume.step}`} style={{ ...btn, marginTop: 14, minHeight: 52, background: '#F2B84B', color: INK, fontSize: 16 }}>이어서 하기</Link>
          </div>
        )}
        {R && list.length > 0 && <div style={{ marginTop: 6, fontSize: 15, fontWeight: 800 }}>다른 장소</div>}

        {onlyFav && sorted.length === 0 && (
          <div style={{ padding: 20, borderRadius: 18, background: '#FFFFFF', fontSize: 14, lineHeight: 1.6, color: '#6B5A48' }}>
            아직 즐겨찾기한 장소가 없어요. 장소 옆 ☆을 눌러 보세요.
          </div>
        )}

        {list.map((p) => {
          // C 모드: 한 줄 목록 (누르면 버튼이 펼쳐져요)
          if (R) {
            const on = open === p.id;
            return (
              <div key={p.id} style={{ flexShrink: 0, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${on ? INK : LINE}` }}>
                <div role="button" tabIndex={0} aria-expanded={on} onClick={() => setOpen(on ? null : p.id)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(on ? null : p.id); }}
                  style={{ padding: '12px 8px 12px 14px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
                  <Tile id={p.id} size={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 17, fontWeight: 800 }}>{p.name}</div>
                    <div style={{ marginTop: 2, fontSize: 12, color: '#8E7357', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.cat} · {p.meta}</div>
                  </div>
                  <Star p={p} />
                  <span style={{ transform: on ? 'rotate(90deg)' : 'none', transition: 'transform .2s ease-out', display: 'flex' }}><ChevronRight /></span>
                </div>
                {on && (
                  <div style={{ padding: '0 14px 14px', display: 'flex', gap: 8 }}>
                    <Link to={`/app/learn/${p.id}`} style={{ ...btn, background: '#FFFFFF', color: INK, border: `1.5px solid ${INK}` }}>절차 배우기</Link>
                    <Link to={`/app/play/${p.id}`} style={{ ...btn, background: '#F2B84B', color: INK }}>상황극 테스트</Link>
                  </div>
                )}
              </div>
            );
          }
          // A 모드: 흰 카드 + 장소 색 포인트
          return (
            <div key={p.id} style={{ flexShrink: 0, padding: 16, borderRadius: 20, background: '#FFFFFF', border: `1px solid ${LINE}`, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Tile id={p.id} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: TONE[p.id][1] }}>{p.cat}</div>
                  <div style={{ marginTop: 2, fontSize: 20, fontWeight: 800 }}>{p.name}</div>
                  <div style={{ marginTop: 2, fontSize: 12, color: '#8E7357' }}>{p.meta}</div>
                </div>
                <div style={{ alignSelf: 'flex-start', margin: '-6px -6px 0 0' }}><Star p={p} /></div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to={`/app/learn/${p.id}`} style={{ ...btn, background: '#FFFFFF', color: INK, border: `1.5px solid ${INK}` }}>절차 배우기</Link>
                <Link to={`/app/play/${p.id}`} style={{ ...btn, background: '#F2B84B', color: INK }}>상황극 테스트</Link>
              </div>
            </div>
          );
        })}
      </div>

      <BottomNav />
    </div>
  );
}
