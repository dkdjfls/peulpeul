import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../api/auth.js';
import { deletePlan, loadPlans, usePlans } from '../api/plans.js';
import { SHORT, checkTotal } from '../data/variants.js';
import { dday } from '../nearby.js';
import { ChevronRight, PlaceIcon } from './Icons.jsx';
import { GUIDES } from '../data/guides.js';

// 홈 맨 위 "방문 D-day" 카드 (PRD.md F3, DESIGN.md 4절) — 로그인했고 방문 날짜가 있을 때만, 가장 가까운 하나

export default function PlanCard() {
  const { user } = useAuth();
  const { plans, checks } = usePlans();
  useEffect(() => { loadPlans(); }, [user?.id]);
  if (!user) return null;

  const dated = Object.values(plans).filter((p) => p.visitDate).sort((a, b) => a.visitDate.localeCompare(b.visitDate));
  // 다가오는 것 먼저, 없으면 지난 것 (다녀왔는지 물어봐요)
  const p = dated.find((x) => dday(x.visitDate) >= 0) || dated[dated.length - 1];
  if (!p) return null;

  const n = dday(p.visitDate);
  const done = (checks[`${p.place}:${p.variant}`] || []).length;
  const left = Math.max(0, checkTotal(p.place, p.variant) - done);

  const total = checkTotal(p.place, p.variant);
  const pct = total ? Math.round(((total - left) / total) * 100) : 100;
  const [bg, fg] = GUIDES[p.place]?.chip || ['#F6F5F1', INK];
  const dLabel = n < 0 ? '다녀오셨나요?' : n === 0 ? '오늘 방문' : `D-${n}`;

  // 밝은 홈 배경에 맞춘 흰 카드 (장소 안내 화면의 상자와 같은 모양)
  return (
    <div style={{ padding: '18px 18px 16px', borderRadius: 20, background: '#FFFFFF', border: '1px solid #E3E1DA', color: INK }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <PlaceIcon id={p.place} color={fg} size={22} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#6B7079' }}>{SHORT[p.place]} 방문</div>
          <div style={{ marginTop: 1, fontSize: 16, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.spot?.name || GUIDES[p.place]?.name}</div>
        </div>
        <strong style={{ flexShrink: 0, fontSize: n < 0 ? 15 : 22, fontWeight: 800, color: n < 0 ? '#B23A2E' : '#1E7A4F' }}>{dLabel}</strong>
      </div>

      {n >= 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, color: '#4A4F58' }}>
            <span>{left ? `준비물 ${left}개 남았어요` : '준비물을 모두 챙겼어요'}</span>
            <span style={{ color: '#1E7A4F' }}>{total - left} / {total}</span>
          </div>
          <div style={{ marginTop: 6, height: 6, borderRadius: 3, background: '#ECEAE4' }}>
            <div style={{ height: 6, borderRadius: 3, background: '#1E7A4F', width: `${pct}%` }} />
          </div>
        </div>
      )}

      {n < 0 ? (
        <button type="button" onClick={() => deletePlan(p.place).catch(() => {})} style={btn}>다녀왔어요</button>
      ) : (
        <Link to={`/app/guide/${p.place}`} style={btn}>준비 보기 <ChevronRight color={INK} /></Link>
      )}
    </div>
  );
}

const INK = '#1B1E23';
const btn = { marginTop: 14, width: '100%', minHeight: 46, borderRadius: 12, border: '1px solid #D5D2C9', background: '#FFFFFF', color: INK, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, cursor: 'pointer' };
