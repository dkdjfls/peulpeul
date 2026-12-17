import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { saveResume } from '../resume.js';
import { Link } from 'react-router-dom';
import { BackIcon } from '../components/Icons.jsx';
import { PLAN, gridBg, roomFill, fixLook } from '../components/planStyle.js';

// 시안 "앱 2 · 절차 배우기" (장례식장)
const S = [
  { title: '빈소 확인하기', place: '로비 · 안내 데스크', desc: '안내 데스크나 모니터에서 고인 이름과 빈소 호실을 확인해요.', tip: '옷은 검정이나 짙은 남색처럼 어두운 색으로 입어요.', m: [275, 172], h: [226, 190, 98, 32] },
  { title: '조객록 서명과 부의금', place: '접수대', desc: '빈소 앞 접수대에서 조객록에 이름을 쓰고, 부의금 봉투를 부의함에 넣어요.', tip: '봉투 앞면에 부의, 뒷면 왼쪽 아래에 이름을 써요.', m: [235, 168], h: [206, 138, 78, 32] },
  { title: '분향 또는 헌화', place: '제단 앞', desc: '영정 앞에서 향에 불을 붙여 향로에 꽂거나, 국화를 영정 앞에 올려요.', tip: '향불은 입으로 불지 말고 손으로 흔들어 꺼요.', m: [225, 46], h: [176, 12, 118, 30] },
  { title: '영정에 절하기', place: '제단 앞', desc: '영정을 향해 두 번 절해요. 종교에 따라 묵념이나 기도로 대신해도 괜찮아요.', tip: '절이 어색하면 고개를 숙여 묵념해도 돼요.', m: [225, 56], h: [176, 12, 118, 30] },
  { title: '상주와 인사하기', place: '상주 자리', desc: '상주와 한 번 맞절하거나 고개 숙여 인사하고, 짧게 위로의 말을 건네요.', tip: '사망 원인은 묻지 않고, 호상이라는 말도 피해요.', m: [280, 64], h: [302, 40, 36, 68] },
  { title: '접객실에서 식사하기', place: '접객실', desc: '안내받은 자리에 앉아 조용히 식사해요. 식사는 따로 계산하지 않아요.', tip: '건배는 하지 않고, 너무 오래 머무는 건 피해요.', m: [58, 90], h: [6, 6, 124, 124] },
  { title: '조용히 나가기', place: '로비 · 입구', desc: '나갈 때 상주에게 가볍게 목례하고 조용히 나와요.', tip: '상주가 바쁘면 따로 인사하지 않아도 괜찮아요.', m: [50, 196], h: [6, 178, 338, 56] },
];

