// 방문 정보: 바꾸기, 전화, 지도, 지우기 (시안 02-06)
import { useState } from 'react';
import { Sheet } from '../ui.jsx';
import { DateSheet, PurposeSheet } from './pickers.jsx';
import SpotSheet from './SpotSheet.jsx';
import { placeOf, purposeOf } from '../../data/visitPlaces.js';
import { cleanSpot, removeVisit, updateVisit } from '../../store.js';
import { dateText } from '../../visits.js';

const Line = ({ k, v, onClick, label }) => (
  <div className="row" style={{ minHeight: 66 }}>
    <span className="grow"><span className="k">{k}</span><b>{v}</b></span>
    <button type="button" onClick={onClick} aria-label={label} style={{ minHeight: 44, padding: '0 16px', borderRadius: 999, background: '#FFFFFF', boxShadow: 'var(--card-shadow)', fontSize: 14, fontWeight: 600 }}>바꾸기</button>
  </div>
);

export default function InfoSheet({ visit: v, onClose, onRemoved }) {
  const [open, setOpen] = useState('');
  const place = placeOf(v.place);
  const back = () => setOpen('');
  const save = (patch) => { updateVisit(v.id, patch); setOpen(''); };

  if (open === 'spot') return <SpotSheet visit={v} onClose={back} onPick={(p) => save({ spot: cleanSpot(p) })} />;
  if (open === 'purpose') return <PurposeSheet place={v.place} value={v.variant} onClose={back} onPick={(variant) => save({ variant })} />;
  if (open === 'date') return <DateSheet value={v.date} action="저장하기" onClose={back} onPick={(date) => save({ date })} />;
  if (open === 'remove') {
    return (
      <Sheet title="이 방문을 지울까요?" sub="챙긴 것과 진행한 단계도 함께 지워져요. 되돌릴 수 없어요." onClose={back}>
        <div className="pair"><button type="button" className="cta light" onClick={back}>그대로 두기</button><button type="button" className="cta" onClick={() => { onRemoved(); removeVisit(v.id); }}>지우기</button></div>
      </Sheet>
    );
  }
  return (
    <Sheet title="방문 정보" onClose={onClose}>
      <Line k="어디" v={v.spot?.name || `${place.name} (아직 안 골랐어요)`} label="어디 바꾸기" onClick={() => setOpen('spot')} />
      <Line k="언제" v={dateText(v.date)} label="언제 바꾸기" onClick={() => setOpen('date')} />
      <Line k="무엇을" v={purposeOf(v.place, v.variant).name} label="무엇을 바꾸기" onClick={() => setOpen('purpose')} />
      {v.spot && (v.spot.phone || v.spot.url) && (
        <div className="pair" style={{ marginTop: 10 }}>
          {v.spot.phone && <a className="cta light" href={`tel:${v.spot.phone}`}>전화하기</a>}
          {v.spot.url && <a className="cta" style={{ flex: 1 }} href={v.spot.url} target="_blank" rel="noopener noreferrer">지도 열기</a>}
        </div>
      )}
      <button type="button" className="link" style={{ width: '100%', marginTop: 6 }} onClick={() => setOpen('remove')}>방문 지우기</button>
    </Sheet>
  );
}
