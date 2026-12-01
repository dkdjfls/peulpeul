import { useState } from 'react';
import { Link } from 'react-router-dom';
import SubHeader from '../components/SubHeader.jsx';
import { ChevronIcon } from '../components/Icons.jsx';
import { OFFICIAL, UPDATED } from '../data/official.js';
import { GUIDES } from '../data/guides.js';

// 마이 > 자주 묻는 질문
const INK = '#2B2118';
const LINE = '#E6D9C2';
const a = { color: '#2F6BFF', fontWeight: 700 };

const FAQ = [
  {
    group: '서비스 이용',
    items: [
      { q: '플플은 어떤 서비스인가요?', a: <>장례식장, 공항, 응급실처럼 <strong>처음 가면 긴장되는 곳</strong>의 이용 절차를 미리 배우고, 상황극으로 직접 연습해 보는 서비스예요. 절차를 단계별로 익힌 다음, 실제처럼 사람에게 말을 걸고 도장 찍기·키오스크·분향 같은 행동을 해보며 점검할 수 있어요.</> },
      { q: '회원가입 없이도 쓸 수 있나요?', a: <>네, 가입 없이 바로 쓸 수 있어요. 기록과 오답 노트, 커뮤니티 글은 지금 쓰는 기기(브라우저)에 연결돼 저장돼요. 그래서 다른 기기나 브라우저에서는 이어서 볼 수 없고, 브라우저 데이터를 지우면 사라질 수 있어요.</> },
      { q: '어떤 장소들을 체험할 수 있나요?', a: <>지금은 <strong>장례식장, 공항, 응급실, 법원, 투표소, 운전면허시험장</strong> 6곳이에요. 장소마다 이용 순서·준비물 안내, 단계별 체험, 상황극 테스트가 있어요. <Link to="/app/places" style={a}>장소 보러 가기</Link></> },
      { q: '원하는 장소가 없으면 어떻게 하나요?', a: <>커뮤니티에 <strong>"장소 요청"</strong> 글을 남겨 주세요. 많은 분이 원하는 장소부터 만들어요. 1:1 문의로 보내 주셔도 돼요. <Link to="/app/community/write" style={a}>장소 요청 글쓰기</Link></> },
    ],
  },
  {
    group: '상황극 · 테스트',
    items: [
      { q: '순서를 틀리면 어떻게 되나요?', a: <>앞 단계를 건너뛰고 다음 사람에게 말을 걸면 "아직 순서가 아닌 것 같아요"라는 반응과 함께 <strong>매너 점수 -5점</strong>이에요. 진행은 막히지 않으니 앞 단계부터 다시 하면 돼요.</> },
      { q: '점수는 어떻게 매겨지나요?', a: <>사람(단계)마다 최대 10점이에요. 선택지 문제는 고른 답에 따라 점수가 달라지고, 직접 해보기 문제는 <strong>실수 0번 10점 · 1번 5점 · 2번 0점 · 3번 이상 -5점</strong>이에요. 순서를 틀리면 따로 -5점이 붙어요. 전체의 90% 이상이면 "준비 완료"예요.</> },
      { q: '틀린 문제는 어디서 다시 볼 수 있나요?', a: <><strong>마이 › 오답 노트</strong>에서 내가 한 선택, 올바른 방법, 해설을 다시 볼 수 있어요. <Link to="/app/my?tab=notes" style={a}>오답 노트 열기</Link></> },
      { q: '같은 장소를 여러 번 도전할 수 있나요?', a: <>네, 몇 번이든 다시 할 수 있어요. 테스트가 끝나면 "다시 도전하기"를 누르거나 장소 선택에서 다시 들어오면 돼요. 도전할 때마다 <strong>마이 › 내 기록</strong>에 점수가 쌓여요.</> },
    ],
  },
  {
    group: '정보의 정확성',
    items: [
      { q: '평면도가 실제 장소와 똑같나요?', a: <>아니요. 평면도는 여러 시설의 <strong>일반적인 구조를 단순하게 정리한 그림</strong>이에요. 실제 건물의 배치, 창구 위치, 동선은 장소마다 달라요. 현장에서는 안내 표지판과 직원 안내를 따라 주세요.</> },
      {
        q: '절차나 준비물 정보는 믿을 수 있나요?',
        a: (
          <>
            공식 안내를 참고해 정리했고, 장소별 <strong>마지막 업데이트 날짜</strong>를 표시해요. 다만 제도나 기관마다 바뀔 수 있으니 가기 전에 공식 안내를 꼭 확인하세요. 실제와 다른 점을 발견하면 장소 안내 화면의 <strong>"정보 수정 요청"</strong>으로 알려 주세요.
            <span style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
              {Object.keys(OFFICIAL).map((id) => (
                <span key={id} style={{ fontSize: 13 }}>
                  <strong>{GUIDES[id]?.name || id}</strong> <span style={{ color: '#8E7357' }}>· 업데이트 {UPDATED[id]}</span><br />
                  {OFFICIAL[id].map((o, i) => <span key={o.url}>{i > 0 && ' · '}<a href={o.url} target="_blank" rel="noopener noreferrer" style={a}>{o.name} ↗</a></span>)}
                </span>
              ))}
            </span>
          </>
        ),
      },
    ],
  },
];

export default function MyFaq() {
  const [open, setOpen] = useState('0-0');

  return (
    <div className="screen">
      <SubHeader title="자주 묻는 질문" fallback="/app/my/settings" />
      <div className="scroll" style={{ flex: 1, padding: '4px 20px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {FAQ.map((g, gi) => (
          <section key={g.group}>
            <h2 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 800, color: '#8E7357' }}>{g.group}</h2>
            <div style={{ borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}`, overflow: 'hidden' }}>
              {g.items.map((it, i) => {
                const id = `${gi}-${i}`;
                const on = open === id;
                return (
                  <div key={id} style={{ borderTop: i ? `1px solid ${LINE}` : 'none' }}>
                    <button type="button" aria-expanded={on} onClick={() => setOpen(on ? '' : id)}
                      style={{ width: '100%', minHeight: 54, padding: '12px 16px', border: 'none', background: 'none', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', color: INK }}>
                      <span style={{ fontSize: 15, fontWeight: 800, color: '#F2B84B' }}>Q</span>
                      <span style={{ flex: 1, fontSize: 15, fontWeight: 700, lineHeight: 1.45 }}>{it.q}</span>
                      <ChevronIcon open={on} />
                    </button>
                    {on && <div style={{ padding: '0 16px 16px 40px', fontSize: 14, lineHeight: 1.7, color: '#4A3B2F' }}>{it.a}</div>}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

      </div>
    </div>
  );
}
