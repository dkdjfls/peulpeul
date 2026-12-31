// 손으로 해보기 (시안 07). 끝나면 onDone(실수 설명 목록)을 불러요
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, IconButton } from '../ui.jsx';
import Map3D from '../map/Map3D.jsx';
import { buildKiosk, pickCase } from './kiosk.js';
import { shuffle } from '../practice.js';
import { sfx } from '../../sound.js';
import funeral from '../../assets/3d/big/funeral.webp';
import vote from '../../assets/3d/big/vote.webp';
import court from '../../assets/3d/big/court.webp';
import er from '../../assets/3d/big/er.webp';
import idcard from '../../assets/3d/idcard.webp';
import phone from '../../assets/3d/phone.webp';
import doctor from '../../assets/3d/doctor.webp';
import man from '../../assets/3d/man.webp';
import woman from '../../assets/3d/woman.webp';
import basket from '../../assets/3d/basket.webp';
import incense from '../../assets/3d/incense.webp';
import burner from '../../assets/3d/burner.webp';
import match from '../../assets/3d/match.webp';
import handsR from '../../assets/3d/handsR.webp';
import handsL from '../../assets/3d/handsL.webp';
import bowImg from '../../assets/3d/bow.webp';
import backpack from '../../assets/3d/backpack.webp';
import cockpit from '../../assets/3d/cockpit.webp';
import suitcase from '../../assets/3d/suitcase.webp';
import trash from '../../assets/3d/trash.webp';

const flat = (s) => s.replace(/\n/g, ' ');

// 실수와 알림 글을 같이 다뤄요. tell(글, 맞음?)
function useSteps() {
  const miss = useRef([]);
  const [msg, setMsg] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    msg, miss: miss.current,
    good: (text) => { sfx('tap'); setMsg({ ok: true, text }); },
    bad: (text) => { miss.current.push(text); sfx('bad'); setMsg({ ok: false, text, n: miss.current.length }); },
    clear: () => setMsg(null),
    later: (f, ms = 900) => { clearTimeout(timer.current); timer.current = setTimeout(f, ms); },
  };
}
const Msg = ({ m }) => <div className="t-msg" role="status">{m && <p key={m.n || m.text} className={m.ok ? '' : 'no'}><i><Icon n={m.ok ? 'check' : 'x'} size={14} /></i>{m.text}</p>}</div>;

function Frame({ title, sub, grad, onQuit, onSkip, foot, m, children }) {
  return (
    <main className={`screen v ${grad ? 'grad2' : 'white'}`}>
      <div className="v-top" style={{ padding: '0 8px' }}><IconButton n="x" label="그만두기" onClick={onQuit} /><strong style={{ fontSize: 15 }}>손으로 해보기</strong><button type="button" className="link" style={{ width: 64 }} onClick={onSkip}>건너뛰기</button></div>
      <div className="scroll v-body"><h1 style={{ fontSize: 21, paddingTop: 6 }}>{title}</h1>{sub && <p className="sub" style={{ marginTop: 3 }}>{sub}</p>}{children}</div>
      <div className="v-foot">{m !== undefined && <Msg m={m} />}{foot}</div>
    </main>
  );
}

