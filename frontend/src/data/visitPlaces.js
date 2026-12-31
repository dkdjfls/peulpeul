// 방문 만들기에 쓰는 장소 6곳과 "무엇을 하러" (DESIGN.md 2절)
import funeral from '../assets/3d/funeral.webp';
import airport from '../assets/3d/airport.webp';
import er from '../assets/3d/er.webp';
import court from '../assets/3d/court.webp';
import vote from '../assets/3d/vote.webp';
import license from '../assets/3d/license.webp';
import airportBig from '../assets/3d/big/airport.webp';
import courtBig from '../assets/3d/big/court.webp';
import erBig from '../assets/3d/big/er.webp';
import voteBig from '../assets/3d/big/vote.webp';
import licenseBig from '../assets/3d/big/license.webp';
import funeralBig from '../assets/3d/big/funeral.webp';

// big: 오늘 방문 화면에 크게 보이는 고화질 그림
export const PLACES = [
  { id: 'funeral', name: '장례식장', img: funeral, big: funeralBig },
  { id: 'airport', name: '공항', img: airport, big: airportBig },
  { id: 'er', name: '응급실', img: er, big: erBig },
  { id: 'court', name: '법원', img: court, big: courtBig },
  { id: 'vote', name: '투표소', img: vote, big: voteBig },
  { id: 'license', name: '운전면허시험장', img: license, big: licenseBig },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id);

// id는 data/variants.js 의 상황 id와 같아요. ask: 고르는 창 제목
export const PURPOSES = {
  funeral: { ask: '어떻게 조문하세요?', list: [
    { id: 'a', name: '분향', go: '분향하러', note: '불교, 일반. 향을 꽂고 두 번 절해요' },
    { id: 'b', name: '헌화', go: '헌화하러', note: '기독교, 천주교. 꽃을 올리고 묵념해요' }] },
  airport: { ask: '무엇을 하러 가세요?', list: [
    { id: 'a', name: '국제선 출국', go: '출국하러', note: '해외로 나가요' },
    { id: 'c', name: '입국', go: '입국하러', note: '해외에서 돌아와요' },
    { id: 'b', name: '국내선', go: '국내선 타러', note: '국내에서 이동해요' }] },
  er: { ask: '누가 아픈가요?', list: [
    { id: 'a', name: '내가 아파요', go: '진료받으러', note: '접수부터 수납까지 직접 해요' },
    { id: 'b', name: '보호자로 가요', go: '보호자로', note: '아픈 사람을 도와 함께 가요' }] },
  court: { ask: '무엇을 하러 가세요?', list: [
    { id: 'a', name: '재판 방청', go: '방청하러', note: '방청석에서 지켜봐요' },
    { id: 'b', name: '증인, 당사자', go: '출석하러', note: '소환장을 받고 출석해요' }] },
  vote: { ask: '언제 투표하세요?', list: [
    { id: 'a', name: '본투표', go: '본투표하러', note: '선거일에 정해진 내 투표소로 가요' },
    { id: 'b', name: '사전투표', go: '사전투표하러', note: '전국 사전투표소 어디나 갈 수 있어요' }] },
  license: { ask: '무엇을 하러 가세요?', list: [
    { id: 'a', name: '처음 응시', go: '시험 보러', note: '접수하고 시험을 봐요' },
    { id: 'b', name: '갱신, 적성검사', go: '갱신하러', note: '면허증을 새로 받아요' }] },
};
export const purposeOf = (place, id) => PURPOSES[place].list.find((x) => x.id === id) || PURPOSES[place].list[0];
