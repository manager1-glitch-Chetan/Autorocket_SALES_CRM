import { useEffect, useRef, useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { services, NOAI } from '../lib/claude.js';
import { agentReply } from '../lib/agent.js';
import { ANALYSE_PROMPT, C, cbCheck, cname, ctxInfo, scopeLeads, toRes, TOOL_DEFS, ttsVoice } from '../lib/logic.js';
import { dayLabel, dt, fmtDur, parseDT, rid, TTSL } from '../lib/core.js';
import { Chip, sentTone } from './ui.jsx';
import ScoreBars from './ScoreBars.jsx';

/** Live test call with the selected agent: typing or microphone, spoken replies, latency and knowledge shown per turn. */
export default function TestConsole({ agent }) {
  const { st, get, up, eph, setE, go } = useStore();
  const [msgs, setMsgs] = useState([]);
  const [inCall, setInCall] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Ready');
  const [secs, setSecs] = useState(0);
  const [say, setSay] = useState('');
  const [note, setNote] = useState('');
  const [speakOn, setSpeakOn] = useState(true);
  const [listening, setListening] = useState(false);
  const R = useRef({ trans: [], actions: [], t0: 0, timer: null, sil: null, silN: 0, maxHit: false, inCall: false, busy: false, heard: '' }).current;
  const txRef = useRef(null);
  const agentRef = useRef(agent); agentRef.current = agent;
  const ctxVal = eph.ctxVal;
  const cx = ctxInfo(st, ctxVal);
  const hasAI = !!services.sample;

  useEffect(() => { txRef.current?.scrollTo(0, 1e9); }, [msgs]);
  const add = (m) => setMsgs((x) => [...x, { id: Math.random(), ...m }]);
  const patchLast = (id, p) => setMsgs((x) => x.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const speak = async (text) => {
    if (!services.tts || !speakOn) return;
    const a = agentRef.current;
    try { setStatus('Speaking'); await services.tts.speak(text, { voice: ttsVoice(get(), a.voice), language: TTSL[a.lang] || 'en', rate: a.speed || 1 }); } catch {}
    if (R.inCall) setStatus('Listening');
  };
  const clearSil = () => clearTimeout(R.sil);
  const armSil = () => {
    clearSil(); const a = agentRef.current;
    if (!R.inCall || !a.silence) return;
    R.sil = setTimeout(async () => {
      if (!R.inCall || R.busy) return;
      R.silN++;
      const line = R.silN > 1 ? 'I will let you go for now. Thank you for your time, goodbye!' : 'Hello, are you still there?';
      R.trans.push({ who: 'agent', text: line, t: Math.round((Date.now() - R.t0) / 1000) }); add({ cls: 'a', text: line });
      await speak(line); if (R.silN > 1) endCall(); else armSil();
    }, a.silence * 1000);
  };

  const agentTurn = async () => {
    const a = agentRef.current; const c = ctxInfo(get(), ctxVal);
    R.busy = true; setBusy(true); clearSil(); setStatus('Thinking');
    const id = Math.random(); setMsgs((x) => [...x, { id, cls: 'a', text: '…', pending: true }]);
    try {
      if (a.delay) await new Promise((r) => setTimeout(r, Math.min(2000, a.delay)));
      const r = await agentReply({
        get, up, agent: a, trans: R.trans, cx: c, ctxVal, actions: R.actions,
        onText: (t) => patchLast(id, { text: t || '…' }),
        onTool: (k, i, o) => { R.actions.push({ tool: k, input: i, output: o }); setMsgs((x) => { const at = x.findIndex((m) => m.id === id); const t = { id: Math.random(), cls: 't', tool: k, text: JSON.stringify(i) + ' → ' + JSON.stringify(o) }; return [...x.slice(0, at), t, ...x.slice(at)]; }); },
      });
      patchLast(id, { text: r.text, pending: false, meta: `first words ${r.first.toFixed(1)} s · full reply ${r.total.toFixed(1)} s${r.hits.length ? ' · knowledge: ' + [...new Set(r.hits.map((h) => h.doc))].join(', ') : ''}` });
      R.trans.push({ who: 'agent', text: r.text, t: Math.round((Date.now() - R.t0) / 1000), lat: r.first });
      R.busy = false; setBusy(false);
      await speak(r.text);
      if (r.ended) endCall(); else if (R.inCall) { setStatus('Listening'); armSil(); }
    } catch (e) {
      patchLast(id, { pending: false, text: e?.code === 'rate_limited' ? 'Too many requests right now. Wait a moment and try again.' : e?.code === 'not_granted' ? 'AI replies are turned off for this page.' : 'The agent could not reply. Try again.' });
      R.busy = false; setBusy(false); setStatus('Listening');
    }
  };

  const startCall = () => {
    if (!hasAI) { setNote(NOAI); return; }
    const a = agentRef.current; const c = ctxInfo(get(), ctxVal);
    R.inCall = true; R.trans = []; R.actions = []; R.silN = 0; R.maxHit = false; R.t0 = Date.now();
    setInCall(true); setMsgs([]); setSecs(0); setNote(c.dir === 'out' ? 'You are playing ' + cname(get(), c.contactId) + '.' : '');
    setE({ testCall: { agent: a.name, label: c.label, start: R.t0 } });
    R.timer = setInterval(() => {
      setSecs((Date.now() - R.t0) / 1000);
      const ag = agentRef.current;
      if (ag.maxDur && !R.maxHit && !R.busy && Date.now() - R.t0 > ag.maxDur * 60000) {
        R.maxHit = true; const line = 'We are at the time limit for this call. Thank you, goodbye!';
        R.trans.push({ who: 'agent', text: line, t: Math.round((Date.now() - R.t0) / 1000) }); add({ cls: 'a', text: line }); speak(line).then(endCall);
      }
    }, 500);
    const comp = get().settings.comp;
    if (comp.aiDisclose && c.dir === 'out') add({ cls: 't', text: 'Disclosure played: ' + comp.disclose.replace('{company}', get().settings.org.name) });
    if (c.dir === 'out') { setStatus('Calling ' + cname(get(), c.contactId) + '…'); agentTurn(); }
    else { R.trans.push({ who: 'agent', text: a.greet, t: 0 }); add({ cls: 'a', text: a.greet }); speak(a.greet).then(armSil); }
  };

  const userSays = async (text) => {
    text = text.trim(); if (!text || !R.inCall || R.busy) return;
    R.silN = 0; clearSil(); if (agentRef.current.interrupt) try { services.tts?.stop(); } catch {}
    R.trans.push({ who: 'caller', text, t: Math.round((Date.now() - R.t0) / 1000) }); add({ cls: 'u', text });
    await agentTurn();
  };

  async function endCall() {
    if (!R.inCall) return;
    R.inCall = false; clearInterval(R.timer); clearSil(); try { services.tts?.stop(); } catch {}
    if (listening) try { await services.dict.stop(); } catch {}
    setInCall(false); setE({ testCall: null });
    const a = agentRef.current; const c = ctxInfo(get(), ctxVal); const dur = Math.round((Date.now() - R.t0) / 1000);
    if (!R.trans.some((t) => t.who === 'caller')) { setStatus('Call ended'); return; }
    const callId = 'C-' + rid('');
    let contactId = c.contactId;
    if (!contactId) { const bk = R.actions.find((x) => ['book_appointment', 'record_lead', 'schedule_callback'].includes(x.tool)); const nm = bk?.input?.name?.toLowerCase(); if (nm) contactId = get().contacts.find((x) => x.name.toLowerCase().includes(nm))?.id || null; }
    up((d) => {
      d.calls.unshift({ id: callId, at: R.t0, by: 'ai', agentId: a.id, repId: null, contactId, dir: c.dir, dur, transcript: [...R.trans], actions: [...R.actions], res: { outcome: 'Not scored', completed: false }, live: true, evt: 'evt_' + rid(''), act: null });
      const ct = d.contacts.find((x) => x.id === contactId); if (ct) { ct.last = R.t0; if (ct.status === 'New') ct.status = 'Contacted'; }
      if (ctxVal.startsWith('cb:')) { const b = d.callbacks.find((x) => x.id === ctxVal.slice(3)); if (b) { b.status = 'Done'; b.log.push({ at: Date.now(), by: 'AI · ' + a.name, text: 'Completed on call ' + callId }); } }
    });
    setStatus('Writing the AI report');
    const bid = Math.random(); setMsgs((x) => [...x, { id: bid, cls: 't', text: 'AI is writing the call report…' }]);
    try {
      const res = toRes(await services.sample.json(ANALYSE_PROMPT(a, R.trans, R.actions, false), { modelTier: 'quick' }));
      let fu = '';
      if (res.followup && contactId) {
        const at = parseDT(res.followup.date, res.followup.time); const err = cbCheck(get(), contactId, at);
        if (!err) { up((d) => d.callbacks.push({ id: rid('cb'), contactId, at, who: 'ai:' + a.id, why: res.followup.reason || 'Asked on call', status: 'Scheduled', rep: '', log: [{ at: Date.now(), by: 'AI report', text: 'Extracted from call ' + callId }] })); fu = ' Follow-up scheduled for ' + dt(at) + '.'; }
        else fu = ' Follow-up not added: ' + err;
      }
      up((d) => { const cl = d.calls.find((x) => x.id === callId); if (cl) cl.res = res; audit(d, 'Test call with ' + a.name + ': ' + res.outcome); });
      patchLast(bid, { report: { res, fu, callId } }); setStatus('Call ended · ' + res.outcome);
    } catch { patchLast(bid, { text: 'Could not write the AI report. You can retry from Calls, recordings & reports.' }); setStatus('Call ended'); }
  }

  // Microphone (dictation) wiring, once.
  useEffect(() => {
    const d = services.dict; if (!d) return;
    d.onPartial?.(({ text }) => setSay((R.heard + ' ' + text).trim()));
    d.onFinal?.(({ text }) => { R.heard = (R.heard + ' ' + text).trim(); setSay(R.heard); });
    d.onState?.(({ state }) => { const on = state === 'listening'; setListening(on); if (on) setStatus('Listening to you…'); else if (R.inCall) { const v = R.heard.trim(); R.heard = ''; setSay(''); if (v) userSays(v); } });
  }, [services.dict]); // eslint-disable-line
  useEffect(() => () => { clearInterval(R.timer); clearSil(); R.inCall = false; setE({ testCall: null }); }, []); // eslint-disable-line

  const mic = () => {
    const d = services.dict; if (!d || !R.inCall) return; clearSil();
    if (listening) { d.stop().catch(() => {}); return; }
    try { services.tts?.stop(); } catch {}
    R.heard = ''; setSay('');
    d.start().catch((e) => { if (e?.code === 'not_granted') setNote('Microphone was declined; you can keep typing.'); });
  };
  const send = () => { const v = say; setSay(''); userSays(v); };

  const opts = [['in', 'Inbound caller (you play the customer)'],
    ...scopeLeads(st, st.leads).filter((l) => !['Won', 'Lost'].includes(l.stage)).slice(0, 10).map((l) => ['lead:' + l.id, 'Outbound to lead: ' + cname(st, l.contactId)]),
    ...st.callbacks.filter((c) => c.status === 'Scheduled').slice(0, 6).map((c) => ['cb:' + c.id, 'Follow-up: ' + cname(st, c.contactId)]),
    ...st.appts.filter((a) => a.at > Date.now() && a.status !== 'Cancelled').slice(0, 6).map((a) => ['ap:' + a.id, `Reminder: ${cname(st, a.contactId)}, ${dayLabel(a.at)}`]),
    ...st.numbers.map((n) => ['in:' + n.id, 'Inbound on ' + n.e164])];
  if (!opts.some((o) => o[0] === ctxVal)) opts.push([ctxVal, cx.label]);

  return (
    <div className="bg-white border border-line rounded-2xl flex flex-col h-[600px] 2xl:h-[min(680px,calc(100vh-110px))] min-h-[500px] overflow-hidden 2xl:sticky 2xl:top-[84px]" aria-label="Test call">
      <div className="flex items-center gap-3 px-3.5 py-3 bg-brand text-white">
        <div className="w-[42px] h-[42px] rounded-full bg-white text-brand font-extrabold text-[17px] grid place-items-center shrink-0">{(agent.name || '?')[0].toUpperCase()}</div>
        <div className="grow"><b className="block">{agent.name}</b><span className="text-[13px] text-blue-100">{status}</span></div>
        <div className="flex gap-[3px] items-center h-6" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={`w-1 h-1.5 bg-white rounded ${inCall ? 'animate-wave' : ''}`} style={{ animationDelay: i * 0.15 + 's' }} />)}</div>
      </div>
      <div className="px-3.5 py-2.5 border-b border-line flex gap-2 items-center text-[13px]">
        <span className="shrink-0">On the line:</span>
        <select data-ro-ok className="input !min-h-[36px] !py-1 !text-sm" value={ctxVal} disabled={inCall} onChange={(e) => setE({ ctxVal: e.target.value })} aria-label="Who is on the line">
          {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div ref={txRef} className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-2.5 bg-soft" aria-live="polite">
        {!msgs.length && <p className="m-auto text-center text-mut max-w-[30ch]">Agent testing. Press Start call, then speak with the mic or type as the other person. You'll see response time and the knowledge used for every reply.</p>}
        {msgs.map((m) => m.cls === 't' ? (
          <div key={m.id} className="self-stretch border border-dashed border-line rounded-xl px-3 py-2 text-[13px] text-mut">
            {m.report ? (<div className="text-ink grid gap-2"><div className="row"><b>{m.report.res.outcome}</b><Chip tone={sentTone(m.report.res.sentiment)}>{m.report.res.sentiment}</Chip></div><p className="m-0">{m.report.res.summary}{m.report.fu}</p><ScoreBars res={m.report.res} />
              <button className="text-left text-brand-text font-semibold" onClick={() => { setE({ selCall: m.report.callId }); go('calls'); }}>Open the full AI report</button></div>)
              : <>{m.tool && <b className="text-brand-text">{TOOL_DEFS[m.tool]?.l} </b>}{m.text}</>}
          </div>
        ) : (
          <div key={m.id} className={`max-w-[86%] px-3 py-2 rounded-2xl whitespace-pre-wrap text-[15px] ${m.cls === 'u' ? 'self-end bg-brand text-white rounded-br-sm' : 'self-start bg-white border border-line rounded-bl-sm'} ${m.pending ? 'opacity-60' : ''}`}>
            {m.text}{m.meta && <span className="block text-[11px] text-mut mt-1">{m.meta}</span>}
          </div>
        ))}
      </div>
      <div className="border-t border-line p-3 grid gap-2.5">
        <div className="flex gap-2">
          {services.dict && <button className={`btn w-[46px] !px-0 !rounded-full shrink-0 ${listening ? '!bg-red-500 !border-red-500 text-white' : ''}`} aria-pressed={listening} aria-label="Talk with microphone" onClick={mic}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="2" width="6" height="10" rx="3" fill="currentColor" /><path d="M4 10a6 6 0 0012 0M10 16v3" stroke="currentColor" strokeWidth="2" fill="none" /></svg></button>}
          <input className="input" placeholder="Type what they say" aria-label="Message" disabled={!inCall} value={say} onChange={(e) => { setSay(e.target.value); if (R.inCall && !R.busy) armSil(); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} />
          <button className="btn" disabled={!inCall || busy} onClick={send}>Send</button>
        </div>
        <div className="row justify-between"><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="check" checked={speakOn} onChange={(e) => { setSpeakOn(e.target.checked); if (!e.target.checked) try { services.tts?.stop(); } catch {} }} disabled={!services.tts} />Speak replies</label><span className="small">{fmtDur(secs)}</span></div>
        <button className={`btn w-full min-h-[48px] text-[17px] rounded-xl ${inCall ? '!bg-red-500 !border-red-500 text-white' : 'btn-primary'}`} onClick={() => (inCall ? endCall() : startCall())}>{inCall ? 'End call' : 'Start call'}</button>
        {(note || !hasAI) && <p className="small m-0">{note || NOAI}</p>}
      </div>
    </div>
  );
}