// ---------- 부의금 봉투 ----------
const WORDS = [['賻儀', '부의', true], ['謹弔', '근조', true], ['祝結婚', '축 결혼', '축(祝)은 결혼식처럼 기쁜 일에 쓰는 말이에요.'], ['祝發展', '축 발전', '개업이나 승진을 축하할 때 쓰는 말이에요.'], ['謝禮', '사례', '고마움의 답례로 주는 봉투에 쓰는 말이에요.']];
const SPOTS = [['오른쪽 위', 82, 23], ['가운데', 50, 52], ['왼쪽 아래', 19, 91, true], ['오른쪽 아래', 82, 91]];
const PUT = [{ id: 'host', text: '상주에게 직접 건네기', why: '부의금은 상주에게 직접 건네지 않고 부의함에 내요.', at: { x: 330, y: 215 } }, { id: 'box', text: '부의함에 넣기', at: { x: 330, y: 318 } }, { id: 'book', text: '조객록 사이에 끼워 두기', why: '조객록은 이름만 쓰는 곳이에요. 봉투는 부의함에 넣어요.', at: { x: 268, y: 378, below: true } }];
function EnvelopeTask({ onDone, ...p }) {
  const t = useSteps();
  const [at, setAt] = useState('front');
  const [word, setWord] = useState('');
  if (at === 'front') {
    return (
      <Frame {...p} title="봉투 앞면에 뭐라고 쓸까요?" sub="가운데에 세로로 써요." m={t.msg}>
        <div className="envelope"><span className={`slot ${word ? 'on' : ''}`}>{word || '?'}</span></div>
        <div className="words">{WORDS.map(([h, k, w]) => <button key={k} type="button" disabled={!!word} onClick={() => { if (w === true) { setWord(h); t.good(`앞면에 ${k}라고 썼어요.`); t.later(() => setAt('back')); } else t.bad(w); }}><b>{h}</b><small>{k}</small></button>)}</div>
      </Frame>
    );
  }
  if (at === 'back') {
    return (
      <Frame {...p} title="이름은 어디에 쓸까요?" sub="봉투 뒷면이에요. 자리를 눌러 보세요." m={t.msg}>
        <div className="envelope back">{SPOTS.map(([k, x, y, ok]) => <button key={k} type="button" className="dotpin" style={{ left: `${x}%`, top: `${y}%` }} onClick={() => { if (ok) { t.good('왼쪽 아래에 이름을 썼어요.'); t.later(() => setAt('put')); } else t.bad('이름은 봉투 뒷면 왼쪽 아래에 써요.'); }}>{k}</button>)}</div>
      </Frame>
    );
  }
  return (
    <Frame {...p} title="다 쓴 봉투, 어디에 낼까요?" sub="접수대 앞이에요." m={t.msg}>
      <div className="map-card" style={{ marginBottom: 8 }}><Map3D mapId="funeral" ids={['guide', 'desk', 'altar', 'host', 'helper']} focus="desk" height={400} label="접수대 앞 지도" pins={PUT.map((x) => ({ id: x.id, text: x.text, at: x.at }))}
        onPick={(id) => { const x = PUT.find((q) => q.id === id); if (x.why) t.bad(x.why); else { t.good('부의함에 넣고 조객록에 이름을 남겼어요.'); t.later(() => onDone(t.miss)); } }} /></div>
    </Frame>
  );
}

