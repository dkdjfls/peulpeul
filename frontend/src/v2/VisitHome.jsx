// 방문 홈 (시안 02-01~05). /app 은 가장 급한 방문, /app/visit/:id 는 고른 방문을 보여줘요.
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon, IconButton, Nav, Sheet } from './ui.jsx';
import MakeVisit from './MakeVisit.jsx';
import WrongSheet from './sheets/WrongSheet.jsx';
import InfoSheet from './sheets/InfoSheet.jsx';
import { addRetry, updateVisit, useBlocked, useData } from '../store.js';
import { dateText, openVisits, packOf, stateOf, stepCount, whenText } from '../visits.js';
import { placeOf } from '../data/visitPlaces.js';
import { stepsOf } from '../data/steps.js';

// "조금 헤맸어요": 막힌 단계를 골라 다시 볼 것에 넣어요
export function LostSheet({ v, chosen = [], onClose, onDone }) {
  const [on, setOn] = useState(chosen);
  const list = stepsOf(v.place, v.variant);
  const save = () => {
    addRetry(list.filter((x) => on.includes(x.n)).map((x) => ({ place: v.place, key: `go-${v.variant}-${x.n}`, best: x.title })));
    updateVisit(v.id, { result: 'lost' }); onDone?.();
  };
  return (
    <Sheet title="어디서 헤맸나요?" sub="고른 곳은 다시 볼 것에 넣어 둘게요." onClose={onClose}>
      <div className="card2" style={{ padding: '2px 16px', marginBottom: 14 }}>
        {list.map((x) => (
          <button key={x.n} type="button" role="checkbox" aria-checked={on.includes(x.n)} className="check" style={{ minHeight: 52 }} onClick={() => setOn(on.includes(x.n) ? on.filter((k) => k !== x.n) : [...on, x.n])}>
            <span style={{ flex: 1, fontSize: 15 }}>{x.n}. {x.title}</span><span className={`tick2 ${on.includes(x.n) ? 'on' : ''}`}><Icon n="check" size={16} /></span>
          </button>
        ))}
      </div>
      <button type="button" className="cta" onClick={save}>{on.length ? `${on.length}곳 넣어 두기` : '고르지 않고 마치기'}</button>
    </Sheet>
  );
}

export const Call119 = ({ flush }) => <a className="note" href="tel:119" style={{ marginBottom: flush ? 0 : 14 }}>위급하면 지금 119에 전화하세요 <Icon n="phone" size={18} /></a>;

function Head({ v, title, onInfo, img = 84 }) {
  return (
    <button type="button" onClick={onInfo} aria-label={`${dateText(v.date)}, ${title}. 방문 정보 열기`} style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 100, padding: '4px 0 12px' }}>
      <span style={{ flex: 1 }}>
        <span className="sub" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>{v.spot?.name ? `${dateText(v.date)}, ${v.spot.name}` : dateText(v.date)}<Icon n="next" size={15} /></span>
        <span style={{ display: 'block', marginTop: 4, fontSize: 21, fontWeight: 700, letterSpacing: '-.02em', lineHeight: 1.4 }}>{title}</span>
      </span>
      {img > 0 && <img className="float" src={placeOf(v.place).img} alt="" style={{ width: img, height: img, objectFit: 'contain' }} />}
    </button>
  );
}

