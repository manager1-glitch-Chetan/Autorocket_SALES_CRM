import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { DAY, dt, pct } from '../lib/core.js';
import { inr } from '../lib/logic.js';
import { Card, Chip, DataTable, KpiGrid } from '../components/ui.jsx';

export default function Admin() {
  const { st, up } = useStore();
  const [ann, setAnn] = useState('');
  const R = st.rates;
  const mins = st.orgs.reduce((a, o) => a + o.mins, 0);
  const rev = st.orgs.filter((o) => o.st !== 'Trial').reduce((a, o) => a + (st.plans.find((p) => p.name === o.plan)?.price || 0), 0);
  const exp = mins * (R.tel + R.stt + R.llm + R.tts + R.rec);
  return (
    <>
      <p className="note mb-3.5">Super Admin only. Platform-wide view across every organisation (sample data).</p>
      <KpiGrid cols="sm:grid-cols-5" items={[['Organisations', st.orgs.length], ['Active subscriptions', st.orgs.filter((o) => o.st === 'Active').length], ['Users', st.orgs.reduce((a, o) => a + o.users, 0)], ['AI agents', st.orgs.reduce((a, o) => a + o.agents, 0)], ['Minutes this month', mins.toLocaleString('en-IN')], ['Revenue (plans)', inr(rev)], ['Provider expenses', inr(exp)], ['Gross margin', pct(rev - exp, rev) + '%'], ['Failed calls (7 days)', st.calls.filter((c) => c.failed && c.at > Date.now() - 7 * DAY).length], ['Services with issues', st.health.filter((h) => h[1] !== 'OK').length]]} />
      <Card title="Organisations" className="mb-4">
        <DataTable rows={st.orgs.map((o, i) => ({ ...o, id: i }))} cols={[
          { label: 'Organisation', render: (o) => <b>{o.name}</b> },
          { label: 'Plan', render: (o) => <select value={o.plan} aria-label="Plan" onChange={(e) => up((d) => { d.orgs[o.id].plan = e.target.value; audit(d, 'Changed plan for ' + o.name); })}>{st.plans.map((p) => <option key={p.name}>{p.name}</option>)}</select> },
          { label: 'Status', render: (o) => <select value={o.st} aria-label="Status" onChange={(e) => up((d) => { d.orgs[o.id].st = e.target.value; audit(d, `Set ${o.name} to ${e.target.value}`); })}>{['Active', 'Trial', 'Past due', 'Suspended'].map((s) => <option key={s}>{s}</option>)}</select> },
          { label: 'Users', render: (o) => o.users }, { label: 'Agents', render: (o) => o.agents }, { label: 'Minutes', render: (o) => o.mins.toLocaleString('en-IN') },
        ]} />
      </Card>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Subscription plans">
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Plan</th><th>Price ₹/month</th><th>Minutes</th><th>Agents</th><th>Users</th></tr></thead><tbody>
            {st.plans.map((p, i) => <tr key={p.name}><td><b>{p.name}</b></td>{['price', 'mins', 'agents', 'seats'].map((k) => <td key={k}><input type="number" min={0} className="input !w-[100px] !min-h-[34px] !py-1" value={p[k]} aria-label={k} onChange={(e) => up((d) => { d.plans[i][k] = +e.target.value || 0; })} /></td>)}</tr>)}
          </tbody></table></div>
        </Card>
        <Card title="Provider pricing and markup">
          <div className="grid-auto">{[['tel', 'Telephony'], ['stt', 'Speech-to-text'], ['llm', 'LLM'], ['tts', 'Text-to-speech'], ['rec', 'Recording'], ['markup', 'Markup %']].map(([k, l]) => <label key={k} className="label">{l}<input className="input" type="number" step="0.01" min={0} value={R[k]} onChange={(e) => up((d) => { d.rates[k] = +e.target.value || 0; })} /></label>)}</div>
          <p className="small mb-0">Rates in ₹ per minute. Billing reads these; nothing is fixed in code.</p>
        </Card>
      </div>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="System health">
          {st.health.map(([n, s, ms]) => <div key={n} className="flex justify-between items-center py-2.5 border-b border-line last:border-0"><div><b className="block">{n}</b><span className="small">{ms ? ms + ' ms' : 'queue empty'}</span></div><Chip tone={s === 'OK' ? 'ok' : 'warn'}>{s}</Chip></div>)}
        </Card>
        <Card title="Announcements">
          <form className="flex gap-2 mb-2.5" onSubmit={(e) => { e.preventDefault(); if (!ann.trim()) return; up((d) => { d.announce.unshift({ at: Date.now(), text: ann.trim() }); audit(d, 'Posted announcement'); }); setAnn(''); }}>
            <input className="input" placeholder="Message to all organisations" value={ann} onChange={(e) => setAnn(e.target.value)} required /><button className="btn btn-primary shrink-0">Post</button></form>
          {st.announce.map((a, i) => <p key={i} className="note">{a.text}<br /><span className="small">{dt(a.at)}</span></p>)}
          <h2 className="text-[19px] mt-3 mb-1">Support tickets</h2>
          {st.tickets.map((t, i) => <div key={t.id} className="flex justify-between items-center gap-3 py-2.5 border-b border-line last:border-0"><div><b className="block">{t.id} · {t.sub}</b><span className="small">{t.org}</span></div><select className="input !w-auto" value={t.st} aria-label="Ticket status" onChange={(e) => up((d) => { d.tickets[i].st = e.target.value; })}>{['Open', 'In progress', 'Resolved'].map((s) => <option key={s}>{s}</option>)}</select></div>)}
        </Card>
      </div>
      <Card title="Audit log">
        <DataTable rows={(st.audit || []).slice(0, 60).map((a, i) => ({ ...a, id: i }))} cols={[{ label: 'When', render: (a) => dt(a.at), className: 'whitespace-nowrap' }, { label: 'Who', render: (a) => a.by }, { label: 'What', render: (a) => a.text }]} />
      </Card>
    </>
  );
}