// ---------- 분향과 절 ----------
function RitualTask({ onDone, ...p }) {
  const t = useSteps();
  const [at, setAt] = useState('candle'); // candle → take → fire → place → me → hands → bow
  const [me, setMe] = useState('');
  const [bows, setBows] = useState(0);
  const [down, setDown] = useState(0);
  const shake = useRef({ x: null, dir: 0, n: 0 });
  const [swing, setSwing] = useState(0);
  const out = () => { t.good('손으로 흔들어 불꽃을 껐어요. 연기만 나요.'); setAt('place'); };
  if (at === 'fire') {
    const move = (e) => {
      const s = shake.current; if (!e.buttons) return; if (s.x === null) { s.x = e.clientX; return; }
      const d = e.clientX - s.x; if (Math.abs(d) < 14) return; const dir = Math.sign(d);
      if (dir !== s.dir) { s.n += 1; s.dir = dir; setSwing(s.n); } s.x = e.clientX; if (s.n >= 5) out();
    };
    return (
      <Frame {...p} grad title="향에 붙은 불꽃을 꺼 주세요" sub="어떻게 끌까요? 향을 잡고 좌우로 흔들어도 돼요." m={t.msg}
        foot={<div className="pair even"><button type="button" className="cta light" onClick={out}>좌우로 흔들기</button><button type="button" className="cta light" onClick={() => { t.bad('향불을 입으로 불면 실례예요. 손으로 가볍게 흔들어 꺼요.'); setAt('place'); }}>입으로 불기</button></div>}>
        <div className="stick" onPointerDown={() => { shake.current.x = null; }} onPointerMove={move}><img src={match} alt="불꽃이 붙은 향" draggable={false} style={{ rotate: `${swing % 2 ? 14 : swing ? -14 : 0}deg` }} /></div>
      </Frame>
    );
  }
  if (at === 'me') return <Frame {...p} title="절하기 전에 손을 모아요" sub="손 모양이 달라서 먼저 물어볼게요." m={t.msg}><div className="cards2">{[['m', '남자', man], ['f', '여자', woman]].map(([id, k, img]) => <button key={id} type="button" onClick={() => { setMe(id); t.clear(); setAt('hands'); }}><img src={img} alt="" />{k}</button>)}</div></Frame>;
  if (at === 'hands') {
    const right = me === 'm' ? 'R' : 'L';
    return <Frame {...p} title="조문할 때는 어느 손이 위일까요?" sub="내 손을 내려다본 모습이에요." m={t.msg}>
      <div className="hands">{[['R', '오른손이 위', handsR], ['L', '왼손이 위', handsL]].map(([id, k, img]) => <button key={id} type="button" onClick={() => { if (id === right) { t.good(`맞아요. ${me === 'm' ? '남자는 오른손' : '여자는 왼손'}을 위로 해요.`); setAt('bow'); } else t.bad('조문할 때는 평소와 반대예요. 남자는 오른손, 여자는 왼손이 위로 가요.'); }}><img src={img} alt="" />{k}</button>)}</div></Frame>;
  }
  if (at === 'bow') {
    const end = () => { if (bows !== 2) t.bad(bows < 2 ? '영정에는 두 번 절해요.' : `${bows}번 절했어요. 영정에는 두 번 절해요.`); else t.good('두 번 절하고 한 걸음 물러났어요.'); t.later(() => onDone(t.miss)); };
    return <Frame {...p} grad title="영정을 향해 절해 주세요" sub="다 했다고 생각하면 마쳐요." m={t.msg}
      foot={<div className="pair even"><button type="button" className="cta light" onClick={() => { setBows(bows + 1); setDown(down + 1); t.clear(); sfx('tap'); }}>{bows ? '한 번 더 절하기' : '절하기'}</button><button type="button" className="cta" onClick={end}>마치기</button></div>}>
      <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}><img key={down} src={bowImg} alt="" className={down ? 'bowing' : ''} style={{ width: 350 }} /></div>
      <div className="glass" aria-live="polite" style={{ marginTop: 0 }}><small>지금까지</small><b>{bows ? `${bows}번 절했어요` : '아직 절하지 않았어요'}</b></div></Frame>;
  }
  const tap = (id) => {
    if (at === 'candle') return id === 'candle' ? (t.good('촛불이 켜졌어요. 이제 향을 집어요.'), setAt('take')) : t.bad('초가 꺼져 있어요. 초부터 켜요.');
    if (at === 'take') return id === 'incense' ? (t.good('향에 불이 붙었어요.'), setAt('fire')) : t.bad(id === 'candle' ? '촛불은 끄지 않고 그대로 둬요.' : '향에 불을 붙인 다음 꽂아요.');
    if (id !== 'burner') return t.bad(id === 'candle' ? '향은 촛대가 아니라 향로에 꽂아요.' : '향은 하나면 충분해요.');
    t.good('향로에 바르게 꽂았어요.'); return t.later(() => { t.clear(); setAt('me'); });
  };
  return (
    <Frame {...p} grad title={at === 'place' ? '연기가 나는 향을 꽂아요' : '향을 하나 집어 불을 붙여요'} sub="초, 향, 향로를 차례로 눌러 보세요." m={t.msg}>
      <div className="altar">{[['candle', '초', funeral, at !== 'candle'], ['incense', '향', incense, at === 'place'], ['burner', '향로', burner, false]].map(([id, k, img, on]) => <button key={id} type="button" onClick={() => tap(id)}>{on && <span className="tick2 on"><Icon n="check" size={14} /></span>}<img src={img} alt="" className={id === 'candle' ? 'clear' : ''} style={id === 'candle' && at === 'candle' ? { filter: 'saturate(.2)' } : undefined} />{k}</button>)}</div>
    </Frame>
  );
}

