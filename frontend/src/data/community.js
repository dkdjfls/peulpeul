// 커뮤니티 설정 + 처음에 보여줄 예시 글 (DB에 seed로 들어가요: backend/scripts/make-seed.mjs)

// 상단 장소 필터칩 (가로 스크롤 / 목록을 옆으로 밀면 다음 장소로)
export const C_PLACES = [
  { id: 'all', name: '전체' },
  { id: 'funeral', name: '장례식장', chip: ['#EFEAFA', '#6B4BB8'], intro: '조문 예절, 상주와 인사, 부의금 이야기' },
  { id: 'airport', name: '공항', chip: ['#E6EEF6', '#2D5B8A'], intro: '체크인, 보안검색, 출국심사 이야기' },
  { id: 'er', name: '응급실', chip: ['#FBEAE7', '#B23A2E'], intro: '접수, 중증도 분류, 보호자 이야기' },
  { id: 'court', name: '법원', chip: ['#E6EEF6', '#2D5B8A'], intro: '출석, 법정 예절, 증인 이야기' },
  { id: 'vote', name: '투표소', chip: ['#E4F3EB', '#1E7A4F'], intro: '신분증 확인, 기표, 첫 투표 이야기' },
  { id: 'license', name: '면허시험장', chip: ['#FAF0E1', '#9A5A12'], intro: '학과·기능·도로주행 시험 이야기' },
];
export const placeOf = (id) => C_PLACES.find((p) => p.id === id) || { id, name: id, chip: ['#F1ECE3', '#6B5A48'] };

export const CATEGORIES = [
  { id: 'tip', name: '꿀팁', desc: '알아두면 좋은 것', chip: ['#E4F3EB', '#1E7A4F'] },
  { id: 'oops', name: '당황했던 순간', desc: '이럴 땐 어떻게?', chip: ['#FBEAE7', '#B23A2E'] },
  { id: 'question', name: '질문', desc: '먼저 가본 사람에게', chip: ['#E6EEF6', '#2D5B8A'] },
  { id: 'request', name: '장소 요청', desc: '이 장소도 만들어줘요', chip: ['#F1ECE3', '#6B5A48'] },
];
export const catOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];

