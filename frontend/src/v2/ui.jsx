// 공통 부품: 아이콘, 위 막대, 아래 창, 탭
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';

const PATHS = {
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.6.500 1 1.200 1 2V16h5.200v-.2c0-.8.400-1.500 1-2A6 6 0 0 0 12 3Z', tune: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', down: 'm5 9 7 7 7-7',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  chat: 'M12 4c4.7 0 8.5 3.300 8.500 7.500S16.700 19 12 19c-1 0-2-.2-2.900-.5L4.500 20l1.200-3.600A7 7 0 0 1 3.500 11.500C3.500 7.300 7.300 4 12 4ZM8.500 11.500h.01M12 11.500h.01M15.500 11.500h.01',
  mark: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z',
  next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7', x: 'M6 6l12 12M18 6 6 18', check: 'm5.500 12.500 4.200 4.200L18.500 8',
  plus: 'M12 5v14M5 12h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16.500 16.500 21 21',
  bag: 'M5 9h14l-1 11H6L5 9ZM9 9V7a3 3 0 0 1 6 0v2', list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  share: 'M16 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM6.500 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM16 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM8.700 10.800l5.100-3.600M8.700 13.200l5.100 3.600', map: 'M9 4 3.500 6v14L9 18l6 2 5.500-2V4L15 6 9 4ZM9 4v14M15 6v14',
  save: 'M12 4v11M8 11l4 4 4-4M5 20h14', phone: 'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3Z',
};
export const Icon = ({ n, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
);
export const IconButton = ({ n, label, ...p }) => <button type="button" className="v-icon" aria-label={label} {...p}><Icon n={n} /></button>;

export const Nav = () => (
  <nav className="v-nav" aria-label="메뉴">
    {[['/app', '방문', 'pin'], ['/app/practice', '연습', 'chat'], ['/app/records', '기록', 'mark']].map(([to, name, n]) => (
      <NavLink key={to} to={to} end={to === '/app'}><Icon n={n} />{name}</NavLink>
    ))}
  </nav>
);

// 아래에서 올라오는 창. 열리면 초점을 안으로 옮기고, 닫으면 원래 자리로 돌려줘요.
// 첫 화면부터 창이 열려 있으면 .device가 아직 없어서, 생긴 다음에 붙여요
export function Sheet(props) {
  const [host, setHost] = useState(() => document.querySelector('.device'));
  useLayoutEffect(() => { if (!host) setHost(document.querySelector('.device')); }, [host]);
  return host && <SheetBox host={host} {...props} />;
}

function SheetBox({ host, title, sub, onClose, children }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    box.current.focus({ preventScroll: true });
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key !== 'Tab') return;
      const all = [...box.current.querySelectorAll('button:not(:disabled), a[href], input, textarea')];
      if (!all.length) return;
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      const at = document.activeElement;
      if (at === edge || !box.current.contains(at) || (e.shiftKey && at === box.current)) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus?.({ preventScroll: true }); };
  }, []);
  return createPortal(
    <div className="v-scrim scrim-in" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section ref={box} className="v-sheet sheet-in" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div><IconButton n="x" label="닫기" onClick={onClose} /></header>
        <div className="in">{children}</div>
      </section>
    </div>, host);
}
