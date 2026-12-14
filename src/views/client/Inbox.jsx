import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Icon, IconBtn, Av, TempPill, TDot, SrcBadge, Seg, Toggle, Score, SearchInput, Timeline, cx } from '../../components/ui.jsx';
import { Journey } from '../../components/journey.jsx';

const { UI } = C;
const CHIPS = [['all', 'All'], ['unread', 'Unread'], ['mine', 'Assigned to me'], ['unassigned', 'Unassigned'], ['open', 'Open'], ['resolved', 'Resolved'], ['hot', 'Hot']];
const QUICK = ['Hi', 'Car insurance chahiye', 'Price kitna hai?', 'Creta hai, next week expire ho rahi hai', 'Thoda mehenga hai', 'Soch ke batata hoon', 'Haan, connect karo', 'Theek hai, book kar do', 'Dashcam chahiye', 'Showroom kab khulta hai?', 'Abhi nahi chahiye'];
const chLabel = (c) => (c.channel === 'instagram' ? 'Instagram DM · @' + (c.handle || c.name) : c.channel === 'facebook' ? 'Messenger · ' + c.name : c.phone);
const ChBadge = ({ c }) => (c.channel === 'instagram' ? <span className="text-[9.5px] font-extrabold px-[5px] py-px rounded text-white flex-none" style={{ background: 'linear-gradient(45deg,#F58529,#DD2A7B)' }} title="Instagram">IG</span>
  : c.channel === 'facebook' ? <span className="text-[9.5px] font-extrabold px-[5px] py-px rounded text-white flex-none bg-[#1877F2]" title="Messenger">FB</span> : null);
const MODE_CLS = { ai: 'bg-brand-soft text-brand-ink', human: 'bg-danger-soft text-danger', hybrid: 'bg-violet-soft text-violet' };

/* ---------- chat list ---------- */
function ChatList() {
  const list = C.filteredChats();
  if (!list.length) return <div className="empty">No chats match this filter.</div>;
  return list.map((c) => {
    const lm = C.lastMsg(c);
    const pre = lm ? (lm.dir === 'note' ? '📝 Note: ' : lm.dir === 'ai' ? '🤖 ' : lm.dir === 'out' ? 'You: ' : '') + (lm.text || (lm.att ? '📎 ' + lm.att.name : '')) : '';
    return (
      <button key={c.id} type="button" onClick={() => A.openChat(c.id)}
        className={cx('flex gap-[11px] px-3 py-[11px] w-full border-0 border-b border-line text-left', UI.active === c.id ? 'bg-brand-soft' : 'bg-transparent hover:bg-surface2')}>
        <Av c={c} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5"><TDot t={c.temp} /><b className="font-semibold truncate">{c.name}</b><ChBadge c={c} /><span className="ml-auto text-xs text-muted flex-none">{lm ? C.listTime(lm.t) : ''}</span></div>
          <div className="flex items-center gap-1.5 text-[13px] text-muted">
            {c.cstatus === 'resolved' && <span className="text-[10px] font-bold px-[5px] py-px rounded bg-ok-soft text-ok" title="Resolved">✓</span>}
            <span className={cx('text-[10px] font-bold px-[5px] py-px rounded flex-none', MODE_CLS[c.mode])}>{c.mode === 'ai' ? 'AI' : c.mode === 'human' ? 'TEAM' : 'HYB'}</span>
            <span className="truncate flex-1">{pre}</span>
            {c.unread > 0 && <span className="bg-ok text-white text-[11px] font-bold rounded-full min-w-[19px] h-[19px] grid place-items-center px-[5px]">{c.unread}</span>}
          </div>
          <div className="flex items-center gap-1.5 mt-1 min-w-0"><SrcBadge s={c.source} sm /><span className="text-xs text-muted truncate">{c.assignee ? '👤 ' + c.assignee : '🤖 AI handling'}</span></div>
        </div>
      </button>
    );
  });
}

