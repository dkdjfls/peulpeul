import logo from '../assets/logo.png';
import { Link } from 'react-router-dom';
import { PlaceIcon, StarIcon } from '../components/Icons.jsx';
import { toggleFavorite, useSettings } from '../settings.js';
import { sfx } from '../sound.js';
import './home.css';

// 메인: 건물 안내판처럼 장소를 고르고, 동선 점으로 순서를 보여줘요
const CARDS = [
  { id: 'funeral', cat: '경조사', tint: '#EFEAFA', color: '#6B4BB8', name: '장례식장', desc: '조객록부터 분향, 상주와 인사까지 조문 예절을 순서대로', missions: 7, items: 4 },
  { id: 'airport', cat: '출입국', tint: '#E6EEF6', color: '#2D5B8A', name: '공항', desc: '체크인, 보안검색, 출국심사부터 입국 후 세관까지', missions: 7, items: 7 },
  { id: 'er', cat: '위급 상황', tint: '#FBEAE7', color: '#B23A2E', name: '응급실', desc: '접수와 중증도 분류, 대기, 진료까지 당황하지 않게', missions: 7, items: 6 },
  { id: 'court', cat: '법적 절차', tint: '#E9EAF0', color: '#4A5068', name: '법원', desc: '보안 검색부터 법정 찾기, 출석 확인과 재판 예절까지', missions: 7, items: 5 },
  { id: 'vote', cat: '시민 의무', tint: '#E4F3EB', color: '#1E7A4F', name: '투표소', desc: '신분증 확인부터 기표, 투표함까지 첫 투표 준비', missions: 7, items: 3 },
  { id: 'license', cat: '시험', tint: '#FAF0E1', color: '#9A5A12', name: '운전면허시험장', desc: '접수, 적성검사, 학과·기능시험부터 면허 발급까지', missions: 6, items: 6 },
];
// 즐겨찾기한 장소를 앞으로
const sortedCards = (fav = []) => CARDS.slice().sort((a, b) => (fav.includes(a.id) ? fav.indexOf(a.id) : 99) - (fav.includes(b.id) ? fav.indexOf(b.id) : 99));

// 장례식장 절차 앞 네 단계 (src/data/guides.js funeral.steps를 줄여서)
const ROUTE = ['빈소 확인', '조객록', '분향', '상주와 맞절'];

const HOW = [
  ['장소를 고르고 미리 배워요', '준비물 체크리스트로 챙길 것을 확인하고, 평면도 위에서 어디로 가서 무엇을 하는지 순서대로 익혀요. 자주 하는 실수와 예절도 함께 알려줘요.'],
  ['상황극으로 직접 해봐요', '캐릭터를 움직여 사람에게 말을 걸고 어떻게 행동할지 골라요. 순서를 틀리거나 돌발 상황이 나와도 당황하지 않게 연습할 수 있어요.'],
  ['결과를 보고 나눠요', '매너 점수와 오답 노트로 부족한 부분을 다시 보고, 커뮤니티에서 먼저 가본 사람들의 경험을 읽거나 내 경험을 나눠요.'],
];

export default function Main() {
  const { favorites = [] } = useSettings();
  return (
    <div className="home skin">
      <header className="home-top">
        <a href="#top" className="home-brand">
          <img src={logo} alt="" width="30" height="32" style={{ display: 'block' }} />
          플플
        </a>
        <nav aria-label="메인 메뉴">
          <a href="#places">장소</a>
          <Link to="/app/places">상황극</Link>
          <a href="#how">이용 방법</a>
        </nav>
      </header>

      <div id="top" className="home-board sign-plate">
        <i className="screw tl" aria-hidden="true" /><i className="screw tr" aria-hidden="true" /><i className="screw bl" aria-hidden="true" /><i className="screw br" aria-hidden="true" />
        <h1>처음 가는 곳,<br />먼저 한 번<br />걸어봐요</h1>
        <p>장례식장, 공항, 법원처럼 평생 몇 번 가지 않는 곳. 어디로 가서 무엇을 하는지 미리 따라가 보세요.</p>
        <ol className="home-route" aria-label="장례식장에서 처음 하는 네 단계">
          {ROUTE.map((s, k) => (
            <li key={s}><b className="sphere" aria-hidden="true">{k + 1}</b>{s}</li>
          ))}
        </ol>
        <p className="home-route-caption">장례식장에 가면 이 순서로 움직여요</p>
        <Link to="/app/places" className="home-cta press press-sign">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M7 5.6v12.8a1.6 1.6 0 0 0 2.4 1.4l10.4-6.4a1.6 1.6 0 0 0 0-2.8L9.4 4.2A1.6 1.6 0 0 0 7 5.6z" /></svg>
          1분 체험하기
        </Link>
        <p className="home-help">처음이라면 <a href="#how">이용 방법</a>부터 보세요</p>
      </div>

      <div id="places" className="home-places">
        <h2>어디가 처음이세요?</h2>
        <p className="home-lead">장소를 고르면 이용 순서와 준비물 체크리스트가 나와요.</p>
        <ul className="home-dir raise">
          {sortedCards(favorites).map((c) => {
            const on = favorites.includes(c.id);
            return (
              <li key={c.id}>
                <Link to={`/app/guide/${c.id}`}>
                  <span className="tile" aria-hidden="true" style={{ background: c.tint }}><PlaceIcon id={c.id} color={c.color} size={22} /></span>
                  <span><strong>{c.name}</strong><span className="cat" style={{ color: c.color }}>{c.cat}</span></span>
                  <span className="desc">{c.desc}</span>
                  <span className="meta"><span>미션 {c.missions}개</span><span>준비물 {c.items}개</span></span>
                </Link>
                <button type="button" className="home-fav" aria-pressed={on} aria-label={`${c.name} 즐겨찾기${on ? ' 해제' : ''}`}
                  onClick={() => { sfx('tap'); toggleFavorite(c.id); }}>
                  <StarIcon on={on} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div id="how" className="home-how">
        <h2>이렇게 연습해요</h2>
        <ol className="home-steps">
          {HOW.map(([t, d], k) => (
            <li key={t}>
              <b className="sphere" aria-hidden="true">{k + 1}</b>
              <div><h3>{t}</h3><p>{d}</p></div>
            </li>
          ))}
        </ol>
      </div>

      <footer className="home-foot">
        <p>플플은 처음 가는 곳의 이용 절차를 미리 체험해 보는 서비스예요.</p>
        <p>평면도는 이해를 돕기 위한 일반적인 구조라 실제 시설과 다를 수 있어요.</p>
      </footer>
    </div>
  );
}
