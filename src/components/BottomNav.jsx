import { NavLink } from 'react-router-dom';
import { HomeIcon, ChatIcon, CommunityIcon, UserIcon } from './Icons.jsx';

const TABS = [
  { to: '/app', label: '홈', Icon: HomeIcon, end: true },
  { to: '/app/places', label: '상황극', Icon: ChatIcon },
  { to: '/app/community', label: '커뮤니티', Icon: CommunityIcon },
  { to: '/app/my', label: '마이', Icon: UserIcon },
];

export default function BottomNav() {
  return (
    <nav style={{ height: 76, flexShrink: 0, display: 'flex', borderTop: '1px solid #E6D9C2', background: '#FFFFFF' }}>
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 11 }}>
          {({ isActive }) => {
            const c = isActive ? '#2B2118' : '#7A6650';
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
