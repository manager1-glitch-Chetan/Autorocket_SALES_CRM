/* Helpers that read app state. Pure functions: pass the current state `st` in. */
import { REPS_BASE, DAY, dayKey, todayKey, dt, hhmm, dayLabel, pad2, parseDT, parseLocal, rid, lscore as lscoreRaw, SLOTS, LANGS } from './core.js';

export const reps = (st) => st?.execs || REPS_BASE;
export const C = (st, id) => st.contacts.find((c) => c.id === id);
export const cname = (st, id) => C(st, id)?.name || 'Unknown caller';
export const repName = (st, id) => reps(st).find((r) => r.id === id)?.name || 'Unassigned';
export const agentName = (st, id) => st.agents.find((a) => a.id === id)?.name || 'AI agent';
export const whoName = (st, w) => (!w ? 'Unassigned' : w.startsWith('ai:') ? 'AI · ' + agentName(st, w.slice(3)) : repName(st, w.slice(4)));
export const lscore = (st, l) => lscoreRaw(l, st.qr);
export const temp = (s) => (s >= 70 ? 'Hot' : s >= 40 ? 'Warm' : s >= 20 ? 'Cold' : 'Not qualified');
export const tempTone = (s) => (s >= 70 ? 'bad' : s >= 40 ? 'warn' : '');
export const done = (c) => !!c.res?.completed;
export const outcome = (c) => c.res?.outcome || 'Not scored';
export const byLabel = (st, c) => (c.by === 'human' ? repName(st, c.repId) : agentName(st, c.agentId));
export const allTags = (st) => [...new Set(st.contacts.flatMap((c) => c.tags))].sort();
export const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);
export function normPhone(p) {
  const d = String(p || '').replace(/\D/g, '');
  if (d.length === 10 && /^[6-9]/.test(d)) return '+91 ' + d.slice(0, 5) + ' ' + d.slice(5);
  if (d.length === 12 && d.startsWith('91') && /^[6-9]/.test(d[2])) return '+91 ' + d.slice(2, 7) + ' ' + d.slice(7);
  if (d.length === 11 && d.startsWith('0') && /^[6-9]/.test(d[1])) return '+91 ' + d.slice(1, 6) + ' ' + d.slice(6);
  return null;
}
export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const inr2 = (n) => '₹' + (+n).toFixed(2);
export const callCost = (st, c) => {
  const R = st.rates;
  if (!c.dur) return { tel: 0, stt: 0, llm: 0, tts: 0, rec: 0, prov: 0, price: 0 };
  const m = c.dur / 60, ai = c.by === 'ai';
  const x = { tel: m * R.tel, stt: m * R.stt, llm: ai ? m * R.llm : 0, tts: ai ? m * R.tts : 0, rec: m * R.rec };
  x.prov = x.tel + x.stt + x.llm + x.tts + x.rec;
  x.price = x.prov * (1 + R.markup / 100);
  return x;
};

