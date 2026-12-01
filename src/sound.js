// 음성(대사 읽어주기)과 효과음. 설정(src/settings.js)을 따라요.
import { getSettings } from './settings.js';

// ---------- 음성: 브라우저 내장 TTS ----------
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
export const canSpeak = !!synth;

const koVoice = () => synth?.getVoices().find((v) => v.lang?.toLowerCase().startsWith('ko')) || null;

export function speak(text, { force = false, ...over } = {}) {
  const s = { ...getSettings(), ...over };
  if (!synth || !text || (!s.voice && !force)) return;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/\([^)]*\)/g, ' '));
    u.lang = 'ko-KR';
    const v = koVoice();
    if (v) u.voice = v;
    u.rate = s.rate;
    u.pitch = s.pitch;
    u.volume = s.volume;
    synth.speak(u);
  } catch { /* 음성을 쓸 수 없는 브라우저 */ }
}
export const stopSpeaking = () => { try { synth?.cancel(); } catch { /* */ } };

// ---------- 효과음: Web Audio로 짧은 소리 ----------
let ctx;
const TONES = {
  tap: [[660, 0.05]],
  alert: [[880, 0.08], [880, 0.08], [1175, 0.18]],
  ok: [[660, 0.09], [880, 0.14]],
  bad: [[300, 0.12], [220, 0.18]],
  done: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.22]],
};

// 진동: 안드로이드 등 지원하는 기기에서만 (iPhone 사파리는 지원 안 함)
const BUZZ = { ok: [20], bad: [60, 40, 60], alert: [120, 60, 120], done: [30, 50, 30, 50, 60] };
export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
export function buzz(name, { force = false } = {}) {
  if (!canVibrate || !BUZZ[name] || (!getSettings().vibrate && !force)) return;
  try { navigator.vibrate(BUZZ[name]); } catch { /* */ }
}

export function sfx(name, { force = false } = {}) {
  const s = getSettings();
  buzz(name);
  if ((!s.sfx && !force) || !TONES[name]) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    let t = ctx.currentTime;
    for (const [freq, dur] of TONES[name]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = name === 'bad' ? 'square' : 'sine';
      o.frequency.value = freq;
      const peak = 0.18 * Math.max(0.15, s.volume);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
      t += dur * 0.9;
    }
  } catch { /* 소리를 낼 수 없는 브라우저 */ }
}
