import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BottomNav from '../components/BottomNav.jsx';
import { ChevronRight, CloseIcon, PlaceIcon, StarIcon } from '../components/Icons.jsx';
import { PLACES } from '../data/places.js';
import { toggleFavorite, useSettings } from '../settings.js';
import { sfx } from '../sound.js';
import { clearResume, getResume, loadResume } from '../resume.js';
import { useAuth } from '../api/auth.js';
import { DOC_NAME, TONE } from '../components/PlaceDoc.jsx';

// 장소 선택 (상황극 탭) — 2026-12-16 개편: 장소마다 "응시표" 한 장
//  왼쪽 꼬리표(장소 서류 이름) | 절취선 | 오른쪽 본문(이름 · 단계 · 버튼)
//  이어서 할 게 있으면: 맨 위 진한 "이어서 하기" 표 + 나머지는 접힌 한 줄 목록
const INK = '#1D2433';
const btn = { flex: '1 1 0', minHeight: 46, borderRadius: 10, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' };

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
  const tab = (on) => ({ minHeight: 36, padding: '0 14px', borderRadius: 18, fontSize: 13, fontWeight: 700, border: `1px solid ${on ? INK : 'var(--rule-2)'}`, background: on ? INK : 'var(--sheet)', color: on ? '#FFFFFF' : INK });

  const Star = ({ p }) => {
    const fav = favorites.includes(p.id);
    return (
      <button type="button" onClick={(e) => toggle(e, p.id)} aria-pressed={fav} aria-label={`${p.name} 즐겨찾기${fav ? ' 해제' : ''}`}
        style={{ width: 44, height: 44, flexShrink: 0, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <StarIcon on={fav} />
      </button>
    );
  };
  // 왼쪽 꼬리표: 장소 색 바탕 + 아이콘 + 그 장소의 서류 이름
  const Stub = ({ id, w = 82 }) => (
    <span style={{ width: w, flexShrink: 0, alignSelf: 'stretch', background: TONE[id][0], display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 4px' }}>
      <PlaceIcon id={id} color={TONE[id][1]} size={26} />
      <span style={{ fontSize: 11, fontWeight: 800, color: TONE[id][1], whiteSpace: 'nowrap' }}>{DOC_NAME[id]}</span>
    </span>
  );
  // 절취선 + 위아래 반원 홈 (바탕 종이색으로 파낸 것처럼)
  const Perf = () => (
    <span aria-hidden="true" style={{ position: 'relative', width: 0, alignSelf: 'stretch', borderLeft: '1.5px dashed var(--rule-2)' }}>
      <span style={{ position: 'absolute', left: -8, top: -8, width: 15, height: 15, borderRadius: 8, background: 'var(--paper)', boxShadow: 'inset 0 -1px 0 var(--rule)' }} />
      <span style={{ position: 'absolute', left: -8, bottom: -8, width: 15, height: 15, borderRadius: 8, background: 'var(--paper)', boxShadow: 'inset 0 1px 0 var(--rule)' }} />
    </span>
  );
  const ticket = { position: 'relative', flexShrink: 0, display: 'flex', borderRadius: 12, background: 'var(--sheet)', boxShadow: '0 1px 0 var(--rule), 0 8px 20px -16px rgba(29, 36, 51, 0.3)', outline: '1px solid var(--rule)', outlineOffset: -1, overflow: 'hidden' };

  return (
    <div className="screen">
      <div style={{ padding: '24px 20px 4px' }}>
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.3, fontWeight: 800, letterSpacing: '-0.03em' }}>어디가 처음이세요?</h1>
        <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6, color: 'var(--muted)' }}>절차를 먼저 배우고, 상황극으로 테스트해요.</p>
        <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setOnlyFav(false)} aria-pressed={!onlyFav} style={tab(!onlyFav)}>전체</button>
          <button type="button" onClick={() => setOnlyFav(true)} aria-pressed={onlyFav} style={tab(onlyFav)}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><StarIcon on color={onlyFav ? '#F2B84B' : '#B9852B'} /> 즐겨찾기 <span className="num">{favorites.length}</span></span>
          </button>
        </div>
      </div>

      <div className="scroll" style={{ flexGrow: 1, padding: '14px 20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* 이어서 하기: 진한 표 한 장 */}
        {R && (
          <div style={{ flexShrink: 0, position: 'relative', padding: 18, borderRadius: 14, background: INK, color: '#FFFFFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--marker)' }}>
                이어서 하기 · <span className="num">{resume.step}</span>단계까지 했어요
              </span>
              <button type="button" aria-label="이어서 하기 닫기" onClick={() => { clearResume(); setResume(null); }}
                style={{ width: 44, height: 44, marginRight: -12, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.7 }}>
                <CloseIcon color="#FFFFFF" />
              </button>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 52, height: 52, flexShrink: 0, borderRadius: 12, background: 'var(--marker)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <PlaceIcon id={R.id} color={INK} size={24} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{R.name}</div>
                <div className="num" style={{ marginTop: 2, fontSize: 13, color: 'var(--on-ink)' }}>{R.meta}</div>
              </div>
            </div>
            {/* 단계 눈금: 한 칸 = 한 단계 */}
            <div aria-hidden="true" style={{ marginTop: 16, display: 'flex', gap: 4 }}>
              {Array.from({ length: resume.total }, (_, k) => (
                <span key={k} style={{ flex: 1, height: 6, borderRadius: 3, background: k < resume.step ? 'var(--marker)' : 'var(--ink-3)' }} />
              ))}
            </div>
            <Link to={`/app/learn/${R.id}?step=${resume.step}`} className="press" style={{ ...btn, marginTop: 14, minHeight: 52, background: 'var(--marker)', color: INK, fontSize: 16 }}>이어서 하기</Link>
          </div>
        )}
        {R && list.length > 0 && <h2 style={{ margin: '8px 0 0', fontSize: 15, fontWeight: 800 }}>다른 장소</h2>}

        {onlyFav && sorted.length === 0 && (
          <div style={{ padding: 20, borderRadius: 12, background: 'var(--sheet)', outline: '1px dashed var(--rule-2)', outlineOffset: -1, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)' }}>
            아직 즐겨찾기한 장소가 없어요. 장소 옆 별을 눌러 보세요.
          </div>
        )}

        {list.map((p, k) => {
          // 이어서 하기가 있을 때: 접힌 한 줄 (누르면 버튼이 펼쳐져요)
          if (R) {
            const on = open === p.id;
            return (
              <div key={p.id} style={{ ...ticket, flexDirection: 'column', outline: `1px solid ${on ? INK : 'var(--rule)'}` }}>
                <div role="button" tabIndex={0} aria-expanded={on} onClick={() => setOpen(on ? null : p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(on ? null : p.id); } }}
                  style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', minHeight: 64 }}>
                  <Stub id={p.id} w={64} />
                  <div style={{ flex: 1, minWidth: 0, padding: '10px 0 10px 14px' }}>
                    <div style={{ fontSize: 17, fontWeight: 800 }}>{p.name}</div>
                    <div className="num" style={{ marginTop: 2, fontSize: 12, color: 'var(--label)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.cat} · {p.meta}</div>
                  </div>
                  <Star p={p} />
                  <span style={{ marginRight: 10, transform: on ? 'rotate(90deg)' : 'none', transition: 'transform 200ms var(--ease-out)', display: 'flex' }}><ChevronRight color="#6F7584" /></span>
                </div>
                {on && (
                  <div className="rise" style={{ padding: '0 14px 14px', display: 'flex', gap: 8 }}>
                    <Link to={`/app/learn/${p.id}`} className="press" style={{ ...btn, background: 'var(--sheet)', color: INK, border: `1.5px solid ${INK}` }}>절차 배우기</Link>
                    <Link to={`/app/play/${p.id}`} className="press" style={{ ...btn, background: 'var(--marker)', color: INK }}>상황극 테스트</Link>
                  </div>
                )}
              </div>
            );
          }
          // 기본: 응시표 한 장
          return (
            <div key={p.id} className="deal" style={{ ...ticket, '--tilt': k % 2 ? '0.8deg' : '-0.8deg', animationDelay: `${Math.min(k, 5) * 40}ms` }}>
              <Stub id={p.id} />
              <Perf />
              <div style={{ flex: 1, minWidth: 0, padding: '12px 12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: TONE[p.id][1] }}>{p.cat}</div>
                    <div style={{ marginTop: 1, fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>{p.name}</div>
                    <div className="num" style={{ marginTop: 2, fontSize: 12, lineHeight: 1.45, color: 'var(--label)' }}>{p.meta}</div>
                  </div>
                  <div style={{ margin: '-8px -8px 0 0' }}><Star p={p} /></div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/app/learn/${p.id}`} className="press" style={{ ...btn, background: 'var(--sheet)', color: INK, border: `1.5px solid ${INK}`, fontSize: 14 }}>절차 배우기</Link>
                  <Link to={`/app/play/${p.id}`} className="press" style={{ ...btn, background: 'var(--marker)', color: INK, fontSize: 14 }}>상황극 테스트</Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <BottomNav />
    </div>
  );
}
