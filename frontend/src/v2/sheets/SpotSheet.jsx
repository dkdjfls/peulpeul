// 실제 장소 찾기: 내 위치 → 안 되면 동네 이름 (시안 02-07, 02-08)
import { useEffect, useRef, useState } from 'react';
import { Icon, Sheet } from '../ui.jsx';
import { placeOf } from '../../data/visitPlaces.js';
import { AIRPORTS } from '../../data/airports.js';
import { VOTE_URL } from '../../data/official.js';
import { fetchNearby } from '../../api/client.js';
import { formatDistance, getPosition, nearest } from '../../nearby.js';

export default function SpotSheet({ visit, onPick, onClose }) {
  const { place, variant } = visit;
  const name = placeOf(place).name;
  const [q, setQ] = useState('');
  const [s, setS] = useState({ step: 'locating' }); // locating | loading | list | nogps | error
  const run = useRef(0);
  const official = place === 'vote' && variant === 'a'; // 본투표소는 주소로 정해져서 위치로 찾지 않아요

  const search = async (word) => {
    const id = ++run.current;
    const set = (v) => { if (id === run.current) setS(v); };
    let me = null;
    if (!word) {
      set({ step: 'locating' });
      try { me = await getPosition(); } catch { return set({ step: 'nogps' }); }
    }
    set({ step: 'loading' });
    try {
      const all = place === 'airport'
        ? AIRPORTS.filter((a) => !word || a.name.includes(word) || a.address.includes(word))
        : await fetchNearby(place, word ? { q: word } : me);
      set({ step: 'list', list: nearest(all, me), word });
    } catch (e) { set({ step: 'error', text: e.message, word }); }
  };
  useEffect(() => { if (!official) search(''); return () => { run.current++; }; }, []);

  if (official) {
    return (
      <Sheet title="내 투표소를 확인하세요" sub="본투표는 주소에 따라 정해진 투표소에서만 할 수 있어요." onClose={onClose}>
        <a className="cta" href={VOTE_URL} target="_blank" rel="noopener noreferrer">선거관리위원회 사이트 열기</a>
      </Sheet>
    );
  }
  const nogps = s.step === 'nogps';
  return (
    <Sheet title={nogps ? '위치를 확인하지 못했어요' : place === 'vote' ? '어느 사전투표소인가요?' : `어느 ${name}인가요?`}
      sub={nogps ? '동네 이름으로 찾아 주세요.' : place === 'vote' ? '사전투표소가 자주 열리는 주민센터예요. 실제 장소는 선거 때 공고를 확인하세요.' : undefined} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) search(q.trim()); }}>
        <label className="field"><Icon n="search" size={18} />
          <input value={q} maxLength={30} enterKeyHint="search" aria-label="동네 이름" placeholder={place === 'airport' ? '예: 인천, 제주' : '예: 강남구, 수원시'} onChange={(e) => setQ(e.target.value)} /></label>
        {nogps && (
          <div className="pair" style={{ marginTop: 14 }}>
            <button type="button" className="cta light" style={{ padding: '0 8px' }} onClick={() => search('')}>위치 다시 확인</button>
            <button type="submit" className="cta" disabled={!q.trim()}>찾기</button>
          </div>
        )}
      </form>
      <div role="status" aria-live="polite">
        {s.step === 'locating' && <p className="sub" style={{ padding: '18px 4px' }}>내 위치를 확인하고 있어요</p>}
        {s.step === 'loading' && <p className="sub" style={{ padding: '18px 4px' }}>찾고 있어요</p>}
        {s.step === 'error' && <div style={{ paddingTop: 14 }}><p className="note" style={{ margin: 0 }}>{s.text}</p><button type="button" className="cta light" style={{ marginTop: 10 }} onClick={() => search(s.word)}>다시 시도</button></div>}
        {s.step === 'list' && !s.list.length && <p className="sub" style={{ padding: '18px 4px' }}>{s.word ? '찾은 곳이 없어요. 다른 동네 이름으로 찾아 보세요.' : '20km 안에는 없어요. 동네 이름으로 찾아 보세요.'}</p>}
      </div>
      {s.step === 'list' && s.list.map((p) => (
        <button key={p.id} type="button" className="row" style={{ minHeight: 68 }} onClick={() => onPick(p)}>
          <span className="grow"><b>{p.name}</b><small>{p.address}</small></span>{p.dist != null && <span className="sub" style={{ flexShrink: 0 }}>{formatDistance(p.dist)}</span>}
        </button>
      ))}
    </Sheet>
  );
}