// ---------- 짐 나누기 ----------
const BAG = { cabin: ['들고 타기', backpack], checked: ['부치기', suitcase], no: ['가져갈 수 없음', trash] };
function SortTask({ cfg, onDone, ...p }) {
  const t = useSteps();
  const [put, setPut] = useState({});
  const [pick, setPick] = useState('');
  const [over, setOver] = useState(false);
  const pool = cfg.items.filter((x) => !put[x.id]);
  const name = cfg.items.find((x) => x.id === pick)?.l;
  const end = () => { const w = cfg.items.filter((x) => !x.ok.includes(put[x.id])); w.forEach((x) => t.miss.push(x.why)); setOver(true); sfx(w.length ? 'bad' : 'ok'); t.later(() => onDone(t.miss), w.length ? 1300 : 700); };
  return (
    <Frame {...p} title="짐을 나눠 담아 보세요" sub={pick ? `${name}, 어디에 넣을까요?` : pool.length ? '물건을 누르고, 넣을 곳을 눌러요.' : '잘못 넣은 것은 눌러서 다시 꺼낼 수 있어요.'} foot={<button type="button" className="cta" disabled={pool.length > 0 || over} onClick={end}>다 담았어요</button>}>
      <div className="chips3">{pool.map((x) => <button key={x.id} type="button" aria-pressed={pick === x.id} onClick={() => setPick(pick === x.id ? '' : x.id)}>{x.l}</button>)}</div>
      <div className="bags">{cfg.bins.map((b) => (
        <div key={b.id} className={`bag ${b.id === 'no' ? 'no' : ''} ${pick ? 'ready' : ''}`}>
          <button type="button" className="bagtop" disabled={!pick} aria-label={pick ? `${name}, ${BAG[b.id][0]}에 넣기` : BAG[b.id][0]} onClick={() => { setPut({ ...put, [pick]: b.id }); setPick(''); sfx('tap'); }}><img src={BAG[b.id][1]} alt="" /><b>{BAG[b.id][0]}</b></button>
          {cfg.items.filter((x) => put[x.id] === b.id).map((x) => <button key={x.id} type="button" disabled={over} className={over && !x.ok.includes(b.id) ? 'wrong' : ''} aria-label={`${x.l} 다시 꺼내기`} onClick={() => { const n = { ...put }; delete n[x.id]; setPut(n); }}>{x.l}</button>)}
        </div>))}</div>
    </Frame>
  );
}

// ---------- 모두 고르기 ----------
const PICK = { '보안검색 · 바구니에 꺼낼 것': ['바구니에 따로 꺼낼 것은?', basket], '분류 간호사에게 알릴 것': ['간호사에게 꼭 말할 것은?', doctor], '응시 접수 · 서류 챙기기': ['접수 창구에 낼 것은?', idcard] };
function PickTask({ cfg, onDone, ...p }) {
  const t = useSteps();
  const [on, setOn] = useState([]);
  const list = useMemo(() => shuffle(cfg.items), [cfg]);
  const [title, img] = PICK[cfg.title];
  const end = () => { cfg.items.forEach((x) => { if (x.ok && !on.includes(x.id)) t.miss.push(`"${x.l}"도 골라야 해요.`); if (!x.ok && on.includes(x.id)) t.miss.push(x.why); }); onDone(t.miss); };
  return (
    <Frame {...p} title={title} sub="모두 골라 주세요." foot={<button type="button" className="cta" disabled={!on.length} onClick={end}>다 골랐어요</button>}>
      <img src={img} alt="" style={{ height: 124, objectFit: 'contain', margin: '10px auto 12px' }} />
      <div className="card2" style={{ padding: '2px 18px' }}>{list.map((x) => <button key={x.id} type="button" role="checkbox" aria-checked={on.includes(x.id)} className="check pickrow" onClick={() => setOn(on.includes(x.id) ? on.filter((k) => k !== x.id) : [...on, x.id])}><span style={{ flex: 1 }}>{x.l}{x.sub && <small style={{ display: 'inline', marginLeft: 6 }}>{x.sub}</small>}</span><span className={`tick2 ${on.includes(x.id) ? 'on' : ''}`}><Icon n="check" size={16} /></span></button>)}</div>
    </Frame>
  );
}

// ---------- 명부에서 내 칸 찾기 ----------
function RollTask({ cfg, onDone, ...p }) {
  const t = useSteps();
  const [done, setDone] = useState(false);
  return (
    <Frame {...p} title="명부에서 내 칸을 찾아요" sub="나는 김하늘, 2006년 3월 15일생이에요." m={t.msg}>
      <img src={vote} alt="" style={{ height: 150, objectFit: 'contain', margin: '12px auto' }} />
      <table className="roll card2"><caption>선거인명부</caption><thead><tr><th>이름</th><th>생년월일</th><th>서명</th></tr></thead><tbody>{cfg.items.map((x) => <tr key={x.id}><td><b>{x.cells[0]}</b></td><td>{x.cells[1]}</td><td><button type="button" disabled={done} aria-label={`${x.cells.join(', ')} 서명 칸`} onClick={() => { if (x.ok) { setDone(true); t.good('내 칸에 서명했어요.'); t.later(() => onDone(t.miss)); } else t.bad(x.why); }}>{done && x.ok ? '김하늘' : ''}</button></td></tr>)}</tbody></table>
    </Frame>
  );
}

