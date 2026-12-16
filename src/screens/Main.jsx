import logo from '../assets/logo.png';
import { Link } from 'react-router-dom';
import { ChevronRight, StarIcon } from '../components/Icons.jsx';
import { toggleFavorite, useSettings } from '../settings.js';
import { sfx } from '../sound.js';
import PlanCard from '../components/PlanCard.jsx';
import { TONE, DocFace } from '../components/PlaceDoc.jsx';

// 메인 (2026-12-16 개편 "리허설 서류함")
// 소개 페이지 구조는 그대로: 제목 → 장소 → 이용 방법 → 푸터.
// 바뀐 점: 상단 웹 메뉴를 빼고(하단 탭과 겹침), 첫 화면 안에 장소가 보이도록 2열 서류 카드로 바꿨어요.
const CARDS = [
  { id: 'funeral', name: '장례식장', desc: '조객록부터 분향, 상주와 인사까지 조문 예절을 순서대로', meta: '절차 7단계 · 준비물 4개' },
  { id: 'airport', name: '공항', desc: '체크인, 보안검색, 출국심사부터 입국 후 세관까지', meta: '절차 7단계 · 준비물 7개' },
  { id: 'er', name: '응급실', desc: '접수와 중증도 분류, 대기, 진료까지 당황하지 않게', meta: '절차 7단계 · 준비물 6개' },
  { id: 'court', name: '법원', desc: '보안 검색부터 법정 찾기, 출석 확인과 재판 예절까지', meta: '절차 7단계 · 준비물 5개' },
  { id: 'vote', name: '투표소', desc: '신분증 확인부터 기표, 투표함까지 첫 투표 준비', meta: '절차 7단계 · 준비물 3개' },
  { id: 'license', name: '운전면허시험장', desc: '접수, 적성검사, 학과·기능시험부터 면허 발급까지', meta: '절차 6단계 · 준비물 6개' },
];
// 즐겨찾기한 장소를 앞으로
const sortedCards = (fav = []) => CARDS.slice().sort((a, b) => (fav.includes(a.id) ? fav.indexOf(a.id) : 99) - (fav.includes(b.id) ? fav.indexOf(b.id) : 99));

const HOW = [
  ['장소를 고르고 미리 배우세요', '준비물 체크리스트로 챙길 것을 확인하고, 평면도 위에서 어디로 가서 무엇을 하는지 순서대로 익혀요. 자주 하는 실수와 예절 팁도 함께 알려줘요.'],
  ['상황극으로 직접 해보세요', '캐릭터를 움직여 사람에게 말을 걸고 어떻게 행동할지 골라요. 순서를 틀리거나 돌발 상황이 나타나도 당황하지 않게 연습할 수 있어요.'],
  ['결과를 확인하고 나누세요', '매너 점수와 오답 노트로 부족한 부분을 다시 보고, 커뮤니티에서 먼저 가본 사람들의 꿀팁을 보거나 내 경험을 나눠요.'],
];

const G = 20; // 좌우 여백

