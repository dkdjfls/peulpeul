// 배지 목록 (DB badges 테이블에 seed로 들어가요)
// rule: 받는 조건
//   bestTotal n        돌발 상황 "최선" 누적 n번
//   placeClear place   그 장소 실전·고수 90% 이상
//   runMode mode       그 난이도 완주
//   runCalm min        침착함 min 이상으로 완주
//   runAllBest min     한 판에서 돌발 상황 min개 이상, 모두 "최선" (연습 제외)
//   story              커뮤니티 사연 돌발 상황 체험
//   collect n          도감 n개 (n 없으면 전부)
export const BADGE_DEFS = [
  { id: 'calm-king', icon: '🧘', name: '침착왕', desc: '돌발 상황에서 "최선"으로 3번 대처', rule: { type: 'bestTotal', n: 3 } },
  { id: 'calm-legend', icon: '🏔️', name: '평정심의 달인', desc: '돌발 상황에서 "최선"으로 10번 대처', rule: { type: 'bestTotal', n: 10 } },
  { id: 'funeral-master', icon: '🕯️', name: '첫 조문 마스터', desc: '장례식장 실전·고수 90점 이상', rule: { type: 'placeClear', place: 'funeral' } },
  { id: 'airport-master', icon: '✈️', name: '프로 출국러', desc: '공항 실전·고수 90점 이상', rule: { type: 'placeClear', place: 'airport' } },
  { id: 'er-master', icon: '🚑', name: '침착한 보호자', desc: '응급실 실전·고수 90점 이상', rule: { type: 'placeClear', place: 'er' } },
  { id: 'court-master', icon: '⚖️', name: '법정 예절왕', desc: '법원 실전·고수 90점 이상', rule: { type: 'placeClear', place: 'court' } },
  { id: 'vote-master', icon: '🗳️', name: '소중한 한 표', desc: '투표소 실전·고수 90점 이상', rule: { type: 'placeClear', place: 'vote' } },
  { id: 'license-master', icon: '🚗', name: '합격 예감', desc: '운전면허시험장 실전·고수 90점 이상', rule: { type: 'placeClear', place: 'license' } },
  { id: 'master-clear', icon: '🔥', name: '고수 인증', desc: '고수 모드를 끝까지 완주', rule: { type: 'runMode', mode: 'master' } },
  { id: 'steel', icon: '🛡️', name: '강철 멘탈', desc: '침착함 90 이상으로 완주', rule: { type: 'runCalm', min: 90 } },
  { id: 'quick', icon: '⚡', name: '순발력왕', desc: '돌발 상황 2개 이상을 시간 초과 없이 모두 "최선"으로', rule: { type: 'runAllBest', min: 2 } },
  { id: 'story', icon: '💬', name: '사연 체험러', desc: '커뮤니티 사연으로 만든 돌발 상황 체험', rule: { type: 'story' } },
  { id: 'collector', icon: '📒', name: '도감 수집가', desc: '돌발 상황 10개 모으기', rule: { type: 'collect', n: 10 } },
  { id: 'complete', icon: '🏆', name: '도감 완성', desc: '돌발 상황 모두 모으기', rule: { type: 'collect' } },
];