// hours: 몇 시간 전에 쓴 글인지 / poll: 투표 선택지와 처음 표 수
export const SEED_POSTS = [
  {
    id: 1, place: 'airport', category: 'tip', nickname: '여권챙김', badge: '공항 테스트 완료', hours: 30, helpful: 128,
    title: '[공항] 보조배터리는 꼭 기내 가방에! 체크인에서 짐을 다시 풀었어요',
    body: '부치는 캐리어에 보조배터리를 넣었다가 체크인 카운터에서 불려가서 짐을 다 다시 풀었어요.\n보조배터리, 전자담배, 라이터는 무조건 기내 가방으로! 용량(Wh)이 적힌 스티커도 확인하세요.',
    comments: [
      { id: 1, nickname: '첫해외', body: '저도 똑같이 불려갔어요 ㅠㅠ 미리 알았으면…', hours: 20 },
      { id: 2, nickname: '비행기러버', body: '100Wh 넘는 건 항공사 승인이 필요하대요.', hours: 12 },
    ],
  },
  {
    id: 2, place: 'funeral', category: 'oops', nickname: '첫조문러', badge: '장례식장 테스트 완료', hours: 50, helpful: 32,
    title: '상주 앞에서 무슨 말을 해야 할지 몰라 굳어버렸어요',
    body: '분향하고 절까지는 배운 대로 했는데, 상주분과 맞절하고 나니 머리가 하얘졌어요. 결국 아무 말도 못 하고 고개만 숙이고 나왔는데 실례였을까요?',
    poll: { options: ['"삼가 고인의 명복을 빕니다" 한마디', '말없이 고개 숙여 인사하기', '"힘내세요"라고 손잡아 주기'], base: [41, 37, 6] },
    comments: [
      { id: 3, nickname: '조문두번째', body: '말없이 고개 숙이는 것도 충분한 위로예요. 저는 "삼가 고인의 명복을 빕니다" 한마디만 외워 갔어요.', hours: 26 },
      { id: 4, nickname: '상주였던사람', body: '상주 입장에서는 와준 것만으로 정말 고마워요. 너무 걱정 마세요.', hours: 10 },
    ],
  },
  {
    id: 3, place: 'license', category: 'tip', nickname: '면허준비중', badge: '면허시험장 테스트 완료', hours: 70, helpful: 57,
    title: '기능시험 출발 전 점검 순서 정리했어요',
    body: '좌석·미러 맞추기 → 안전벨트 → 브레이크 밟고 시동 → 기어 D → 왼쪽 깜빡이 + 주차브레이크 해제 → 출발!\n순서 틀리면 감점이라 차 타기 전에 입으로 한 번 말해보고 들어가세요.',
    comments: [{ id: 5, nickname: '삼수생', body: '깜빡이 안 켜서 떨어진 1인… 꼭 기억하세요', hours: 40 }],
  },
  {
    id: 4, place: 'er', category: 'question', nickname: '걱정많은딸', hours: 90, helpful: 21, solved: true,
    title: '밤에 응급실 가면 보호자도 같이 들어갈 수 있나요?',
    body: '엄마가 밤에 갑자기 아프시면 같이 들어가도 되는지 궁금해요. 병원마다 다른가요?',
    comments: [
      { id: 6, nickname: '간호사언니', body: '보통 보호자 1명은 같이 들어갈 수 있어요. 다만 병원 상황에 따라 대기실에서 기다리라고 할 수도 있어요. 신분증 꼭 챙기세요!', hours: 80, adopted: true },
      { id: 7, nickname: '밤샘보호자', body: '저는 출입증(팔찌) 받고 들어갔어요.', hours: 60 },
    ],
  },
  {
    id: 5, place: 'vote', category: 'tip', nickname: '첫투표완료', badge: '투표소 테스트 완료', hours: 120, helpful: 44,
    title: '도장은 칸 안에만! 두 칸에 걸치면 무효예요',
    body: '기표용구로 찍을 때 선 위에 걸치면 무효표가 될 수 있어요. 칸 가운데를 꾹 눌러서 찍고, 투표지는 안쪽으로 접어서 넣으면 돼요. 기표소 안 사진 촬영도 금지!',
    comments: [{ id: 8, nickname: '스무살', body: '인증샷 찍으려다 말았는데 다행이다…', hours: 100 }],
  },
  {
    id: 6, place: 'court', category: 'oops', nickname: '증인출석', hours: 140, helpful: 18,
    title: '법정에서 휴대폰 진동이 울렸어요…',
    body: '무음으로 해뒀다고 생각했는데 진동이 울려서 모두가 쳐다봤어요. 판사님이 꺼달라고 하셨는데 너무 창피했어요.',
    poll: { options: ['전원을 아예 끄고 들어가기', '무음 + 비행기 모드', '가방 깊숙이 넣어두기'], base: [52, 23, 3] },
    comments: [{ id: 9, nickname: '법원직원', body: '입정 전에 전원을 끄는 게 제일 안전해요.', hours: 130 }],
  },
  {
    id: 7, place: 'airport', category: 'question', nickname: '혼자여행', hours: 22, helpful: 9,
    title: '자동출입국 심사는 사전 등록 꼭 해야 하나요?',
    body: '처음 해외 가는데 자동출입국심사대를 써보고 싶어요. 따로 등록해야 하나요?',
    comments: [{ id: 10, nickname: '출장러', body: '만 19세 이상 국민은 사전 등록 없이 바로 이용할 수 있어요! 여권 사진면을 스캔하고 지문, 얼굴 확인하면 끝.', hours: 15 }],
  },
  {
    id: 8, place: 'er', category: 'tip', nickname: '응급실다녀옴', badge: '응급실 테스트 완료', hours: 46, helpful: 63,
    title: '접수할 때 증상 시작 시간을 미리 정리해 가세요',
    body: '키오스크나 접수창구에서 "언제부터 아팠는지", "먹은 약"을 꼭 물어봐요. 메모장에 적어가니까 훨씬 덜 당황했어요.',
    comments: [],
  },
  {
    id: 9, place: 'funeral', category: 'tip', nickname: '예절선생', hours: 160, helpful: 75,
    title: '부의금 봉투는 이름을 뒷면 왼쪽 아래에',
    body: '앞면에는 "부의(賻儀)" 또는 "근조(謹弔)", 뒷면 왼쪽 아래에 이름을 세로로 써요. 금액은 홀수(3, 5, 7만 원)로 많이 해요.',
    comments: [{ id: 11, nickname: '첫조문러', body: '이거 몰라서 편의점에서 한참 고민했어요 감사합니다!', hours: 150 }],
  },
  {
    id: 10, place: 'license', category: 'oops', nickname: '도로주행떨', hours: 75, helpful: 12,
    title: '차선 변경할 때 숄더체크를 까먹었어요',
    body: '미러 보고 깜빡이 켜고 바로 핸들 돌렸는데, 고개 돌려 사각지대 확인을 안 해서 감점받았어요.',
    poll: { options: ['룸미러 → 사이드미러 → 깜빡이 → 숄더체크 → 이동', '깜빡이 → 이동 → 미러 확인', '숄더체크만 하면 충분'], base: [64, 5, 2] },
    comments: [],
  },
  {
    id: 11, place: 'vote', category: 'question', nickname: '사전투표고민', hours: 8, helpful: 4,
    title: '사전투표는 주소지 아닌 곳에서도 되나요?',
    body: '주말에 다른 지역에 있을 것 같은데 거기서 사전투표해도 되는지 궁금해요.',
    comments: [],
  },
  {
    id: 12, place: 'court', category: 'request', nickname: '이사준비', hours: 200, helpful: 27,
    title: '주민센터 전입신고 체험도 만들어주세요',
    body: '처음 자취 시작하면서 전입신고, 확정일자 받는 게 너무 헷갈렸어요. 법원처럼 단계별로 연습할 수 있으면 좋겠어요!',
    comments: [{ id: 12, nickname: '자취3년차', body: '완전 공감… 확정일자 개념부터 어려워요', hours: 190 }],
  },
];
