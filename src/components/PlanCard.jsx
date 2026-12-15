import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../api/auth.js';
import { deletePlan, loadPlans, usePlans } from '../api/plans.js';
import { SHORT, checkTotal } from '../data/variants.js';
import { dday } from '../nearby.js';
import { ChevronRight } from './Icons.jsx';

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

  return (
    <div style={{ padding: '16px 18px', borderRadius: 18, background: '#2B2118', color: '#FFFFFF' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: '#CDBBA0' }}>{SHORT[p.place]}</span>
        <strong style={{ fontSize: 22, color: '#F2B84B' }}>{n < 0 ? '다녀오셨나요?' : n === 0 ? '오늘' : `D-${n}`}</strong>
      </div>
      {p.spot?.name && <div style={{ marginTop: 4, fontSize: 17, fontWeight: 800 }}>{p.spot.name}</div>}
      <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ fontSize: 14, color: '#E8DCC8' }}>{left ? `준비물 ${left}개 남음` : '준비 끝'}</span>
        {n < 0 ? (
          <button type="button" onClick={() => deletePlan(p.place).catch(() => {})}
            style={{ minHeight: 44, padding: '0 14px', borderRadius: 10, border: 0, background: '#F2B84B', color: '#2B2118', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>다녀왔어요</button>
        ) : (
          <Link to={`/app/guide/${p.place}`} style={{ minHeight: 44, padding: '0 8px 0 14px', borderRadius: 10, background: '#F2B84B', color: '#2B2118', fontSize: 14, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            준비 보기 <ChevronRight color="#2B2118" />
          </Link>
        )}
      </div>
    </div>
  );
}
