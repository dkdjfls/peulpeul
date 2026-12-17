// 캘린더에 추가(.ics) · 준비물 보내기 — 서버 없이 휴대폰 안에서만 만들어요

// 준비물 목록 글 (체크한 건 ✓, 안 한 건 □)
export function checklistText({ name, variantLabel, docs, items, checked, url }) {
  const line = (pre) => (it, i) => `${checked[pre + i] ? '✓' : '□'} ${it.label}${it.note ? ` (${it.note})` : ''}`;
  return [
    `[플플] ${name}${variantLabel ? ` · ${variantLabel}` : ''} 준비물`,
    ...(docs.length ? ['', '필요 서류', ...docs.map(line('d'))] : []),
    ...(items.length ? ['', '준비물', ...items.map(line('i'))] : []),
    '',
    url,
  ].join('\n');
}

// 공유 창(휴대폰) → 안 되면 복사. 결과: 'shared' | 'copied' | 'cancel' | 'fail'
export async function shareText(title, text) {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'fail'; }
}

// iCalendar 글자 규칙: \ ; , 줄바꿈 이스케이프 + 75바이트마다 줄 접기 (RFC 5545 3.1, 3.3.11)
const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

// 하루 종일 일정 + 전날 오전 9시 알림
export function visitIcs({ place, date, title, location, description, url }) {
  const d = date.replace(/-/g, '');
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const end = next.toISOString().slice(0, 10).replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//peulpeul//visit//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${place}-${d}@peulpeul`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc(title)}`,
    ...(location ? [`LOCATION:${esc(location)}`] : []),
    `DESCRIPTION:${esc(description)}`,
    ...(url ? [`URL:${url}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:-PT15H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadIcs(filename, ics) {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