/* ---------- navigation and roles ---------- */
export const NAV = [
  ['Dashboard', [['dashboard', 'Overview', 'dash'], ['live', 'Live calls', 'live', 'live'], ['analytics', 'Call analytics', 'chart']]],
  ['AI Studio', [['agents', 'AI agents & builder', 'bot'], ['kb', 'Knowledge base', 'book'], ['voices', 'Voice library', 'voice']]],
  ['Calling', [['campaigns', 'Bulk campaigns', 'out'], ['queue', 'Call queue', 'q'], ['inbound', 'Inbound calling', 'inb'], ['ringg', 'Real calls & WhatsApp', 'dial'], ['dialer', 'Manual dialer', 'dial'], ['transfers', 'Call transfers', 'xfer']]],
  ['CRM', [['contacts', 'Contacts', 'ppl'], ['leads', 'Leads & qualification', 'lead'], ['callbacks', 'Follow-ups', 'cb', 'cb'], ['appointments', 'Appointments', 'cal']]],
  ['Call intelligence', [['calls', 'Calls, recordings & reports', 'rec']]],
  ['Human calling', [['execs', 'Executives', 'exec'], ['team', 'Team performance', 'team']]],
  ['Automation', [['workflows', 'Workflows', 'flow'], ['developers', 'Webhooks & API keys', 'key']]],
  ['Integrations', [['providers', 'Telephony & AI providers', 'plug'], ['crm', 'CRM & data sync', 'crm'], ['whatsapp', 'WhatsApp', 'wa', 'wa']]],
  ['Billing', [['billing', 'Plan & credits', 'bill'], ['usage', 'Usage & costs', 'chart']]],
  ['Settings', [['org-settings', 'Settings', 'gear'], ['admin', 'Super admin', 'shield'], ['backend', 'Developer guide', 'code']]],
];
export const TITLES = Object.fromEntries(NAV.flatMap((g) => g[1].map(([h, l]) => [h, l])));
export const ROLES = {
  superadmin: { n: 'Super Admin' },
  owner: { n: 'Organization Owner', deny: ['admin'] },
  admin: { n: 'Organization Admin', deny: ['admin', 'billing'] },
  manager: { n: 'Manager', deny: ['admin', 'billing', 'usage', 'providers', 'developers', 'org-settings', 'backend'] },
  executive: { n: 'Calling Executive', allow: ['ringg', 'dialer', 'callbacks', 'leads', 'contacts', 'calls', 'appointments', 'whatsapp'] },
  analyst: { n: 'Analyst', allow: ['dashboard', 'analytics', 'live', 'ringg', 'calls', 'team', 'usage', 'leads', 'campaigns'], ro: true },
  readonly: { n: 'Read-only User', allow: ['dashboard', 'analytics', 'calls', 'team'], ro: true },
};
export const roleCan = (role, h) => { const r = ROLES[role] || ROLES.owner; return r.allow ? r.allow.includes(h) : !(r.deny || []).includes(h); };
export const canSee = (st, h) => roleCan(st.role, h);
export const isRO = (st) => !!ROLES[st.role]?.ro;
export const isExec = (st) => st.role === 'executive';
export const scopeLeads = (st, l) => (isExec(st) ? l.filter((x) => x.owner === st.me) : l);
export const scopeCb = (st, l) => (isExec(st) ? l.filter((x) => x.who === 'rep:' + st.me) : l);
export const scopeCalls = (st, l) =>
  isExec(st) ? l.filter((x) => x.repId === st.me || (x.by === 'ai' && st.leads.some((ld) => ld.owner === st.me && ld.contactId === x.contactId))) : l;

/* ---------- follow-up rules ---------- */
export function cbCheck(st, contactId, at, ignoreId) {
  const c = C(st, contactId);
  if (!c) return 'Pick a contact';
  if (c.status === 'DND' || st.settings.comp.dnd.includes(c.phone)) return 'This number is on the DND list';
  const d = new Date(at), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  if (hm < st.settings.comp.from || hm >= st.settings.comp.to) return `Outside permitted calling hours (${st.settings.comp.from}–${st.settings.comp.to})`;
  if (at < Date.now() - 60000) return 'That time is in the past';
  const dup = st.callbacks.find((x) => x.id !== ignoreId && x.contactId === contactId && x.status === 'Scheduled' && Math.abs(x.at - at) < 2 * 3600e3);
  if (dup) return `Already scheduled for ${dt(dup.at)} (duplicates within 2 hours are blocked)`;
  return '';
}

