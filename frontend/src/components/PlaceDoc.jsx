// 장소마다 실제로 손에 쥐게 되는 서류 모양 (2026-12-16 개편 "리허설 서류함")
// 장례식장 조객록 · 공항 탑승권 · 응급실 중증도 분류표 · 법원 출석요구서 · 투표소 투표용지 · 면허시험장 수험표
// 그림은 장식이라 스크린리더에서는 숨기고, 서류 이름만 글자로 읽혀요.

export const TONE = {
  funeral: ['#EFEAFA', '#5B3FA6'],
  airport: ['#E4EDF7', '#2D5B8A'],
  er: ['#FBEAE7', '#A8352A'],
  court: ['#E8EAF0', '#424960'],
  vote: ['#E2F2EA', '#1B6E47'],
  license: ['#F8EEDD', '#8A5110'],
};

export const DOC_NAME = {
  funeral: '조객록',
  airport: '탑승권',
  er: '분류표',
  court: '출석요구서',
  vote: '투표용지',
  license: '수험표',
};

const INK = '#1D2433';

// 서류 윗부분 그림 (폭은 부모를 따라가요, 높이 h)
// bare: 카드 전체가 서류 색 종이일 때 (메인) — 머리 띠 없이 종이 위에 바로 인쇄한 것처럼
export function DocFace({ id, h = 64, bare = false }) {
  const [bg, fg] = TONE[id];
  const box = { position: 'relative', height: h, background: bare ? 'transparent' : bg, overflow: 'hidden' };
  const label = { position: 'absolute', left: 12, top: 9, fontSize: 11, fontWeight: 800, color: fg, letterSpacing: '0.01em' };
  return (
    <div style={box}>
      <span style={label}>{DOC_NAME[id]}</span>
      <svg aria-hidden="true" width="100%" height={h} viewBox={`0 0 160 ${h}`} preserveAspectRatio="xMaxYMid meet" style={{ position: 'absolute', inset: 0 }}>
        {FACES[id](fg, h)}
      </svg>
    </div>
  );
}

const FACES = {
  // 조객록: 세로 괘선 + 한 칸에 적힌 이름
  funeral: (fg, h) => (
    <g>
      {[78, 94, 110, 126, 142, 158].map((x) => <line key={x} x1={x} y1={8} x2={x} y2={h - 8} stroke={fg} strokeOpacity=".3" strokeWidth="1" />)}
      {/* 한 칸에 세로로 적힌 이름 세 글자 */}
      <g stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M113 15 h8 M117 13 v8 M114 21 l6 0" />
        <path d="M113 30 h8 M115 30 v7 M119 30 v7 M113 37 h8" />
        <path d="M114 45 q3 -3 6 0 q-3 4 -6 0 M117 49 v3" />
      </g>
    </g>
  ),
  // 탑승권: 출국 → 입국 경로
  airport: (fg, h) => (
    <g>
      <circle cx="74" cy={h / 2 + 6} r="3.5" fill={fg} />
      <line x1="80" y1={h / 2 + 6} x2="142" y2={h / 2 + 6} stroke={fg} strokeWidth="1.6" strokeDasharray="3 4" />
      <circle cx="148" cy={h / 2 + 6} r="3.5" fill="none" stroke={fg} strokeWidth="1.8" />
      <g transform={`translate(102 ${h / 2 - 4}) rotate(45)`}>
        <path d="M0 -8 L2 -2 L8 1 L8 3 L2 1.5 L1.5 6 L3.5 8 L3.5 9 L0 8 L-3.5 9 L-3.5 8 L-1.5 6 L-2 1.5 L-8 3 L-8 1 L-2 -2 Z" fill={INK} />
      </g>
    </g>
  ),
  // 응급실: 중증도 분류 5단계 막대 (1단계가 가장 위급)
  er: (fg, h) => {
    const c = ['#C8372D', '#E0702A', '#E4B23C', '#3F9461', '#3E6FB0'];
    return (
      <g>
        {c.map((col, k) => (
          <rect key={k} x={76 + k * 16} y={h - 14 - (5 - k) * 7} width="11" height={(5 - k) * 7 + 4} rx="2" fill={col} opacity=".85" />
        ))}
      </g>
    );
  },
  // 출석요구서: 두 줄 머리선 + 칸 채우는 줄
  court: (fg, h) => (
    <g stroke={fg} strokeLinecap="round">
      <line x1="88" y1="26" x2="152" y2="26" strokeWidth="2" />
      <line x1="88" y1="30" x2="152" y2="30" strokeWidth="1" />
      {[40, 50].filter((y) => y < h - 6).map((y, k) => (
        <g key={y}>
          <line x1="88" y1={y} x2="104" y2={y} strokeWidth="3" strokeOpacity=".55" />
          <line x1="110" y1={y} x2={k === 1 ? 136 : 152} y2={y} strokeWidth="1" strokeOpacity=".45" />
        </g>
      ))}
      {/* 사건번호 칸 */}
      <rect x="120" y="8" width="32" height="11" rx="1.5" fill="none" strokeWidth="1" strokeOpacity=".5" />
    </g>
  ),
  // 투표용지: 칸 세 줄 + 붉은 기표 도장 하나
  vote: (fg, h) => (
    <g>
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x="70" y={10 + k * 16} width="56" height="13" rx="1.5" fill="#FFFFFF" stroke={fg} strokeOpacity=".4" />
          <rect x="130" y={10 + k * 16} width="20" height="13" rx="1.5" fill="#FFFFFF" stroke={fg} strokeOpacity=".4" />
        </g>
      ))}
      <g transform="translate(140 32.5)" stroke="#C8372D" strokeWidth="1.6" fill="none" strokeLinecap="round">
        <circle r="7.5" />
        <path d="M-1 -4.5 V4.5 M-1 -0.5 L3 2" />
      </g>
    </g>
  ),
  // 수험표: 사진 칸 + 적는 줄
  license: (fg, h) => (
    <g>
      <rect x="66" y="10" width="30" height={h - 20} rx="2" fill="#FFFFFF" stroke={fg} strokeOpacity=".55" />
      <circle cx="81" cy={h / 2 - 3} r="5" fill="none" stroke={fg} strokeWidth="1.6" />
      <path d={`M72 ${h - 13} q9 -10 18 0`} fill="none" stroke={fg} strokeWidth="1.6" />
      {[18, 30, 42].map((y, k) => <line key={y} x1="104" y1={y} x2={k === 2 ? 132 : 150} y2={y} stroke={fg} strokeOpacity=".5" strokeWidth="1.2" strokeLinecap="round" />)}
    </g>
  ),
};