function Before({ v, onInfo }) {
  const nav = useNavigate();
  const go = (x) => nav(`/app/visit/${v.id}/${x}`);
  const place = placeOf(v.place).name;
  const { all, left } = packOf(v);
  const steps = stepCount(v);
  const pr = useData().practice[v.place];
  const next = left.length
    ? [left.length === all.length ? `${left.length}가지를 챙겨 주세요` : `${left.length}가지만 더 챙기면 돼요`, `${left.slice(0, 2).map((x) => x.label).join(', ')}${left.length > 2 ? ` 외 ${left.length - 2}가지` : ''}`, left.length === all.length ? '챙기기' : '마저 챙기기', 'pack']
    : !v.stepsSeen ? ['다 챙겼어요', `이제 ${steps}단계 순서를 볼까요?`, '순서 보기', 'steps'] : ['준비를 마쳤어요', '미리 연습하면 덜 떨려요', '연습하기', 'practice'];
  const open = (x) => (x === 'practice' ? nav(`/app/practice/${v.place}`) : go(x));
  const rows = [
    ['bag', '챙기기', left.length ? `${all.length}가지 중 ${all.length - left.length}가지` : '모두 챙겼어요', !left.length, 'pack'],
    ['list', '순서 보기', v.stepsSeen ? `${steps}단계를 모두 봤어요` : `${steps}단계`, v.stepsSeen, 'steps'],
    ['chat', '연습하기', pr?.on ? '하던 연습이 있어요' : pr?.done ? (pr.clean ? '모두 잘 말했어요' : '한 번 더 해 봐요') : '미리 말해 봐요', !!pr?.done && !pr.on, 'practice'],
  ];
  return (
    <>
      <Head v={v} onInfo={onInfo} title={v.date ? `${whenText(v.date)} ${place}에 가요` : `${place}에 가요`} />
      {v.place === 'er' && <Call119 />}
      <div className="card2" style={{ padding: 18 }}>
        <b style={{ fontSize: 17 }}>{next[0]}</b><p className="sub" style={{ margin: '4px 0 16px' }}>{next[1]}</p>
        <button type="button" className="cta" onClick={() => open(next[3])}>{next[2]}</button>
      </div>
      <div className="card2 track" style={{ marginTop: 14 }}>
        {rows.map(([n, name, sub, on, to]) => (
          <button key={to} type="button" onClick={() => open(to)}><span className={`dot ${on ? 'on' : ''}`}><Icon n={on ? 'check' : n} size={18} /></span><span style={{ flex: 1 }}><b>{name}</b><small>{sub}</small></span><Icon n="next" size={18} /></button>
        ))}
        <button type="button" onClick={() => go('go')}><span className="dot off"><Icon n="pin" size={18} /></span><span style={{ flex: 1 }}><b style={{ color: 'var(--muted)' }}>당일 따라가기</b><small>{v.go.step > 1 ? `${v.go.step}단계부터 이어서 해요` : v.date ? `${dateText(v.date).replace(/ .요일$/, '')}에 써요. 미리 볼 수도 있어요` : '미리 볼 수 있어요'}</small></span><Icon n="next" size={18} /></button>
      </div>
    </>
  );
}

function Today({ v, onInfo }) {
  const nav = useNavigate();
  const p = placeOf(v.place);
  return (
    <>
      <Head v={v} onInfo={onInfo} title="오늘이에요, 같이 가요" img={0} />
      {v.place === 'er' && <Call119 />}
      <img className="float pop-up" src={p.img} alt="" style={{ width: 210, height: 210, objectFit: 'contain', margin: '16px auto 30px' }} />
      <div className="card2" style={{ padding: 18 }}>
        <b style={{ fontSize: 17 }}>{p.name} {stepCount(v)}단계</b><p className="sub" style={{ margin: '4px 0 16px' }}>한 단계씩, 할 말까지 보여 드려요</p>
        <button type="button" className="cta" onClick={() => nav(`/app/visit/${v.id}/go`)}>{v.go.step > 1 ? `${v.go.step}단계부터 이어 가기` : '따라가기 시작'}</button>
      </div>
      {packOf(v).left.length > 0 && <button type="button" className="link" style={{ marginTop: 8 }} onClick={() => nav(`/app/visit/${v.id}/pack`)}>아직 {packOf(v).left.length}가지를 안 챙겼어요</button>}
    </>
  );
}

function After({ v, onInfo }) {
  const nav = useNavigate();
  const [lost, setLost] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [sent, setSent] = useState(false);
  const done = (result) => updateVisit(v.id, { result });
  return (
    <>
      <Head v={v} onInfo={onInfo} title={`${placeOf(v.place).name}, 잘 다녀오셨어요?`} />
      <div className="card2 rows">
        {[['good', '순서대로 잘했어요'], ['lost', '조금 헤맸어요'], ['different', '안내와 다른 점이 있었어요']].map(([id, name]) => (
          <button key={id} type="button" className="row" onClick={() => (id === 'different' ? setWrong(true) : id === 'lost' ? setLost(true) : done(id))}><b className="grow">{name}</b><Icon n="next" size={18} /></button>
        ))}
      </div>
      {v.go.step > 1 && v.go.step < stepCount(v) && <button type="button" className="cta light" style={{ marginTop: 14 }} onClick={() => nav(`/app/visit/${v.id}/go`)}>{v.go.step}단계부터 이어 가기</button>}
      {lost && <LostSheet v={v} chosen={[...new Set([...v.go.stuck, ...v.go.skipped])]} onClose={() => setLost(false)} />}
      {wrong && <WrongSheet place={v.place} onSent={() => setSent(true)} onClose={() => { setWrong(false); if (sent) done('different'); }} />}
    </>
  );
}

