// 장소 안내 정보의 마지막 업데이트 날짜와 공식 안내 링크
// 절차나 준비물을 고치면 UPDATED 날짜도 같이 바꿔 주세요.
export const UPDATED = {
  funeral: '2026.12.15',
  airport: '2026.12.15',
  er: '2026.12.15',
  court: '2026.12.15',
  vote: '2026.12.15',
  license: '2026.12.15',
};

export const OFFICIAL = {
  funeral: [{ name: 'e하늘 장사정보시스템', url: 'https://www.ehaneul.go.kr' }],
  airport: [{ name: '인천국제공항', url: 'https://www.airport.kr' }, { name: '외교부 해외안전여행', url: 'https://www.0404.go.kr' }],
  er: [{ name: '응급의료포털 E-GEN', url: 'https://www.e-gen.or.kr' }],
  court: [{ name: '대한민국 법원', url: 'https://www.scourt.go.kr' }],
  vote: [{ name: '중앙선거관리위원회', url: 'https://www.nec.go.kr' }],
  license: [{ name: '도로교통공단 안전운전 통합민원', url: 'https://www.safedriving.or.kr' }],
};

// 본투표소 찾기: 투표소는 주소로 정해져서 위치로 찾지 않고 이 사이트로 가요 (2026-12-15 주소 확인)
export const VOTE_URL = 'https://www.nec.go.kr/site/nec/main.do';
