// 방문 만들기: 어디 · 언제 · 무엇 (시안 01-03~06, 02-01)
import { useState } from 'react';
import { Icon } from './ui.jsx';
import { DateSheet, PlaceSheet, PurposeSheet } from './sheets/pickers.jsx';
import { placeOf, purposeOf } from '../data/visitPlaces.js';
import { addVisit } from '../store.js';
import { dateText } from '../visits.js';
import mascot from '../assets/3d/mascot.webp';

const Row = ({ k, v, onClick }) => (
  <button type="button" className="row" onClick={onClick}><span className="k">{k}</span><span className={`val ${v ? '' : 'none'}`}>{v || '골라 주세요'}</span><span style={{ color: 'var(--muted)', display: 'flex' }}><Icon n="next" size={18} /></span></button>
);

export default function MakeVisit({ title = '어디 가는지 알려 주세요', inline = false, onMade }) {
  const [place, setPlace] = useState(null);
  const [date, setDate] = useState(undefined); // undefined: 안 고름, null: 아직 몰라요
  const [variant, setVariant] = useState('a');
  const [open, setOpen] = useState('');
  const ready = place && date !== undefined;
  const cta = <button type="button" className="cta" disabled={!ready} onClick={() => onMade(addVisit({ place, date, variant }))}>방문 만들기</button>;
  return (
    <>
      <div className="scroll v-body" style={{ alignItems: 'stretch' }}>
        <img key={place || 'm'} className="float pop-up" src={place ? placeOf(place).img : mascot} alt="" style={{ width: 150, height: 150, objectFit: 'contain', margin: '20px auto 22px' }} />
        <h1 style={{ textAlign: 'center', fontSize: 20, marginBottom: 20 }}>{ready ? '이렇게 갈까요?' : title}</h1>
        <div className="card2 rows">
          <Row k="어디" v={place && placeOf(place).name} onClick={() => setOpen('place')} />
          <Row k="언제" v={date === undefined ? '' : date === null ? '아직 몰라요' : dateText(date)} onClick={() => setOpen('date')} />
          {place && <Row k="무엇" v={purposeOf(place, variant).go} onClick={() => setOpen('purpose')} />}
        </div>
        {inline && <div style={{ marginTop: 16 }}>{cta}</div>}
      </div>
      {!inline && <div className="v-foot">{cta}</div>}
      {open === 'place' && <PlaceSheet value={place} onClose={() => setOpen('')} onPick={(p) => { if (p !== place) setVariant('a'); setPlace(p); setOpen(date === undefined ? 'date' : ''); }} />}
      {open === 'date' && <DateSheet value={date} onClose={() => setOpen('')} onPick={(d) => { setDate(d); setOpen(''); }} />}
      {open === 'purpose' && <PurposeSheet place={place} value={variant} onClose={() => setOpen('')} onPick={(x) => { setVariant(x); setOpen(''); }} />}
    </>
  );
}