function List({ list }) {
  const nav = useNavigate();
  const sub = (v) => {
    const { left } = packOf(v);
    if (stateOf(v) === 'after') return '잘 다녀오셨어요?';
    if (left.length) return `${left[0].label}${left.length > 1 ? ` 외 ${left.length - 1}가지를` : ' 하나만'} 챙겨요`;
    return v.stepsSeen ? '미리 연습해 볼까요?' : '순서부터 천천히 볼까요?';
  };
  return (
    <>
      <p className="sub">가까운 날부터 보여 드려요</p>
      <h1 style={{ margin: '4px 0 18px', fontSize: 21 }}>방문이 {list.length}개 있어요</h1>
      {list.map((v) => (
        <button key={v.id} type="button" className="card2" style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 112, padding: '14px 18px', marginBottom: 12 }} onClick={() => nav(`/app/visit/${v.id}`)}>
          <span style={{ flex: 1 }}><b style={{ fontSize: 17 }}>{!v.date ? '날짜 미정' : stateOf(v) === 'after' ? dateText(v.date) : whenText(v.date)}, {placeOf(v.place).name}</b><span className="sub" style={{ display: 'block', marginTop: 5 }}>{sub(v)}</span></span>
          <img src={placeOf(v.place).img} alt="" style={{ width: 82, height: 82, objectFit: 'contain' }} />
        </button>
      ))}
    </>
  );
}

export default function VisitHome() {
  const nav = useNavigate();
  const { id } = useParams();
  const { visits, onboarded } = useData();
  const blocked = useBlocked();
  const [info, setInfo] = useState(false);
  if (!onboarded) return <Navigate to="/app/start" replace />;
  const list = openVisits(visits);
  const v = id ? list.find((x) => x.id === id) : list.length === 1 ? list[0] : list.find((x) => stateOf(x) === 'today');
  if (id && !v) return <Navigate to="/app" replace />;

  const st = v && stateOf(v);
  const Body = { before: Before, someday: Before, today: Today, after: After }[st];
  const others = !id && v ? list.length - 1 : 0;
  return (
    <main className={`screen v ${st === 'today' ? 'grad' : ''}`}>
      <div className="v-top" style={id ? { paddingLeft: 8 } : undefined}>
        {id ? <IconButton n="prev" label="방문 목록으로" onClick={() => nav('/app')} /> : <strong>플플</strong>}
        {!id && list.length > 0 && <IconButton n="plus" label="방문 더 만들기" onClick={() => nav('/app/new')} />}
      </div>
      {!list.length ? <MakeVisit inline title="처음 가는 곳이 생겼나요?" onMade={() => {}} /> : (
        <div className="scroll v-body">
          {blocked && <p className="note" style={{ marginBottom: 14 }}>이 브라우저에서는 기록이 저장되지 않아요. 창을 닫으면 사라져요.</p>}
          {v ? <Body v={v} onInfo={() => setInfo(true)} /> : <List list={list} />}
          {others > 0 && list.filter((x) => x !== v).map((x) => (
            <button key={x.id} type="button" className="card2 row" style={{ marginTop: 12, padding: '0 18px', borderBottom: 0 }} onClick={() => nav(`/app/visit/${x.id}`)}><b className="grow">{x.date ? dateText(x.date) : '날짜 미정'}, {placeOf(x.place).name}</b><Icon n="next" size={18} /></button>
          ))}
        </div>
      )}
      <Nav />
      {info && v && <InfoSheet key={v.id} visit={v} onClose={() => setInfo(false)} onRemoved={() => { setInfo(false); if (id) nav('/app', { replace: true }); }} />}
    </main>
  );
}

export function NewVisit() {
  const nav = useNavigate();
  return (
    <main className="screen v white">
      <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="prev" label="뒤로" onClick={() => nav('/app')} /></div>
      <MakeVisit onMade={(v) => nav(`/app/visit/${v.id}`, { replace: true })} />
    </main>
  );
}
