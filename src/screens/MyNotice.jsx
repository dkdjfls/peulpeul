import { useEffect, useState } from 'react';
import SubHeader from '../components/SubHeader.jsx';
import { ChevronIcon } from '../components/Icons.jsx';
import { listNotices } from '../api/support.js';

// 설정 › 공지사항 (DB notices 테이블)
const INK = '#2B2118';
const LINE = '#E6D9C2';

export default function MyNotice() {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    listNotices().then((l) => { setList(l); setOpen(l[0]?.id ?? null); });
  }, []);

  return (
    <div className="screen">
      <SubHeader title="공지사항" fallback="/app/my/settings" />
      <div className="scroll" style={{ flex: 1, padding: '4px 20px 28px' }}>
        {!list && <p style={{ margin: 0, fontSize: 14, color: '#6B5A48' }}>불러오는 중…</p>}
        {list && list.length === 0 && <div style={{ padding: 20, borderRadius: 18, background: '#FFFFFF', fontSize: 14, color: '#6B5A48' }}>아직 공지사항이 없어요.</div>}
        {list && list.length > 0 && (
          <div style={{ borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}`, overflow: 'hidden' }}>
            {list.map((n, k) => {
              const on = open === n.id;
              return (
                <div key={n.id} style={{ borderTop: k ? `1px solid ${LINE}` : 'none' }}>
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : n.id)}
                    style={{ width: '100%', minHeight: 60, padding: '12px 14px 12px 16px', border: 'none', background: 'none', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', color: INK }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {n.pinned && <span style={{ flexShrink: 0, padding: '2px 7px', borderRadius: 6, background: '#F2B84B', color: INK, fontSize: 11, fontWeight: 800 }}>중요</span>}
                        <span style={{ fontSize: 15, fontWeight: 800, lineHeight: 1.4 }}>{n.title}</span>
                      </span>
                      <span style={{ display: 'block', marginTop: 3, fontSize: 12, color: '#8E7357' }}>{String(n.date).slice(0, 10).replace(/-/g, '.')}</span>
                    </span>
                    <ChevronIcon open={on} />
                  </button>
                  {on && <div style={{ padding: '0 16px 16px', fontSize: 14, lineHeight: 1.7, color: '#4A3B2F', whiteSpace: 'pre-wrap' }}>{n.body}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
