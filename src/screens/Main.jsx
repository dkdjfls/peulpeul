import logo from '../assets/logo.png';
import { Link } from 'react-router-dom';
import { ChevronRight, StarIcon } from '../components/Icons.jsx';
import { toggleFavorite, useSettings } from '../settings.js';
import { sfx } from '../sound.js';
import PlanCard from '../components/PlanCard.jsx';

// 시안 "메인"
const CARDS = [
  { id: 'funeral', cat: '경조사', chip: ['#EFEAFA', '#6B4BB8'], name: '장례식장', desc: '조객록부터 분향, 상주와 인사까지 조문 예절을 순서대로', meta: '절차 7단계 · 준비물 4개' },
  { id: 'airport', cat: '여행 · 출입국', chip: ['#E6EEF6', '#2D5B8A'], name: '공항', desc: '체크인, 보안검색, 출국심사부터 입국 후 세관까지', meta: '절차 7단계 · 준비물 7개' },
  { id: 'er', cat: '위급 상황', chip: ['#FBEAE7', '#B23A2E'], name: '응급실', desc: '접수와 중증도 분류, 대기, 진료까지 당황하지 않게', meta: '절차 7단계 · 준비물 6개' },
  { id: 'court', cat: '법적 절차', chip: ['#E6EEF6', '#2D5B8A'], name: '법원', desc: '보안 검색부터 법정 찾기, 출석 확인과 재판 예절까지', meta: '절차 7단계 · 준비물 5개' },
  { id: 'vote', cat: '시민 의무', chip: ['#E4F3EB', '#1E7A4F'], name: '투표소', desc: '신분증 확인부터 기표, 투표함까지 첫 투표 준비', meta: '절차 7단계 · 준비물 3개' },
  { id: 'license', cat: '시험', chip: ['#FAF0E1', '#9A5A12'], name: '운전면허시험장', desc: '접수, 적성검사, 학과·기능시험부터 면허 발급까지', meta: '절차 6단계 · 준비물 6개' },
];
// 즐겨찾기한 장소를 앞으로
const sortedCards = (fav = []) => CARDS.slice().sort((a, b) => (fav.includes(a.id) ? fav.indexOf(a.id) : 99) - (fav.includes(b.id) ? fav.indexOf(b.id) : 99));

const HOW = [
  ['장소를 고르고 미리 배우세요', '준비물 체크리스트로 챙길 것을 확인하고, 평면도 위에서 어디로 가서 무엇을 하는지 순서대로 익혀요. 자주 하는 실수와 예절 팁도 함께 알려줘요.'],
  ['상황극으로 직접 해보세요', '캐릭터를 움직여 사람에게 말을 걸고 어떻게 행동할지 골라요. 순서를 틀리거나 돌발 상황이 나타나도 당황하지 않게 연습할 수 있어요.'],
  ['결과를 확인하고 나누세요', '매너 점수와 오답 노트로 부족한 부분을 다시 보고, 커뮤니티에서 먼저 가본 사람들의 꿀팁을 보거나 내 경험을 나눠요.'],
];

const wrap = { maxWidth: 1200, margin: '0 auto' };
// 메인 버튼: 세로 2줄, 화면 폭 꽉 채움
const heroBtn = { width: '100%', padding: '17px 20px', borderRadius: 16, fontSize: 18, fontWeight: 800, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 };

