import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getQuestions, saveRecord } from '../api/records.js';
import { BackIcon } from '../components/Icons.jsx';
import TaskRunner from '../tasks/index.jsx';
import { isReducedMotion, useSettings } from '../settings.js';
import { sfx, speak, stopSpeaking } from '../sound.js';
import { GRADE, MODES, SURPRISE_STEPS } from '../data/surprises.js';
import { loadCatalog } from '../api/game.js';
import { getStorySurprises } from '../api/community.js';
import { finishRun, getProgress, recordSurprise, builtInSeen, getSurpriseTotal, syncProgress } from '../progress.js';
import SurpriseCard from '../components/SurpriseCard.jsx';
import { useAppHeight } from '../components/DeviceFrame.jsx';
import { PLAN, gridBg, roomFill, fixLook, labelAbove, isObjectStop, roomLabelAtBottom } from '../components/planStyle.js';

// 시안 "상황극 엔진": 조이스틱으로 이동해 순서대로 사람에게 말을 걸어요.
// 문제(사람·대사·선택지·직접 해보기)는 서버 DB에서 받아와요. (src/api/records.js getQuestions)
// 난이도(연습/실전/고수)를 고르면 걸어가는 도중에 돌발 상황이 무작위로 나와요. (src/data/surprises.js)
export default function PlayRoute() {
  const { place } = useParams();
  const [q, setQ] = useState(undefined);
  useEffect(() => {
    let alive = true;
    setQ(undefined);
    // 문제 · 커뮤니티 사연 · 돌발 상황(DB) · 내 도감 진행도(DB)를 함께 불러와요
    Promise.all([getQuestions(place), getStorySurprises(place), loadCatalog(), syncProgress().catch(() => null)])
      .then(([d, stories, cat]) => alive && setQ(d ? { ...d, stories, pool: cat.byPlace[place] || [] } : null));
    return () => { alive = false; };
  }, [place]);

  if (q === null) return <Navigate to="/app" replace />;
  if (!q) return <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 15 }}>문제를 불러오는 중…</div>;
  return <Play key={place} place={place} P={q.game} T={q.tasks} stories={q.stories || []} pool={q.pool} />;
}

const rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// 이번 판에 나올 돌발 상황 고르기: 아직 못 본 것 먼저, 커뮤니티 사연은 반반 확률로 하나
function planSurprises(pool, mode, stories) {
  const [lo, hi] = MODES[mode].surprises;
  const count = Math.round(rand(lo, hi));
  const seen = getProgress().seen;
  const fresh = shuffle(pool.filter((s) => !seen[s.id]));
  const old = shuffle(pool.filter((s) => seen[s.id]));
  const picked = [];
  if (stories.length && Math.random() < 0.5) picked.push(shuffle(stories)[0]);
  for (const s of [...fresh, ...old]) if (picked.length < count) picked.push(s);
  const queue = shuffle(picked).slice(0, count);
  // 고른 것이 단계를 놓치면(이미 지나간 단계) 대신 쓸 후보: 아직 못 본 것 먼저
  const rest = [...fresh, ...old].filter((s) => !queue.includes(s));
  return { queue, rest };
}

// 지금 단계에 맞는 돌발 상황 하나 꺼내기 (없으면 null: 조금 더 걸은 뒤 다시 봐요)
// cur = 아직 안 끝낸 첫 단계. 단계가 정해진 돌발 상황은 그 단계로 가는 중에만 나와요.
function takeSurprise(pl, order, done) {
  const cur = order.find((k) => !done[k]);
  const steps = (sp) => SURPRISE_STEPS[sp.id] || sp.steps; // sp.steps: 커뮤니티 사연에서 짐작한 단계
  const passed = (sp) => steps(sp) && steps(sp).every((k) => done[k]);
  // 이미 지나간 단계의 것은 다른 후보로 바꿔요 (한 판의 개수는 그대로)
  pl.queue = pl.queue.map((sp) => {
    if (!passed(sp)) return sp;
    const i = pl.rest.findIndex((r) => !passed(r));
    return i < 0 ? null : pl.rest.splice(i, 1)[0];
  }).filter(Boolean);
  const i = pl.queue.findIndex((sp) => !steps(sp) || steps(sp).includes(cur));
  return i < 0 ? null : pl.queue.splice(i, 1)[0];
}
// 합격 기준 (장소별 총점). 이 점수 미만이면 결과에 "불합격"
const PASS_SCORE = { license: 40 };
// 마지막 단계의 대사: 이 단계에서 가장 못해도(-10) 합격이면 축하, 가장 잘해도(+10) 모자라면 불합격 안내
function resultLine(n, place, score, isLast) {
  const pass = PASS_SCORE[place];
  if (pass == null || !isLast) return n.l;
  if (score + 10 < pass) return `지금 점수는 ${score}점이라 ${pass}점에 못 미쳐요. 이번에는 불합격이에요. 다시 도전해 주세요.`;
  if (score - 10 >= pass) return n.l;
  return '시험 결과를 확인해 볼게요. 합격이면 면허증을 발급해 드려요.';
}
const calmColor = (c) => (c > 60 ? '#7FD6A4' : c > 30 ? '#F2B84B' : '#FF7A66');
// 2026-12-16 개편 색: 볼펜 먹색 판 위에 종이 평면도
const INK = '#1D2433';
const INK2 = '#2C3445';
const INK3 = '#3A4356';
const ON_INK = '#AEB5C3';
const SEAL = '#C8372D';
// 난이도 눈금 (●○○ / ●●○ / ●●●): 이모지 대신 단계 수로 보여줘요
const Pips = ({ n, on, off }) => (
  <span aria-hidden="true" style={{ display: 'inline-flex', gap: 4 }}>
    {[0, 1, 2].map((k) => <span key={k} style={{ width: 8, height: 8, borderRadius: 4, background: k < n ? on : off }} />)}
  </span>
);
// 결과 도장 문구
const stampWord = (failed, pass, ratio) => (pass != null ? (failed ? '불합격' : '합격') : ratio >= 0.9 ? '준비 완료' : ratio >= 0.5 ? '한 번 더' : '재도전');

