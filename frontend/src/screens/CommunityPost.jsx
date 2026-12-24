import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { BackIcon, FlagIcon } from '../components/Icons.jsx';
import { addComment, adoptComment, ago, getPost, reportPost, toggleHelpful, votePoll } from '../api/community.js';
import { PostChips } from './Community.jsx';
import { authAvailable, openLogin, requireLogin, useAuth } from '../api/auth.js';

// 커뮤니티 글 보기 — 투표, 도움돼요, 댓글
const INK = '#1D2433';
const LINE = '#DCDDD6';

export default function CommunityPost() {
  const { id } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const scroller = useRef();
  const { user } = useAuth();
  const guest = authAvailable && !user?.nickname;
  const toastT = useRef();
  const armed = useRef(false);

  useEffect(() => {
    getPost(id).then(setP).catch((e) => setErr(e.message));
    return () => clearTimeout(toastT.current);
  }, [id]);

  const say = (t) => {
    clearTimeout(toastT.current);
    setToast(t);
    toastT.current = setTimeout(() => setToast(''), 1800);
  };
  const loc = useLocation();
  const back = () => (loc.key !== 'default' ? nav(-1) : nav('/app/community'));
  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e) { if (e.needLogin) openLogin(''); say(e.message); } finally { setBusy(false); }
  };

  const vote = (i) => run(async () => { const poll = await votePoll(p.id, i); setP((x) => ({ ...x, poll })); });
  const helpful = () => run(async () => { const r = await toggleHelpful(p.id); setP((x) => ({ ...x, ...r })); });
  const report = () => {
    if (p.reported) return say('이미 신고한 글이에요.');
    if (!requireLogin('글을 신고하려면')) return;
    // 실수로 누르지 않게 한 번 더 눌러야 신고돼요 (아티팩트에선 confirm 창이 막혀 있어요)
    if (!armed.current) {
      armed.current = true;
      setTimeout(() => { armed.current = false; }, 2500);
      return say('신고하려면 깃발을 한 번 더 눌러 주세요.');
    }
    armed.current = false;
    run(async () => { await reportPost(p.id); setP((x) => ({ ...x, reported: true })); say('신고했어요. 신고가 쌓이면 목록에서 숨겨져요.'); });
  };
  const send = () => {
    const body = text.trim();
    if (!body) return;
    if (!requireLogin('댓글을 쓰려면')) return;
    run(async () => {
      const c = await addComment(p.id, body);
      setP((x) => ({ ...x, comments: [...x.comments, c] }));
      setText('');
      requestAnimationFrame(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }));
    });
  };
  const adopt = (cid) => run(async () => {
    await adoptComment(cid);
    setP((x) => ({ ...x, solved: true, comments: x.comments.map((c) => ({ ...c, adopted: c.id === cid })) }));
    say('답변을 채택했어요.');
  });

  const header = (
    <div style={{ height: 60, flexShrink: 0, padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <button type="button" aria-label="뒤로" onClick={back} style={iconBtn}><BackIcon /></button>
      <span style={{ fontSize: 17, fontWeight: 800 }}>글 보기</span>
      <button type="button" aria-label="신고" onClick={report} disabled={!p} style={iconBtn}><FlagIcon color={p?.reported ? '#B23A2E' : INK} /></button>
    </div>
  );

  if (err || !p) {
    return (
      <div className="screen">
        {header}
        <p style={{ padding: '20px 22px', margin: 0, fontSize: 14, color: err ? '#7A2318' : '#5E6573' }}>{err || '불러오는 중…'}</p>
      </div>
    );
  }

  const canAdopt = p.mine && p.category === 'question' && !p.solved;

  return (
    <div className="screen">
      {header}

      <div ref={scroller} className="scroll" style={{ flex: 1, padding: '4px 20px 24px' }}>
        <PostChips p={p} />
        <h1 style={{ margin: '14px 0 0', fontSize: 22, lineHeight: 1.45, fontWeight: 800, letterSpacing: '-0.02em' }}>{p.title}</h1>

        <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={p.nickname} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>{p.nickname}</div>
            <div style={{ fontSize: 12, color: '#6F7584' }}>{p.badge ? `${p.badge} · ` : ''}{ago(p.createdAt)}</div>
          </div>
        </div>

        <p style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.7, color: '#3A2E24', whiteSpace: 'pre-wrap' }}>{p.body}</p>

        {p.poll && <Poll poll={p.poll} onVote={vote} />}

        <button type="button" onClick={helpful}
          style={{ marginTop: 18, height: 44, padding: '0 20px', borderRadius: 22, fontSize: 15, fontWeight: 800,
            border: `2px solid ${INK}`, background: p.myHelpful ? INK : '#FFFFFF', color: p.myHelpful ? '#F2B84B' : INK }}>
          도움돼요 {p.helpful}
        </button>

        <div style={{ margin: '20px 0 14px', borderTop: `1px solid ${LINE}` }} />
        <div style={{ fontSize: 16, fontWeight: 800 }}>댓글 {p.comments.length}</div>
        {canAdopt && p.comments.some((c) => !c.mine) && <div style={{ marginTop: 6, fontSize: 12, color: '#6F7584' }}>도움 된 답변을 채택하면 질문에 "채택 완료"가 붙어요.</div>}

        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {p.comments.map((c) => (
            <div key={c.id} style={{ padding: 14, borderRadius: 16, background: '#FFFFFF', border: c.adopted ? '2px solid #F2B84B' : `1px solid ${LINE}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <strong>{c.nickname}</strong>
                <span style={{ color: '#6F7584' }}>· {ago(c.createdAt)}</span>
                {c.adopted && <span style={{ marginLeft: 'auto', padding: '2px 8px', borderRadius: 6, background: INK, color: '#F2B84B', fontSize: 11, fontWeight: 800 }}>채택</span>}
                {canAdopt && !c.mine && (
                  <button type="button" onClick={() => adopt(c.id)}
                    style={{ marginLeft: 'auto', height: 28, padding: '0 10px', borderRadius: 14, border: `1px solid ${INK}`, background: '#FFFFFF', fontSize: 12, fontWeight: 700, color: INK }}>채택하기</button>
                )}
              </div>
              <div style={{ marginTop: 6, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{c.body}</div>
            </div>
          ))}
          {p.comments.length === 0 && <div style={{ fontSize: 14, color: '#6F7584' }}>첫 댓글을 남겨 주세요.</div>}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }}
        style={{ flexShrink: 0, padding: '12px 14px 18px', display: 'flex', gap: 10, borderTop: `1px solid ${LINE}`, background: '#F3F2EC' }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={guest ? '로그인하고 댓글을 남겨 보세요' : '따뜻한 댓글을 남겨주세요'}
          onFocus={(e) => { if (guest) { e.target.blur(); requireLogin('댓글을 쓰려면'); } }}
          style={{ flex: 1, minWidth: 0, height: 46, padding: '0 18px', borderRadius: 23, border: `1px solid ${LINE}`, background: '#FFFFFF', fontSize: 15, color: INK, outline: 'none' }} />
        <button type="submit" disabled={!text.trim() || busy}
          style={{ width: 58, height: 46, borderRadius: 23, border: 'none', background: INK, color: '#FFFFFF', fontSize: 15, fontWeight: 800, opacity: text.trim() ? 1 : 0.5 }}>등록</button>
      </form>

      {toast && (
        <div className="toast" style={{ position: 'absolute', left: 20, right: 20, bottom: 96, padding: '12px 16px', borderRadius: 14, background: INK, color: '#FFFFFF', fontSize: 14, textAlign: 'center' }}>{toast}</div>
      )}
    </div>
  );
}

function Avatar({ name }) {
  return (
    <span style={{ width: 40, height: 40, borderRadius: 20, background: '#F2B84B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, color: INK, flexShrink: 0 }}>
      {(name || '?').slice(0, 1)}
    </span>
  );
}

// "그때 어떻게 해야 했을까?" — 고르면 다른 사람들의 선택이 보여요
function Poll({ poll, onVote }) {
  const voted = poll.myVote != null;
  const top = Math.max(...poll.counts);
  return (
    <div style={{ marginTop: 20, padding: 18, borderRadius: 18, background: '#FFFFFF', border: `1px solid ${LINE}` }}>
      <div style={{ fontSize: 15, fontWeight: 800 }}>그때 어떻게 해야 했을까?</div>
      <div style={{ marginTop: 4, fontSize: 12, color: '#6F7584' }}>{voted ? `${poll.total}명이 골랐어요 · 다시 눌러 바꿀 수 있어요` : '골라보면 다른 사람들의 선택이 보여요'}</div>
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {poll.options.map((o, i) => {
          const pct = poll.total ? Math.round((poll.counts[i] / poll.total) * 100) : 0;
          const mine = poll.myVote === i;
          return (
            <button key={i} type="button" onClick={() => onVote(i)}
              style={{ position: 'relative', overflow: 'hidden', minHeight: 48, padding: '10px 14px', borderRadius: 12, textAlign: 'left',
                border: `${mine ? 2 : 1.5}px solid ${mine ? INK : LINE}`, background: '#FFFFFF', color: INK, fontSize: 14, fontWeight: 700 }}>
              {voted && <span aria-hidden="true" style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: poll.counts[i] === top ? '#FBE3B0' : '#F3ECE0', transition: 'width .4s ease-out' }} />}
              <span style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span>{o}</span>
                {voted && <span style={{ flexShrink: 0 }}>{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 10, fontSize: 12, color: '#6F7584' }}>많이 고른 답은 새 상황극 선택지 후보가 돼요</div>
    </div>
  );
}

const iconBtn = { width: 44, height: 44, border: 'none', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' };