/* ---------- message thread ---------- */
function Thread({ c }) {
  const ref = useRef(null);
  const n = c.msgs.length + (UI.typing[c.id] ? 1 : 0) + c.msgs.filter((m) => m.status === 'read').length;
  useLayoutEffect(() => { const el = ref.current; if (el) el.scrollTop = el.scrollHeight; }, [c.id, n]);
  let lastD = '';
  return (
    <div ref={ref} className="chat-bg flex-1 overflow-y-auto px-[3%] md:px-[6%] py-[18px] flex flex-col gap-1">
      {c.msgs.map((m) => {
        const dk = C.dayKey(m.t); const sep = dk !== lastD; lastD = dk;
        const sepEl = sep ? <div key={'d' + m.id} className="self-center text-xs font-semibold bg-surface text-muted px-[11px] py-[3px] rounded-lg my-2.5 shadow-card">{C.relDay(m.t)}</div> : null;
        if (m.dir === 'note') return (<React.Fragment key={m.id}>{sepEl}
          <div className="self-center max-w-[80%] bg-[#FFF7D6] dark:bg-[#3A2F10] border border-dashed border-[#E8C766] dark:border-[#6B5520] text-[#5B4500] dark:text-[#F5DE9A] rounded-[10px] px-3 py-2 text-[13.5px] my-1">
            <b className="block text-[11.5px] mb-0.5">📝 Internal note · {m.by || 'Team'}</b>{m.text}<span className="block text-[11px] opacity-70 text-right">{C.hm(m.t)}</span></div></React.Fragment>);
        const inn = m.dir === 'in', ai = m.dir === 'ai';
        return (<React.Fragment key={m.id}>{sepEl}
          <div className={cx('max-w-[88%] md:max-w-[min(76%,560px)] px-2.5 pt-[7px] pb-1.5 rounded-[10px] text-[14.5px] leading-[1.45] shadow-[0_1px_1px_rgba(0,0,0,.08)] relative whitespace-pre-wrap [overflow-wrap:break-word]',
            inn ? 'self-start bg-bin rounded-tl-[3px]' : 'self-end rounded-tr-[3px]', !inn && (ai ? 'bg-bai' : 'bg-bout'))}>
            {ai && <span className="block text-xs font-bold mb-0.5 text-brand-ink">{C.S.agent.name} · AI</span>}
            {m.dir === 'out' && <span className="block text-xs font-bold mb-0.5 text-ok">{m.meta && m.meta.intent === 'SCHEDULED' ? '⏰ ' + (m.meta.source || 'Scheduled') : 'Team'}</span>}
            {m.att && (m.att.url && m.att.type.startsWith('image/') ? <img src={m.att.url} alt={m.att.name} className="block max-w-[240px] rounded-lg mb-1" />
              : <div className="flex gap-2 items-center bg-black/5 rounded-lg px-2.5 py-2 mb-1">📄 <span className="text-[13px] truncate">{m.att.name}</span><small className="text-muted ml-auto">{m.att.size}</small></div>)}
            {m.text}
            {ai && m.meta && <><br /><button type="button" className="inline-block text-[11px] font-bold mt-1 text-muted border border-dashed border-line px-1.5 rounded-[5px] bg-transparent" title="See AI decision" onClick={() => C.openModal('aiMeta', { m })}>{m.meta.intent} · {m.meta.score}{m.meta.temp ? ' · ' + m.meta.temp : ''}</button></>}
            <span className="float-right mt-1.5 -mb-1 ml-2.5 text-[11px] text-muted flex items-center gap-[3px]">{C.hm(m.t)}{!inn && <Tick st={m.status} />}</span>
          </div></React.Fragment>);
      })}
      {UI.typing[c.id] && <div className="self-start bg-bin px-3.5 py-2.5 rounded-[10px] flex gap-1" aria-label={`${C.S.agent.name} is typing`}>{[0, 1, 2].map((i) => <i key={i} className="w-1.5 h-1.5 rounded-full bg-muted animate-bl" style={{ animationDelay: i * 0.15 + 's' }} />)}</div>}
    </div>
  );
}
function Tick({ st }) {
  if (st === 'sent') return <svg className="w-4 h-[11px]" viewBox="0 0 16 11"><path d="M1.5 6l3 3 6-7.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
  return <svg className={cx('w-4 h-[11px]', st === 'read' && 'text-[#34B7F1]')} viewBox="0 0 16 11"><path d="M1 6l3 3 6-7.5M6.5 8.5l1 .8 6-7.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

/* ---------- composer ---------- */
function Composer({ c }) {
  const [text, setText] = useState(''); const [emoji, setEmoji] = useState(false); const ta = useRef(null);
  useEffect(() => { const el = ta.current; if (el) { el.style.height = 'auto'; el.style.height = Math.min(120, el.scrollHeight) + 'px'; } }, [text]);
  useEffect(() => { const h = (e) => { if (e.detail && ta.current) { setText(e.detail); ta.current.focus(); } }; window.addEventListener('ar-insert', h); return () => window.removeEventListener('ar-insert', h); }, []);
  const send = () => { if (A.sendFromComposer(text)) setText(''); };
  const first = c.name.split(' ')[0]; const sg = UI.suggest[c.id];
  return (
    <>
      {sg && <Suggest c={c} sg={sg} />}
      <div className={cx('bg-surface border-t border-line px-3 py-2.5', UI.asCustomer && '[&_textarea]:!border-warm [&_textarea]:!bg-warm-soft', !UI.asCustomer && UI.noteMode && '[&_textarea]:!bg-[#FFF7D6] [&_textarea]:!border-[#E8C766] dark:[&_textarea]:!bg-[#3A2F10]')}>
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <Seg label="Reply mode" value={c.mode} onChange={A.setReplyMode} options={[['ai', 'AI auto'], ['hybrid', 'Hybrid'], ['human', 'Human', c.mode === 'human' ? '!text-danger' : '']]} />
          <Btn sm soft={UI.noteMode} aria-pressed={!!UI.noteMode} onClick={() => { UI.noteMode = !UI.noteMode; C.render(); setTimeout(() => ta.current && ta.current.focus(), 10); }}>📝 <span className="max-sm:hidden">Internal note</span></Btn>
          <div className="flex-1" />
          <label className="flex items-center gap-2 text-[13px] cursor-pointer"><Toggle checked={UI.asCustomer} onChange={(v) => { UI.asCustomer = v; C.render(); setTimeout(() => ta.current && ta.current.focus(), 10); }} label="Test as customer" />Test as customer</label>
          <Btn sm icon="plus" title="Start a fresh lead and chat as the customer" onClick={() => C.newTestCustomer()}><span className="max-sm:hidden">New test customer</span></Btn>
        </div>
        {UI.asCustomer && (c.mode !== 'ai' || !C.S.agent.live) && (
          <div className="bg-warm-soft text-warm rounded-[10px] px-3 py-2.5 text-[13px] mb-2">AI won’t reply here — this chat is in {c.mode === 'human' ? 'Human' : c.mode === 'hybrid' ? 'Hybrid' : 'AI'} mode{C.S.agent.live ? '' : ' and AI replies are off'}.{' '}
            <Btn sm onClick={() => { c.mode = 'ai'; C.S.agent.live = true; C.save(); C.render(); C.toast('AI will reply in this chat'); }}>Let AI reply</Btn></div>
        )}
        {UI.asCustomer && c.spAt && !c.psConverted && <div className="hint !mt-0 mb-2">This lead is already assigned to {c.assignee}. To see the full pre-sales → hand-over flow, use <b>New test customer</b>.</div>}
        {UI.asCustomer && <div className="flex gap-1.5 overflow-x-auto mb-2 no-scrollbar">{QUICK.map((q) => <button key={q} type="button" className="text-xs px-[9px] py-[3px] rounded-full bg-warm-soft text-warm font-semibold whitespace-nowrap border-0" onClick={() => C.customerSays(C.byId(UI.active), q)}>{q}</button>)}</div>}
        {!UI.asCustomer && !UI.noteMode && (
          <div className="flex gap-1.5 overflow-x-auto mb-2 pb-0.5 no-scrollbar" aria-label="Quick replies">
            {C.quickReplyList(c).map((t) => <button key={t} type="button" className="text-xs px-2.5 py-[3px] rounded-full bg-brand-soft text-brand-ink font-semibold whitespace-nowrap border-0" onClick={() => { setText(t); ta.current && ta.current.focus(); }}>{t.length > 34 ? t.slice(0, 32) + '…' : t}</button>)}
          </div>
        )}
        <div className="flex gap-2 items-end relative">
          <button type="button" className="icon-btn !w-10 !h-10 !rounded-full text-[17px]" aria-label="Add emoji" onClick={() => setEmoji(!emoji)}>😊</button>
          {emoji && (
            <div className="absolute bottom-[52px] left-0 bg-surface border border-line rounded-xl shadow-[0_8px_24px_rgba(16,24,40,.15)] p-1.5 grid grid-cols-6 gap-0.5 z-10">
              {C.EMOJIS.map((x) => <button key={x} type="button" aria-label={`Insert ${x}`} className="w-9 h-9 grid place-items-center text-xl rounded-lg border-0 bg-transparent hover:bg-surface2" onClick={() => { setText((t) => t + x); setEmoji(false); ta.current && ta.current.focus(); }}>{x}</button>)}
            </div>
          )}
          <label className="icon-btn !w-10 !h-10 !rounded-full text-[17px] cursor-pointer" title="Attach a file" aria-label="Attach a file">📎<input type="file" hidden accept="image/*,.pdf,.doc,.docx,.xlsx" onChange={(e) => { A.sendAttachment(e.target.files[0]); e.target.value = ''; }} /></label>
          <textarea ref={ta} rows={1} value={text} onChange={(e) => setText(e.target.value)} aria-label="Message"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={UI.asCustomer ? `Type as ${first} (customer)…` : UI.noteMode ? 'Internal note — only your team sees this' : `Type a reply to ${first}…`}
            className="flex-1 border border-line rounded-[20px] px-3.5 py-[9px] resize-none min-h-10 max-h-[120px] bg-surface2 text-[14.5px] focus:outline-none focus:border-brand" />
          <button type="button" className="w-[42px] h-[42px] rounded-full border-0 bg-brand text-white grid place-items-center flex-none" aria-label="Send" onClick={send}><Icon n="send" className="w-[19px] h-[19px]" /></button>
        </div>
      </div>
    </>
  );
}
function Suggest({ c, sg }) {
  const [t, setT] = useState(sg.reply);
  return (
    <div className="mx-3.5 mb-2 bg-surface border border-violet rounded-xl px-3 py-2.5">
      <div className="text-xs font-bold text-violet mb-1">{C.S.agent.name} suggests · {sg.intent}</div>
      <textarea className="input" rows={2} value={t} onChange={(e) => setT(e.target.value)} aria-label="Suggested reply" />
      <div className="flex gap-2 mt-2 justify-end">
        <Btn sm ghost onClick={() => { delete UI.suggest[c.id]; C.render(); }}>Dismiss</Btn>
        <Btn sm pri onClick={() => { const d = sg; if (t.trim()) C.pushMsg(c, 'ai', t.trim(), { intent: d.intent, score: d.lead_score, temp: d._temp, product: d.product, sources: d.sources, conf: d.confidence }); delete UI.suggest[c.id]; C.save(); C.render(); }}>Send reply</Btn>
      </div>
    </div>
  );
}

/* ---------- profile panel ---------- */
function Sec({ title, children, className }) { return <div className={cx('px-4 py-3.5 border-b border-line', className)}>{title && <h4 className="text-sm mb-2 flex items-center gap-2">{title}</h4>}{children}</div>; }
function Decision({ d }) {
  if (!d) return <div className="text-muted text-[13px]">AI decision appears here after the next customer message.</div>;
  const o = { reply: d.reply.length > 60 ? d.reply.slice(0, 60) + '…' : d.reply, intent: d.intent, lead_temperature: d.lead_temperature, lead_stage: d.lead_stage, lead_score: d.lead_score, product: d.product, order_intent: d.order_intent, followup_required: d.followup_required, human_required: d.human_required, confidence: d.confidence, sources: d.sources };
  const j = C.esc(JSON.stringify(o, null, 2)).replace(/&quot;(\w+)&quot;:/g, '<span style="color:var(--violet)">"$1"</span>:').replace(/: &quot;(.*?)&quot;/g, ': <span style="color:var(--ok)">"$1"</span>').replace(/: (-?\d+\.?\d*|true|false|null)/g, ': <span style="color:var(--hot)">$1</span>');
  return (<><div className="bg-surface2 border border-line rounded-[10px] p-2.5 text-[12.5px] font-mono whitespace-pre-wrap overflow-x-auto max-h-[280px]" dangerouslySetInnerHTML={{ __html: j }} />{d.reason && <p className="text-[13px] text-muted mt-1.5">Why: {d.reason}</p>}</>);
}
export function FuModeBox({ c }) {
  const seqs = C.S.sequences.filter((s) => ['lead_interested', 'lead_hot', 'renewal_due', 'lead_cold'].includes(s.trigger));
  const nextAuto = C.S.followups.filter((f) => f.cid === c.id && f.status === 'scheduled').sort((a, b) => a.due - b.due)[0];
  return (
    <div className="border border-line rounded-xl p-2.5 bg-surface2">
      <div className="flex items-center gap-2.5"><b className="text-[13px]">Follow-up</b><span className="flex-1" />
        <Seg label="Follow-up mode" value={c.fuMode} onChange={(m) => A.setFuMode(c.id, m)} options={[['auto', 'Auto'], ['manual', 'Manual', c.fuMode === 'manual' ? '!text-danger' : '']]} /></div>
      {c.fuMode === 'auto' ? (<>
        <label className="lbl !mt-2">Campaign sequence</label>
        <select className="input" value={c.fuSeq} onChange={(e) => A.setFuSeq(c.id, e.target.value)}>{seqs.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? '' : ' (paused)'}</option>)}</select>
        <div className="hint">{nextAuto ? `Next: ${C.whenLabel(nextAuto.due)} — ${nextAuto.text.slice(0, 50)}…` : 'No auto message queued.'}</div>
        {!c.seqStarted.includes(c.fuSeq) && <Btn sm icon="play" className="mt-2" onClick={() => A.startSeqFor(c.id)}>Start now</Btn>}
      </>) : (<>
        <p className="hint !my-2">Your team fills the follow-up and order form for this customer. No automatic messages are sent.</p>
        <div className="flex gap-2 flex-wrap"><Btn sm pri icon="form" onClick={() => C.openModal('fuForm', { cid: c.id })}>Follow-up form</Btn><Btn sm icon="cart" onClick={() => C.openModal('orderForm', { cid: c.id })}>Order form</Btn></div>
      </>)}
    </div>
  );
}
function Notes({ c }) {
  const [v, setV] = useState(c.notes || '');
  useEffect(() => setV(c.notes || ''), [c.id]);
  return <textarea className="input" rows={3} placeholder="Add a private note" value={v} onChange={(e) => { setV(e.target.value); c.notes = e.target.value; C.save(); }} />;
}
function Profile({ c }) {
  const ords = C.S.orders.filter((o) => o.cid === c.id); const u = C.S.team.find((x) => x.n === c.assignee);
  return (
    <>
      <Sec className="text-center">
        <Av c={c} lg className="mx-auto mb-2" />
        <h3 className="text-lg"><button type="button" className="link !text-lg" onClick={() => A.openContact(c.id)}>{c.name}</button></h3>
        <div className="text-muted text-[13px]">{c.phone} · {c.city}</div>
        <div className="flex flex-wrap justify-center mt-2.5 gap-1.5">{c.tags.map((t) => <span key={t} className="pill">{t}</span>)}</div>
      </Sec>
      <Sec title="Lead details">
        <dl className="grid gap-x-2.5 gap-y-1.5 text-[13px] m-0" style={{ gridTemplateColumns: '100px 1fr' }}>
          <dt className="text-muted">Platform</dt><dd className="m-0"><SrcBadge s={c.source} /></dd>
          <dt className="text-muted">Received</dt><dd className="m-0">{C.fmtDT(C.created(c))}</dd>
          <dt className="text-muted">Sales person</dt><dd className="m-0 min-w-0">{u ? <><b>{u.n}</b><div className="text-xs text-muted">{u.phone || ''}{u.email ? ' · ' + u.email : ''}</div></> : <span className="text-muted">Not assigned yet — AI is handling</span>}</dd>
          {c.spAt && <><dt className="text-muted">Assigned</dt><dd className="m-0">{C.fmtDT(c.spAt)}</dd></>}
          <dt className="text-muted">Replying</dt><dd className="m-0">{c.mode === 'human' ? 'Team' : c.mode === 'hybrid' ? 'AI suggests, team approves' : C.S.agent.name + ' (AI)'}</dd>
          {c.email && <><dt className="text-muted">Email</dt><dd className="m-0 break-all">{c.email}</dd></>}
          <dt className="text-muted">Phone</dt><dd className="m-0">{c.phone || '—'}</dd>
        </dl>
      </Sec>
      <Sec title="Lead journey"><Journey c={c} /></Sec>
      <Sec title="Lead temperature">
        <div className="flex items-center gap-2.5 mb-2"><TempPill c={c} /><span className="flex-1" /><Seg label="Temperature mode" value={c.tempMode} onChange={(m) => A.setTempMode(c.id, m)} options={[['auto', 'AI auto'], ['manual', 'Manual']]} /></div>
        {c.tempMode === 'manual' ? <Seg className="mb-2" value={c.temp} onChange={(t) => A.setTemp(c.id, t)} options={C.TEMPS.map(([t, l]) => [t, l])} /> : <p className="hint !mt-0 mb-2">AI updates this after every message using score and how recently they replied.</p>}
        <Score v={c.score} color={`var(--${c.temp})`} />
        <dl className="kv mt-3">
          <dt>Stage</dt><dd><select className="input !py-1 !px-2" aria-label="Lead stage" value={c.stage} onChange={(e) => A.setStage(c.id, e.target.value)}>{C.STAGES.map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></dd>
          <dt>Interest</dt><dd>{c.interest || '—'}</dd><dt>Budget</dt><dd>{c.budget || '—'}</dd>
          <dt>Orders</dt><dd>{ords.length ? ords.map((o) => <button key={o.id} type="button" className="btn btn-sm btn-ghost !px-1 !py-0" onClick={() => C.openModal('orderForm', { oid: o.id })}>{o.id}</button>) : 'None'}</dd>
        </dl>
        {c.pendingOrder && <p className="text-[13px] mt-2.5 text-warm font-bold">Waiting for customer to confirm order</p>}
      </Sec>
      <Sec><FuModeBox c={c} /></Sec>
      <Sec title="AI memory"><p className="text-[13px] m-0">{c.summary || 'AI builds a summary as the customer shares details.'}</p></Sec>
      <Sec title="Last AI decision"><Decision d={c.lastDecision} /></Sec>
      <Sec title="Notes"><Notes c={c} /></Sec>
      <Sec title="Timeline"><Timeline items={[...c.timeline].reverse().slice(0, 8).map((e) => ({ x: e.x, w: e.w, t: C.whenLabel(e.t) }))} /></Sec>
    </>
  );
}

/* ---------- page ---------- */
export default function Inbox() {
  const S = C.S;
  if (!S.contacts.length) return <div className="p-6"><div className="empty card">No conversations yet.</div></div>;
  const c = C.byId(UI.active) || S.contacts[0]; UI.active = c.id;
  const srcs = [...new Set(S.contacts.map((x) => x.source))].sort();
  return (
    <div className="grid h-full min-h-0 md:grid-cols-[300px_1fr] xl:grid-cols-[330px_1fr_330px]">
      {/* list */}
      <div className={cx('border-r border-line bg-surface flex-col min-h-0', UI.mobileChat ? 'hidden md:flex' : 'flex')}>
        <div className="p-3 border-b border-line flex flex-col gap-[9px]">
          <SearchInput value={UI.q} onChange={(v) => C.setUI({ q: v })} placeholder="Search name, number or message" aria-label="Search chats" />
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">{CHIPS.filter(([k]) => !(C.salesMe() && ['mine', 'unassigned'].includes(k))).map(([k, l]) => <button key={k} type="button" className={cx('chip', UI.filter === k && 'on')} onClick={() => C.setUI({ filter: k })}>{l}</button>)}</div>
          <select className="input !py-1.5 !px-2.5 !text-[13px]" aria-label="Filter by platform" value={UI.isrc || ''} onChange={(e) => C.setUI({ isrc: e.target.value })}>
            <option value="">🌍 All platforms</option>{srcs.map((s) => <option key={s} value={s}>{s} ({S.contacts.filter((x) => x.source === s).length})</option>)}
          </select>
        </div>
        <div className="overflow-y-auto flex-1 max-md:pb-[calc(64px+env(safe-area-inset-bottom,0px))]"><ChatList /></div>
      </div>
      {/* conversation */}
      <div className={cx('flex-col min-w-0 min-h-0 bg-chat', UI.mobileChat ? 'flex' : 'hidden md:flex')}>
        <div className="flex items-center gap-2 md:gap-[11px] px-2.5 md:px-3.5 py-2.5 bg-surface border-b border-line">
          <IconBtn icon="back" label="Back to chats" className="md:hidden" onClick={() => C.setUI({ mobileChat: false })} />
          <Av c={c} />
          <div className="min-w-0 flex-1"><b className="block font-semibold truncate">{c.name}</b><span className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-[13px] text-muted"><SrcBadge s={c.source} sm /><span className="truncate">{chLabel(c)}</span></span></div>
          <span className="lg:hidden"><TempPill c={c} mode /></span>
          <select className="input !w-auto !py-[5px] !px-2 max-w-[150px] max-md:hidden" aria-label="Assign conversation" value={c.assignee || ''} onChange={(e) => A.assignChat(c.id, e.target.value)}>
            <option value="">👤 Sales person: none</option>{S.team.map((u) => <option key={u.n} value={u.n}>👤 {u.n}</option>)}
          </select>
          <Btn sm soft={c.cstatus !== 'resolved'} onClick={() => A.toggleResolve(c.id)}>{c.cstatus === 'resolved' ? '↺' : '✓'}<span className="max-sm:hidden">{c.cstatus === 'resolved' ? ' Reopen' : ' Resolve'}</span></Btn>
          <IconBtn icon="info" label="Customer details" className="xl:hidden" onClick={() => C.setUI({ profile: !UI.profile })} />
        </div>
        <Thread c={c} />
        <Composer key={c.id} c={c} />
      </div>
      {/* profile */}
      {UI.profile && <div className="fixed inset-0 bg-black/35 z-[39] xl:hidden" onClick={() => C.setUI({ profile: false })} />}
      <aside className={cx('bg-surface border-l border-line overflow-y-auto min-h-0',
        'max-xl:fixed max-xl:right-0 max-xl:inset-y-0 max-xl:w-[min(350px,92vw)] max-xl:z-40 max-xl:shadow-[-10px_0_30px_rgba(0,0,0,.2)] max-xl:transition-transform max-xl:pt-[env(safe-area-inset-top,0px)]',
        UI.profile ? 'max-xl:translate-x-0' : 'max-xl:translate-x-[105%]')}>
        <Profile c={c} />
      </aside>
    </div>
  );
}
