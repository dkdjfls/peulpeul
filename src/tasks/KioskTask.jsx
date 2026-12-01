import { useState } from 'react';
import { TaskFrame, makeResult } from './common.jsx';

// 가상 키오스크 조작 (응급실 접수)
// cfg.cases 가 있으면 할 때마다 다른 환자가 나와요. 환자 정보에 맞춰 화면과 정답을 만들어요.
let lastCase = -1;
const pickCase = (cases) => {
  let i = Math.floor(Math.random() * cases.length);
  if (cases.length > 1 && i === lastCase) i = (i + 1) % cases.length;
  lastCase = i;
  return cases[i];
};

export function buildKiosk(base, c) {
  const story = `상황을 다시 봐요: "${c.story}"`;
  const idBtns = [
    c.first
      ? { l: "환자번호 입력", why: "처음 온 병원이라 환자번호가 없어요.", light: true }
      : { l: "환자번호 입력", to: "pno", light: true },
    { l: "신분증 올려놓기", to: "scan" },
    { l: "주민등록번호 입력", to: "rrn" },
  ];
  const partWhy = (p) => {
    if (c.part === "다쳤어요" && p === "팔·다리") return "넘어지거나 부딪혀 다쳤을 땐 \"다쳤어요\"를 골라요.";
    if (p === "다쳤어요") return "다친 게 아니에요. " + story;
    return story;
  };
  return {
    ...base,
    title: `${base.title} · ${c.name} 님`,
    scenario: [
      c.first ? "이 병원은 처음 와요" : `전에 와본 병원이에요 · 환자번호 ${c.patientNo}`,
      c.story,
      `신분증: ${c.name} / ${c.rrn}-${c.sex}******`,
    ],
    idName: c.name,
    idNo: `${c.rrn}-${c.sex}******`,
    start: "home",
    best: `응급 접수 → ${c.first ? "처음 왔어요" : "다녀간 적 있어요"} → ${c.first ? "신분증/주민번호" : "환자번호·신분증·주민번호 중 하나"}로 본인 확인 → ${c.name} 님 맞음 → 증상(${c.part}) → 시작 시간(${c.onset}) → 개인정보 동의 → 접수증 출력`,
    screens: {
      home: { step: "1/6", prompt: "원하시는 업무를 선택하세요.", btns: [
        { l: "외래 예약 확인", why: "응급실에서는 응급 접수를 눌러요." },
        { l: "응급 접수", to: "visit" },
        { l: "진료비 수납", why: "수납은 진료가 끝난 뒤에 해요." },
      ] },
      visit: { step: "2/6", prompt: "이 병원에 처음 오셨나요?", btns: [
        c.first ? { l: "다녀간 적 있어요", why: "이 병원은 처음이라고 했죠.", light: true }
                : { l: "다녀간 적 있어요", to: "id", light: true },
        c.first ? { l: "처음 왔어요", to: "id" }
                : { l: "처음 왔어요", why: "전에 와본 병원이에요. 기록을 이어 쓰려면 \"다녀간 적 있어요\"를 골라요." },
      ] },
      id: { step: "3/6", prompt: "본인 확인 방법을 선택하세요.", btns: idBtns },
      scan: { step: "3/6", type: "scan", prompt: "신분증을 판독기에 올려주세요.", next: "confirm" },
      rrn: { step: "3/6", type: "keypad", mask: true, prompt: "주민등록번호 앞 6자리를 입력하세요.", target: c.rrn, next: "confirm", why: "신분증에 적힌 앞 6자리를 다시 확인해요." },
      pno: { step: "3/6", type: "keypad", prompt: "환자번호를 입력하세요.", target: c.patientNo || "", next: "confirm", why: "환자번호를 다시 확인해요." },
      confirm: { step: "4/6", prompt: `${c.name} 님이 맞으신가요?`, btns: [
        { l: "아니요", why: "신분증의 이름과 같아요.", light: true },
        { l: "네, 맞아요", to: "sym" },
      ] },
      sym: { step: "5/6", prompt: "가장 불편한 곳을 선택하세요.", grid: true,
        btns: base.parts.map((p) => (p === c.part ? { l: p, to: "time" } : { l: p, why: partWhy(p) })) },
      time: { step: "5/6", prompt: "증상이 언제 시작됐나요?", grid: true,
        btns: base.onsets.map((o) => (o === c.onset ? { l: o, to: "agree" } : { l: o, why: story })) },
      agree: { step: "6/6", prompt: "개인정보 수집·이용에 동의하시겠어요? (필수)", btns: [
        { l: "동의 안 함", why: "필수 항목에 동의해야 접수할 수 있어요.", light: true },
        { l: "동의", to: "done" },
      ] },
      done: { step: "완료", prompt: "접수되었습니다. 접수증을 받아 중증도 분류소로 가세요.", btns: [{ l: "접수증 출력", finish: true }] },
    },
  };
}

