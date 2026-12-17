import { useLocation, useNavigate } from 'react-router-dom';
import { BackIcon } from './Icons.jsx';

// 마이 하위 화면 상단 (뒤로 · 제목)
export default function SubHeader({ title, fallback = '/app/my', right = null }) {
  const nav = useNavigate();
  const loc = useLocation();
  return (
    <div style={{ height: 60, flexShrink: 0, padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <button type="button" aria-label="뒤로" onClick={() => (loc.key !== 'default' ? nav(-1) : nav(fallback))}
        style={{ width: 44, height: 44, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BackIcon /></button>
      <span style={{ fontSize: 17, fontWeight: 800 }}>{title}</span>
      <span style={{ width: 44, display: 'flex', justifyContent: 'center' }}>{right}</span>
    </div>
  );
}
