import { useEffect, useRef, useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { services } from '../lib/claude.js';
import { DAY, NEXT, dayLabel, fmtDur, hhmm, localVal, pad2, parseLocal, rid } from '../lib/core.js';
import { C, cbCheck, cname, digits, isExec, lscore, normPhone, repName, reps, temp, tempTone } from '../lib/logic.js';
import { Card, Chip, Seg } from '../components/ui.jsx';

const KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];

/** Browser dialer for human executives. Practice mode until a provider's WebRTC SDK is connected. */
export default function Dialer() {
  const { st, up, eph, setE, toast } = useStore();
  const [num, setNum] = useState(() => (eph.dialContact ? C(st, eph.dialContact)?.phone || '' : ''));
  const [contact, setContact] = useState(eph.dialContact);
  const [cbId, setCbId] = useState(eph.dialCb);
  const [state, setState] = useState('idle'); // idle | incoming | ringing | live | wrap
  const [dirIn, setDirIn] = useState(false);
  const [t0, setT0] = useState(0); const [tEnd, setTEnd] = useState(0); const [, tick] = useState(0);
  const [tog, setTog] = useState({}); const [notes, setNotes] = useState(''); const [xto, setXto] = useState('');
  const [tips, setTips] = useState(null); const [sugBusy, setSugBusy] = useState(false);
  const [wrap, setWrap] = useState({ out: 'Interested', notes: '', cbAt: localVal(Date.now() + DAY), err: '' });
  const [saved, setSaved] = useState('');
  const ringT = useRef(null);
  useEffect(() => { setE({ dialContact: null, dialCb: null }); }, []); // eslint-disable-line
  useEffect(() => { if (state !== 'live') return; const t = setInterval(() => tick((x) => x + 1), 500); return () => clearInterval(t); }, [state]);
  useEffect(() => () => clearTimeout(ringT.current), []);

  const me = reps(st).find((r) => r.id === st.me) || reps(st)[0];
  const c = C(st, contact); const l = c && st.leads.find((x) => x.contactId === c.id);
  const setMe = (s) => up((d) => { const r = d.execs.find((x) => x.id === d.me); if (r) r.status = s; });
  const myCbs = st.callbacks.filter((b) => b.status === 'Scheduled' && b.who === 'rep:' + st.me).sort((a, b) => a.at - b.at);
  const myLeads = st.leads.filter((x) => x.owner === st.me && !['Won', 'Lost'].includes(x.stage)).sort((a, b) => lscore(st, b) - lscore(st, a));
  const leadTips = (cid) => {
    const ld = st.leads.find((x) => x.contactId === cid); const last = st.calls.find((x) => x.contactId === cid && x.res?.summary); const t = [];
    if (last) t.push('Last call (' + dayLabel(last.at) + '): ' + last.res.summary);
    if (ld) { if (!ld.bud) t.push('Budget not confirmed: ask the loan amount they need.'); if (!ld.time) t.push('Timeline unclear: ask when they plan to buy.'); if (!ld.dm) t.push('Check who else decides, and invite them on the next call.'); if (lscore(st, ld) >= 70) t.push('Hot lead: offer to start the eligibility check today.'); }
    if (!t.length) t.push('New contact: introduce yourself and ask what they are looking for.'); return t;
  };
  const startLive = () => { setState('live'); setTog({ rec: true }); setT0(Date.now()); setMe('Busy'); };
  const call = () => {
    if (state === 'incoming') return startLive();
    if (state === 'ringing' || state === 'live') { clearTimeout(ringT.current); const e = Date.now(); setTEnd(e); if (state === 'ringing') setT0(e); setWrap({ out: tog.xferred ? 'Human transfer' : st.settings.disp[0]?.n || 'Interested', notes, cbAt: localVal(Date.now() + DAY), err: '' }); setState('wrap'); return; }
    if (me?.status === 'Offline') return toast('You are offline. Set yourself Available to call.');
    if (!num.trim()) return;
    let cid = contact; if (!cid) { const m = st.contacts.find((x) => digits(x.phone) === digits(num) && digits(num).length === 10); if (m) { cid = m.id; setContact(m.id); } }
    const ct = C(st, cid);
    if (ct?.status === 'DND' || st.settings.comp.dnd.includes(ct?.phone || normPhone(num))) return toast('This number is on the Do Not Call list.');
    const h = new Date(), hm = pad2(h.getHours()) + ':' + pad2(h.getMinutes());
    if (hm < st.settings.comp.from || hm >= st.settings.comp.to) return toast(`Outside permitted calling hours (${st.settings.comp.from}–${st.settings.comp.to}).`);
    setDirIn(false); setNotes(''); setTips(null); setState('ringing'); setTog({ rec: true }); setT0(Date.now());
    ringT.current = setTimeout(startLive, 1600);
  };
  const incoming = () => { const pool = myLeads; const cid = pool.length ? pool[Math.floor(Math.random() * pool.length)].contactId : st.contacts[1].id; setContact(cid); setNum(C(st, cid)?.phone || ''); setDirIn(true); setState('incoming'); toast('Incoming call from ' + cname(st, cid)); };
  const transfer = () => {
    if (!xto) return;
    up((d) => { d.transfers.unshift({ id: rid('T'), at: Date.now(), callId: null, contactId: contact, from: 'rep:' + d.me, to: xto, trigger: 'Executive transfer', status: 'Connected', ctx: { summary: notes.slice(0, 240) || 'No notes taken', intent: '', statements: [], actions: [], reason: 'Transferred by ' + repName(d, d.me) } }); const r = d.execs.find((x) => x.id === xto); if (r) r.status = 'Busy'; audit(d, `${repName(d, d.me)} transferred ${cname(d, contact)} to ${repName(d, xto)}`); });
    toast('Transferred to ' + repName(st, xto)); setTog((t) => ({ ...t, xferred: true })); const e = Date.now(); setTEnd(e); setWrap({ out: 'Human transfer', notes, cbAt: localVal(Date.now() + DAY), err: '' }); setState('wrap');
  };
  const suggest = async () => {
    if (!services.sample) return toast('AI suggestions need the AI backend (works inside claude.ai).');
    setSugBusy(true);
    try { const r = await services.sample(`You coach a sales executive live during a phone call. Customer: ${c?.name || 'unknown'}. Lead info: ${l ? JSON.stringify({ need: l.need, budget: l.budget, timeline: l.timeline, stage: l.stage, score: lscore(st, l) }) : 'none'}. Executive's notes so far: "${notes}". Give the 3 best things to say or ask next, each one short line the executive can say out loud. If the notes show an objection, handle it first. No intro.`, { modelTier: 'quick' });
      setTips((r.text || '').split('\n').map((x) => x.replace(/^[-*\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 4)); } catch { toast('The AI did not answer. Try again.'); }
    setSugBusy(false);
  };
  const saveCall = (e) => {
    e.preventDefault();
    const o = wrap.out; const disp = st.settings.disp.find((x) => x.n === o);
    let cbAt = null;
    if (o === 'Callback requested' && c) { cbAt = parseLocal(wrap.cbAt); const err = isNaN(cbAt) ? 'Pick a time' : cbCheck(st, c.id, cbAt); if (err) return setWrap({ ...wrap, err }); }
    const durS = ['No answer', 'Wrong number', 'Busy', 'Not reachable', 'Failed'].includes(o) ? 0 : Math.round((tEnd - t0) / 1000);
    const id = 'C-' + rid('');
    up((d) => {
      d.calls.unshift({ id, at: t0, by: 'human', agentId: null, repId: d.me, contactId: c?.id || null, dir: dirIn ? 'in' : 'out', dur: durS, transcript: [], notes: wrap.notes.trim(), evt: 'evt_' + rid(''), act: null, res: { outcome: o, completed: !!disp?.pos, summary: wrap.notes.trim() ? wrap.notes.trim().slice(0, 240) : null, nextAction: NEXT[o] } });
      const ct = d.contacts.find((x) => x.id === c?.id);
      if (ct) { ct.last = t0; if (ct.status === 'New') ct.status = 'Contacted'; if (o === 'DND / Do not call') { ct.status = 'DND'; if (!d.settings.comp.dnd.includes(ct.phone)) d.settings.comp.dnd.push(ct.phone); } }
      if (cbAt && ct) d.callbacks.push({ id: rid('cb'), contactId: ct.id, at: cbAt, who: 'rep:' + d.me, why: wrap.notes.trim().slice(0, 60) || 'Asked for a callback', status: 'Scheduled', rep: '', log: [{ at: Date.now(), by: repName(d, d.me), text: 'Created from call ' + id }] });
      if (cbId) { const b = d.callbacks.find((x) => x.id === cbId); if (b) { b.status = 'Done'; b.log.push({ at: Date.now(), by: repName(d, d.me), text: 'Completed on call ' + id }); } }
      const ld = d.leads.find((x) => x.contactId === c?.id);
      if (ld) { if (o === 'Converted') ld.stage = 'Won'; else if (o === 'Not interested') ld.stage = 'Lost'; else if (o === 'Interested' && ['New', 'Contacted'].includes(ld.stage)) ld.stage = 'Qualified'; else if (ld.stage === 'New') ld.stage = 'Contacted'; }
      const r = d.execs.find((x) => x.id === d.me); if (r) r.status = 'Available';
    });
    setSaved(`Call saved to Calls, recordings & reports${cbAt ? ' and a follow-up was scheduled' : ''}.`);
    setState('idle'); setContact(null); setCbId(null); setNum(''); setNotes(''); setDirIn(false);
  };
  const av = reps(st).filter((r) => r.id !== st.me && r.status === 'Available');
  const pickContact = (cid, cb) => { setContact(cid); setCbId(cb || null); setNum(C(st, cid)?.phone || ''); setSaved(''); };

  return (
    <div className="grid gap-4 md:grid-cols-[360px_minmax(0,1fr)] items-start">
      <div className="card">
        <label className="label">You are calling as<select className="input" value={st.me} disabled={isExec(st)} onChange={(e) => up((d) => { d.me = e.target.value; })}>{reps(st).map((r) => <option key={r.id} value={r.id}>{r.name} · {r.role}</option>)}</select></label>
        <input className="w-full text-[26px] font-extrabold text-center bg-transparent border-0 mt-3 outline-none" aria-label="Number to dial" placeholder="Enter number" inputMode="tel" value={num} onChange={(e) => { setNum(e.target.value); setContact(null); }} />
        <div className="grid grid-cols-3 gap-2.5 my-3">
          {KEYS.map(([k, s]) => <button key={k} type="button" className="btn min-h-[56px] text-[22px] !grid rounded-2xl" onClick={() => { setNum((n) => n + k); setContact(null); }}>{k}<small className="block text-[10px] text-mut font-semibold tracking-widest">{s || '\u00a0'}</small></button>)}
        </div>
        <button className={`btn w-full min-h-[54px] rounded-2xl text-[17px] text-white ${['ringing', 'live'].includes(state) ? '!bg-red-500 !border-red-500' : '!bg-emerald-500 !border-emerald-500'}`} onClick={call} disabled={state === 'wrap'}>
          {state === 'incoming' ? 'Accept' : ['ringing', 'live'].includes(state) ? 'Hang up' : 'Call'}</button>
        <p className="small mt-2.5 mb-0">Practice mode: no real call is placed. Live calling needs your telephony provider's browser calling SDK (see Developer guide).</p>
      </div>

      <div>
        <div className="card row mb-4">
          <span className="grow"><b>{me?.name}</b><br /><span className="small">Your status</span></span>
          <Seg options={['Available', 'Busy', 'Offline']} value={me?.status} onChange={setMe} />
          <button className="btn" disabled={state !== 'idle' || me?.status !== 'Available'} onClick={incoming}>Simulate incoming call</button>
        </div>
        {saved && state === 'idle' && <p className="note mb-3.5">{saved}</p>}

        {state === 'idle' && <>
          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Your follow-ups">
              <div className="grid gap-1.5 max-h-[280px] overflow-y-auto">
                {myCbs.length ? myCbs.map((b) => <button key={b.id} className="btn !justify-between text-left !font-medium" onClick={() => pickContact(b.contactId, b.id)}><span><b>{cname(st, b.contactId)}</b><br /><span className="small">{b.why}</span></span><span className="small">{b.at < Date.now() ? 'Overdue' : dayLabel(b.at) + ' ' + hhmm(b.at)}</span></button>) : <p className="small">No follow-ups assigned to you.</p>}
              </div>
            </Card>
            <Card title="Your assigned leads">
              <div className="grid gap-1.5 max-h-[280px] overflow-y-auto">
                {myLeads.length ? myLeads.map((x) => <button key={x.id} className="btn !justify-between text-left !font-medium" onClick={() => pickContact(x.contactId)}><span><b>{cname(st, x.contactId)}</b><br /><span className="small">{x.need}</span></span><Chip tone={tempTone(lscore(st, x))}>{temp(lscore(st, x))}</Chip></button>) : <p className="small">No open leads assigned to you.</p>}
              </div>
            </Card>
          </div>
          {c && <Card title={c.name} className="mt-4"><p className="small mt-0">{c.phone} · {c.city}{l ? ' · lead score ' + lscore(st, l) : ''}</p><ul className="list-disc pl-5 grid gap-1.5 m-0">{leadTips(c.id).map((t, i) => <li key={i}>{t}</li>)}</ul></Card>}
        </>}

        {state === 'incoming' && (
          <div className="card grid gap-3.5 !border-emerald-500">
            <div className="row"><span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse2" /><b className="grow">Incoming call</b></div>
            <h2 className="text-xl">{c?.name || 'Unknown caller'}</h2><span className="small">{c?.phone} · on {st.numbers[3]?.e164}</span>
            <ul className="list-disc pl-5 grid gap-1.5 m-0">{leadTips(c?.id).map((t, i) => <li key={i}>{t}</li>)}</ul>
            <div className="grid grid-cols-2 gap-3"><button className="btn min-h-[54px] !bg-emerald-500 !border-emerald-500 text-white" onClick={startLive}>Accept</button>
              <button className="btn min-h-[54px] !bg-red-500 !border-red-500 text-white" onClick={() => { up((d) => { const r = d.execs.find((x) => x.id === d.me); r.missed = (r.missed || 0) + 1; }); setState('idle'); setDirIn(false); toast('Call rejected. It goes back to the queue.'); }}>Reject</button></div>
          </div>
        )}

        {(state === 'ringing' || state === 'live') && (
          <div className="card grid gap-3.5">
            <div className="row"><div className="w-[42px] h-[42px] rounded-full bg-brand-soft text-brand-text font-extrabold grid place-items-center">{(c?.name || '?')[0]}</div>
              <div className="grow"><h2 className="text-xl">{c?.name || num}</h2><span className="small">{c?.phone} {l ? '· ' + temp(lscore(st, l)) + ' lead' : ''} · {dirIn ? 'inbound' : 'outbound'}</span></div>
              <b className="text-[22px]">{state === 'ringing' ? 'Ringing…' : fmtDur((Date.now() - t0) / 1000)}</b></div>
            <div className="grid grid-cols-4 gap-2">
              {[['mute', 'Mute', '🎙'], ['hold', 'Hold', '⏸'], ['rec', 'Recording', '●'], ['xfer', 'Transfer', '↗']].map(([k, lb, ic]) => (
                <button key={k} type="button" aria-pressed={!!tog[k]} onClick={() => setTog((t) => ({ ...t, [k]: !t[k] }))} className={`btn min-h-[56px] text-[13px] !grid justify-items-center gap-0.5 ${tog[k] ? '!bg-brand-soft !border-brand text-brand-text' : ''}`}><span aria-hidden="true">{ic}</span>{lb}</button>
              ))}
            </div>
            {tog.xfer && <div className="flex gap-2"><select className="input" value={xto} onChange={(e) => setXto(e.target.value)} aria-label="Transfer to"><option value="">{av.length ? 'Choose who to transfer to' : 'No one is available'}</option>{av.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select><button className="btn btn-primary shrink-0" disabled={!xto} onClick={transfer}>Transfer now</button></div>}
            <label className="label">Call notes<textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did they say?" /></label>
            <div className="bg-soft rounded-xl p-3.5">
              <div className="row"><b className="grow">AI assist</b><button className="btn btn-sm" disabled={sugBusy} onClick={suggest}>{sugBusy ? 'Thinking…' : tips ? 'Suggest again' : 'Suggest what to say'}</button></div>
              <ul className="list-disc pl-5 grid gap-1.5 mt-2 mb-1">{(tips || leadTips(c?.id)).map((t, i) => <li key={i}>{t}</li>)}</ul>
              <span className="small">AI suggestions, based on the lead and your notes. Live transcription needs the provider's media stream.</span>
            </div>
          </div>
        )}

        {state === 'wrap' && (
          <form className="card grid gap-3" onSubmit={saveCall}>
            <h2 className="text-xl">How did the call with {c?.name || 'this number'} go?</h2><span className="small">Length {fmtDur((tEnd - t0) / 1000)}</span>
            <label className="label">Disposition<select className="input" value={wrap.out} onChange={(e) => setWrap({ ...wrap, out: e.target.value })}>{st.settings.disp.map((o) => <option key={o.n}>{o.n}</option>)}</select></label>
            <label className="label">Notes<textarea className="input" value={wrap.notes} onChange={(e) => setWrap({ ...wrap, notes: e.target.value })} /></label>
            {wrap.out === 'Callback requested' && <label className="label">Call back at<input className="input" type="datetime-local" value={wrap.cbAt} onChange={(e) => setWrap({ ...wrap, cbAt: e.target.value })} /></label>}
            <div className="row"><button className="btn btn-primary">Save call</button><button type="button" className="btn" onClick={() => { setState('idle'); setMe('Available'); }}>Discard</button></div>
            {wrap.err && <p className="text-red-600 text-[13px] m-0">{wrap.err}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
