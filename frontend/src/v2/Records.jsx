// 기록 · 다시 볼 것 · 돌발 카드 (시안 09-01~05)
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, IconButton, Nav } from './ui.jsx';
import { CardImg } from './Practice.jsx';
import { ALL_CARDS, retryInfo } from './practice.js';
import { npcsOf } from '../data/people.js';
import { PLACES, placeOf } from '../data/visitPlaces.js';
import { SURPRISES } from '../data/surprises.js';
import { dropRetry, useData } from '../store.js';
import capsule from '../assets/3d/capsule.webp';

const useRecords = () => {
  const d = useData();
  const cards = ALL_CARDS.filter((c) => d.cards[c.id]).map((c) => ({ ...c, ...d.cards[c.id] }));
  const known = PLACES.map((p) => {
    const went = d.visits.filter((v) => v.place === p.id && v.result).length;
    const pr = d.practice[p.id];
    return (went || pr?.done) && { ...p, note: went ? (went > 1 ? `${went}번 다녀왔어요` : '다녀왔어요') : pr.clean ? `${npcsOf(p.id).length}번 모두 말했어요` : '연습해 봤어요' };
  }).filter(Boolean);
  return { cards, known, retry: d.retry.map(retryInfo).filter(Boolean).reverse() };
};

const Card = ({ c, className = '', ...p }) => <button type="button" className={`scard ${c.place} ${className}`} {...p}><small>{placeOf(c.place).name}</small><CardImg id={c.id} size={104} /><b>{c.title}</b></button>;
const More = ({ children, onClick }) => <button type="button" className="more" onClick={onClick}><h2>{children}</h2>{onClick && <Icon n="next" size={18} />}</button>;

export function Records() {
  const nav = useNavigate();
  const { cards, known, retry } = useRecords();
  const none = !cards.length && !known.length && !retry.length;
  return (
    <main className="screen v">
      <div className="v-top"><strong style={{ fontSize: 19 }}>기록</strong><IconButton n="tune" label="설정" onClick={() => nav('/app/settings')} /></div>
      {none ? <div className="v-body" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}><h1 style={{ fontSize: 20 }}>아직 기록이 없어요</h1><p className="sub" style={{ margin: '6px 0 18px' }}>연습하거나 다녀오면 여기에 쌓여요.</p><button type="button" className="cta" style={{ width: 'auto', minHeight: 48 }} onClick={() => nav('/app/practice')}>연습하러 가기</button></div> : (
        <div className="scroll v-body">
          {cards.length > 0 && <><More onClick={() => nav('/app/records/cards')}>돌발 카드 {cards.length}장</More><button type="button" className="fan" aria-label="돌발 카드 모두 보기" onClick={() => nav('/app/records/cards')}>{cards.slice(-3).map((c) => <span key={c.id} className={`scard ${c.place}`}><small>{placeOf(c.place).name}</small><CardImg id={c.id} size={92} /><b>{c.title}</b></span>)}</button></>}
          {known.length > 0 && <><More>이제 아는 곳</More><div className="known">{known.map((p) => <div key={p.id} className="card2"><img src={p.img} alt="" /><b>{p.name}</b><small>{p.note}</small></div>)}</div></>}
          {retry.length > 0 && <><More onClick={() => nav('/app/records/retry')}>다시 볼 것 {retry.length}개</More><div className="card2 rows">{retry.slice(0, 3).map((r) => <button key={r.place.id + r.key} type="button" className="row" onClick={() => nav('/app/records/retry')}><img className="face" src={r.img} alt="" /><span className="grow"><b style={{ fontSize: 15 }}>{r.name}</b><small>{r.place.name}</small></span></button>)}</div></>}
          <p className="sub" style={{ textAlign: 'center', margin: '26px 0 0', fontSize: 13 }}>기록은 이 휴대폰에만 있어요. 앱을 지우면 모두 사라져요.</p>
        </div>
      )}
      <Nav />
    </main>
  );
}

