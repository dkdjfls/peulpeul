// 연습에 나오는 사람·물건 그림과 힌트
import man from '../assets/3d/man.webp';
import woman from '../assets/3d/woman.webp';
import officer from '../assets/3d/officer.webp';
import doctor from '../assets/3d/doctor.webp';
import friend from '../assets/3d/friend.webp';
import envelope from '../assets/3d/envelope.webp';
import phone from '../assets/3d/phone.webp';
import idcard from '../assets/3d/idcard.webp';
import basket from '../assets/3d/basket.webp';
import suitcase from '../assets/3d/suitcase.webp';
import funeral from '../assets/3d/big/funeral.webp';
import airport from '../assets/3d/big/airport.webp';
import er from '../assets/3d/big/er.webp';
import court from '../assets/3d/big/court.webp';
import vote from '../assets/3d/big/vote.webp';
import license from '../assets/3d/big/license.webp';
import { GAME_PLACES } from './gamePlaces.js';

// [그림, "힌트 보며"에서 보여줄 말]
const P = {
  funeral: { guide: [man, '무엇을 알려 주면 바로 찾아 줄 수 있을까요?'], desk: [woman, '현금은 어디에 담아야 할까요?'], altar: [funeral, '향불을 끌 때는 입을 쓰지 않아요.'], host: [funeral, '짧은 말이 더 큰 위로가 될 때가 있어요.'], helper: [woman, '이곳에서는 잔을 부딪치지 않아요.'] },
  airport: { check: [woman, '배터리는 불이 날 수 있어서 직접 들고 타요.'], sec: [officer, '큰 물병은 통과할 수 없어요.'], imm: [officer, '얼굴이 잘 보여야 해요.'], duty: [woman, '갈아타는 비행기가 있다면 봉투를 어떻게 할까요?'], gate: [man, '탑승은 출발 시각보다 먼저 끝나요.'] },
  er: { rec: [woman, '접수가 되어야 다음 단계로 가요.'], tri: [doctor, '자세히 말할수록 정확하게 나눌 수 있어요.'], wait: [doctor, '응급실은 온 순서가 아니라 위급한 순서예요.'], doc: [doctor, '병 이름보다 겪은 증상이 도움이 돼요.'], rad: [doctor, '금속은 사진을 가려요.'], pay: [woman, '집에 가기 전에 챙길 것이 있어요.'] },
  court: { guard: [officer, '누구나 검색을 받아야 들어갈 수 있어요.'], info: [woman, '법정을 정확히 찾게 해 주는 번호가 있어요.'], clerk: [officer, '내가 왔다는 걸 알려야 불러 줘요.'], viewer: [man, '재판 중인 법정 안이에요.'], judge: [court, '묻는 말에 먼저 답해요.'] },
  vote: { id: [woman, '사진으로 본인을 확인해요.'], roll: [man, '이름이 같은 사람이 있을 수 있어요.'], paper: [woman, '용지를 받으면 들를 곳은 한 곳뿐이에요.'], booth: [vote, '안에 놓인 도구만 써요.'], box: [vote, '누구를 찍었는지 보이지 않아야 해요.'] },
  license: { rec: [woman, '시험 전에 먼저 받아야 하는 교육이 있어요.'], eye: [officer, '평소 보는 그대로 검사해요.'], exam: [man, '시험 중에는 넣어 둬야 할 물건이 있어요.'], course: [man, '출발하기 전에 몸부터 안전하게 해요.'], road: [man, '다른 차에게 내 움직임을 먼저 알려요.'], issue: [woman, '합격만으로는 아직 운전할 수 없어요.'] },
};
export const npcsOf = (place) => GAME_PLACES[place].npcs.map((n) => ({ ...n, img: P[place][n.id][0], hint: P[place][n.id][1], best: n.ch.reduce((a, b) => (b.p > a.p ? b : a)) }));
export const npcOf = (place, id) => npcsOf(place).find((n) => n.id === id);

// 어떤 상황을 연습하는지
export const PRACTICE_AS = { funeral: '분향하는 조문 순서로 연습해요.', airport: '국제선 출국 순서로 연습해요.', er: '내가 아파서 온 순서로 연습해요.', court: '증인으로 출석하는 순서로 연습해요.', vote: '선거일 본투표 순서로 연습해요.', license: '처음 응시하는 순서로 연습해요.' };

// 돌발 상황 그림
export const SURPRISE_IMG = {
  'f-acq': friend, 'f-cry': funeral, 'f-envelope': envelope, 'f-phone': phone, 'f-drink': man,
  'a-recheck': officer, 'a-gate': airport, 'a-overweight': suitcase, 'a-passport': idcard, 'a-water': basket,
  'e-protest': man, 'e-worse': er, 'e-medicine': doctor, 'e-water': er, 'e-call': phone,
  'c-phone': phone, 'c-other': man, 'c-delay': court, 'c-memory': court, 'c-coffee': officer,
  'v-mistake': vote, 'v-id': idcard, 'v-photo': phone, 'v-ask': woman, 'v-fold': vote,
  'l-stall': license, 'l-ped': man, 'l-siren': er, 'l-rain': license, 'l-freeze': woman,
};
