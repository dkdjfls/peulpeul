import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SubHeader from '../components/SubHeader.jsx';
import { GRADE } from '../data/surprises.js';
import { loadCatalog } from '../api/game.js';
import { builtInSeen, placeName, syncProgress, useProgress } from '../progress.js';

// 마이 > 돌발 상황 도감 · 배지 — 돌발 상황·배지 목록과 내 진행도 모두 DB에서 불러와요
const INK = '#2B2118';
const LINE = '#E6D9C2';

export default function MyDex() {
  const p = useProgress();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') === 'badges' ? 'badges' : 'dex';
  const [open, setOpen] = useState(null);
  const [cat, setCat] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    syncProgress().catch((e) => setErr(e.message));
    loadCatalog().then(setCat);
  }, []);
  const SURPRISES = cat?.byPlace || {};
  const BADGES = cat?.badges || [];
  const ALL_SURPRISE_COUNT = cat?.total || 0;
  const seenCount = builtInSeen(p);
  const badgeCount = BADGES.filter((b) => p.badges[b.id]).length;
  const stories = Object.entries(p.seen).filter(([id]) => id.startsWith('story-'));

  return (
    <div className="screen">
      <SubHeader title="도감 · 배지" />

      <div style={{ display: 'flex', borderBottom: `1px solid ${LINE}`, flexShrink: 0 }}>
        {[['dex', `📒 돌발 상황 도감 ${seenCount}/${ALL_SURPRISE_COUNT}`], ['badges', `🏅 배지 ${badgeCount}/${BADGES.length}`]].map(([id, name]) => {
          const on = tab === id;
          return (
            <button key={id} type="button" onClick={() => setSp(id === 'dex' ? {} : { tab: id }, { replace: true })}
              style={{ flex: 1, height: 46, border: 'none', background: 'none', fontSize: 14, fontWeight: on ? 800 : 500, color: on ? INK : '#8E7357', borderBottom: `2.5px solid ${on ? INK : 'transparent'}`, marginBottom: -1 }}>{name}</button>
          );
        })}
      </div>

      <div className="scroll" style={{ flex: 1, padding: '16px 20px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {!cat && <p style={{ margin: 0, fontSize: 14, color: '#6B5A48' }}>불러오는 중…</p>}
        {err && <p style={{ margin: 0, fontSize: 13, color: '#B23A2E' }}>{err}</p>}
        {cat && tab === 'dex' && (
          <>
            <div style={{ padding: 16, borderRadius: 18, background: INK, color: '#FFFFFF' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: 15, fontWeight: 800 }}>모은 돌발 상황</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#F2B84B' }}>{seenCount}<span style={{ fontSize: 13, color: '#CDBBA0' }}> / {ALL_SURPRISE_COUNT}</span></span>
              </div>
              <div style={{ marginTop: 10, height: 8, borderRadius: 4, background: '#4A3B2F', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${ALL_SURPRISE_COUNT ? (seenCount / ALL_SURPRISE_COUNT) * 100 : 0}%`, background: '#F2B84B' }} />
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#CDBBA0' }}>상황극을 할 때마다 1~3개씩 무작위로 나와요. 고수 모드에서 더 많이 만나요.</div>
            </div>

            {Object.entries(SURPRISES).map(([place, list]) => {
              const got = list.filter((s) => p.seen[s.id]).length;
              return (
                <section key={place}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{placeName(place)}</h2>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#8E7357' }}>{got} / {list.length}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {list.map((s) => {
                      const rec = p.seen[s.id];
                      if (!rec) {
                        return (
                          <div key={s.id} style={{ minHeight: 86, padding: 12, borderRadius: 14, background: '#EFE6D6', border: `1px dashed #C9B48E`, color: '#A8957A', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 22 }}>❔</span>
                            <span style={{ fontSize: 12, fontWeight: 700 }}>아직 못 만났어요</span>
                          </div>
                        );
                      }
                      const g = GRADE[rec.best];
                      const on = open === s.id;
                      return (
                        <button key={s.id} type="button" onClick={() => setOpen(on ? null : s.id)}
                          style={{ gridColumn: on ? '1 / -1' : undefined, minHeight: 86, padding: 12, borderRadius: 14, background: '#FFFFFF', border: `1px solid ${on ? INK : LINE}`, color: INK, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <span style={{ alignSelf: 'flex-start', padding: '2px 8px', borderRadius: 6, background: g.bg, color: g.color, fontSize: 11, fontWeight: 800 }}>최고 {g.name}</span>
                          <span style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.4 }}>⚡ {s.title}</span>
                          <span style={{ fontSize: 11, color: '#8E7357' }}>{rec.n}번 만남</span>
                          {on && (
                            <span style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                              <span style={{ fontSize: 13, lineHeight: 1.6, color: '#4A3B2F' }}>{s.who} · {s.line}</span>
                              {s.options.map((x, k) => (
                                <span key={k} style={{ display: 'flex', gap: 6, fontSize: 12, lineHeight: 1.5 }}>
                                  <span style={{ flexShrink: 0, padding: '1px 6px', borderRadius: 5, background: GRADE[x.g].bg, color: GRADE[x.g].color, fontWeight: 800 }}>{GRADE[x.g].name}</span>
                                  <span>{x.t}</span>
                                </span>
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            <section>
              <h2 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 800 }}>💬 커뮤니티 사연</h2>
              {stories.length === 0 ? (
                <div style={{ padding: 14, borderRadius: 14, background: '#FFFFFF', fontSize: 13, lineHeight: 1.6, color: '#6B5A48' }}>
                  커뮤니티 "당황했던 순간" 인기 글이 돌발 상황으로 나와요. 직접 사연을 올려 보세요!{' '}
                  <Link to="/app/community/write" style={{ fontWeight: 700, color: '#2F6BFF' }}>사연 쓰기</Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stories.map(([id, rec]) => (
                    <Link key={id} to={`/app/community/${rec.story?.postId || id.replace('story-', '')}`}
                      style={{ padding: 12, borderRadius: 14, background: '#FFFFFF', border: `1px solid ${LINE}`, color: INK }}>
                      <div style={{ fontSize: 13, fontWeight: 800 }}>⚡ {rec.title}</div>
                      <div style={{ marginTop: 4, fontSize: 12, color: '#6B4BB8' }}>{rec.story?.nickname}님의 사연 · {placeName(rec.place)} · 최고 {GRADE[rec.best].name}</div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {cat && tab === 'badges' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {BADGES.map((b) => {
              const at = p.badges[b.id];
              return (
                <div key={b.id} style={{ padding: 14, borderRadius: 16, background: at ? '#FFFFFF' : '#EFE6D6', border: at ? '2px solid #F2B84B' : `1px dashed #C9B48E`, textAlign: 'center' }}>
                  <div style={{ fontSize: 34, filter: at ? 'none' : 'grayscale(1)', opacity: at ? 1 : 0.45 }}>{b.icon}</div>
                  <div style={{ marginTop: 6, fontSize: 14, fontWeight: 800, color: at ? INK : '#8E7357' }}>{b.name}</div>
                  <div style={{ marginTop: 4, fontSize: 11, lineHeight: 1.5, color: '#8E7357' }}>{b.desc}</div>
                  {at && <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700, color: '#1E7A4F' }}>{new Date(at).toLocaleDateString('ko-KR')} 획득</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