// ---------- 기표하고 접기 ----------
const CANDS = [['1', '가람당', '김가람'], ['2', '나래당', '이나래'], ['3', '다온당', '박다온'], ['4', '무소속', '최라온']];
const Mark = () => <svg width="34" height="34" viewBox="-14 -14 28 28" aria-hidden="true" className="pop-up"><circle r="12" fill="none" stroke="#D2302A" strokeWidth="2.4" /><path d="M-1-8V8M-1-1 5 3" stroke="#D2302A" strokeWidth="2.4" fill="none" strokeLinecap="round" /></svg>;
function StampTask({ onDone, ...p }) {
  const t = useSteps();
  const [on, setOn] = useState([]);
  const [fold, setFold] = useState('');
  const end = (inside) => { setFold(inside ? 'in' : 'out'); if (on.length > 1) t.miss.push('두 명에게 찍으면 무효표예요.'); if (!inside) t.miss.push('찍은 면이 밖으로 보이게 접었어요. 안으로 접어야 비밀이 지켜져요.'); t.later(() => onDone(t.miss), 800); };
  const last = fold !== '';
  return (
    <Frame {...p} title={last ? '찍은 면이 안 보이게 접어 주세요' : '한 명에게만 도장을 찍어요'} sub={last ? '어느 쪽으로 접을까요?' : '오른쪽 칸 안을 눌러 주세요.'} m={t.msg}
      foot={last ? <div className="pair even"><button type="button" className="cta light" onClick={() => end(false)}>밖으로 접기</button><button type="button" className="cta" onClick={() => end(true)}>안으로 접기</button></div>
        : <div className="pair"><button type="button" className="cta light" onClick={() => t.bad('기표소 안에서 투표지를 촬영하면 법으로 처벌받아요.')}>사진 찍기</button><button type="button" className="cta" disabled={!on.length} onClick={() => { t.clear(); setFold('ask'); }}>다 찍었어요</button></div>}>
      <div style={{ flex: 1, display: 'grid', alignItems: 'center' }}><div className={`ballot ${fold}`}><b>○○선거 투표용지</b>{CANDS.map(([n, party, name]) => <div key={n}><i>{n}</i><small>{party}</small><strong>{name}</strong><button type="button" disabled={last || on.includes(n)} aria-label={`${n}번 ${name} 기표 칸${on.includes(n) ? ', 찍었어요' : ''}`} onClick={() => { setOn([...on, n]); t.good(on.length ? '도장을 또 찍었어요.' : '도장을 찍었어요.'); }}>{on.includes(n) && <Mark />}</button></div>)}</div></div>
    </Frame>
  );
}

// ---------- 순서대로 누르기 ----------
// 운전석 그림(assets/3d/cockpit.webp, 350x470) 위 이름표 자리. 그림은 scripts/cockpit.html 의 3D 장면으로 만들었어요
const SEAT = { mirrorRoom: [175, 87], mirrorL: [54, 170], mirrorR: [296, 170], signalL: [54, 242], wiper: [228, 242], start: [300, 258], steer: [129, 311], gear: [308, 330], belt: [51, 376], brake: [122, 432], accel: [196, 432], pbrake: [286, 420], seat: [42, 446], shoulder: [68, 34] };
const SEAT_NAME = { mirrorL: '왼쪽 미러', mirrorR: '오른쪽 미러', signalL: '방향지시등', start: '시동', seat: '좌석', brake: '브레이크', accel: '가속', shoulder: '고개 돌려 보기' };
const SEQ = { '기능시험 · 출발 준비': ['출발할 준비를 해 보세요'], '도로주행 · 왼쪽 차로로 바꾸기': ['왼쪽 차로로 옮겨 보세요'], '자동출입국심사대 통과하기': ['자동출입국심사대를 통과해 보세요', idcard], '증인으로 법정에 서기': ['증인으로 불렸어요', court] };
function SequenceTask({ cfg, onDone, ...p }) {
  const t = useSteps();
  const [done, setDone] = useState([]);
  const [title, img] = SEQ[cfg.title];
  const parts = useMemo(() => shuffle(cfg.parts), [cfg]);
  const step = cfg.order.findIndex((o) => o.ids.some((id) => !done.includes(id)));
  const say = cfg.order[step]?.say;
  const over = step < 0;
  const tap = (x) => {
    if (over || done.includes(x.id)) return;
    if (!cfg.order[step].ids.includes(x.id)) { t.bad(cfg.why[x.id] || '지금 할 일이 아니에요.'); return; }
    const next = [...done, x.id]; setDone(next); t.good(x.ok || '잘했어요.');
    if (cfg.order.every((o) => o.ids.every((id) => next.includes(id)))) t.later(() => onDone(t.miss), 1100);
  };
  return (
    <Frame {...p} title={title} sub="할 일을 순서대로 눌러요." m={t.msg} foot={say ? <p className="order">{say}</p> : null}>
      {!img ? (
        <div className="seat"><img src={cockpit} alt="" />{cfg.parts.filter((x) => SEAT[x.id]).map((x) => <button key={x.id} type="button" className={done.includes(x.id) ? 'on' : ''} style={{ left: `${SEAT[x.id][0] / 3.5}%`, top: `${SEAT[x.id][1] / 4.7}%` }} aria-pressed={done.includes(x.id)} onClick={() => tap(x)}>{done.includes(x.id) && <Icon n="check" size={13} />}{x.label === '주행 중' ? x.label : SEAT_NAME[x.id] || flat(x.label)}</button>)}</div>
      ) : (
        <><img src={img} alt="" style={{ height: 140, objectFit: 'contain', margin: '14px auto 16px' }} />
          <div className="orderlist">{parts.map((x) => { const k = done.indexOf(x.id); return <button key={x.id} type="button" className={k >= 0 ? 'on' : ''} onClick={() => tap(x)}>{k >= 0 && <i>{k + 1}</i>}{flat(x.label)}</button>; })}</div></>
      )}
    </Frame>
  );
}

