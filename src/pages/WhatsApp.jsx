import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { services, NOAI } from '../lib/claude.js';
import { pad2, rid } from '../lib/core.js';
import { LANGS } from '../lib/core.js';
import { TOOL_DEFS, runTool } from '../lib/logic.js';
import { Chip } from '../components/ui.jsx';

const words = (s) => String(s || '').split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
const hasW = (t, ws) => ws.some((w) => new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'iu').test(t));
const tm = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** WhatsApp inbox with auto-reply: welcome → handoff words → keyword replies → after-hours → AI agent. */
export default function WhatsApp() {
  const { st, up, get } = useStore();
  const [sel, setSel] = useState(st.wa.chats[0]?.id); const [q, setQ] = useState(''); const [as, setAs] = useState('c'); const [text, setText] = useState(''); const [typing, setTyping] = useState(false);
  const msgsRef = useRef(null);
  const S = st.wa.settings; const chat = st.wa.chats.find((c) => c.id === sel) || st.wa.chats[0];
  useEffect(() => { msgsRef.current?.scrollTo(0, 1e9); }, [chat?.msgs.length, typing]);
  const setS = (fn) => up((d) => fn(d.wa.settings));
  const push = (id, from, t, via) => up((d) => { d.wa.chats.find((c) => c.id === id).msgs.push({ from, text: t, at: Date.now(), via }); });
  const openNow = () => { const n = new Date(); const hm = pad2(n.getHours()) + ':' + pad2(n.getMinutes()); return hm >= S.from && hm < S.to; };

  const incoming = async (id, t) => {
    const s = get().wa.settings; const c = get().wa.chats.find((x) => x.id === id); const lt = t.toLowerCase();
    if (!s.on) { up((d) => { const x = d.wa.chats.find((y) => y.id === id); x.msgs.push({ from: 'sys', text: 'Auto-reply is off, so this waits for your team.', at: Date.now() }); x.status = 'Needs human'; x.unread++; }); return; }
    if (c.status === 'Needs human') return push(id, 'sys', 'This chat is with a person on your team, so the AI stays quiet.');
    if (!c.msgs.some((m) => m.from === 'b') && s.welcome.trim()) push(id, 'b', s.welcome, 'Welcome message');
    if (hasW(lt, words(s.hw))) { push(id, 'b', s.hm, 'Handoff'); up((d) => { d.wa.chats.find((y) => y.id === id).status = 'Needs human'; }); return; }
    const rule = s.rules.find((r) => r.reply.trim() && hasW(lt, words(r.kw)));
    if (rule) return push(id, 'b', rule.reply, 'Keyword reply');
    if (!openNow()) { if (s.away.trim()) push(id, 'b', s.away, 'After-hours message'); if (!s.ai247) return; }
    if (!services.sample) return push(id, 'sys', NOAI);
    const a = get().agents.find((x) => x.id === s.agentId) || get().agents[0];
    setTyping(true);
    const hist = get().wa.chats.find((x) => x.id === id).msgs.filter((m) => m.from !== 'sys').slice(-20).map((m) => (m.from === 'c' ? 'Customer' : a.name) + ': ' + m.text).join('\n');
    const prompt = `You are ${a.name}, ${a.role}, replying to a customer on WhatsApp.\nYour instructions:\n${a.prompt || 'Help the customer politely.'}\nFacts you may use:\n${a.kb || 'None.'}\nWrite like a helpful person on WhatsApp: short, friendly, 1 to 3 short lines, plain text (WhatsApp *bold* only if really useful), at most one emoji. Reply in the customer's language and script (Hindi, Hinglish or English).\nUse tools when you need data or must take an action. Never invent slots, order details or reference numbers that a tool did not give you. If the customer is upset, has a complaint or asks for a person, use transfer_to_human.\n\nChat so far:\n${hist}\n\nWrite only ${a.name}'s next WhatsApp message.`;
    const cx = { dir: 'in', contactId: null, text: '' };
    const tools = (a.tools || []).filter((k) => TOOL_DEFS[k] && k !== 'end_call').map((k) => ({ name: k, description: TOOL_DEFS[k].d, inputSchema: TOOL_DEFS[k].s, execute: async (inp) => {
      const out = k === 'transfer_to_human' ? (up((d) => { d.wa.chats.find((y) => y.id === id).status = 'Needs human'; }), { handed_off: true }) : up((d) => runTool(d, k, inp || {}, { agent: a, cx, ctxVal: 'in', trans: [], actions: [] }));
      push(id, 'sys', 'Action: ' + TOOL_DEFS[k].l); return out; } }));
    try { const r = await services.sample(prompt, { modelTier: 'quick', cache: false, tools }); push(id, 'b', (r.text || '').trim() || 'Sorry, could you send that again?', 'AI · ' + a.name); }
    catch (e) { push(id, 'sys', e?.code === 'rate_limited' ? 'Too many requests right now. Try again in a moment.' : 'The AI could not reply. Try again.'); }
    setTyping(false);
  };
  const send = (e) => {
    e.preventDefault(); const v = text.trim(); if (!v || typing || !chat) return; setText('');
    if (as === 'b') return push(chat.id, 'b', v, 'You');
    up((d) => { const x = d.wa.chats.find((y) => y.id === chat.id); x.msgs.push({ from: 'c', text: v, at: Date.now() }); if (x.status === 'Resolved') x.status = 'AI handling'; });
    incoming(chat.id, v);
  };
  const list = st.wa.chats.filter((c) => !q || (c.name + ' ' + c.phone + ' ' + c.msgs.map((m) => m.text).join(' ')).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b.msgs.at(-1)?.at || 0) - (a.msgs.at(-1)?.at || 0));

  return (
    <div className="grid border border-line rounded-2xl overflow-hidden bg-white grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)_370px] min-h-[calc(100vh-140px)]">
      <div className="border-b md:border-b-0 md:border-r border-line flex flex-col">
        <div className="flex gap-1.5 p-2.5 border-b border-line">
          <input data-ro-ok className="input !min-h-[38px]" type="search" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search chats" />
          <button className="btn btn-sm shrink-0" onClick={() => { const c = { id: rid('w'), name: 'Test customer ' + (st.wa.chats.length + 1), phone: '+91 90000 ' + String(Math.floor(Math.random() * 1e5)).padStart(5, '0'), status: 'AI handling', unread: 0, msgs: [] }; up((d) => { d.wa.chats.unshift(c); }); setSel(c.id); setAs('c'); }}>New test chat</button>
        </div>
        <div className="overflow-y-auto flex-1 max-h-[260px] md:max-h-none">
          {list.map((c) => { const lm = c.msgs.filter((m) => m.from !== 'sys').at(-1); return (
            <button key={c.id} data-ro-ok onClick={() => { setSel(c.id); up((d) => { d.wa.chats.find((x) => x.id === c.id).unread = 0; }); }} aria-pressed={c.id === chat?.id}
              className={`w-full grid grid-cols-[40px_minmax(0,1fr)_auto] gap-x-2.5 gap-y-0.5 items-center text-left px-3 py-2.5 border-b border-line ${c.id === chat?.id ? 'bg-brand-soft' : ''}`}>
              <span className="w-10 h-10 rounded-full bg-brand-soft text-brand-text font-bold grid place-items-center row-span-2">{c.name[0]}</span>
              <b className="truncate text-sm">{c.name}</b><span className={`text-[11px] justify-self-end ${c.status === 'Needs human' ? 'text-red-600 font-bold' : 'text-mut'}`}>{c.status}</span>
              <span className="text-[13px] text-mut truncate">{lm ? (lm.from === 'b' ? '✓ ' : '') + lm.text : ''}</span>{c.unread ? <span className="justify-self-end bg-brand text-white text-xs font-bold rounded-full px-1.5">{c.unread}</span> : <span />}
            </button>); })}
        </div>
      </div>
      {chat && <div className="flex flex-col min-h-[560px]">
        <div className="flex items-center gap-3 px-3.5 py-2.5 border-b border-line">
          <div className="w-10 h-10 rounded-full bg-brand-soft text-brand-text font-bold grid place-items-center">{chat.name[0]}</div>
          <div className="grow"><b className="block">{chat.name}</b><span className="small">{chat.phone} · WhatsApp</span></div>
          <select className="input !w-auto !min-h-[38px]" value={chat.status} aria-label="Chat status" onChange={(e) => up((d) => { const x = d.wa.chats.find((y) => y.id === chat.id); x.status = e.target.value; x.msgs.push({ from: 'sys', text: 'Status changed to ' + x.status, at: Date.now() }); })}>{['AI handling', 'Needs human', 'Resolved'].map((o) => <option key={o}>{o}</option>)}</select>
        </div>
        <div ref={msgsRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 bg-soft max-h-[calc(100vh-260px)]">
          {chat.msgs.map((m, i) => m.from === 'sys' ? <div key={i} className="self-center text-xs bg-brand-soft rounded-lg px-2.5 py-1 text-center">{m.text}</div> : (
            <div key={i} className={`max-w-[78%] px-2.5 pt-1.5 pb-1 rounded-xl whitespace-pre-wrap text-[15px] border ${m.from === 'b' ? 'self-end bg-[#d9fdd3] border-[#c5eec0]' : 'self-start bg-white border-line'}`}>
              {m.via && m.from === 'b' && <span className="block text-[11px] font-bold text-emerald-700 mb-0.5">{m.via}</span>}{m.text}
              <small className="block text-[11px] text-mut text-right mt-0.5">{tm(m.at)}{m.from === 'b' ? ' ✓✓' : ''}</small>
            </div>))}
          {typing && <div className="self-center text-xs bg-brand-soft rounded-lg px-2.5 py-1">AI is typing…</div>}
        </div>
        <form className="flex gap-2 p-2.5 border-t border-line" onSubmit={send}>
          <select className="input !w-auto max-w-[170px]" value={as} onChange={(e) => setAs(e.target.value)} aria-label="Send as"><option value="c">As customer (test)</option><option value="b">As business (you)</option></select>
          <input className="input" placeholder="Type a message" value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" />
          <button className="btn btn-primary">Send</button>
        </form>
      </div>}
      <div className="border-t 2xl:border-t-0 2xl:border-l border-line p-4 grid gap-3.5 content-start md:col-span-2 2xl:col-span-1 2xl:max-h-[calc(100vh-140px)] 2xl:overflow-y-auto">
        <label className={`flex items-center justify-between gap-2.5 font-bold rounded-xl px-3 py-2.5 ${S.on ? 'bg-brand text-white' : 'bg-brand-soft'}`}>{S.on ? 'Auto-reply is on' : 'Auto-reply is off'}<input type="checkbox" className="check" checked={S.on} onChange={(e) => setS((s) => { s.on = e.target.checked; })} /></label>
        <label className="label">AI agent that replies<select className="input" value={S.agentId} onChange={(e) => setS((s) => { s.agentId = e.target.value; })}>{st.agents.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.role}</option>)}</select></label>
        <div className="grid-auto"><label className="label">Open from<input type="time" className="input" value={S.from} onChange={(e) => setS((s) => { s.from = e.target.value || '09:00'; })} /></label><label className="label">Open until<input type="time" className="input" value={S.to} onChange={(e) => setS((s) => { s.to = e.target.value || '21:00'; })} /></label></div>
        <label className="flex items-center gap-2 font-medium"><input type="checkbox" className="check" checked={S.ai247} onChange={(e) => setS((s) => { s.ai247 = e.target.checked; })} />AI keeps replying after hours too</label>
        {[['welcome', 'Welcome message (first message of a new chat)'], ['away', 'After-hours message']].map(([k, l]) => <label key={k} className="label">{l}<textarea className="input" value={S[k]} onChange={(e) => setS((s) => { s[k] = e.target.value; })} /></label>)}
        <label className="label">Words that hand the chat to a human<input className="input" value={S.hw} onChange={(e) => setS((s) => { s.hw = e.target.value; })} placeholder="agent, human, complaint" /></label>
        <label className="label">Handoff message<textarea className="input" value={S.hm} onChange={(e) => setS((s) => { s.hm = e.target.value; })} /></label>
        <div><h2 className="text-[19px] mb-1.5">Keyword replies</h2><p className="small mt-0">Checked before the AI. If a customer's message contains any of the words, this fixed reply goes out.</p>
          <div className="grid gap-2.5">{S.rules.map((r, i) => (
            <div key={r.id} className="border border-line rounded-xl p-2.5 grid gap-2">
              <div className="flex gap-2"><input className="input" value={r.kw} placeholder="Keywords, comma separated" aria-label="Keywords" onChange={(e) => setS((s) => { s.rules[i].kw = e.target.value; })} /><button type="button" className="btn btn-sm shrink-0" onClick={() => setS((s) => { s.rules.splice(i, 1); })}>Delete</button></div>
              <textarea className="input !min-h-[60px]" value={r.reply} aria-label="Reply" onChange={(e) => setS((s) => { s.rules[i].reply = e.target.value; })} />
            </div>))}</div>
          <button type="button" className="btn mt-2.5" onClick={() => setS((s) => { s.rules.push({ id: rid('r'), kw: '', reply: '' }); })}>Add keyword reply</button>
        </div>
        <div><h2 className="text-[19px] mb-1.5">Message templates</h2><p className="small mt-0">Needed to message someone first, or more than 24 hours after their last message. Meta approves each one.</p>
          <div className="grid gap-2">{st.wa.templates.map((t) => <div key={t.name} className="border border-line rounded-xl p-2.5 text-sm grid gap-1"><b>{t.name}</b><span className="small">{t.cat}</span><span>{t.body}</span><Chip tone={t.status === 'Approved' ? 'ok' : 'bad'} className="justify-self-start">{t.status}</Chip></div>)}</div>
        </div>
      </div>
    </div>
  );
}