export default function Main() {
  const base = "/app";
  const playTo = "/app/places";
  const { favorites = [] } = useSettings();
  return (
    <div style={{ color: '#1B1E23', background: '#F6F5F1', }}>
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E3E1DA' }}>
        <div style={{ ...wrap, padding: '18px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <a href="#top" style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#1B1E23' }}>
            <img src={logo} alt="" width="36" height="38" style={{ display: 'block' }} />
            <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>플플</span>
          </a>
          <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 28, fontSize: 15, fontWeight: 500 }}>
            <a href="#places" style={{ color: '#1B1E23' }}>장소 둘러보기</a>
            <Link to={playTo} style={{ color: '#1B1E23' }}>상황극 체험</Link>
            <a href="#how" style={{ color: '#1B1E23' }}>이용 방법</a>
          </nav>
        </div>
      </header>

      <div style={{ ...wrap, padding: '16px 24px 0' }}><PlanCard /></div>

      <section id="top" style={{ ...wrap, padding: '48px 24px 24px', display: 'flex', flexWrap: 'wrap', gap: 40, alignItems: 'center' }}>
        <div style={{ flex: '1 1 460px', minWidth: 0 }}>
          <p style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#8E7357' }}>처음 가는 곳, 미리 한 번 걸어보기</p>
          <h1 className="hero-title" style={{ margin: 0, fontSize: 52, lineHeight: 1.22, fontWeight: 800, letterSpacing: '-0.03em' }}>가기 전에 미리 알면<br />당황하지 않아요</h1>
          <p style={{ margin: '20px 0 0', fontSize: 15, lineHeight: 1.7, color: '#4A4F58', maxWidth: 520 }}>장례식장, 공항, 법원처럼 평생 몇 번 가지 않는 곳. 어디로 가서 무엇을 해야 하는지, 무엇을 챙겨야 하는지 미리 확인하고 연습해 보세요.</p>
          <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <Link to={playTo} style={{ ...heroBtn, background: '#F2B84B', color: '#2B2118', boxShadow: '0 4px 0 #C9922E, 0 10px 22px rgba(185, 133, 43, 0.35)', gap: 7 }}><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" style={{ flexShrink: 0, marginRight: -1 }}><path fill="#2B2118" d="M7 5.6v12.8a1.6 1.6 0 0 0 2.4 1.4l10.4-6.4a1.6 1.6 0 0 0 0-2.8L9.4 4.2A1.6 1.6 0 0 0 7 5.6z" /></svg>1분 체험하기</Link>
            <p style={{ width: '100%', height: 44, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 16, color: '#4A4F58' }}>
              처음이라면?
              <a href="#how" style={{ fontWeight: 700, color: '#1F4FD1', textDecoration: 'underline', textUnderlineOffset: 3 }}>이용 방법</a>
            </p>
          </div>
        </div>
      </section>

      <section id="places" style={{ ...wrap, padding: '16px 24px 80px' }}>
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em' }}>어디가 처음이세요?</h2>
          <p style={{ margin: '10px 0 0', fontSize: 16, color: '#5C616A' }}>장소를 누르면 이용 절차와 준비물 체크리스트를 볼 수 있어요.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
          {sortedCards(favorites).map((c) => (
            <Link key={c.id} className="card" to={`${base}/guide/${c.id}`} style={{ position: 'relative', flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12, background: '#FFFFFF', border: '1px solid #E3E1DA', borderRadius: 16, padding: 24, color: '#1B1E23' }}>
              <button type="button" aria-pressed={favorites.includes(c.id)} aria-label={`${c.name} 즐겨찾기${favorites.includes(c.id) ? ' 해제' : ''}`}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); sfx('tap'); toggleFavorite(c.id); }}
                style={{ position: 'absolute', top: 12, right: 12, width: 44, height: 44, border: 'none', borderRadius: 22, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <StarIcon on={favorites.includes(c.id)} />
              </button>
              <span style={{ alignSelf: 'flex-start', marginLeft: -10, fontSize: 12, fontWeight: 700, color: c.chip[1], background: c.chip[0], padding: '5px 10px', borderRadius: 999 }}>{c.cat}</span>
              <span style={{ fontSize: 22, fontWeight: 800 }}>{c.name}</span>
              <span style={{ fontSize: 14, lineHeight: 1.6, color: '#5C616A', flexGrow: 1 }}>{c.desc}</span>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ fontSize: 13, color: '#5C616A' }}>{c.meta}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0, fontSize: 14, fontWeight: 700, color: '#2B2118' }}>둘러보기<ChevronRight color="#2B2118" /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="how" style={{ background: '#FFFFFF', borderTop: '1px solid #E3E1DA', borderBottom: '1px solid #E3E1DA' }}>
        <div style={{ ...wrap, padding: '80px 24px' }}>
          <h2 style={{ margin: '0 0 36px', fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em' }}>이렇게 체험해요</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
            {HOW.map(([t, d], k) => (
              <div key={k} style={{ flex: '1 1 280px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span style={{ width: 44, height: 44, borderRadius: 12, background: '#E8EEFC', color: '#1F4FD1', fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{k + 1}</span>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{t}</h3>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#5C616A' }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer id="about" style={{ ...wrap, padding: '40px 24px 56px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, fontSize: 14, color: '#5C616A' }}>
        <span><strong style={{ color: '#1B1E23' }}>플플</strong> · 처음 가는 곳의 이용 절차를 미리 체험하는 서비스</span>
        <span>평면도는 이해를 돕기 위한 일반적인 구조이며 실제 시설과 다를 수 있어요.</span>
      </footer>
    </div>
  );
}
