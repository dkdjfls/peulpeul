// 준비물 보내기 — 서버 없이 휴대폰 안에서만 만들어요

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