// ---------- 키오스크 ----------
const KIMG = { home: er, visit: er, id: idcard, confirm: idcard, sym: doctor, time: doctor, agree: phone, rrn: idcard, pno: idcard };
function KioskTask({ cfg: raw, onDone, ...p }) {
  const t = useSteps();
  const [c] = useState(() => pickCase(raw.cases));
  const cfg = useMemo(() => buildKiosk(raw, c), [raw, c]);
  const [sid, setSid] = useState('home');
  const [num, setNum] = useState('');
  const [scan, setScan] = useState(false);
  const s = cfg.screens[sid];
  const go = (to) => { t.clear(); setSid(to); setNum(''); sfx('tap'); };
  const press = (b) => { if (b.finish) onDone(t.miss); else if (b.to) go(b.to); else t.bad(b.why); };
  const key = (k) => {
    if (k === '지움') setNum(num.slice(0, -1));
    else if (k !== '확인') setNum((num + k).slice(0, s.target.length));
    else if (num === s.target) go(s.next); else { t.bad(s.why); setNum(''); }
  };
  return (
    <Frame {...p} title="키오스크로 접수해요" m={t.msg}>
      <div className="story"><b>{c.name} 님</b>{c.first ? '은 이 병원에 처음 왔어요.' : `은 와 본 적 있는 병원이에요. 환자번호 ${c.patientNo}`}<br />{c.story}. 신분증 {c.rrn}</div>
      <div className="kiosk"><header><span>{cfg.brand}</span><span>{s.step}</span></header>
        <div className="in"><b>{s.prompt}</b>
          {KIMG[sid] && <img src={KIMG[sid]} alt="" style={s.type === 'keypad' ? { height: 60 } : undefined} />}
          {sid === 'done' && <span className="big-ok pop-up"><Icon n="check" size={44} /></span>}
          {s.type === 'scan' && <button type="button" className="scan" disabled={scan} onClick={() => { setScan(true); t.later(() => { setScan(false); go(s.next); }, 1000); }}><img src={idcard} alt="" className={scan ? 'lay' : ''} />{scan ? '신분증을 읽고 있어요' : '신분증을 눌러 보세요'}</button>}
          {s.type === 'keypad' && <><div className="nums" aria-label={`입력한 번호 ${num}`} role="img">{Array.from({ length: s.target.length }, (_, i) => <i key={i} className={num[i] ? 'on' : ''}>{num[i]}</i>)}</div><div className="pad">{[...'123456789', '지움', '0', '확인'].map((k) => <button key={k} type="button" className={k === '확인' ? 'go' : ''} onClick={() => key(k)}>{k}</button>)}</div></>}
          {s.btns && <div className={`kbtn ${s.grid ? 'two' : ''}`}>{s.btns.map((b) => <button key={b.l} type="button" className={b.finish ? 'cta' : ''} onClick={() => press(b)}>{b.finish ? '접수증 받기' : b.l}</button>)}</div>}</div></div>
    </Frame>
  );
}

const KINDS = { envelope: EnvelopeTask, ritual: RitualTask, sort: SortTask, pick: PickTask, stamp: StampTask, sequence: SequenceTask, kiosk: KioskTask };
export default function Task(props) {
  const C = props.cfg.single ? RollTask : KINDS[props.cfg.type];
  return <C {...props} />;
}