export function Retry() {
  const nav = useNavigate();
  const { retry } = useRecords();
  const can = retry.some((r) => r.npc);
  return (
    <main className="screen v">
      <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="prev" label="뒤로" onClick={() => nav('/app/records')} /></div>
      <div className="scroll v-body">
        <h1 style={{ fontSize: 21, marginBottom: 16 }}>{retry.length ? `가기 전에 다시 볼 것 ${retry.length}개` : '다시 볼 것이 없어요'}</h1>
        {!retry.length && <p className="sub">연습에서 아쉬웠던 답이나 막혔던 단계가 여기에 모여요.</p>}
        {retry.map((r) => (
          <article key={r.place.id + r.key} className="card2 again">
            <header><div><p className="sub">{r.who}, {r.place.name}</p><b>{r.line}</b></div><img src={r.img} alt="" /></header>
            {r.choice ? <><small>{r.task ? '아쉬웠던 점' : '이렇게 답했어요'}</small><p className={r.task ? '' : 'cut'}>{r.choice}</p></> : r.from && <small>{r.from}</small>}
            <small className="y">이러면 좋아요</small><p><b>{r.best}</b></p>
            {!r.npc && <button type="button" className="link" onClick={() => dropRetry(r.place.id, r.key)}>이제 알아요</button>}
          </article>
        ))}
      </div>
      {can && <div className="v-foot"><button type="button" className="cta" onClick={() => nav('/app/practice/again')}>이것만 다시 연습하기</button></div>}
    </main>
  );
}

export function Cards() {
  const nav = useNavigate();
  const { cards } = useRecords();
  const [open, setOpen] = useState(null);
  if (open) {
    const top = open.options.find((o) => o.g === 'best');
    return (
      <main className="screen v grad2">
        <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="x" label="카드 닫기" onClick={() => setOpen(null)} /></div>
        <div className="scroll v-body" style={{ alignItems: 'center' }}><div className={`scard big pop-up ${open.place}`}><small>{placeOf(open.place).name}</small><CardImg id={open.id} size={190} /><b>{open.title}</b></div>
          <div className="glass" style={{ width: '100%', marginTop: 26 }}><small>{placeOf(open.place).name}에서 {open.count}번 만났어요</small><small style={{ color: 'var(--amber-text)', fontWeight: 700, marginTop: 10 }}>이러면 딱 좋아요</small><b>{top.t}</b><p className="sub" style={{ marginTop: 6 }}>{top.f}</p></div></div>
        <div className="v-foot"><button type="button" className="cta" onClick={() => nav(`/app/practice/${open.place}`)}>한 판 더 하기</button></div>
      </main>
    );
  }
  return (
    <main className="screen v">
      <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="prev" label="뒤로" onClick={() => nav('/app/records')} /></div>
      <div className="scroll v-body">
        <h1 style={{ fontSize: 21 }}>돌발 카드 {cards.length}장</h1><p className="sub" style={{ margin: '2px 0 18px' }}>연습하다 만난 일이 카드로 모여요.</p>
        <div className="cardgrid">{cards.map((c) => <Card key={c.id} c={c} onClick={() => setOpen(c)} />)}</div>
        <section className="card2" style={{ padding: 18, marginTop: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}><h2 style={{ flex: 1, fontSize: 17, lineHeight: 1.45 }}>{cards.length < ALL_CARDS.length ? <>아직 {ALL_CARDS.length - cards.length}장이<br />숨어 있어요</> : '카드를 모두 모았어요'}</h2><img src={capsule} alt="" style={{ width: 74 }} /></div>
          {PLACES.map((p) => { const n = cards.filter((c) => c.place === p.id).length; const all = SURPRISES[p.id].length; return <div key={p.id} className="slots"><span>{p.name}</span><span role="img" aria-label={`${all}장 중 ${n}장`}>{Array.from({ length: all }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span></div>; })}
        </section>
      </div>
    </main>
  );
}