/* ---------- knowledge base search (keyword scoring; swap for pgvector in production) ---------- */
const STOPW = new Set('the a an and or of to in on for is are was be it this that with as at by from you your we our i me my can do does what how when where which who will would please kya hai ka ki ke ko se me mein aap main hum ye wo yeh woh tha thi na nahi to bhi hain kitna kitni'.split(' '));
const toks = (s) => (String(s).toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 1 && !STOPW.has(w));
const tokMatch = (x, w) => x === w || (x.length > 3 && w.length > 3 && (x.startsWith(w) || w.startsWith(x)));
export function kbSearch(st, kbIds, q, k = 3) {
  const qt = [...new Set(toks(q))];
  if (!qt.length) return [];
  const ch = [];
  st.kbs.filter((b) => kbIds.includes(b.id)).forEach((b) => b.docs.filter((d) => d.status === 'Ready' && d.access !== 'Admins only').forEach((d) => d.chunks.forEach((t, i) => ch.push({ doc: d.name, kb: b.name, i, text: t, tk: toks(t) }))));
  if (!ch.length) return [];
  const N = ch.length, df = {};
  qt.forEach((w) => (df[w] = ch.filter((c) => c.tk.some((x) => tokMatch(x, w))).length));
  return ch
    .map((c) => { let s = 0; qt.forEach((w) => { const tf = c.tk.filter((x) => tokMatch(x, w)).length; if (tf) s += (1 + Math.log(tf)) * Math.log(1 + N / (df[w] || 1)); }); return { doc: c.doc, kb: c.kb, i: c.i, text: c.text, score: s }; })
    .filter((c) => c.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
}

/* ---------- call context for test calls ---------- */
export function ctxInfo(st, v = 'in') {
  const todayTxt = `Today is ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} (${todayKey()}), time ${hhmm(Date.now())}.`;
  const [k, id] = v.split(':');
  if (k === 'lead') { const l = st.leads.find((x) => x.id === id); const c = C(st, l?.contactId); if (l && c) return { dir: 'out', contactId: c.id, label: 'Lead: ' + c.name, text: `${todayTxt}\nThis is an OUTBOUND call you placed to ${c.name} (${c.phone}, ${c.city}). What we know: need "${l.need}", budget "${l.budget}", timeline "${l.timeline}", stage ${l.stage}. Introduce yourself, confirm it's a good time, then qualify them.` }; }
  if (k === 'cb') { const b = st.callbacks.find((x) => x.id === id); const c = C(st, b?.contactId); if (b && c) return { dir: 'out', contactId: c.id, label: 'Follow-up: ' + c.name, text: `${todayTxt}\nThis is a scheduled FOLLOW-UP call to ${c.name} (${c.phone}). Reason they asked for it: "${b.why}". Start by reminding them they asked for this call.` }; }
  if (k === 'ap') { const a = st.appts.find((x) => x.id === id); const c = C(st, a?.contactId); if (a && c) return { dir: 'out', contactId: c.id, label: 'Reminder: ' + c.name, text: `${todayTxt}\nThis is an appointment REMINDER call to ${c.name} (${c.phone}). Their appointment: ${a.doctor} on ${dt(a.at)} (${dayKey(a.at)}). Confirm they can come; if not, check availability and use reschedule_appointment.` }; }
  if (k === 'in' && id) { const n = st.numbers.find((x) => x.id === id); return { dir: 'in', contactId: null, label: 'Inbound on ' + (n?.e164 || ''), text: `${todayTxt}\nThis is an INBOUND call to ${n?.e164 || 'your number'}. The welcome message "${n?.welcome || ''}" has already played. You do not know the caller's name yet.` }; }
  return { dir: 'in', contactId: null, label: 'Inbound caller', text: `${todayTxt}\nThis is an INBOUND call. You do not know the caller's name yet.` };
}

/* ---------- agent tools: each runs against the store through `up` ---------- */
const S = (props, req) => ({ type: 'object', properties: props, required: req || [] });
const str = { type: 'string' }, bool = { type: 'boolean' };
export const TOOL_DEFS = {
  check_availability: { l: 'Check open slots', d: 'Get open appointment slots for a date. Date must be YYYY-MM-DD.', s: S({ date: str, doctor: str }, ['date']) },
  book_appointment: { mut: 1, l: 'Book appointment', d: 'Book an appointment. date YYYY-MM-DD, time HH:MM (24h).', s: S({ name: str, date: str, time: str, doctor: str, reason: str }, ['name', 'date', 'time']) },
  reschedule_appointment: { mut: 1, l: 'Reschedule appointment', d: "Move the caller's upcoming appointment. new_date YYYY-MM-DD, new_time HH:MM (24h).", s: S({ name: str, new_date: str, new_time: str }, ['new_date', 'new_time']) },
  lookup_order: { l: 'Look up order', d: 'Look up an order by its order id.', s: S({ order_id: str }, ['order_id']) },
  reschedule_delivery: { mut: 1, l: 'Reschedule delivery', d: 'Move a delivery to a new date.', s: S({ order_id: str, new_date: str }, ['order_id', 'new_date']) },
  record_lead: { mut: 1, l: 'Qualify and save lead', d: 'Save what you learned about the lead and whether they meet each qualification rule.', s: S({ name: str, need: str, budget: str, timeline: str, budget_ok: bool, need_clear: bool, within_6_months: bool, decision_maker: bool }, ['budget_ok', 'need_clear', 'within_6_months', 'decision_maker']) },
  schedule_callback: { mut: 1, l: 'Schedule callback', d: 'Schedule a call back. when is local date-time YYYY-MM-DDTHH:MM.', s: S({ name: str, when: str, reason: str }, ['when']) },
  record_payment_promise: { mut: 1, l: 'Record payment promise', d: 'Record the date the caller promises to pay.', s: S({ amount: str, promise_date: str }, ['promise_date']) },
  send_whatsapp: { mut: 1, l: 'Send WhatsApp', d: 'Send the caller a WhatsApp message, e.g. a confirmation or payment link.', s: S({ message: str }, ['message']) },
  transfer_to_human: { mut: 1, l: 'Transfer to human', d: 'Hand the call to a human executive with a context package.', s: S({ reason: str, trigger: { type: 'string', enum: ['Customer asks for a human', 'AI cannot answer', 'High-value lead', 'Complaint', 'Sensitive issue', 'Payment dispute'] }, intent: str, summary: str, important_statements: str }, ['reason', 'trigger']) },
  end_call: { l: 'End call', d: 'End the call after saying goodbye.', s: S({ outcome: str }) },
};

/** Runs a tool. `d` is an immer draft of the state; ctx = { agent, cx, ctxVal, trans, actions }. */
export function runTool(d, name, i, ctx) {
  const ctxContact = ctx.cx.contactId;
  const findContact = (nm) => { if (!nm) return null; const n = String(nm).toLowerCase().trim(); return d.contacts.find((c) => c.name.toLowerCase() === n) || d.contacts.find((c) => c.name.toLowerCase().includes(n) || n.includes(c.name.toLowerCase().split(' ')[0])); };
  const ensureContact = (nm) => { if (ctxContact) return ctxContact; const f = findContact(nm); if (f) return f.id; const c = { id: rid('ct'), name: nm || 'New caller', phone: '+91 9xxxx xxxxx', city: '', tags: ['ai-call'], status: 'New', last: Date.now(), crm: 'Pending' }; d.contacts.unshift(c); return c.id; };
  switch (name) {
    case 'check_availability': {
      const taken = d.appts.filter((a) => dayKey(a.at) === i.date && a.status !== 'Cancelled').map((a) => { const x = new Date(a.at); return pad2(x.getHours()) + ':' + pad2(x.getMinutes()); });
      return { date: i.date, open_slots: SLOTS.filter((s) => !taken.includes(s)) };
    }
    case 'book_appointment': {
      const cid = ensureContact(i.name); const at = parseDT(i.date, i.time);
      const ap = { id: rid('ap'), contactId: cid, doctor: i.doctor || 'Dr. Mehta', at, status: 'Confirmed', hist: ['Booked by AI on a call'] };
      d.appts.push(ap); const c = d.contacts.find((x) => x.id === cid); if (c) c.status = 'Booked';
      return { confirmed: true, reference: 'BK-' + ap.id.slice(2), when: dt(at), doctor: ap.doctor };
    }
    case 'reschedule_appointment': {
      let ap = ctx.ctxVal.startsWith('ap:') ? d.appts.find((a) => a.id === ctx.ctxVal.slice(3)) : null;
      const cid = ctxContact || findContact(i.name)?.id;
      if (!ap && cid) ap = d.appts.filter((a) => a.contactId === cid && a.at > Date.now() - DAY && a.status !== 'Cancelled').sort((a, b) => a.at - b.at)[0];
      if (!ap) return { error: 'No upcoming appointment found for this caller' };
      const from = dt(ap.at); ap.at = parseDT(i.new_date, i.new_time); ap.status = 'Rescheduled'; ap.hist.push('Rescheduled by AI from ' + from + ' to ' + dt(ap.at));
      return { rescheduled: true, from, to: dt(ap.at), doctor: ap.doctor };
    }
    case 'lookup_order': return { order_id: i.order_id, status: 'Out for delivery', eta: 'today by 7 pm', items: '1 x wireless earbuds' };
    case 'reschedule_delivery': return { rescheduled: true, ...i };
    case 'record_lead': {
      const cid = ensureContact(i.name); let l = d.leads.find((x) => x.contactId === cid);
      if (!l) { l = { id: rid('ld'), contactId: cid, stage: 'New', owner: 'r2', source: 'AI call', need: '', budget: '', timeline: '' }; d.leads.unshift(l); }
      Object.assign(l, { need: i.need || l.need, budget: i.budget || l.budget, timeline: i.timeline || l.timeline, bud: !!i.budget_ok, needB: !!i.need_clear, time: !!i.within_6_months, dm: !!i.decision_maker });
      const sc = lscoreRaw(l, d.qr); if (['New', 'Contacted'].includes(l.stage)) l.stage = sc >= 70 ? 'Qualified' : 'Contacted';
      return { saved: true, score: sc, rating: temp(sc) };
    }
    case 'schedule_callback': {
      const cid = ensureContact(i.name); let at = parseLocal(i.when); if (isNaN(at)) at = Date.now() + DAY;
      d.callbacks.push({ id: rid('cb'), contactId: cid, at, who: 'ai:' + ctx.agent.id, why: i.reason || 'Requested on call', status: 'Scheduled', rep: '', log: [{ at: Date.now(), by: 'AI · ' + ctx.agent.name, text: 'Created on a call' }] });
      return { scheduled: true, when: dt(at) };
    }
    case 'record_payment_promise': return { recorded: true, ...i };
    case 'send_whatsapp': return { sent: true };
    case 'transfer_to_human': {
      const av = (d.execs || []).find((r) => r.status === 'Available'); const tr = ctx.trans || [];
      d.transfers.unshift({ id: rid('T'), at: Date.now(), callId: null, contactId: ctxContact, from: 'ai:' + ctx.agent.id, to: av?.id || null, trigger: i.trigger || 'Customer asks for a human', status: av ? 'Connected' : 'No executive free: callback offered',
        ctx: { summary: i.summary || tr.slice(-6).map((x) => (x.who === 'agent' ? 'Agent' : 'Caller') + ': ' + x.text).join(' / ').slice(0, 400), intent: i.intent || '', statements: i.important_statements ? [i.important_statements] : [], actions: (ctx.actions || []).map((x) => TOOL_DEFS[x.tool]?.l || x.tool), reason: i.reason || '' } });
      if (av) av.status = 'Busy';
      return av ? { transferred: true, to: av.name, note: 'Tell the caller you are connecting them to ' + av.name + ' now, then end with end_call.' } : { transferred: false, note: 'No executive is free right now. Offer a callback and use schedule_callback.' };
    }
    default: return { ok: true };
  }
}

/** Builds the prompt for the agent's next spoken line. */
export function agentPrompt(st, a, trans, cx, hits) {
  const lines = trans.length ? trans.map((t) => (t.who === 'agent' ? a.name : 'Other person') + ': ' + t.text).join('\n') : '(The call has just connected. You speak first.)';
  const mem = a.memory && cx.contactId ? `Earlier calls with this contact: ${st.calls.filter((c) => c.contactId === cx.contactId && c.res?.summary).slice(0, 2).map((c) => dayLabel(c.at) + ': ' + c.res.summary).join(' ') || 'none'}.` : '';
  return `You are ${a.name}, an AI voice agent on a live phone call, built with AutoRocket.
Role: ${a.role}. Category: ${a.category}. Goal of the call: ${a.purpose || 'help the caller'}.
Tone: ${a.tone}. Style: ${a.style}.
${cx.text}
Your instructions:
${a.prompt || 'Help politely.'}
Quick facts:
${a.kb || 'None.'}
Knowledge base passages that match this turn:
${hits.length ? hits.map((h, i) => `[${i + 1}] (${h.doc}) ${h.text}`).join('\n') : '(none matched)'}
Only state business facts such as prices, policies, timings or products if they appear in the quick facts, the passages or a tool result. If the answer is not there, say you don't have that information and offer to connect a person${a.fallback ? ` (for example: "${a.fallback}")` : ''}.
Language: reply in ${LANGS[a.lang]}${a.lang === 'hinglish' ? ', in Latin script the way people text in Hinglish' : ''}. ${a.langSwitch ? 'If the other person switches language, follow them.' : 'Stay in this language.'}
${mem}
Use transfer_to_human when: ${(a.handover || []).join('; ') || 'they ask for a person'}.
End the call when: ${a.endConds || 'the need is handled or they say goodbye'}. Then say a short goodbye and call end_call.
Speak like a person on the phone: one or two short sentences, no lists, no markdown, no emoji, and don't repeat the same phrasing. Ask one question at a time.
Use your tools whenever you need data or must take an action. Never invent slots, order details or reference numbers that a tool did not give you.

Call so far:
${lines}

Write only ${a.name}'s next spoken line.`;
}

export const ANALYSE_PROMPT = (a, trans, acts, isHuman) => `You write the post-call report for a sales and support phone call. ${isHuman ? 'A human sales executive made this call.' : `An AI agent made it. Agent goal: ${a.purpose || a.role}. Instructions: ${a.prompt}. Tool calls made: ${JSON.stringify(acts)}`}
Today is ${todayKey()} (Asia/Kolkata).
Transcript:
${trans.map((t) => (t.who === 'agent' ? 'Agent' : 'Customer') + ': ' + t.text).join('\n')}

Return JSON with exactly these keys:
{"outcome": short phrase, "completed": boolean (call goal reached), "summary": 1-2 sentences, "sentiment": "Positive"|"Neutral"|"Negative", "intent": short phrase, "interest": "High"|"Medium"|"Low"|"None",
 "customer": {"name": string or null, "company": string or null, "requirements": string or null, "product": string or null, "budget": string ONLY if the customer stated it, else null, "timeline": string or null},
 "objections": [strings], "questions": [questions the customer asked], "statements": [important customer quotes], "unresolved": [open questions],
 "lead": {"score": 0-100, "category": "Hot"|"Warm"|"Cold"|"Not qualified", "reasons": [short strings]},
 "result": "Interested"|"Not Interested"|"Callback"|"Meeting Booked"|"Follow-up Required"|"Resolved"|"Escalated",
 "next_action": short string, "key_points": [up to 4 short strings],
 "followup": {"date": "YYYY-MM-DD", "time": "HH:MM", "reason": string} ONLY if the customer explicitly asked to be called at a specific time, otherwise null. Never invent a date or a commitment.
 "scores": {"relevance":1-10,"task_completion":1-10,"tone":1-10,"tool_use":1-10}, "flags": [problems such as made-up facts, talking over the customer, pushiness, wrong language]}`;

export const toRes = (ev) => ({ outcome: ev.outcome, completed: !!ev.completed, summary: ev.summary, sentiment: ev.sentiment, intent: ev.intent, interest: ev.interest, customer: ev.customer || {}, objections: ev.objections || [], questions: ev.questions || [], statements: ev.statements || [], unresolved: ev.unresolved || [], lead: ev.lead || null, result: ev.result, keyPoints: ev.key_points || [], nextAction: ev.next_action, followup: ev.followup && ev.followup.date ? { ...ev.followup, tz: 'Asia/Kolkata' } : null, scores: ev.scores || {}, flags: ev.flags || [] });

export const langOf = (t) => (/[\u0900-\u097F]/.test(t) ? 'Hindi' : /\b(hai|hoon|kar|aap|main|nahi|haan|kya|ke|ki|ka|mein|chahiye|theek)\b/i.test(t) ? 'Hinglish' : 'English');
export const ttsVoice = (st, id) => (['buttery', 'airy', 'glassy', 'rounded'].includes(id) ? id : st.voices.find((v) => v.id === id)?.base || 'rounded');
