import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { HomeIcon, ChatIcon, CommunityIcon, UserIcon } from './Icons.jsx';

const TABS = [
  { to: '/app', label: '홈', Icon: HomeIcon, end: true },
  { to: '/app/places', label: '상황극', Icon: ChatIcon },
  { to: '/app/community', label: '커뮤니티', Icon: CommunityIcon },
  { to: '/app/my', label: '마이', Icon: UserIcon },
];

// 탭을 누르면 언제나 그 탭의 첫 화면을 맨 위부터 보여줘요 (이미 그 탭이어도, 안쪽 탭·필터는 처음으로)
export default function BottomNav() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const go = (e, to) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // 새 탭으로 열기 등은 브라우저에 맡겨요
    e.preventDefault();
    const same = pathname === to;
    nav(to, { replace: same });
    if (same) window.dispatchEvent(new Event('app:tab'));
  };
  return (
    <nav style={{ height: 76, flexShrink: 0, display: 'flex', borderTop: '1px solid var(--rule)', background: 'var(--sheet)' }}>
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={(e) => go(e, to)} style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 11 }}>
          {({ isActive }) => {
            const c = isActive ? '#1D2433' : '#6F7584';
            return (
              <>
                <Icon color={c} />
                <span style={{ fontWeight: isActive ? 700 : 500, color: c }}>{label}</span>
              </>
            );
          }}
        </NavLink>
      ))}
    </nav>
  );
}