export default function KioskTask({ cfg: raw, onDone, onQuit }) {
  const [cfg] = useState(() => (raw.cases?.length ? buildKiosk(raw, pickCase(raw.cases)) : raw));
  const [sid, setSid] = useState(cfg.start);
  const [miss, setMiss] = useState([]);
  const [msg, setMsg] = useState(null);
  const [digits, setDigits] = useState('');
  const [scanning, setScanning] = useState(false);
  const s = cfg.screens[sid];

  const wrong = (why) => { setMiss((m) => [...m, why]); setMsg({ ok: false, text: why }); };
  const go = (to) => { setSid(to); setMsg(null); setDigits(''); };
  const press = (b) => {
    if (b.finish) { setMsg({ ok: true, text: cfg.doneText }); setTimeout(() => onDone(makeResult(miss, cfg)), 1000); return; }
    if (b.to) go(b.to); else wrong(b.why);
  };
  const key = (k) => {
    if (k === '지움') return setDigits((d) => d.slice(0, -1));
    if (k === '확인') {
      if (digits === s.target) go(s.next);
      else { wrong(s.why); setDigits(''); }
      return;
    }
    if (digits.length < s.target.length) setDigits((d) => d + k);
  };
  const scan = () => {
    setScanning(true);
    setTimeout(() => { setScanning(false); go(s.next); }, 1200);
  };

  const btn = { minHeight: 52, borderRadius: 10, border: 0, background: '#1F4FD1', color: '#FFFFFF', fontSize: 15, fontWeight: 800 };

  return (
    <TaskFrame cfg={cfg} msg={msg} missCount={miss.length} onQuit={onQuit}
      footer={<div style={{ fontSize: 11, color: '#8E7357', textAlign: 'center' }}>가상 키오스크예요. 병원마다 화면과 순서는 조금씩 달라요.</div>}>
      <div style={{ width: 330, height: 430, padding: 12, borderRadius: 22, background: '#2B2F36', boxShadow: '0 8px 20px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flexGrow: 1, borderRadius: 10, background: '#F4F7FC', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 14px', background: '#1F4FD1', color: '#FFFFFF', fontSize: 13, fontWeight: 800, display: 'flex', justifyContent: 'space-between' }}>
            <span>{cfg.brand}</span><span style={{ fontWeight: 500 }}>{s.step || ''}</span>
          </div>
          <div style={{ flexGrow: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#1B1E23', lineHeight: 1.4 }}>{s.prompt}</div>

            {s.btns && (
              <div style={{ display: 'grid', gridTemplateColumns: s.grid ? '1fr 1fr' : '1fr', gap: 8, marginTop: 'auto' }}>
                {s.btns.map((b, k) => (
                  <button key={k} type="button" onClick={() => press(b)} style={{ ...btn, background: b.light ? '#FFFFFF' : '#1F4FD1', color: b.light ? '#1F4FD1' : '#FFFFFF', border: b.light ? '2px solid #1F4FD1' : 0 }}>{b.l}</button>
                ))}
              </div>
            )}

            {s.type === 'keypad' && (
              <>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                  {Array.from({ length: s.target.length }, (_, k) => (
                    <span key={k} style={{ width: 32, height: 40, borderRadius: 6, border: '2px solid #1F4FD1', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800 }}>{digits[k] || ''}</span>
                  ))}
                  {s.mask && <span style={{ alignSelf: 'center', fontSize: 18, fontWeight: 800 }}>- ●●●●●●●</span>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 'auto' }}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '확인'].map((k) => (
                    <button key={k} type="button" onClick={() => key(k)} style={{ minHeight: 44, borderRadius: 8, border: 0, background: k === '확인' ? '#1F4FD1' : '#DDE5F4', color: k === '확인' ? '#FFFFFF' : '#1B1E23', fontSize: 16, fontWeight: 800 }}>{k}</button>
                  ))}
                </div>
              </>
            )}

            {s.type === 'scan' && (
              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 200, height: 26, borderRadius: 6, background: scanning ? '#7FD6A4' : '#C9D3E6', transition: 'background .3s ease-out', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#2B2F36' }}>{scanning ? '인식 중…' : '▼ 신분증 판독기'}</div>
                <button type="button" disabled={scanning} onClick={scan} style={{ width: 200, height: 120, borderRadius: 10, border: '2px solid #8E7357', background: '#FFF9EE', textAlign: 'left', padding: 10, display: 'flex', gap: 10 }}>
                  <span style={{ width: 54, height: 70, borderRadius: 4, background: '#D9C9AE', flexShrink: 0 }} />
                  <span style={{ fontSize: 11, lineHeight: 1.6, color: '#2B2118' }}><strong>주민등록증</strong><br />{cfg.idName}<br />{cfg.idNo}<br /><span style={{ color: '#2F6BFF', fontWeight: 800 }}>눌러서 올려놓기</span></span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </TaskFrame>
  );
}
