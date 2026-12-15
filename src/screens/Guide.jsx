import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { GUIDES } from '../data/guides.js';
import { SHORT, VARIANTS, guideFor } from '../data/variants.js';
import { ACTIONS, UPDATED } from '../data/official.js';
import { AIRPORTS } from '../data/airports.js';
import CorrectionSheet from '../components/CorrectionSheet.jsx';
import { ChevronRight, CloseIcon } from '../components/Icons.jsx';
import { authAvailable, requireLogin, useAuth } from '../api/auth.js';
import { deletePlan, fetchNearby, loadPlans, saveChecks, savePlan, usePlans } from '../api/plans.js';
import { checklistText, downloadIcs, shareText, visitIcs } from '../share.js';
import { dday, formatDate, formatDistance, getPosition, nearest, todayKst } from '../nearby.js';

// 장소 안내 — 내 상황 · 내 주변 장소 · 방문 날짜 · 준비물 체크 · 이용 절차 (PRD.md, DESIGN.md 2절)
export default function GuideRoute() {
  const { place } = useParams();
  if (!GUIDES[place]) return <Navigate to="/app" replace />;
  return <Guide key={place} place={place} />;
}

const wrap = { maxWidth: 1200, margin: '0 auto' };
const box = { flex: '1 1 100%', minWidth: 0, background: '#FFFFFF', border: '1px solid #E3E1DA', borderRadius: 20, padding: 24 };
const ghost = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 50, padding: '0 20px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #D5D2C9', color: '#1B1E23', fontSize: 15, fontWeight: 700, cursor: 'pointer' };
const small = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '0 14px', borderRadius: 10, background: '#FFFFFF', border: '1px solid #D5D2C9', color: '#1B1E23', fontSize: 14, fontWeight: 700, cursor: 'pointer' };
const INK = '#1B1E23';
const primary = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 54, marginTop: 22, borderRadius: 14, background: '#F2B84B', color: '#2B2118', fontSize: 17, fontWeight: 800 };
const sectionTitle = { margin: 0, fontSize: 15, fontWeight: 800, color: INK };
const rowLabel = { fontSize: 13, fontWeight: 700, color: '#6B7079' };
const chip = { flex: '1 1 0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 10, background: '#F6F5F1', border: 0, color: INK, fontSize: 14, fontWeight: 700, cursor: 'pointer' };
// 서버가 보낸 안내 문장만 보여주고, 원문 오류(서버 요청 실패 (404) 등)는 기본 문구로 바꿔요
const friendly = (e, fallback) => (e?.message && e.status && !e.message.startsWith('서버 요청 실패') ? e.message : fallback);

// 게스트 체크: 로그인하러 카카오에 다녀오는 동안만 이 탭에 잠깐 둬요 (탭을 닫으면 사라짐)
const GUEST_KEY = 'pp.guestChecks';
const readGuest = () => { try { return JSON.parse(sessionStorage.getItem(GUEST_KEY)) || {}; } catch { return {}; } };
const writeGuest = (v) => { try { sessionStorage.setItem(GUEST_KEY, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } };
const toKeys = (obj) => Object.keys(obj).filter((k) => obj[k]);
const toObj = (keys = []) => Object.fromEntries(keys.map((k) => [k, true]));

function Guide({ place }) {
  const { ready, user } = useAuth();
  const store = usePlans();
  const plan = user ? store.plans[place] : null;
  const variants = VARIANTS[place] || [];

  const [variant, setVariant] = useState('a');
  const [local, setLocal] = useState({}); // { a: { i0: true }, b: {...} } 이 화면에서 바꾼 체크
  const [picked, setPicked] = useState(null); // 이번에 고른 갈 곳 (거리 포함)
  const [sheet, setSheet] = useState(null); // 'nearby' | 'date' | 'fix'
  const [saveErr, setSaveErr] = useState('');

  useEffect(() => { loadPlans(); }, [user?.id]);
  // 로그인했으면 저장해 둔 상황으로
  useEffect(() => { if (plan?.variant) setVariant(plan.variant); }, [plan?.variant]);

  // 게스트로 체크하다 로그인하고 돌아오면 그 체크를 저장해요. 로그인 안 하고 다시 오면 지워요.
  useEffect(() => {
    if (!ready) return;
    const all = readGuest();
    const mine = all[place];
    if (!mine) return;
    delete all[place];
    writeGuest(all);
    if (!user) return;
    setLocal(Object.fromEntries(Object.entries(mine).map(([v, keys]) => [v, toObj(keys)])));
    for (const [v, keys] of Object.entries(mine)) saveChecks(place, v, keys, () => setSaveErr('저장하지 못했어요. 다시 체크하면 저장을 다시 시도해요.'));
  }, [ready, user?.id, place]);

  const P = guideFor(place, variant);
  const serverKeys = user ? store.checks[`${place}:${variant}`] : null;
  const checked = local[variant] ?? toObj(serverKeys || []);

  const loadingChecks = !!user && store.userId !== user.id;
  const toggle = (key) => {
    if (loadingChecks) return;
    const next = { ...checked, [key]: !checked[key] };
    setLocal((l) => ({ ...l, [variant]: next }));
    setSaveErr('');
    if (user) {
      saveChecks(place, variant, toKeys(next), () => setSaveErr('저장하지 못했어요. 다시 체크하면 저장을 다시 시도해요.'));
    } else if (authAvailable) {
      const all = readGuest();
      all[place] = { ...(all[place] || {}), [variant]: toKeys(next) };
      writeGuest(all);
    }
  };

  const chooseVariant = (v) => {
    setVariant(v);
    if (user) savePlan(place, { variant: v }).catch(() => {});
  };

  const pickSpot = (p) => {
    setPicked(p);
    setSheet(null);
    if (user) savePlan(place, { spot: { id: p.id, name: p.name, address: p.address, phone: p.phone, url: p.url } }).catch(() => {});
  };
  const spot = picked || plan?.spot || null;

  const openDate = () => { if (requireLogin('방문 날짜는 로그인하면 저장하고 홈에서 알려드려요.')) setSheet('date'); };

  const groups = [
    { title: '필요 서류', pre: 'd', list: P.docs },
    { title: '준비물', pre: 'i', list: P.items },
  ];
  const total = P.docs.length + P.items.length;
  const done = toKeys(checked).filter((k) => (k[0] === 'd' ? +k.slice(1) < P.docs.length : +k.slice(1) < P.items.length)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const act = ACTIONS[place];
  const variantLabel = variants.length > 1 ? variants.find((v) => v.id === variant)?.label : '';
  const guideUrl = `${window.location.origin}/app/guide/${place}`;

  // 준비물 보내기 (게스트도 가능)
  const [shareMsg, setShareMsg] = useState('');
  const share = async () => {
    const text = checklistText({ name: P.name, variantLabel, docs: P.docs, items: P.items, checked, url: guideUrl });
    const r = await shareText(`${P.name} 준비물`, text);
    setShareMsg(r === 'copied' ? '준비물 목록을 복사했어요. 카톡이나 문자에 붙여 넣으세요.' : r === 'fail' ? '보내지 못했어요. 잠시 후 다시 시도해 주세요.' : '');
  };

  // 캘린더에 추가 (.ics)
  const addCalendar = () => {
    const left = [...P.docs.map((it, i) => ['d' + i, it]), ...P.items.map((it, i) => ['i' + i, it])].filter(([k]) => !checked[k]).map(([, it]) => '□ ' + it.label);
    const where = spot ? spot.name : P.name;
    const ics = visitIcs({
      place,
      date: plan.visitDate,
      title: `${short} 방문${spot ? ' · ' + spot.name : ''}`,
      location: spot ? [spot.name, spot.address].filter(Boolean).join(', ') : '',
      description: [`${where} 가는 날이에요.`, left.length ? '남은 준비물' : '준비물을 모두 챙겼어요.', ...left, '', '절차 다시 보기: ' + guideUrl].join('\n'),
      url: guideUrl,
    });
    downloadIcs(`플플-${short}-${plan.visitDate}.ics`, ics);
  };
  const short = SHORT[place];
  // 주변 찾기에서 부르는 이름 (투표소는 주민센터를 보여줘요)
  const findName = place === 'vote' ? '주민센터' : short;

  return (
    <div style={{ color: INK, background: '#F6F5F1', }}>
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E3E1DA' }}>
        <div style={{ ...wrap, padding: '14px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Link to="/app#places" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, fontWeight: 500, color: '#3A3F47' }}>← 장소 목록</Link>
        </div>
      </header>

      <section style={{ ...wrap, padding: '32px 24px 8px' }}>
        <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 999, background: P.chip[0], color: P.chip[1], fontSize: 13, fontWeight: 700 }}>{P.cat}</span>
        <h1 style={{ margin: '12px 0 0', fontSize: 40, lineHeight: 1.25, fontWeight: 800, letterSpacing: '-0.03em' }}>{P.name}</h1>
        <p style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.7, color: '#4A4F58' }}>{P.desc}</p>

        <Link to={`/app/learn/${place}`} style={primary}>절차 배우기</Link>

        {/* F5 내 상황: 한 줄 토글 */}
        {variants.length > 1 && (
          <div style={{ marginTop: 28 }}>
            <h2 id="variant-label" style={sectionTitle}>내 상황</h2>
            <div role="group" aria-labelledby="variant-label" style={{ marginTop: 10, padding: 4, borderRadius: 14, background: '#ECEAE4', display: 'flex', gap: 4 }}>
              {variants.map((v) => {
                const on = variant === v.id;
                return (
                  <button key={v.id} type="button" aria-pressed={on} onClick={() => chooseVariant(v.id)}
                    style={{ flex: '1 1 0', minHeight: 46, padding: '6px 8px', borderRadius: 11, border: 0, fontSize: 14, fontWeight: on ? 800 : 600, lineHeight: 1.35, background: on ? '#FFFFFF' : 'transparent', color: on ? INK : '#5C616A', boxShadow: on ? '0 1px 3px rgba(27,30,35,0.12)' : 'none', cursor: 'pointer' }}>
                    {v.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* F1·F3 내 방문: 갈 곳 + 날짜를 카드 하나에 */}
        <div style={{ marginTop: 28 }}>
          <h2 style={sectionTitle}>내 방문</h2>
          <div style={{ marginTop: 10, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E3E1DA', overflow: 'hidden' }}>
            {spot ? (
              <div style={{ padding: '16px 18px' }}>
                <div style={rowLabel}>갈 곳</div>
                <div style={{ marginTop: 4, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                  <strong style={{ fontSize: 17 }}>{spot.name}</strong>
                  {picked?.dist != null && <span style={{ flexShrink: 0, fontSize: 14, fontWeight: 700, color: '#5C616A' }}>{formatDistance(picked.dist)}</span>}
                </div>
                {spot.address && <div style={{ marginTop: 2, fontSize: 14, color: '#5C616A' }}>{spot.address}</div>}
                <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                  {spot.phone && <a href={`tel:${spot.phone}`} style={chip}>전화</a>}
                  {spot.url && <a href={spot.url} target="_blank" rel="noopener noreferrer" style={chip}>지도</a>}
                  <button type="button" onClick={() => setSheet('nearby')} style={chip}>바꾸기</button>
                </div>
              </div>
            ) : (
              <Row onClick={() => setSheet('nearby')} title={`내 주변 ${findName} 찾기`} sub={place === 'vote' ? '사전투표소는 보통 동 주민센터에 있어요' : '가까운 곳을 거리순으로 보여줘요'} />
            )}

            {authAvailable && <div style={{ height: 1, margin: '0 18px', background: '#ECEAE4' }} />}
            {authAvailable && (plan?.visitDate ? (
              <VisitLine date={plan.visitDate} onChange={openDate} onCalendar={addCalendar} onDone={() => deletePlan(place).catch(() => {})} />
            ) : (
              <Row onClick={openDate} title="방문 날짜 정하기" sub="홈에서 D-day와 남은 준비물을 알려드려요" />
            ))}
          </div>
        </div>
      </section>

      <main style={{ ...wrap, padding: '20px 24px 24px', display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <aside style={box}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>준비물과 필요 서류</h2>
            <span style={{ flexShrink: 0, whiteSpace: 'nowrap', fontSize: 14, fontWeight: 700, color: '#1E7A4F' }}>{done} / {total} 준비</span>
          </div>
          <div style={{ margin: '12px 0 8px', height: 6, borderRadius: 3, background: '#ECEAE4' }}>
            <div className="mv" style={{ height: 6, borderRadius: 3, background: '#1E7A4F', width: `${pct}%` }} />
          </div>

          {groups.map((g) => (
            <div key={g.pre}>
              <div style={{ marginTop: 16, fontSize: 13, fontWeight: 800, color: '#5C616A' }}>{g.title}</div>
              {g.list.length === 0 && (
                <p style={{ margin: '8px 0 0', padding: '12px 14px', borderRadius: 12, background: '#F6F5F1', fontSize: 14, color: '#4A4F58' }}>따로 필요한 서류는 없어요.</p>
              )}
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {g.list.map((it, i) => {
                  const key = g.pre + i;
                  const on = !!checked[key];
                  return (
                    <button key={variant + key} type="button" onClick={() => toggle(key)} aria-pressed={on}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minHeight: 48, padding: 10, border: 0, borderRadius: 10, background: 'transparent', textAlign: 'left' }}>
                      <span style={{ width: 22, height: 22, flexShrink: 0, borderRadius: 6, border: `2px solid ${on ? '#1E7A4F' : '#B9B4A8'}`, background: on ? '#1E7A4F' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">{on && <path className="draw" d="M5 12l5 5 9-10" />}</svg>
                      </span>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color: on ? '#B5A58E' : INK, textDecoration: on ? 'line-through' : 'none', textDecorationColor: '#B5A58E', transition: 'color .2s ease-out' }}>{it.label}</span>
                        {it.note && <span style={{ fontSize: 13, lineHeight: 1.5, color: '#6B7079' }}>{it.note}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <button type="button" onClick={share} style={{ ...small, marginTop: 14, width: '100%' }}>준비물 보내기</button>
          {shareMsg && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: '#1E7A4F' }}>{shareMsg}</p>}
          {saveErr && <p role="alert" style={{ margin: '12px 0 0', fontSize: 13, color: '#B23A2E' }}>{saveErr}</p>}

          <p style={{ margin: '18px 0 0', padding: '12px 14px', borderRadius: 12, background: '#FDF3EA', fontSize: 13, lineHeight: 1.6, color: '#5E3A14' }}><strong style={{ color: '#8A4A12' }}>팁 </strong>{P.tip}</p>
        </aside>

        <section style={box}>
          <h2 style={{ margin: '0 0 16px', fontSize: 20, fontWeight: 800 }}>이용 절차</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {P.steps.map((s, i) => (
              <div key={variant + i} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 48, padding: '6px 4px' }}>
                <span style={{ width: 30, height: 30, flexShrink: 0, borderRadius: '50%', background: '#1F4FD1', color: '#FFFFFF', fontSize: 13, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
                <span style={{ fontSize: 15, lineHeight: 1.5 }}>{s}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* F4 공식 사이트에서 하기 */}
      <div style={{ ...wrap, padding: '0 24px 56px' }}>
        <div style={{ padding: '18px', borderRadius: 16, background: '#FFFFFF', border: '1px solid #E3E1DA', fontSize: 14, lineHeight: 1.6, color: '#4A4F58' }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: INK }}>공식 사이트에서 하기</h2>
          <a href={act.url} target="_blank" rel="noopener noreferrer" style={{ ...ghost, marginTop: 12, width: '100%' }}>{act.label} ↗</a>
          <div style={{ marginTop: 4, fontSize: 13, color: '#6B7079', textAlign: 'center' }}>{act.site}</div>
          <div style={{ marginTop: 14 }}><strong style={{ color: INK }}>마지막 업데이트</strong> {UPDATED[place]}</div>
          <div style={{ fontSize: 13, color: '#6B7079' }}>장소마다 절차가 조금씩 다를 수 있어요. 가기 전에 공식 안내를 한 번 더 확인하세요.</div>
          <button type="button" onClick={() => setSheet('fix')} style={{ marginTop: 12, minHeight: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #F0C9C2', background: '#FDF1EE', color: '#B23A2E', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>정보 수정 요청</button>
        </div>
      </div>

      {sheet === 'nearby' && <NearbySheet place={place} short={findName} voteUrl={place === 'vote' ? act.url : null} onPick={pickSpot} onClose={() => setSheet(null)} />}
      {sheet === 'date' && <DateSheet initial={plan?.visitDate} onClose={() => setSheet(null)} onSave={(d) => savePlan(place, { visitDate: d })} />}
      {sheet === 'fix' && <CorrectionSheet place={place} placeName={P.name} steps={P.steps} onClose={() => setSheet(null)} />}
    </div>
  );
}

// "12월 18일 방문 · D-3  [바꾸기]" / 지난 날짜면 "다녀오셨나요? [다녀왔어요]"
function VisitLine({ date, onChange, onCalendar, onDone }) {
  const n = dday(date);
  return (
    <div style={{ padding: '16px 18px' }}>
      <div style={rowLabel}>방문 날짜</div>
      <div style={{ marginTop: 4, fontSize: 17, fontWeight: 800 }}>
        {n < 0 ? '다녀오셨나요?' : n === 0 ? '오늘 방문' : <>{formatDate(date)} 방문 <span style={{ color: '#1E7A4F' }}>D-{n}</span></>}
      </div>
      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        {n < 0
          ? <button type="button" onClick={onDone} style={chip}>다녀왔어요</button>
          : <><button type="button" onClick={onCalendar} aria-label="캘린더에 추가" style={chip}>캘린더에 추가</button><button type="button" onClick={onChange} style={chip}>바꾸기</button></>}
      </div>
    </div>
  );
}

// 카드 안 한 줄 (설정 목록처럼: 제목 + 설명 + ›)
function Row({ as = 'button', title, sub, ...rest }) {
  const Tag = as;
  return (
    <Tag {...(as === 'button' ? { type: 'button' } : {})} {...rest}
      style={{ width: '100%', minHeight: 72, padding: '14px 14px 14px 18px', border: 0, background: 'transparent', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', color: INK, cursor: 'pointer' }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 800 }}>{title}</span>
        <span style={{ display: 'block', marginTop: 2, fontSize: 13, color: '#6B7079' }}>{sub}</span>
      </span>
      <ChevronRight color="#6B7079" />
    </Tag>
  );
}

// 아래에서 올라오는 시트 (CorrectionSheet와 같은 틀)
function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(27,30,35,0.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} className="slide-up"
        style={{ width: '100%', maxWidth: 560, maxHeight: '88%', overflowY: 'auto', padding: '18px 20px 24px', borderRadius: '22px 22px 0 0', background: '#FFFFFF', color: INK }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{title}</h2>
          <button type="button" aria-label="닫기" autoFocus onClick={onClose} style={{ width: 44, height: 44, marginRight: -10, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><CloseIcon /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// F1 내 주변 장소
function NearbySheet({ place, short, voteUrl, onPick, onClose }) {
  const [status, setStatus] = useState('locating'); // locating | loading | list | fallback | error
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [byName, setByName] = useState(false);

  const search = async (me, query) => {
    setStatus('loading');
    setMsg('');
    try {
      let found;
      if (place === 'airport') {
        // 공항은 앱 안 목록에서 (서버로 위치를 보내지 않아요)
        found = query ? AIRPORTS.filter((a) => a.name.includes(query) || a.address.includes(query)) : AIRPORTS;
      } else {
        found = await fetchNearby(place, query ? { q: query } : me);
      }
      const top = nearest(found, query ? null : me);
      if (!top.length) {
        setStatus('fallback');
        setMsg(query ? `그 동네에서 ${short}을 찾지 못했어요. 다른 이름으로 찾아 보세요.` : `20km 안에 ${short}이 없어요. 동네 이름으로 찾아 보세요.`);
        return;
      }
      setList(top);
      setByName(!!query);
      setStatus('list');
    } catch (e) {
      setStatus('error');
      setMsg(friendly(e, '지금은 주변 장소를 불러오지 못해요. 잠시 후 다시 시도해 주세요.'));
    }
  };

  const locate = () => {
    setStatus('locating');
    getPosition()
      .then((me) => search(me))
      .catch(() => { setStatus('fallback'); setMsg('위치를 확인하지 못했어요. 동네 이름으로 찾아 보세요.'); });
  };
  useEffect(() => { locate(); }, []);

  const submit = (e) => {
    e.preventDefault();
    const t = q.trim();
    if (t) search(null, t.slice(0, 30));
  };

  return (
    <Sheet title={`가까운 ${short}`} onClose={onClose}>
      {voteUrl && (
        <p style={{ margin: '10px 0 0', padding: '12px 14px', borderRadius: 12, background: '#F6F5F1', fontSize: 13, lineHeight: 1.6, color: '#4A4F58' }}>
          사전투표소는 보통 동 주민센터에 있지만 다른 건물일 때도 있어요. 본투표소는 주소에 따라 정해져요.{' '}
          <a href={voteUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 800, color: INK, textDecoration: 'underline', textUnderlineOffset: 3 }}>정확한 곳은 선관위에서 확인</a>
        </p>
      )}
      {(status === 'locating' || status === 'loading') && (
        <p role="status" style={{ margin: '18px 0 8px', fontSize: 15, color: '#4A4F58' }}>가까운 {short}을 찾고 있어요…</p>
      )}

      {status === 'list' && (
        <>
          {byName && <p style={{ margin: '6px 0 0', fontSize: 13, color: '#6B7079' }}>동네 이름으로 찾아서 거리는 표시하지 않아요.</p>}
          <ul style={{ margin: '10px 0 0', padding: 0, listStyle: 'none' }}>
            {list.map((p) => (
              <li key={p.id || p.name} style={{ borderTop: '1px solid #ECEAE4' }}>
                <button type="button" onClick={() => onPick(p)}
                  style={{ width: '100%', padding: '14px 2px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: INK }}>
                  <span style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                    <strong style={{ fontSize: 16 }}>{p.name}</strong>
                    {p.dist != null && <span style={{ flexShrink: 0, fontSize: 14, fontWeight: 700, color: '#5C616A' }}>{formatDistance(p.dist)}</span>}
                  </span>
                  <span style={{ display: 'block', marginTop: 2, fontSize: 13, color: '#5C616A' }}>{p.address}</span>
                </button>
              </li>
            ))}
          </ul>
          <p style={{ margin: '8px 0 0', fontSize: 13, color: '#6B7079' }}>장소를 누르면 "내가 갈 곳"으로 정해져요.</p>
        </>
      )}

      {(status === 'fallback' || status === 'error') && (
        <div style={{ marginTop: 12 }}>
          <p role="alert" style={{ margin: 0, fontSize: 15, lineHeight: 1.6 }}>{msg}</p>
          {status === 'error' && <button type="button" onClick={locate} style={{ ...small, marginTop: 10 }}>다시 시도</button>}
        </div>
      )}

      {status !== 'locating' && status !== 'loading' && (
        <form onSubmit={submit} style={{ marginTop: 18, display: 'flex', gap: 8 }}>
          <label style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }} htmlFor="nearby-q">동네 이름</label>
          <input id="nearby-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={30} placeholder="동네 이름 (예: 강남구, 수원시)"
            style={{ flex: 1, minWidth: 0, minHeight: 46, padding: '0 12px', borderRadius: 10, border: '1px solid #D5D2C9', fontSize: 15 }} />
          <button type="submit" style={{ ...small, background: INK, color: '#FFFFFF', border: 0 }}>찾기</button>
        </form>
      )}
    </Sheet>
  );
}

// F3 방문 날짜
function DateSheet({ initial, onSave, onClose }) {
  const today = todayKst();
  const [date, setDate] = useState(initial && initial >= today ? initial : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    // 비워서 저장하면 방문 날짜를 지워요 (홈 D-day 카드도 사라져요)
    if (date && date < today) { setErr('방문 날짜는 오늘 이후로 골라 주세요.'); return; }
    if (!date && !initial) { setErr('방문 날짜를 골라 주세요.'); return; }
    setBusy(true);
    setErr('');
    try { await onSave(date || null); onClose(); } catch (e2) { setErr(friendly(e2, '저장하지 못했어요. 잠시 후 다시 시도해 주세요.')); } finally { setBusy(false); }
  };
  return (
    <Sheet title="방문 날짜" onClose={onClose}>
      <form onSubmit={submit} style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label htmlFor="visit-date" style={{ fontSize: 14, color: '#4A4F58' }}>언제 가세요? 홈에서 D-day와 남은 준비물을 알려드려요.</label>
        <input id="visit-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)}
          style={{ minHeight: 50, padding: '0 12px', borderRadius: 10, border: '1px solid #D5D2C9', fontSize: 16 }} />
        {initial && <p style={{ margin: 0, fontSize: 13, color: '#6B7079' }}>비워 두고 저장하면 방문 날짜가 지워져요.</p>}
        {err && <p role="alert" style={{ margin: 0, fontSize: 14, color: '#B23A2E' }}>{err}</p>}
        <button type="submit" disabled={busy} style={{ minHeight: 52, borderRadius: 12, border: 0, background: '#F2B84B', color: '#2B2118', fontSize: 16, fontWeight: 800, cursor: 'pointer' }}>{busy ? '저장하는 중…' : '저장'}</button>
      </form>
    </Sheet>
  );
}