const box = (l, t, w, h, extra) => ({ position: 'absolute', left: l, top: t, width: w, height: h, ...extra });
const fix = { boxSizing: 'border-box', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' };
const room = (color, name) => ({ boxSizing: 'border-box', borderRadius: 4, background: `${gridBg(14)}, ${roomFill(color, name)}`, border: `2px solid ${PLAN.wall}`, padding: 6, fontSize: 11, fontWeight: 800, color: PLAN.label });
const thing = (l, t, w, h, name, color) => { const look = fixLook([l, t, w, h, name, color, 1]); return { ...fix, ...look.box, color: look.text }; };

export default function LearnFuneral() {
  const [sp] = useSearchParams();
  const [i, setI] = useState(() => Math.min(S.length - 1, Math.max(0, (Number(sp.get('step')) || 1) - 1)));
  const cur = S[i];
  const last = S.length - 1;
  useEffect(() => { saveResume('funeral', i + 1, S.length); }, [i]);

  return (
    <div className="screen">
      <LearnHeader title="장례식장 · 절차 배우기" no={i + 1} total={S.length} />

      <div style={{ position: 'relative', width: 350, height: 240, margin: '16px auto 0', borderRadius: 14, background: PLAN.base, overflow: 'hidden', flexShrink: 0 }}>
        {/* 상황극 평면도와 같은 그림 규칙 (src/components/planStyle.js) */}
        <div style={box(8, 8, 120, 120, room('#EFE4CF', '접객실'))}>접객실</div>
        <div style={box(136, 8, 206, 120, { ...room('#E2E5EA', '빈소'), display: 'flex', alignItems: 'flex-end' })}>빈소</div>
        <div style={box(180, 16, 110, 22, thing(180, 16, 110, 22, '제단 · 영정', '#2B2F36'))}>제단 · 영정</div>
        <div style={box(306, 44, 28, 60, { ...thing(306, 44, 28, 60, '상주', '#9AA2AE'), textAlign: 'center', lineHeight: 1.3 })}>상주</div>
        <div style={box(8, 136, 334, 36, { ...room('#E9DCC4', '복도'), padding: '4px 6px', fontSize: 10 })}>복도</div>
        <div style={box(210, 142, 70, 24, thing(210, 142, 70, 24, '접수대', '#8E7357'))}>접수대</div>
        <div style={box(8, 180, 334, 52, room('#DCCDB0', '로비 · 입구'))}>로비 · 입구</div>
        <div style={box(230, 194, 90, 24, thing(230, 194, 90, 24, '안내 데스크', '#8E7357'))}>안내 데스크</div>
        <div className="mv" style={box(cur.h[0], cur.h[1], cur.h[2], cur.h[3], { border: '3px solid #2F6BFF', borderRadius: 8, background: 'rgba(47,107,255,0.12)' })} />
        <div className="mv" style={box(cur.m[0], cur.m[1], 20, 20, { borderRadius: '50%', background: '#2F6BFF', border: '3px solid #FFFFFF', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' })} />
      </div>

      <div className="scroll" style={{ flexGrow: 1, margin: '16px 20px 0', padding: 20, borderRadius: 20, background: '#FFFFFF', display: 'flex', flexDirection: 'column' }}>
        <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 999, background: '#E8EEFC', color: '#2F6BFF', fontSize: 12, fontWeight: 700 }}>{cur.place}</span>
        <h1 style={{ margin: '10px 0 0', fontSize: 22, lineHeight: 1.35, fontWeight: 800, letterSpacing: '-0.02em' }}>{cur.title}</h1>
        <p style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.7, color: '#2C3445' }}>{cur.desc}</p>
        <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 12, background: '#FDF3EA', fontSize: 13, lineHeight: 1.6, color: '#5E3A14' }}>
          <strong style={{ color: '#8A4A12' }}>알아두세요 </strong>{cur.tip}
        </div>
      </div>

      <LearnFooter onPrev={() => setI(Math.max(0, i - 1))} onNext={() => setI(Math.min(last, i + 1))} isLast={i === last} playTo="/app/play/funeral" />
    </div>
  );
}

export function LearnHeader({ title, no, total }) {
  return (
    <>
      <div style={{ height: 60, flexShrink: 0, padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/app/places" aria-label="뒤로" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Link>
        <span style={{ fontSize: 15, fontWeight: 800 }}>{title}</span>
        <span style={{ width: 44, fontSize: 13, fontWeight: 700, color: '#6F7584', textAlign: 'center' }}>{no}/{total}</span>
      </div>
      <div style={{ height: 4, margin: '0 20px', borderRadius: 2, background: '#DCDDD6', flexShrink: 0 }}>
        <div className="mv" style={{ height: 4, borderRadius: 2, background: '#2F6BFF', width: `${Math.round((no / total) * 100)}%` }} />
      </div>
    </>
  );
}

export function LearnFooter({ onPrev, onNext, isLast, playTo }) {
  const big = { flex: '2 1 0', minHeight: 54, borderRadius: 14, fontSize: 16 };
  return (
    <div style={{ flexShrink: 0, padding: '16px 20px 26px', display: 'flex', gap: 10 }}>
      <button type="button" onClick={onPrev} style={{ flex: '1 1 0', minHeight: 54, borderRadius: 14, border: '1px solid #C4C7C0', background: '#FFFFFF', color: '#1D2433', fontSize: 16, fontWeight: 700 }}>이전</button>
      {isLast ? (
        <Link to={playTo} style={{ ...big, background: '#F2B84B', color: '#1D2433', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #B9852B' }}>상황극으로 테스트하기</Link>
      ) : (
        <button type="button" onClick={onNext} style={{ ...big, border: 0, background: '#1D2433', color: '#FFFFFF', fontWeight: 700 }}>다음</button>
      )}
    </div>
  );
}
