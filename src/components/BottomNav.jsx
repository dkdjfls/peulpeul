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
    <nav style={{ position: 'relative', zIndex: 5, height: 76, flexShrink: 0, display: 'flex', borderTop: '1px solid #E6D9C2', background: 'linear-gradient(180deg, #FFFDF8 0%, #FBF4E8 100%)', boxShadow: 'inset 0 1px 0 #FFFFFF, 0 -6px 16px -8px rgba(60,40,20,.28)' }}>
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 11 }}>
          {({ isActive }) => {
            const c = isActive ? '#2B2118' : '#7A6650';
            return (
              <>
                <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 30, borderRadius: 15, background: isActive ? '#F2B84B' : 'transparent', boxShadow: isActive ? 'inset 0 1px 0 rgba(255,245,220,.8), 0 2px 0 #C9922E' : 'none' }}><Icon color={c} /></span>
                <span style={{ fontWeight: isActive ? 700 : 500, color: c }}>{label}</span>
              </>
            );
          }}
        </NavLink>
      ))}
    </nav>
  );
}
