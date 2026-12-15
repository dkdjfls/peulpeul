const base = { 'aria-hidden': true, width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const BackIcon = ({ color = '#2B2118' }) => (
  <svg {...base} stroke={color} strokeWidth={2.4}><path d="M15 5l-7 7 7 7" /></svg>
);
export const HomeIcon = ({ color }) => (
  <svg {...base} stroke={color}><path d="M4 11l8-7 8 7v9H4z" /></svg>
);
export const ChatIcon = ({ color }) => (
  <svg {...base} stroke={color}><path d="M4 5h16v10H9l-5 4z" /></svg>
);
export const NoteIcon = ({ color }) => (
  <svg {...base} stroke={color}><path d="M6 4h12v16H6z" /><path d="M9 9h6M9 13h6" /></svg>
);
export const UserIcon = ({ color }) => (
  <svg {...base} stroke={color}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
);
export const ZoomIcon = ({ color = '#2B2118' }) => (
  <svg {...base} width={18} height={18} stroke={color}><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5M11 8v6M8 11h6" /></svg>
);
export const CommunityIcon = ({ color }) => (
  <svg {...base} stroke={color}><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.6-3.2 2.9-5 6-5s5.4 1.8 6 5" /><circle cx="16.5" cy="9" r="2.6" /><path d="M16 14c2.6 0 4.4 1.5 5 4.2" /></svg>
);
export const SearchIcon = ({ color = '#2B2118' }) => (
  <svg {...base} stroke={color} strokeWidth={2.4}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></svg>
);
export const FlagIcon = ({ color = '#2B2118' }) => (
  <svg {...base} stroke={color}><path d="M6 21V4h11l-2 4 2 4H6" /></svg>
);
export const CloseIcon = ({ color = '#2B2118' }) => (
  <svg {...base} stroke={color} strokeWidth={2.4}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const PlusIcon = ({ color = '#2B2118' }) => (
  <svg {...base} width={28} height={28} stroke={color} strokeWidth={2.6}><path d="M12 5v14M5 12h14" /></svg>
);
export const StarIcon = ({ on, color = '#F2B84B' }) => (
  <svg {...base} stroke={on ? color : '#CDBBA0'} fill={on ? color : 'none'} strokeWidth={2}><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z" /></svg>
);
export const ChevronIcon = ({ color = '#8E7357', open }) => (
  <svg {...base} width={18} height={18} stroke={color} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s ease-out' }}><path d="M6 9l6 6 6-6" /></svg>
);
// 공지사항 (확성기)
export const MegaphoneIcon = ({ color = '#2B2118' }) => (
  <svg {...base} stroke={color}><path d="M4 10v4h3l6 4V6L7 10z" /><path d="M16.5 9.5a3.5 3.5 0 0 1 0 5" /><path d="M19 7a7 7 0 0 1 0 10" /></svg>
);
export const GearIcon = ({ color = '#2B2118' }) => (
  <svg {...base} stroke={color}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
);
// 장소 아이콘 (장소 목록 카드)
const PLACE_PATHS = {
  funeral: <><path d="M12 21v-9" /><path d="M12 12c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6z" /><path d="M12 10c0-3 2.2-5.5 5.5-5.5 0 3-2.2 5.5-5.5 5.5z" /></>,
  airport: <><path d="M21 3L3 10.5l7 2.5 2.5 7z" /><path d="M10 13l4.5-4.5" /></>,
  er: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
  court: <><path d="M12 3v18M7 21h10M5 7h14" /><path d="M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z" /></>,
  vote: <><path d="M4 12h16v8H4z" /><path d="M8 12V5h8v7" /><path d="M10 8h4" /></>,
  license: <><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v3H3z" /><circle cx="7.5" cy="13" r=".8" /><circle cx="16.5" cy="13" r=".8" /></>,
};
export const PlaceIcon = ({ id, color = '#2B2118', size = 24 }) => (
  <svg {...base} width={size} height={size} stroke={color}>{PLACE_PATHS[id]}</svg>
);
export const ChevronRight = ({ color = '#8E7357' }) => (
  <svg {...base} width={18} height={18} stroke={color} strokeWidth={2.4}><path d="M9 6l6 6-6 6" /></svg>
);
export const PencilIcon = ({ color = '#8E7357' }) => (
  <svg {...base} width={16} height={16} stroke={color} strokeWidth={2.2}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>
);
