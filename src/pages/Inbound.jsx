import { useState } from 'react';
import { useStore, useAiCall, audit } from '../store.jsx';
import { DAY, rid } from '../lib/core.js';
import { reps } from '../lib/logic.js';
import { Chip } from '../components/ui.jsx';

const RULE_IF = ['Outside business hours', 'Caller asks for a person', 'Caller language is Hindi', 'Caller language is Tamil', 'Intent is complaint', 'Intent is sales enquiry', 'Caller is an existing customer', 'VIP / high priority caller', 'Department: Sales', 'Department: Support', 'No executive available'];

export default function Inbound() {
  const { st, up, toast } = useStore();
  const aiCall = useAiCall();
  const [nf, setNf] = useState({ num: '', prov: 'Exotel', city: '' });
  const cut = Date.now() - 14 * DAY;
  const setN = (id, fn) => up((d) => fn(d.numbers.find((x) => x.id === id)));
  const targets = [...st.agents.map((a) => [`agent:${a.id}`, 'AI · ' + a.name]), ...reps(st).map((r) => [`exec:${r.id}`, r.name + ' (executive)']), ['voicemail', 'Voicemail']];

  return (
    <>
      <p className="note mb-4">Every number below is answered by an AI agent. Choose who picks up, the welcome message, what happens after hours, routing rules, and who gets the call if the caller wants a person.</p>
      <div className="cards">
        {st.numbers.map((n) => (
          <div key={n.id} className="card grid gap-2.5 content-start">
            <div className="row"><h3 className="grow text-base">{n.e164}</h3><Chip tone="br">{n.provider}</Chip>{n.pending && <Chip tone="warn">Pending verification</Chip>}</div>
            <span className="small">{n.city} · {st.calls.filter((c) => c.at >= cut && c.dir === 'in' && c.by === 'ai' && c.agentId === n.agentId).length} inbound AI calls in 14 days · known callers are matched to contacts by number</span>
            <label className="label">Answered by<select className="input" value={n.agentId} onChange={(e) => setN(n.id, (x) => { x.agentId = e.target.value; })}>{st.agents.map((a) => <option key={a.id} value={a.id}>AI · {a.name}</option>)}</select></label>
            <label className="label">Welcome message<input className="input" value={n.welcome || ''} onChange={(e) => setN(n.id, (x) => { x.welcome = e.target.value; })} /></label>
            <div className="grid-auto"><label className="label">Open from<input className="input" type="time" value={n.from} onChange={(e) => setN(n.id, (x) => { x.from = e.target.value; })} /></label><label className="label">Until<input className="input" type="time" value={n.to} onChange={(e) => setN(n.id, (x) => { x.to = e.target.value; })} /></label></div>
            <label className="label">After hours<select className="input" value={n.after} onChange={(e) => setN(n.id, (x) => { x.after = e.target.value; })}>{['AI answers 24x7', 'Voicemail', 'Forward to a rep'].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="label">If the caller asks for a person<select className="input" value={n.fwd} onChange={(e) => setN(n.id, (x) => { x.fwd = e.target.value; })}>{reps(st).map((r) => <option key={r.id} value={r.id}>Transfer to {r.name}</option>)}</select></label>
            <label className="flex gap-2 items-center font-medium"><input type="checkbox" className="check" checked={n.rec} onChange={(e) => setN(n.id, (x) => { x.rec = e.target.checked; })} />Record and transcribe calls</label>
            <div>
              <b className="text-sm">Routing rules</b> <span className="small">checked top to bottom</span>
              {(n.rules || []).map((r, i) => (
                <div key={i} className="flex gap-1.5 items-center mt-1.5">
                  <select className="input !min-h-[36px] !py-1 !text-sm" value={r.if} aria-label="Condition" onChange={(e) => setN(n.id, (x) => { x.rules[i].if = e.target.value; })}>{RULE_IF.map((o) => <option key={o}>{o}</option>)}</select>
                  <span className="small">→</span>
                  <select className="input !min-h-[36px] !py-1 !text-sm" value={r.to} aria-label="Route to" onChange={(e) => setN(n.id, (x) => { x.rules[i].to = e.target.value; })}>{targets.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                  <button className="btn btn-sm shrink-0" aria-label="Remove rule" onClick={() => setN(n.id, (x) => { x.rules.splice(i, 1); })}>✕</button>
                </div>
              ))}
              <button className="btn btn-sm mt-2" onClick={() => setN(n.id, (x) => { x.rules = x.rules || []; x.rules.push({ if: RULE_IF[0], to: 'agent:' + x.agentId }); })}>+ Add rule</button>
            </div>
            <button className="btn btn-primary" onClick={() => aiCall('in:' + n.id, n.agentId)}>Test an incoming call</button>
          </div>
        ))}
        <form className="card grid gap-2.5 content-start" onSubmit={(e) => { e.preventDefault(); if (nf.num.replace(/\D/g, '').length < 10) return toast('Enter the full number with area code'); up((d) => { d.numbers.push({ id: rid('n'), e164: nf.num, city: nf.city, provider: nf.prov, agentId: d.agents[0].id, from: '09:00', to: '21:00', after: 'AI answers 24x7', fwd: reps(d)[0].id, rec: true, welcome: 'Thank you for calling.', rules: [], pending: true }); audit(d, 'Connected number ' + nf.num + ' (pending)'); }); setNf({ ...nf, num: '', city: '' }); }}>
          <h3 className="text-base">Connect a business number</h3>
          <label className="label">Number<input className="input" value={nf.num} onChange={(e) => setNf({ ...nf, num: e.target.value })} placeholder="+91 80 1234 5678" required /></label>
          <div className="grid-auto"><label className="label">Provider<select className="input" value={nf.prov} onChange={(e) => setNf({ ...nf, prov: e.target.value })}>{st.providers.filter((p) => p.kind === 'tel').map((p) => <option key={p.id}>{p.name}</option>)}</select></label><label className="label">City<input className="input" value={nf.city} onChange={(e) => setNf({ ...nf, city: e.target.value })} /></label></div>
          <button className="btn btn-primary">Connect number</button>
          <span className="small">The number stays pending until your backend points the provider's webhook here and verifies it.</span>
        </form>
      </div>
    </>
  );
}
