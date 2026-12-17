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

// 장소 안내 "공식 사이트에서 하기" 버튼 (PRD.md F4, DESIGN.md 6절 — 2026-12-15 주소 확인)
// checked: 안쪽 페이지까지 확인했으면 true. false면 사이트 메인으로 가요 (메뉴가 스크립트라 안쪽 주소를 못 찾음)
export const ACTIONS = {
  funeral: { label: '장례식장 정보 찾기', site: 'e하늘 장사정보시스템', url: 'https://15774129.go.kr/portal/esky/main/main.do', checked: false },
  airport: { label: '출국장 혼잡도 보기', site: '인천국제공항', url: 'https://www.airport.kr/', checked: false },
  er: { label: '응급실 찾기', site: '응급의료포털 E-GEN', url: 'https://www.e-gen.or.kr/egen/search_emergency_room.do', checked: true },
  court: { label: '내 사건 검색하기', site: '대한민국 법원', url: 'https://www.scourt.go.kr/', checked: false },
  vote: { label: '선거관리위원회 사이트 열기', site: '중앙선거관리위원회', url: 'https://www.nec.go.kr/site/nec/main.do', checked: false },
  license: { label: '시험 예약하기', site: '도로교통공단 안전운전 통합민원', url: 'https://www.safedriving.or.kr/', checked: false },
};
