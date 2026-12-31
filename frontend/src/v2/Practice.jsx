// 연습: 어디로 → 대화 → 손으로 해보기 → 돌발 상황 → 끝 (시안 06, 08)
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon, IconButton, Nav, Sheet } from './ui.jsx';
import Map3D from './map/Map3D.jsx';
import { mapOf } from './map/places.js';
import Task from './tasks/Task.jsx';
import { bare, retryInfo, shuffle } from './practice.js';
import { npcOf, npcsOf, PRACTICE_AS, SURPRISE_IMG } from '../data/people.js';
import { PLACES, placeOf } from '../data/visitPlaces.js';
import { SURPRISES, SURPRISE_STEPS } from '../data/surprises.js';
import { TASKS } from '../data/tasks.js';
import { addCard, addRetry, dropRetry, getData, setPractice, useData } from '../store.js';
import { openVisits } from '../visits.js';
import { sfx, speak, stopSpeaking } from '../sound.js';
import mascot from '../assets/3d/mascot.webp';
import capsule from '../assets/3d/capsule.webp';
import best from '../assets/3d/best.webp';
import okImg from '../assets/3d/ok.webp';
import badImg from '../assets/3d/bad.webp';

const Dashes = ({ n, all }) => <div className="dashes" role="img" aria-label={`${all}번 중 ${n}번째`}>{Array.from({ length: all }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</div>;

// ---------- 연습 홈 ----------
function ModeSheet({ place, onClose, onStart }) {
  const [mode, setMode] = useState(getData().practice[place]?.mode || 'hint');
  return (
    <Sheet title="어떻게 연습할까요?" sub={PRACTICE_AS[place]} onClose={onClose}>
      {[['hint', '힌트 보며 하기', '천천히 해도 돼요. 막히면 힌트를 볼 수 있어요.'], ['real', '실전처럼 하기', '힌트가 없고, 돌발 상황은 10초 안에 답해요.']].map(([id, name, note]) => (
        <button key={id} type="button" className="opt" aria-pressed={mode === id} onClick={() => setMode(id)}><span><b>{name}</b><small>{note}</small></span><span className={`tick2 ${mode === id ? 'on' : ''}`}><Icon n="check" size={16} /></span></button>
      ))}
      <button type="button" className="cta" onClick={() => onStart(mode)}>시작하기</button>
    </Sheet>
  );
}

// 새 판 준비: 돌발 상황 한 개를 고르고, 아직 못 만난 카드부터 나와요
function begin(place, mode) {
  const { cards } = getData();
  const list = SURPRISES[place]; const fresh = list.filter((x) => !cards[x.id]);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const s = pick(fresh.length ? fresh : list);
  setPractice(place, { on: true, mode, step: 0, wrong: [], sur: { id: s.id, at: pick(SURPRISE_STEPS[s.id] || npcsOf(place).slice(1).map((n) => n.id)), seen: false } });
}

export function PracticeHome({ first = null, onStarted }) {
  const nav = useNavigate();
  const { practice } = useData();
  const [pick, setPick] = useState(first);
  const going = PLACES.filter((p) => practice[p.id]?.on);
  const now = going[0]; const s = now && practice[now.id]; const npcs = now && npcsOf(now.id);
  const label = (id) => { const p = practice[id]; const all = npcsOf(id).length; return p?.on ? `${all}번 중 ${p.step}번` : p?.done ? (p.clean ? '다 했어요' : '한 번 했어요') : `대화 ${all}번`; };
  return (
    <main className="screen v grad">
      <div className="scroll v-body" style={{ paddingTop: 24 }}>
        <div className="p-hero"><div><p className="sub">{now ? '하던 연습 이어서' : '처음 가는 곳도'}</p><h1 style={{ fontSize: 21 }}>미리 말해 보면<br />덜 떨려요</h1></div><img className="float" src={mascot} alt="" /></div>
        {now && (
          <div className="card2" style={{ padding: 18, position: 'relative' }}>
            <p className="sub">{now.name}</p><b style={{ fontSize: 17 }}>{s.step + 1}번째 대화, {npcs[Math.min(s.step, npcs.length - 1)].m}</b>
            <div style={{ margin: '14px 0 16px' }}><Dashes n={s.step} all={npcs.length} /></div>
            <button type="button" className="cta" onClick={() => nav(`/app/practice/${now.id}`)}>이어서 하기</button>
          </div>
        )}
        <h2 style={{ fontSize: 17, margin: '26px 0 12px' }}>어디를 연습할까요?</h2>
        <div className="p-grid">{PLACES.map((p) => <button key={p.id} type="button" onClick={() => (practice[p.id]?.on ? nav(`/app/practice/${p.id}`) : setPick(p.id))}><img src={p.img} alt="" /><b>{p.name}</b><small>{label(p.id)}</small></button>)}</div>
      </div>
      <Nav />
      {pick && <ModeSheet place={pick} onClose={() => { setPick(null); if (first) nav('/app/practice', { replace: true }); }} onStart={(mode) => { begin(pick, mode); if (first) onStarted(); else nav(`/app/practice/${pick}`); }} />}
    </main>
  );
}

// ---------- 대화 ----------
function Talk({ npc, hint, top, onAnswer }) {
  const list = useMemo(() => shuffle(npc.ch), [npc.id]);
  useEffect(() => { speak(npc.l); return stopSpeaking; }, [npc.id]);
  return (
    <main className="screen v grad">
      {top}
      <div className="talk-top"><p className="sub">{npc.n}</p><h1 tabIndex={-1} ref={(e) => e?.focus({ preventScroll: true })}>{bare(npc.l)}</h1></div>
      <div className="talk-img"><img className="pop-up" src={npc.img} alt="" /></div>
      <section className="talk-box">
        <h2>뭐라고 할까요?</h2>
        {list.map((c) => <button key={c.t} type="button" className="bubble" onClick={() => { stopSpeaking(); onAnswer(c); }}>{c.t}</button>)}
        {hint && <p className="hint"><Icon n="bulb" size={17} />{npc.hint}</p>}
      </section>
    </main>
  );
}

function Feedback({ npc, choice, top, onNext }) {
  const good = choice.t === npc.best.t;
  useEffect(() => { sfx(good ? 'ok' : 'bad'); }, []);
  return (
    <main className="screen v white">
      {top}
      <div className="scroll v-body" style={{ gap: 10 }}>
        <div className="who"><img src={npc.img} alt="" /><b>{npc.n}</b></div>
        <p className="said">{npc.l}</p>
        <p className="say">{choice.t}</p>
        <section className={`verdict ${good ? '' : 'no'}`} role="status">
          <b>{good ? '잘했어요' : '이건 피하는 게 좋아요'}</b><p>{choice.f}</p>
          {!good && <><b style={{ marginTop: 12, fontSize: 14 }}>이렇게 해 보세요</b><p>{npc.best.t}</p></>}
        </section>
      </div>
      <div className="v-foot"><button type="button" className="cta" autoFocus onClick={onNext}>{good ? '다음으로' : '알겠어요'}</button></div>
    </main>
  );
}

function TaskEnd({ cfg, miss, top, onNext }) {
  const list = [...new Set(miss)];
  useEffect(() => { sfx(list.length ? 'bad' : 'done'); }, []);
  return (
    <main className="screen v white">
      {top}
      <div className="scroll v-body" style={{ paddingTop: 20 }}>
        <h1 style={{ fontSize: 22 }}>{list.length ? '이것만 기억해요' : '손으로도 잘 해냈어요'}</h1><p className="sub" style={{ marginTop: 4 }}>{cfg.title}</p>
        {list.length > 0 && <section className="verdict no" style={{ marginTop: 18 }}>{list.map((x) => <p key={x} style={{ margin: '4px 0' }}>{x}</p>)}</section>}
        <section className="verdict" style={{ marginTop: 12 }}><b>정리하면</b><p>{cfg.final}</p></section>
      </div>
      <div className="v-foot"><button type="button" className="cta" autoFocus onClick={onNext}>{list.length ? '알겠어요' : '다음으로'}</button></div>
    </main>
  );
}

// ---------- 돌발 상황 ----------
export const CardImg = ({ id, size }) => <img src={SURPRISE_IMG[id]} alt="" style={{ width: size, height: size, objectFit: 'contain', scale: id === 'f-envelope' ? '1.12' : undefined }} />; // 봉투 그림은 둘레에 그림자 여백이 있어 키워요

function Surprise({ place, id, real, onQuit, onDone }) {
  const s = SURPRISES[place].find((x) => x.id === id);
  const [phase, setPhase] = useState('alert'); // alert | ask | end
  const [got, setGot] = useState(null);
  const [left, setLeft] = useState(10);
  const [round, setRound] = useState(0);
  const list = useMemo(() => shuffle(s.options), [id, round]);
  const top = s.options.find((x) => x.g === 'best');
  const { cards } = useData();
  const have = SURPRISES[place].filter((x) => cards[x.id]).length;
  const answer = (o) => { stopSpeaking(); setGot(o); addCard(id, o.g); sfx(o.g === 'bad' ? 'bad' : 'ok'); setPhase('end'); };
  useEffect(() => { if (phase === 'alert') sfx('alert'); if (phase === 'ask') speak(s.line); }, [phase]);
  useEffect(() => {
    if (phase !== 'ask' || !real) return undefined;
    const end = Date.now() + 10000; setLeft(10);
    const t = setInterval(() => { const n = Math.ceil((end - Date.now()) / 1000); setLeft(Math.max(0, n)); if (n <= 0) { clearInterval(t); answer({ g: 'bad', late: true, t: '', f: '10초가 지났어요. 당황해도 괜찮아요. 한 번 더 해 볼까요?' }); } }, 200);
    return () => clearInterval(t);
  }, [phase, real, round]);

  if (phase === 'alert') {
    return (
      <main className="screen v grad2"><div className="scroll v-body sur"><h1><em>돌발 상황</em>이<br />하나 나왔어요</h1><img className="float pop-up" src={capsule} alt="" style={{ width: 250 }} />
        <div className="glass" style={{ display: 'flex', alignItems: 'center', gap: 14 }}><img src={capsule} alt="" style={{ width: 40 }} /><span><small>{placeOf(place).name} 카드</small><b>{SURPRISES[place].length}장 중 {have}장 모았어요</b></span></div></div>
        <div className="v-foot"><button type="button" className="cta" autoFocus onClick={() => setPhase('ask')}>열어 보기</button></div></main>
    );
  }
  if (phase === 'ask') {
    return (
      <main className="screen v grad2"><div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="x" label="그만두기" onClick={onQuit} /><span className="sub" role={real ? 'timer' : undefined}>{real ? <><b style={{ color: 'var(--warn-text)' }}>{left}초</b> 안에 골라 주세요</> : '천천히 골라도 돼요'}</span><span style={{ width: 44 }} /></div>
        <div className="scroll v-body sur" style={{ paddingTop: 6 }}><h1>{bare(s.line)}</h1><p className="sub">{s.who}</p><div className="pop-up" style={{ flex: 1, display: 'grid', placeItems: 'center', minHeight: 130 }}><CardImg id={id} size={190} /></div>
          {list.map((o) => <button key={o.t} type="button" className="glass" onClick={() => answer(o)}>{o.t}</button>)}
          {!real && <p className="sub" style={{ marginTop: 12 }}>{s.hint}</p>}</div></main>
    );
  }
  const [word, tone, img] = { best: [<>짠!<br /><em>딱 좋아요</em></>, '', best], ok: [<>음,<br />이 정도면 <em>괜찮아요</em></>, '', okImg], bad: [<>앗!<br />조금 <em className="no">아쉬워요</em></>, 'no', badImg] }[got.g];
  return (
    <main className="screen v grad2"><div className="scroll v-body sur"><h1 role="status">{word}</h1><img className="float pop-up" src={img} alt="" style={{ height: 270 }} />
      <div className="glass"><small>{got.g === 'best' ? '내가 고른 답' : '이러면 딱 좋아요'}</small><b>{top.t}</b><p className="sub" style={{ marginTop: 6 }}>{got.f}</p></div></div>
      <div className={`v-foot ${tone ? 'pair' : ''}`}>{tone && <button type="button" className="cta light" onClick={() => { setRound(round + 1); setPhase('ask'); }}>다시 하기</button>}<button type="button" className="cta" onClick={onDone}>계속하기</button></div></main>
  );
}

// ---------- 끝 ----------
function End({ place, wrong, count, onAgain, onRetry }) {
  const nav = useNavigate();
  const { visits } = useData();
  const v = place && openVisits(visits).find((x) => x.place === place);
  useEffect(() => { sfx('done'); }, []);
  const list = wrong.map(retryInfo).filter(Boolean);
  if (list.length) {
    return (
      <main className="screen v white"><div className="scroll v-body" style={{ paddingTop: 30 }}><h1 style={{ fontSize: 21 }}>가기 전에 {list.length}가지만 다시 봐요</h1>
        <div style={{ margin: '18px 0 26px' }} aria-hidden="true"><div className="dashes">{Array.from({ length: count }, (_, i) => <i key={i} className={i < count - list.length ? 'on' : ''} />)}</div></div>
        {list.map((r) => <div key={r.key} className="who top"><img src={r.img} alt="" /><div><p className="sub">{r.who}</p><b>{r.best}</b></div></div>)}</div>
        <div className="v-foot pair"><button type="button" className="cta light" onClick={() => nav('/app/practice')}>나중에</button><button type="button" className="cta" onClick={() => onRetry(list)}>{list.length}개만 다시 하기</button></div></main>
    );
  }
  return (
    <main className="screen v grad2"><div className="scroll v-body sur"><h1>{place ? <>이제 가도<br /><em>괜찮겠어요</em></> : <>다시 볼 것을<br /><em>다 넘겼어요</em></>}</h1><img className="float pop-up" src={mascot} alt="" style={{ height: 270 }} />
      <div className="glass"><small>{place ? `${placeOf(place).name} 연습` : '다시 연습'}</small><b>{count}번을 모두 잘 넘겼어요</b></div></div>
      <div className={`v-foot ${place ? 'pair' : ''}`}>{place && <button type="button" className="cta light" onClick={onAgain}>한 번 더</button>}<button type="button" className="cta" onClick={() => nav(place ? (v ? `/app/visit/${v.id}` : '/app') : '/app/records')}>{place ? '방문으로 가기' : '기록으로 가기'}</button></div></main>
  );
}

function QuitSheet({ saved, onStop, onClose }) {
  return <Sheet title="여기서 멈출까요?" sub={saved ? '한 데까지 저장해 둘게요. 언제든 이어서 할 수 있어요.' : '남은 것은 다시 볼 것에 그대로 있어요.'} onClose={onClose}><div className="pair"><button type="button" className="cta light" onClick={onStop}>멈추기</button><button type="button" className="cta" onClick={onClose}>계속하기</button></div></Sheet>;
}

// 한 장소를 처음부터 끝까지
function Run({ place, onFresh, onRetry }) {
  const nav = useNavigate();
  const s = useData().practice[place];
  const npcs = useMemo(() => npcsOf(place), [place]);
  const [phase, setPhase] = useState('map'); // map | sur | talk | back | task | taskback | end
  const [miss, setMiss] = useState(null); // 지도에서 잘못 고른 곳
  const [choice, setChoice] = useState(null);
  const [slips, setSlips] = useState([]);
  const [quit, setQuit] = useState(false);
  const [peek, setPeek] = useState(false);
  const [end, setEnd] = useState(null);
  const n = npcs[Math.min(s.step, npcs.length - 1)];
  const cfg = TASKS[place]?.[n.id];
  const at = mapOf(place).at;
  const note = (key, ch, bestText) => { addRetry([{ place, key, choice: ch, best: bestText }]); setPractice(place, { wrong: [...new Set([...getData().practice[place].wrong, key])] }); };

  const answer = (c) => {
    setChoice(c); setPhase('back');
    if (c.t === n.best.t) dropRetry(place, n.id); else note(n.id, c.t, n.best.t);
  };
  const doneNpc = () => {
    setMiss(null); setPeek(false);
    if (s.step + 1 < npcs.length) { setPractice(place, { step: s.step + 1 }); setPhase('map'); return; }
    const wrong = s.wrong.map((key) => getData().retry.find((r) => r.place === place && r.key === key)).filter(Boolean);
    setPractice(place, { on: false, step: 0, wrong: [], sur: null, done: s.done + 1, clean: !wrong.length });
    setEnd(wrong); setPhase('end');
  };
  const taskDone = (list) => {
    setSlips(list); setPhase('taskback');
    if (list.length) note(`${n.id}-task`, list[0], cfg.best); else dropRetry(place, `${n.id}-task`);
  };
  const go = (id) => {
    if (id === n.id) { sfx('tap'); setPhase(s.sur && !s.sur.seen && s.sur.at === n.id ? 'sur' : 'talk'); return; }
    if (npcs.findIndex((x) => x.id === id) < s.step) return;
    sfx('bad'); setMiss(id);
  };
  const top = <div className="v-top" style={{ padding: '0 8px' }}><IconButton n="x" label="그만두기" onClick={() => setQuit(true)} /><Dashes n={s.step + 1} all={npcs.length} /><span style={{ width: 44 }} /></div>;

  let body;
  if (phase === 'end') body = <End place={place} wrong={end} count={npcs.length} onAgain={onFresh} onRetry={onRetry} />;
  else if (phase === 'sur') body = <Surprise place={place} id={s.sur.id} real={s.mode === 'real'} onQuit={() => setQuit(true)} onDone={() => { setPractice(place, { sur: { ...s.sur, seen: true } }); setPhase('talk'); }} />;
  else if (phase === 'talk') body = <Talk npc={n} hint={s.mode === 'hint'} top={top} onAnswer={answer} />;
  else if (phase === 'back') body = <Feedback npc={n} choice={choice} top={top} onNext={() => (cfg ? setPhase('task') : doneNpc())} />;
  else if (phase === 'task') body = <Task cfg={cfg} onQuit={() => setQuit(true)} onSkip={doneNpc} onDone={taskDone} />;
  else if (phase === 'taskback') body = <TaskEnd cfg={cfg} miss={slips} top={top} onNext={doneNpc} />;
  else {
    body = (
      <main className="screen v white">{top}
        <div className="scroll v-body no-zoom"><h1 style={{ fontSize: 21, paddingTop: 6 }}>다음은 어디로 갈까요?</h1>
          <Map3D key={place} mapId={place} ids={npcs.map((x) => x.id)} label={`${placeOf(place).name} 지도`} height={430} onPick={go}
            pins={npcs.map((x, i) => ({ id: x.id, text: at[x.id].label, tone: i < s.step ? 'done' : x.id === miss ? 'bad' : '', badge: i < s.step ? <Icon n="check" size={12} /> : null }))} />
          <div aria-live="polite">{miss && <p className="note">{at[miss].label}보다 먼저 들를 곳이 있어요.<br />다시 골라 볼까요?</p>}</div>
          {s.mode === 'hint' && (peek ? <p className="hint" style={{ marginTop: 12 }}><Icon n="bulb" size={17} />이번에 할 일은 "{n.m}"예요.</p> : <button type="button" className="link" onClick={() => setPeek(true)}>힌트 보기</button>)}</div>
      </main>
    );
  }
  return <>{body}{quit && <QuitSheet saved onClose={() => setQuit(false)} onStop={() => nav('/app/practice')} />}</>;
}

// 다시 볼 것만 이어서 (지도 없이 대화·체험만)
export function Again({ list, place }) {
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState(list[0].task ? 'task' : 'talk');
  const [choice, setChoice] = useState(null);
  const [slips, setSlips] = useState([]);
  const [quit, setQuit] = useState(false);
  const [wrong, setWrong] = useState([]);
  const [turn, setTurn] = useState(list);
  const r = turn[i]; const n = npcOf(r.place.id, r.npc); const cfg = TASKS[r.place.id]?.[r.npc];
  const start = (l) => { setTurn(l); setI(0); setWrong([]); setPhase(l[0].task ? 'task' : 'talk'); };
  const judge = (good, ch, bestText) => {
    if (good) { dropRetry(r.place.id, r.key); return; }
    const x = { place: r.place.id, key: r.task ? r.key : n.id, choice: ch, best: bestText };
    addRetry([x]); setWrong((w) => [...w, x]);
  };
  const next = () => { if (i + 1 < turn.length) { setI(i + 1); setPhase(turn[i + 1].task ? 'task' : 'talk'); } else setPhase('end'); };
  const top = <div className="v-top" style={{ padding: '0 8px' }}><IconButton n="x" label="그만두기" onClick={() => setQuit(true)} /><Dashes n={i + 1} all={turn.length} /><span style={{ width: 44 }} /></div>;
  const body = phase === 'end' ? <End place={wrong.length ? null : place} wrong={wrong} count={turn.length} onAgain={() => nav('/app/practice')} onRetry={start} />
    : phase === 'talk' ? <Talk key={i} npc={n} hint top={top} onAnswer={(c) => { setChoice(c); setPhase('back'); judge(c.t === n.best.t, c.t, n.best.t); }} />
      : phase === 'back' ? <Feedback npc={n} choice={choice} top={top} onNext={next} />
        : phase === 'task' ? <Task key={i} cfg={cfg} onQuit={() => setQuit(true)} onSkip={next} onDone={(l) => { setSlips(l); setPhase('taskback'); judge(!l.length, l[0], cfg.best); }} />
          : <TaskEnd cfg={cfg} miss={slips} top={top} onNext={next} />;
  return <>{body}{quit && <QuitSheet onClose={() => setQuit(false)} onStop={() => nav('/app/records/retry')} />}</>;
}

// 기록 > 다시 볼 것에서 시작
export function PracticeRetry() {
  const [list] = useState(() => getData().retry.map(retryInfo).filter((r) => r?.npc));
  return list.length ? <Again list={list} /> : <Navigate to="/app/records/retry" replace />;
}

export function PracticePlace() {
  const { place } = useParams();
  const [on, setOn] = useState(() => !!getData().practice[place]?.on);
  const [round, setRound] = useState(0);
  const [again, setAgain] = useState(null);
  if (!placeOf(place)) return <Navigate to="/app/practice" replace />;
  if (again) return <Again list={again} place={place} />;
  if (!on) return <PracticeHome first={place} onStarted={() => setOn(true)} />;
  return <Run key={round} place={place} onFresh={() => { begin(place, getData().practice[place].mode); setRound(round + 1); }} onRetry={setAgain} />;
}