export default function Main() {
  const { favorites = [] } = useSettings();
  return (
    <div className="mn">
      {/* 로고 줄: 하단 탭이 메뉴 역할을 해서 위에는 이름과 한 줄 소개만 */}
      <header style={{ padding: `14px ${G}px`, display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--rule)' }}>
        <img src={logo} alt="" width="32" height="34" style={{ display: 'block' }} />
        <span style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em' }}>플플</span>
        <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>처음 가는 곳, 미리 한 번 걸어보기</span>
      </header>

      {/* 로그인했고 방문 날짜가 있을 때만 PlanCard가 내용을 그려요 (비면 .plan-slot:empty로 여백도 숨김) */}
      <div className="plan-slot" style={{ padding: `14px ${G}px 0` }}><PlanCard /></div>

      <section id="top" style={{ padding: `28px ${G}px 8px` }}>
        <h1 style={{ margin: 0, lineHeight: 1.24, fontWeight: 800, letterSpacing: '-0.035em', textWrap: 'balance' }}>가기 전에 미리 알면<br />당황하지 않아요</h1>
        <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.65, color: 'var(--muted)' }}>장례식장, 공항, 법원처럼 평생 몇 번 가지 않는 곳. 어디로 가서 무엇을 해야 하는지, 무엇을 챙겨야 하는지 미리 확인하고 연습해 보세요.</p>
        <Link to="/app/places" className="mn-cta" style={{ marginTop: 20, minHeight: 56, borderRadius: 14, background: 'var(--marker)', color: 'var(--ink)', fontSize: 17, fontWeight: 800, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 8px 20px -10px rgba(185, 133, 43, 0.7)' }}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24"><path fill="currentColor" d="M7 5.6v12.8a1.6 1.6 0 0 0 2.4 1.4l10.4-6.4a1.6 1.6 0 0 0 0-2.8L9.4 4.2A1.6 1.6 0 0 0 7 5.6z" /></svg>
          1분 체험하기
        </Link>
        <p style={{ margin: '4px 0 0', minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14, color: 'var(--muted)' }}>
          처음이라면?
          <a href="#how" style={{ fontWeight: 700, color: 'var(--pen)', textDecoration: 'underline', textUnderlineOffset: 3 }}>이용 방법</a>
        </p>
      </section>

      <section id="places" style={{ padding: `12px ${G}px 40px` }}>
        <h2 style={{ margin: 0, fontWeight: 800, letterSpacing: '-0.025em' }}>어디가 처음이세요?</h2>
        <p style={{ margin: '6px 0 16px', fontSize: 14, lineHeight: 1.55, color: 'var(--muted)' }}>장소를 누르면 이용 절차와 준비물 체크리스트를 볼 수 있어요.</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {sortedCards(favorites).map((c, k) => {
            const fav = favorites.includes(c.id);
            return (
              // 카드 = 그 장소의 서류 한 장: 서류 색 종이 위에 그림·이름, 아래는 절취선으로 뜯는 응시표 꼬리
              <div key={c.id} className="doc deal"
                style={{ '--tilt': k % 2 ? '1.2deg' : '-1.4deg', animationDelay: `${Math.min(k, 5) * 45}ms`, minWidth: 0, display: 'flex', background: TONE[c.id][0], borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 2px rgba(29, 36, 51, 0.08), 0 8px 20px -14px rgba(29, 36, 51, 0.3)' }}>
                <Link to={`/app/guide/${c.id}`} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', color: 'var(--ink)', borderRadius: 12 }}>
                  <DocFace id={c.id} bare />
                  <span style={{ padding: '6px 12px 12px', display: 'flex', flexDirection: 'column', gap: 4, flexGrow: 1 }}>
                    <span style={{ minHeight: 44, paddingRight: 30, display: 'flex', alignItems: 'center', fontSize: c.name.length > 5 ? 16 : 18, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.3 }}>{c.name}</span>
                    <span style={{ marginTop: -4, fontSize: 13, lineHeight: 1.5, color: 'var(--muted)', flexGrow: 1 }}>{c.desc}</span>
                  </span>
                  {/* 절취선 + 양옆 반달 홈: 실제 표처럼 뜯어 가는 부분 */}
                  <span aria-hidden="true" style={{ position: 'relative', height: 0, margin: '0 10px', borderTop: `1.5px dashed ${TONE[c.id][1]}55` }}>
                    <span style={{ position: 'absolute', left: -18, top: -9, width: 16, height: 16, borderRadius: 8, background: 'var(--paper)' }} />
                    <span style={{ position: 'absolute', right: -18, top: -9, width: 16, height: 16, borderRadius: 8, background: 'var(--paper)' }} />
                  </span>
                  <span className="num" style={{ padding: '9px 12px 11px', background: 'var(--sheet)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 2, fontSize: 12, fontWeight: 700, color: TONE[c.id][1] }}>
                    {c.meta.split(' · ').map((m) => <span key={m} style={{ whiteSpace: 'nowrap' }}>{m}</span>)}
                  </span>
                </Link>
                {/* 즐겨찾기: 링크 밖에 둬서 버튼이 링크 안에 겹치지 않게 (이름 줄 오른쪽) */}
                <button type="button" aria-pressed={fav} aria-label={`${c.name} 즐겨찾기${fav ? ' 해제' : ''}`}
                  onClick={() => { sfx('tap'); toggleFavorite(c.id); }}
                  style={{ position: 'absolute', top: 70, right: 2, width: 44, height: 44, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <StarIcon on={fav} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 이용 순서: 실제로 순서가 있는 내용이라 번호와 이어지는 선을 써요 */}
      <section id="how" style={{ padding: `36px ${G}px 40px`, background: 'var(--sheet)', borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)' }}>
        <h2 style={{ margin: '0 0 22px', fontWeight: 800, letterSpacing: '-0.025em' }}>이렇게 체험해요</h2>
        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
          {HOW.map(([t, d], k) => (
            <li key={k} style={{ position: 'relative', display: 'flex', gap: 14, paddingBottom: k < HOW.length - 1 ? 24 : 0 }}>
              {k < HOW.length - 1 && <span aria-hidden="true" style={{ position: 'absolute', left: 15, top: 34, bottom: 2, borderLeft: '2px dotted var(--rule-2)' }} />}
              <span className="num" style={{ flexShrink: 0, width: 32, height: 32, borderRadius: 16, background: 'var(--paper)', border: '1px solid var(--rule-2)', color: 'var(--ink)', fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{k + 1}</span>
              <div style={{ minWidth: 0, paddingTop: 4 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: '-0.015em' }}>{t}</h3>
                <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.65, color: 'var(--muted)' }}>{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link to="/app/places" style={{ marginTop: 24, minHeight: 48, borderRadius: 12, border: '1.5px solid var(--ink)', color: 'var(--ink)', fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }} className="press">
          상황극 고르러 가기 <ChevronRight color="#1D2433" />
        </Link>
      </section>

      <footer id="about" style={{ padding: `28px ${G}px 40px`, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, lineHeight: 1.6, color: 'var(--muted)' }}>
        <span><strong style={{ color: 'var(--ink)' }}>플플</strong> · 처음 가는 곳의 이용 절차를 미리 체험하는 서비스</span>
        <span>평면도는 이해를 돕기 위한 일반적인 구조이며 실제 시설과 다를 수 있어요.</span>
      </footer>
    </div>
  );
}