const MAP_W = 390;
const MAP_H = 560;
const TOP_H = 64;    // 상단바
const PANEL_H = 220; // 하단 조작부
// 화면이 짧으면 지도(390x560) 전체 대신 일부만 보여주고, 카메라가 '나'(대화 중이면 그 사람)를 따라가요
const R = 12;
const HUD_H = 50;    // 지도 위 침착함 표시줄 높이: 지도 맨 위가 그 밑에 가리지 않게 카메라가 이만큼 더 올라가요

const initial = (P) => ({
  px: P.start[0], py: P.start[1], kx: 0, ky: 0, dialog: null, gate: false, done: {}, results: {}, task: null, score: 0, toast: '', finished: false,
  mode: null, calm: 70, sp: null, alert: false, shake: false, over: null, timeLeft: 0, spLog: [], badges: [], hintOn: false,
});

function Play({ place, P, T, stories, pool }) {
  const settings = useSettings();
  const appH = useAppHeight();
  const [st, setSt] = useState(() => initial(P));
  const [fx, setFx] = useState(null);   // 정답: ✓ +10 떠오르기
  const [jolt, setJolt] = useState(0);  // 오답·순서 틀림: 좌우 흔들림
  const fxT = useRef();
  const bump = () => setJolt((j) => j + 1);
  const stRef = useRef(st);
  stRef.current = st;
  const joy = useRef({ x: 0, y: 0, on: false });
  const toastT = useRef();
  const saved = useRef(false);
  const plan = useRef({ queue: [], walked: 0, nextAt: Infinity });
  const alertT = useRef();

  const N = useMemo(() => Object.fromEntries(P.npcs.map((n) => [n.id, n])), [P]);
  const order = P.npcs.map((n) => n.id);
  const solids = useMemo(() => P.walls.concat(P.fixes.filter((f) => f[6])), [P]);
  const maxScore = order.length * 10;

  const hit = (x, y) => {
    if (x < R || y < R || x > MAP_W - R || y > MAP_H - R) return true;
    return solids.some((w) => x + R > w[0] && x - R < w[0] + w[2] && y + R > w[1] && y - R < w[1] + w[3]);
  };

  // 이동 루프
  useEffect(() => {
    let raf;
    const step = () => {
      const j = joy.current;
      const s = stRef.current;
      if (j.on && s.mode && !s.dialog && !s.finished && !s.sp && !s.alert && !s.over && (j.x || j.y)) {
        const sp = 2.6;
        let nx = s.px + j.x * sp;
        let ny = s.py + j.y * sp;
        if (hit(nx, s.py)) nx = s.px;
        if (hit(nx, ny)) ny = s.py;
        const pl = plan.current;
        pl.walked += Math.hypot(nx - s.px, ny - s.py);
        const next = pl.queue.length && pl.walked >= pl.nextAt ? takeSurprise(pl, order, s.done) : null;
        if (next) triggerSurprise(next);
        else setSt((p) => ({ ...p, px: nx, py: ny }));
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); clearTimeout(toastT.current); clearTimeout(alertT.current); };
  }, []);

  // ---------- 난이도 · 돌발 상황 · 침착함 ----------
  const startMode = (mode) => {
    plan.current = { ...planSurprises(pool, mode, stories), walked: 0, nextAt: rand(140, 300) };
    setSt((p) => ({ ...p, mode, timeLeft: MODES[mode].total }));
  };

  // 걷는 중에 화면이 흔들리고 "돌발 상황!" 말풍선 → 잠시 뒤 상황 카드
  const triggerSurprise = (sp) => {
    const pl = plan.current;
    // 다음 돌발 상황까지 걸어야 하는 거리. 단계가 맞을 때만 나오니 예전(380~760)보다 짧게
    pl.nextAt = pl.walked + rand(220, 420);
    joy.current = { x: 0, y: 0, on: false };
    sfx('alert');
    // 경고(지도 어둡게 + 가장자리 인주색 두 번) → 0.12초 뒤 도장 → 1초 뒤 서류(SurpriseCard)
    setSt((p) => ({ ...p, alert: true, shake: true, kx: 0, ky: 0 }));
    clearTimeout(alertT.current);
    alertT.current = setTimeout(() => setSt((p) => ({ ...p, alert: false, shake: false, sp })), 1050);
  };

  const addCalm = (delta) => setSt((p) => {
    const floor = p.mode === 'practice' ? 10 : 0;
    const calm = Math.max(floor, Math.min(100, p.calm + delta));
    return { ...p, calm, over: calm <= 0 && !p.finished ? 'calm' : p.over };
  });

  const onSurprise = (grade, opt) => {
    const sp = stRef.current.sp;
    const fresh = recordSurprise(sp, place, grade);
    addCalm(GRADE[grade].calm);
    setSt((p) => ({ ...p, spLog: [...p.spLog, { sp, grade, opt }], badges: [...p.badges, ...fresh] }));
    fresh.forEach((b) => showToast(`🏅 배지 획득! ${b.name}`));
  };
  const closeSurprise = () => setSt((p) => ({ ...p, sp: null }));

  // 고수: 전체 시간 제한
  useEffect(() => {
    if (st.mode !== 'master' || st.finished || st.over) return;
    const id = setInterval(() => setSt((p) => {
      if (p.finished || p.over) return p;
      const t = p.timeLeft - 1;
      return t <= 0 ? { ...p, timeLeft: 0, over: 'time', sp: null } : { ...p, timeLeft: t };
    }), 1000);
    return () => clearInterval(id);
  }, [st.mode, st.finished, st.over]);
  useEffect(() => { if (st.over) { sfx('bad'); stopSpeaking(); } }, [st.over]);

  // 완료 시 기록 저장 (사이트 연결 지점: src/api/records.js)
  useEffect(() => {
    if (!st.finished || saved.current) return;
    saved.current = true;
    const wrong = order
      .map((id) => ({ n: N[id], r: st.results[id] }))
      .filter((x) => x.r && x.r.p < 10)
      .map((x) => ({ who: x.n.n, mission: x.n.m, line: T[x.n.id]?.title || x.n.l, choice: x.r.summary, feedback: x.r.f, best: x.r.best }));
    // 돌발 상황에서 아쉬웠던 선택도 오답 노트로
    for (const l of st.spLog) {
      if (l.grade !== 'bad' && l.grade !== 'timeout') continue;
      wrong.push({ who: '⚡ 돌발 상황', mission: l.sp.title, line: l.sp.line, choice: l.opt ? l.opt.t : '시간 초과 (10초 안에 못 골랐어요)',
        feedback: l.opt ? l.opt.f : '당황하면 몸이 굳기 쉬워요. 최선의 방법을 미리 떠올려 둬요.', best: l.sp.options.find((o) => o.g === 'best')?.t });
    }
    saveRecord({ place, placeName: `${P.name} · ${MODES[st.mode]?.name || '실전'}`, score: st.score, maxScore, wrong }).catch((e) => console.error(e));
    const fresh = finishRun({ place, mode: st.mode, ratio: st.score / maxScore, calm: st.calm, grades: st.spLog.map((l) => l.grade) });
    if (fresh.length) setSt((p) => ({ ...p, badges: [...p.badges, ...fresh] }));
  }, [st.finished]);

  // 말을 걸면 대사를 읽어줘요 (마이 > 설정 > 음성)
  useEffect(() => {
    if (!st.dialog) { stopSpeaking(); return; }
    const n = N[st.dialog];
    speak(st.gate ? '아직 순서가 아닌 것 같아요.' : resultLine(n, place, st.score, n.id === order[order.length - 1]));
  }, [st.dialog, st.gate]);
  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    if (!st.finished) return;
    const pass = PASS_SCORE[place];
    sfx(pass != null && st.score < pass ? 'bad' : 'done');
  }, [st.finished]);

  const showToast = (t) => {
    clearTimeout(toastT.current);
    setSt((p) => ({ ...p, toast: t }));
    toastT.current = setTimeout(() => setSt((p) => ({ ...p, toast: '' })), 1600);
  };

  const dist = (id) => Math.hypot(N[id].x - stRef.current.px, N[id].y - stRef.current.py);
  const open = (id) => {
    if (dist(id) > 95) { showToast(N[id].n + '에게 조금 더 가까이 가세요'); return; }
    const s = stRef.current;
    const k = order.indexOf(id);
    const r = k > 0 ? order[k - 1] : null;
    const gated = !!(r && !s.done[r]) && !s.done[id];
    joy.current = { x: 0, y: 0, on: false };
    setSt((p) => ({ ...p, dialog: id, gate: gated, kx: 0, ky: 0, hintOn: false, score: p.score - (gated ? 5 : 0) }));
    if (gated) { sfx('bad'); addCalm(-10); bump(); }
  };
  const talkNear = () => open(order.slice().sort((a, b) => dist(a) - dist(b))[0]);
  // 결과 기록: { p: 점수, f: 피드백, summary: 내가 한 것, best: 올바른 방법 }
  const record = (res) => {
    sfx(res.p > 0 ? 'ok' : 'bad');
    const n = N[stRef.current.dialog];
    if (res.p > 0 && n) {
      clearTimeout(fxT.current);
      setFx({ key: Date.now(), x: n.x, y: n.y, text: `✓ +${res.p}` });
      fxT.current = setTimeout(() => setFx(null), 650);
    } else bump();
    recordState(res);
    addCalm(res.p >= 10 ? 8 : res.p > 0 ? 2 : -12);
  };
  const recordState = (res) => setSt((p) => ({
    ...p,
    task: null,
    done: { ...p.done, [p.dialog]: true },
    results: { ...p.results, [p.dialog]: res },
    score: p.score + res.p,
  }));
  const pick = (k) => {
    const n = N[stRef.current.dialog];
    const c = n.ch[k];
    record({ p: c.p, f: c.f, summary: c.t, best: n.ch.find((x) => x.p > 0)?.t });
  };
  const startTask = () => setSt((p) => ({ ...p, task: p.dialog }));
  const quitTask = () => setSt((p) => ({ ...p, task: null }));
  const close = () => setSt((p) => ({ ...p, dialog: null, gate: false, finished: order.every((o) => p.done[o]) }));
  const restart = (mode) => { saved.current = false; clearTimeout(alertT.current); setSt(initial(P)); if (mode) startMode(mode); };

  const setJoy = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    let dx = (e.clientX - (b.left + b.width / 2)) / (b.width / 2);
    let dy = (e.clientY - (b.top + b.height / 2)) / (b.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    joy.current = { x: dx, y: dy, on: true };
    setSt((p) => ({ ...p, kx: dx * 38, ky: dy * 38 }));
  };
  const joyUp = () => { joy.current = { x: 0, y: 0, on: false }; setSt((p) => ({ ...p, kx: 0, ky: 0 })); };

  // 화면 값
  const d = st.dialog ? N[st.dialog] : null;
  const hints = st.mode && MODES[st.mode].hints;
  const bestK = d?.ch?.length ? d.ch.reduce((b, c, k) => (c.p > d.ch[b].p ? k : b), 0) : 0;
  const isDone = d ? !!st.done[st.dialog] : false;
  const chosen = isDone ? st.results[st.dialog] : null;
  const dTask = d ? T[d.id] : null;
  const lastFail = !!d && !st.gate && !st.done[d.id] && d.id === order[order.length - 1]
    && PASS_SCORE[place] != null && st.score + 10 < PASS_SCORE[place];
  const skipToResult = () => {
    record({ p: 0, f: `점수가 ${PASS_SCORE[place]}점에 못 미쳐 면허를 발급받지 못했어요. 앞 단계의 오답을 다시 확인해 보세요.`,
      summary: '점수 부족으로 불합격 (면허 발급 못 받음)', best: d.ch?.find((x) => x.p > 0)?.t });
    close();
  };
  let bubbleText = d ? resultLine(d, place, st.score, d.id === order[order.length - 1]) : '';
  if (d && st.gate) bubbleText = '(어리둥절한 표정을 짓는다) 아직 순서가 아닌 것 같아요.';
  if (d && isDone && chosen) bubbleText = chosen.p > 0 ? '(고개를 끄덕인다)' : '(당황한 표정을 짓는다)';
  const ratio = st.score / maxScore;
  const passScore = PASS_SCORE[place];
  const failed = passScore != null && st.score < passScore;
  const grade = failed ? `${passScore}점 이상이어야 합격이에요` : ratio >= 0.9 ? '준비 완료! 자신 있게 가세요' : ratio >= 0.5 ? '조금만 더 연습해요' : '다시 한 번 도전해요';
  const good = chosen && chosen.p > 0;
  const pts = chosen ? (chosen.p > 0 ? '+' + chosen.p : '' + chosen.p) : '';
  // 카메라: 지도에서 보여줄 위쪽 위치 (지도가 화면보다 작으면 가운데 정렬)
  const viewH = Math.max(200, appH - TOP_H - PANEL_H);
  let focusY = st.py;
  if (d) {
    const top = d.y > 200 ? d.y - 110 : d.y + 40; // 말풍선 위치 (아래 말풍선과 같은 계산)
    focusY = (Math.min(top, d.y - 18) + Math.max(top + 120, d.y + 40)) / 2;
  }
  const hud = st.mode ? HUD_H : 0;
  const camY = viewH >= MAP_H + hud ? (MAP_H + hud - viewH) / 2 - hud : Math.max(-hud, Math.min(MAP_H - viewH, focusY - viewH / 2));
  const btnY = { minHeight: 48, borderRadius: 12, border: 0, background: '#F2B84B', color: INK, fontSize: 15, fontWeight: 800 };

  return (
    <div className="screen" style={{ height: appH, background: INK, userSelect: 'none', WebkitUserSelect: 'none', display: 'block' }}>
      {st.alert && <div className="alarm" aria-hidden="true" />}
      {/* 상단바 */}
      <div style={{ height: TOP_H, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: INK, color: '#FFFFFF' }}>
        <Link to="/app/places" aria-label="나가기" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BackIcon color="#FFFFFF" /></Link>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{P.name} · 실전 테스트</div>
          <div aria-label={`${order.filter((k) => st.done[k]).length} / ${order.length}단계 완료`} style={{ display: 'flex', gap: 4, justifyContent: 'center', marginTop: 5 }}>
            {order.map((k) => <span key={k} style={{ width: 18, height: 5, borderRadius: 3, background: st.done[k] ? '#7FD6A4' : INK3, transition: 'background-color 300ms var(--ease-out)' }} />)}
          </div>
        </div>
        <div className="num" style={{ minWidth: 64, height: 34, padding: '0 10px', borderRadius: 17, background: INK2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 13, fontWeight: 700 }}>
          매너 <span key={st.score} className={st.score ? 'tick' : ''} style={{ color: '#F2B84B', fontSize: 16 }}>{st.score}</span>
        </div>
      </div>

      {/* 맵 */}
      <div className={st.shake ? 'shake' : ''} style={{ position: 'relative', width: MAP_W, height: viewH, background: INK, overflow: 'hidden' }}>
      <div className={'map-dim' + (st.alert || st.sp ? ' on' : '')} style={{ position: 'absolute', left: 0, top: 0, width: MAP_W, height: MAP_H, background: PLAN.base, transform: `translateY(${-camY}px)`, transition: isReducedMotion() ? 'filter 220ms ease-out' : 'transform .18s ease-out, filter 220ms var(--ease-out)' }}>
        {P.rooms.map((r, k) => (
          <div key={'r' + k} style={{ position: 'absolute', left: r[0], top: r[1], width: r[2], height: r[3], padding: '7px 9px', display: 'flex', alignItems: roomLabelAtBottom(r, P.npcs, P.fixes) ? 'flex-end' : 'flex-start', boxSizing: 'border-box', background: `${gridBg()}, ${roomFill(r[5], r[4])}`, fontSize: 10.5, fontWeight: 800, letterSpacing: '0.01em', color: PLAN.label, whiteSpace: 'nowrap' }}>{r[4]}</div>
        ))}
        {P.walls.map((w, k) => (
          <div key={'w' + k} style={{ position: 'absolute', left: w[0], top: w[1], width: w[2], height: w[3], background: PLAN.wall }} />
        ))}
        {P.fixes.map((f, k) => {
          const look = fixLook(f);
          return (
            <div key={'f' + k} style={{ position: 'absolute', left: f[0], top: f[1], width: f[2], height: f[3], boxSizing: 'border-box', ...look.box, color: look.text, fontSize: f[3] < 16 ? 8.5 : 9.5, fontWeight: 800, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: f[3] < 16 ? 1 : 1.15, overflow: 'hidden' }}>
              {look.lane && <span aria-hidden="true" style={look.lane === 'h' ? { position: 'absolute', left: 6, right: 6, top: '50%', borderTop: '1.5px dashed rgba(255,255,255,0.75)' } : { position: 'absolute', top: 6, bottom: 6, left: '50%', borderLeft: '1.5px dashed rgba(255,255,255,0.75)' }} />}
              {f[4]}
            </div>
          );
        })}
        {P.npcs.map((n) => {
          const up = labelAbove(n, P.fixes);
          const near = st.mode && !st.dialog && !st.done[n.id] && Math.hypot(n.x - st.px, n.y - st.py) <= 95;
          return (
            <button key={n.id} type="button" onClick={() => open(n.id)} aria-label={`${n.n}에게 말 걸기${st.done[n.id] ? ' (끝냄)' : ''}`}
              style={{ position: 'absolute', left: n.x - 32, top: n.y - 18, width: 64, height: 56, padding: 0, border: 0, background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {near ? (
                <span className="bang" aria-hidden="true" style={{ position: 'absolute', top: up ? -42 : -24, left: '50%', width: 22, height: 22, borderRadius: 11, background: '#F2B84B', border: '2px solid #FFFFFF', boxShadow: '0 2px 6px rgba(16,19,26,0.3)', color: INK, fontSize: 13, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>!</span>
              ) : null}
              {/* 사람: 역할 색 동그라미 + 사람 모양 / 물건: 둥근 네모 + 과녁 (여기서 하기) */}
              <span style={{ position: 'relative', width: 30, height: 30, borderRadius: isObjectStop(n) ? 9 : '50%', background: n.c, border: '2.5px solid #FFFFFF', boxShadow: '0 2px 5px rgba(16,19,26,0.3)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'visible' }}>
                {isObjectStop(n) ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ alignSelf: 'center' }}>
                    <circle cx="7" cy="7" r="5.6" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                    <circle cx="7" cy="7" r="2.2" fill="#FFFFFF" />
                  </svg>
                ) : (
                  <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true" style={{ marginBottom: 1 }}>
                    <circle cx="8" cy="5.5" r="3.6" fill="#FFFFFF" fillOpacity="0.92" />
                    <path d="M1.5 17.5c0-3.9 2.9-6.6 6.5-6.6s6.5 2.7 6.5 6.6" fill="#FFFFFF" fillOpacity="0.92" />
                  </svg>
                )}
                {st.done[n.id] && (
                  <span aria-hidden="true" style={{ position: 'absolute', right: -6, top: -6, width: 16, height: 16, borderRadius: 8, background: PLAN.pass, border: '2px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="8" height="8" viewBox="0 0 8 8"><path d="M1.2 4.2 3.2 6 6.8 2" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                )}
              </span>
              <span style={{ position: 'absolute', left: '50%', top: up ? -19 : 33, transform: 'translateX(-50%)', padding: '1px 6px', borderRadius: 6, background: st.done[n.id] ? 'rgba(29,36,51,0.6)' : 'rgba(29,36,51,0.88)', color: '#FFFFFF', fontSize: 10, fontWeight: 700, lineHeight: '15px', whiteSpace: 'nowrap' }}>{n.n}</span>
            </button>
          );
        })}
        <div className={(st.kx || st.ky) && !st.dialog ? 'walk' : ''} style={{ position: 'absolute', left: st.px - 14, top: st.py - 14, width: 28, height: 28, borderRadius: '50%', background: '#2F5BD3', border: '3px solid #FFFFFF', boxShadow: '0 0 0 1.5px rgba(29,36,51,0.35), 0 4px 8px rgba(16,19,26,0.3)', color: '#FFFFFF', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>나</div>

        {fx && (
          <div key={fx.key} className="float-up" aria-hidden="true" style={{ position: 'absolute', left: fx.x, top: fx.y - 46, zIndex: 5, padding: '3px 10px', borderRadius: 999, background: '#FFFFFF', color: '#1E7A4F', fontSize: 15, fontWeight: 900, whiteSpace: 'nowrap', boxShadow: '0 3px 8px rgba(0,0,0,0.2)', pointerEvents: 'none' }}>{fx.text}</div>
        )}
        {d && (
          <div key={`${st.dialog}-${bubbleText}`} className="pop-in" style={{ position: 'absolute', left: Math.max(8, Math.min(162, d.x - 110)), top: d.y > 200 ? d.y - 110 : d.y + 40, width: 220, padding: '12px 14px', borderRadius: 14, background: '#FFFFFF', boxShadow: '0 8px 22px -6px rgba(16,19,26,0.4)', fontSize: 13, lineHeight: 1.55, color: INK }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#6F7584', marginBottom: 3 }}>{d.n}</div>{bubbleText}
          </div>
        )}
      </div>

        {st.toast && (
          <div role="status" style={{ position: 'absolute', left: '50%', top: 46, transform: 'translateX(-50%)', zIndex: 3, padding: '8px 14px', borderRadius: 999, background: 'rgba(29,36,51,0.92)', color: '#FFFFFF', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>{st.toast}</div>
        )}

        {/* 침착함 게이지 · 난이도 · 남은 시간 */}
        {st.mode && (
          <div style={{ position: 'absolute', left: 10, right: 10, top: 8, zIndex: 2, display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'none' }}>
            <div style={{ flex: 1, padding: '6px 10px', borderRadius: 12, background: 'rgba(29,36,51,0.88)', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap' }}>침착함</span>
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: INK3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${st.calm}%`, background: calmColor(st.calm), transition: 'width 500ms var(--ease-out), background-color 400ms ease' }} />
              </div>
              <span key={st.calm} className="num tick" style={{ fontSize: 11, fontWeight: 800, minWidth: 22, textAlign: 'right' }}>{st.calm}</span>
            </div>
            <span style={{ padding: '6px 9px', borderRadius: 12, background: 'rgba(29,36,51,0.88)', color: '#F2B84B', fontSize: 11, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Pips n={Object.keys(MODES).indexOf(st.mode) + 1} on="#F2B84B" off={INK3} />{MODES[st.mode].name}
            </span>
            {st.mode === 'master' && (
              <span className="num" aria-label="남은 시간" style={{ padding: '6px 9px', borderRadius: 12, background: st.timeLeft <= 30 ? SEAL : 'rgba(29,36,51,0.88)', color: '#FFFFFF', fontSize: 11, fontWeight: 800, transition: 'background-color 300ms ease' }}>
                {Math.floor(st.timeLeft / 60)}:{String(st.timeLeft % 60).padStart(2, '0')}
              </span>
            )}
          </div>
        )}
        {/* 돌발 상황 도장: 내 캐릭터 위에 쾅 찍혀요 */}
        {st.alert && (
          <div role="alert" style={{ position: 'absolute', left: Math.max(8, Math.min(MAP_W - 148, st.px - 70)), top: Math.max(44, Math.min(viewH - 80, st.py - 92 - camY)), zIndex: 4, width: 140, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
            <span className="stamp stamp-in" style={{ '--rot': '-8deg', '--stamp-bg': '#FFF7F5', animationDelay: '120ms', padding: '8px 14px', background: '#FFF7F5', color: SEAL, fontSize: 19, lineHeight: 1.15, boxShadow: 'inset 0 0 0 2px #FFF7F5, inset 0 0 0 4px currentColor, 0 10px 24px -8px rgba(16,19,26,0.55)' }}>
              돌발 상황
              <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.04em', opacity: 0.85 }}>침착하게 대처하기</span>
            </span>
          </div>
        )}
      </div>

      {/* 하단 조작부 */}
      <div key={`panel-${jolt}`} className={jolt ? 'shake-x' : ''} style={{ height: PANEL_H, background: INK, color: '#FFFFFF', padding: '14px 18px 22px', borderTop: `1px solid ${INK2}` }}>
        {!d && (
          <div style={{ height: '100%', display: 'flex', flexDirection: settings.joystick === 'right' ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <div aria-label="이동 조이스틱"
              onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} setJoy(e); }}
              onPointerMove={(e) => { if (joy.current.on) setJoy(e); }}
              onPointerUp={joyUp} onPointerCancel={joyUp}
              style={{ position: 'relative', width: 132, height: 132, borderRadius: '50%', background: INK2, border: `2px solid ${INK3}`, touchAction: 'none', cursor: 'grab' }}>
              <div style={{ position: 'absolute', left: 38 + st.kx, top: 38 + st.ky, width: 56, height: 56, borderRadius: '50%', background: '#E8EAEF', boxShadow: '0 6px 14px -4px rgba(0,0,0,0.55)', pointerEvents: 'none' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, maxWidth: 150 }}>
              <button type="button" onClick={talkNear} className="press" style={{ width: 96, height: 96, borderRadius: '50%', border: 0, background: '#F2B84B', color: INK, fontSize: 16, fontWeight: 800, boxShadow: '0 10px 24px -8px rgba(242,184,75,0.55), inset 0 -4px 0 rgba(0,0,0,0.12)' }}>말 걸기</button>
              <span style={{ fontSize: 11, lineHeight: 1.4, color: ON_INK, textAlign: 'center' }}>배운 순서대로 사람에게 다가가 말을 걸어보세요</span>
            </div>
          </div>
        )}

        {lastFail && (
          <div className="rise" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#E8EAEF' }}>
              <strong style={{ color: '#FF9C8A' }}>불합격 · <span className="num">{st.score}</span>점</strong><br />
              합격 기준 {PASS_SCORE[place]}점에 못 미쳐서 면허를 발급받을 수 없어요.
            </p>
            <button type="button" onClick={skipToResult} className="press" style={btnY}>결과 보기</button>
          </div>
        )}

        {d && !lastFail && !st.gate && !isDone && dTask && (
          <div className="rise" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#F2B84B' }}>직접 해보기 미션</div>
              <div style={{ marginTop: 4, fontSize: 17, fontWeight: 800 }}>{dTask.title}</div>
              <div style={{ marginTop: 4, fontSize: 12, lineHeight: 1.5, color: ON_INK }}>실수할 때마다 점수가 깎여요.</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={close} className="press" style={{ ...btnY, flex: '0 0 96px', background: INK2, color: '#FFFFFF' }}>나중에</button>
              <button type="button" onClick={startTask} className="press" style={{ ...btnY, flex: 1, minHeight: 54, fontSize: 16 }}>직접 해보기</button>
            </div>
          </div>
        )}

        {d && !lastFail && !st.gate && !isDone && !dTask && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#F2B84B' }}>나는 어떻게 할까?</span>
              {hints && (
                <button type="button" onClick={() => setSt((p) => ({ ...p, hintOn: true }))} disabled={st.hintOn}
                  style={{ minHeight: 32, padding: '0 12px', borderRadius: 16, border: `1px dashed ${ON_INK}`, background: 'transparent', color: '#E8EAEF', fontSize: 12, fontWeight: 700 }}>
                  {st.hintOn ? '노란 테두리를 참고해요' : '힌트 보기'}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {d.ch.map((c, k) => (
                <button key={k} type="button" onClick={() => pick(k)} className="press rise"
                  style={{ animationDelay: `${k * 50}ms`, minHeight: 46, padding: '8px 14px', borderRadius: 12, border: 0, boxShadow: hints && st.hintOn && k === bestK ? 'inset 0 0 0 3px #F2B84B' : 'none', background: '#E8EAEF', color: INK, fontSize: 13, lineHeight: 1.4, fontWeight: 700, textAlign: 'left', transition: 'transform 140ms var(--ease-out), box-shadow 200ms ease' }}>{c.t}</button>
              ))}
            </div>
          </>
        )}

        {d && !st.gate && isDone && (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="scroll rise" style={{ flexGrow: 1, padding: '12px 14px', borderRadius: 12, background: good ? '#E4F3EB' : '#FBEAE7', color: good ? '#134D31' : '#7A2318', fontSize: 13, lineHeight: 1.6 }}>
              <strong>{good ? '잘했어요' : '아쉬워요'} <span className="num">{pts}</span></strong><br />{chosen.f}
            </div>
            <button type="button" onClick={close} className="press" style={btnY}>확인</button>
          </div>
        )}

        {d && st.gate && (
          <div className="rise" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#E8EAEF' }}><strong style={{ color: '#FF9C8A' }}>순서가 틀렸어요 -5</strong><br />배운 절차를 떠올려서 앞 단계부터 해보세요.</p>
            <button type="button" onClick={close} className="press" style={btnY}>돌아가기</button>
          </div>
        )}
      </div>

      {/* 직접 해보기 체험 화면 */}
      {st.task && T[st.task] && (
        <div style={{ position: 'absolute', left: 0, top: TOP_H, width: MAP_W, height: appH - TOP_H, zIndex: 5 }}>
          <TaskRunner cfg={T[st.task]} onDone={record} onQuit={quitTask} />
        </div>
      )}

      {/* 돌발 상황 */}
      {st.sp && !st.over && (
        <div style={{ position: 'absolute', left: 0, top: TOP_H, width: MAP_W, height: appH - TOP_H, zIndex: 8 }}>
          <SurpriseCard key={st.sp.id} sp={st.sp} timer={MODES[st.mode].timer} hints={hints} onResolve={onSurprise} onClose={closeSurprise} />
        </div>
      )}

      {/* 난이도 선택: 응시 유형을 고르는 수험표 */}
      {!st.mode && (
        <div className="scrim-in" style={{ position: 'absolute', inset: 0, zIndex: 9, background: 'rgba(16,19,26,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22 }}>
          <div className="rise" style={{ width: '100%', borderRadius: 16, background: 'var(--paper)', color: INK, overflow: 'hidden', boxShadow: '0 24px 60px -20px rgba(0,0,0,0.6)' }}>
            <div style={{ padding: '18px 18px 14px', borderBottom: '1.5px dashed var(--rule-2)' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--label)' }}>{P.name} 상황극</div>
              <h2 style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>난이도를 골라요</h2>
              <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6, color: 'var(--muted)' }}>걸어가는 도중에 <strong style={{ color: SEAL }}>돌발 상황</strong>이 생길 수 있어요. 잘 대처하면 침착함이 올라가고, 바닥나면 다시 해야 해요.</p>
            </div>
            <div style={{ padding: '14px 18px 6px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(MODES).map(([id, m], k) => {
                const dark = k === 2;
                return (
                  <button key={id} type="button" onClick={() => { sfx('tap'); startMode(id); }} className="press rise"
                    style={{ animationDelay: `${80 + k * 50}ms`, padding: '13px 14px', borderRadius: 12, border: k === 1 ? `2px solid ${INK}` : dark ? 0 : '1px solid var(--rule)', background: dark ? INK : 'var(--sheet)', color: dark ? '#FFFFFF' : INK, textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Pips n={k + 1} on={dark ? '#F2B84B' : INK} off={dark ? INK3 : 'var(--rule)'} />
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 17, fontWeight: 800 }}>{m.name}</span>
                      <span style={{ display: 'block', marginTop: 2, fontSize: 12, lineHeight: 1.5, color: dark ? ON_INK : 'var(--label)' }}>{m.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <Link to="/app/my/dex" style={{ margin: '4px 0 8px', minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: 'var(--muted)' }}>
              돌발 상황 도감 <span className="num">{builtInSeen()} / {getSurpriseTotal()}</span>
            </Link>
          </div>
        </div>
      )}

      {/* 침착함이 바닥나거나 시간이 다 됐을 때: "응시 중단" 도장 */}
      {st.over && (
        <div className="scrim-in" style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(16,19,26,0.86)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <div className="rise" style={{ width: '100%', padding: '28px 22px 18px', borderRadius: 16, background: 'var(--paper)', color: INK, textAlign: 'center' }}>
            <span className="stamp stamp-in" style={{ '--rot': '-6deg', animationDelay: '160ms', padding: '8px 16px', color: SEAL, fontSize: 22, boxShadow: 'inset 0 0 0 2px var(--paper), inset 0 0 0 4px currentColor' }}>
              {st.over === 'calm' ? '응시 중단' : '시간 종료'}
            </span>
            <div style={{ marginTop: 18, fontSize: 20, fontWeight: 800, lineHeight: 1.4 }}>{st.over === 'calm' ? '너무 긴장했어요, 다시 해볼까요?' : '시간이 다 됐어요, 다시 해볼까요?'}</div>
            <p style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.6, color: 'var(--muted)' }}>{st.over === 'calm' ? '실제로도 당황하면 실수가 이어지기 쉬워요. 숨 한 번 고르고, 배운 순서를 떠올려 봐요.' : '고수 모드는 3분 안에 끝내야 해요. 순서를 미리 떠올리면 더 빨라져요.'}</p>
            <button type="button" onClick={() => restart(st.mode)} className="press" style={{ marginTop: 18, width: '100%', minHeight: 52, borderRadius: 12, border: 0, background: '#F2B84B', color: INK, fontSize: 16, fontWeight: 800 }}>다시 해보기</button>
            <button type="button" onClick={() => restart(null)} className="press" style={{ marginTop: 10, width: '100%', minHeight: 48, borderRadius: 12, border: '1px solid var(--rule-2)', background: 'var(--sheet)', color: INK, fontSize: 15, fontWeight: 700 }}>난이도 바꾸기</button>
            <Link to="/app/places" style={{ marginTop: 6, display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--muted)', fontSize: 14, fontWeight: 700 }}>나가기</Link>
          </div>
        </div>
      )}

      {/* 결과: 리허설 성적표 + 판정 도장 */}
      {st.finished && (
        <div className="scrim-in" style={{ position: 'absolute', inset: 0, background: 'rgba(16,19,26,0.86)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22 }}>
          <div className="rise" style={{ width: '100%', maxHeight: '100%', overflowY: 'auto', borderRadius: 16, background: 'var(--paper)', color: INK }}>
            <div style={{ padding: '22px 124px 18px 20px', borderBottom: '1.5px dashed var(--rule-2)', position: 'relative' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--label)' }}>{P.name} · {MODES[st.mode]?.name} 테스트 완료</div>
              <div className="num" style={{ marginTop: 6, fontSize: 54, lineHeight: 1.1, fontWeight: 800, letterSpacing: '-0.03em', color: failed ? SEAL : INK }}>
                <CountUp to={st.score} /><span style={{ fontSize: 20, fontWeight: 700, color: 'var(--label)' }}> / {maxScore}</span>
              </div>
              <div style={{ marginTop: 6, fontSize: 15, fontWeight: 700, color: 'var(--muted)' }}>{grade}</div>
              {/* 점수가 다 올라간 뒤(1초) 도장이 찍혀요 */}
              <span className="stamp stamp-in" style={{ position: 'absolute', right: 18, top: 44, '--rot': '-10deg', animationDelay: '1000ms', color: failed || ratio < 0.5 ? SEAL : passScore != null || ratio >= 0.9 ? '#1E7A4F' : '#9A5A12', fontSize: 17, padding: '8px 12px', lineHeight: 1.15, background: 'rgba(243,242,236,0.9)', boxShadow: 'inset 0 0 0 2px var(--paper), inset 0 0 0 4px currentColor' }}>
                {stampWord(failed, passScore, ratio)}
                {passScore != null && <span className="num" style={{ fontSize: 10, fontWeight: 700 }}>기준 {passScore}점</span>}
              </span>
            </div>
            <div style={{ padding: '14px 20px 18px', textAlign: 'center' }}>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', fontSize: 12, fontWeight: 800 }}>
                <span className="num" style={{ padding: '5px 10px', borderRadius: 999, background: 'var(--sheet)', outline: '1px solid var(--rule)', outlineOffset: -1 }}>침착함 {st.calm}</span>
                {st.spLog.map((l, k) => (
                  <span key={k} title={l.sp.title} style={{ padding: '5px 10px', borderRadius: 999, background: GRADE[l.grade].bg, color: GRADE[l.grade].color }}>돌발 · {GRADE[l.grade].name}</span>
                ))}
              </div>
              {st.badges.length > 0 && (
                <div className="rise" style={{ animationDelay: '1300ms', marginTop: 12, padding: '12px', borderRadius: 12, background: INK, color: '#FFFFFF' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#F2B84B' }}>새 배지를 받았어요</div>
                  <div style={{ marginTop: 6, display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {st.badges.map((b) => <span key={b.id} style={{ padding: '4px 10px', borderRadius: 999, background: INK2, fontSize: 13, fontWeight: 800 }}>{b.icon} {b.name}</span>)}
                  </div>
                </div>
              )}
              <button type="button" onClick={() => restart(st.mode)} className="press" style={{ marginTop: 16, width: '100%', minHeight: 52, borderRadius: 12, border: 0, background: '#F2B84B', color: INK, fontSize: 16, fontWeight: 800 }}>다시 도전하기</button>
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => restart(null)} className="press" style={{ flex: 1, minHeight: 46, borderRadius: 12, border: '1px solid var(--rule-2)', background: 'var(--sheet)', color: INK, fontSize: 14, fontWeight: 700 }}>난이도 바꾸기</button>
                <Link to="/app/my/dex" className="press" style={{ flex: 1, minHeight: 46, borderRadius: 12, border: '1px solid var(--rule-2)', background: 'var(--sheet)', color: INK, fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>도감 보기</Link>
              </div>
              <Link to={`/app/learn/${place}`} className="press" style={{ marginTop: 8, width: '100%', minHeight: 48, borderRadius: 12, border: '1px solid var(--rule-2)', background: 'var(--sheet)', color: INK, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>절차 다시 보기</Link>
              <Link to="/app/places" style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--muted)', fontSize: 14, fontWeight: 700 }}>다른 장소 고르기</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 점수가 0부터 올라가는 카운트업 (1초)
function CountUp({ to, ms = 1000 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (isReducedMotion()) { setN(to); return; }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return n;
}
