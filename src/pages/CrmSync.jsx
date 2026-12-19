import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { CRMFIELDS, CRMS, FMAP, SYNCOBJ, dt } from '../lib/core.js';
import { Card, Chip, DataTable } from '../components/ui.jsx';

export default function CrmSync() {
  const { st, up, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const k = st.crm; const conn = CRMS.filter((c) => k.conn[c.id]);
  const pick = k.conn[k.pick] ? k.pick : conn[0]?.id || '';
  const setK = (fn) => up((d) => fn(d.crm));
  const syncNow = () => {
    if (!conn.length) return toast('Connect a CRM first');
    setBusy(true);
    setTimeout(() => {
      up((d) => {
        const last = d.crm.log[0]?.at || 0;
        const n = { Contacts: d.contacts.filter((c) => c.crm !== 'Synced').length, Leads: d.leads.length, 'Calls and recordings': d.calls.filter((c) => c.at > last).length, 'AI summaries': d.calls.filter((c) => c.at > last && c.res?.summary).length, Appointments: d.appts.filter((a) => a.at > Date.now()).length, Callbacks: d.callbacks.filter((c) => c.status === 'Scheduled').length, 'WhatsApp chats': d.wa.chats.length };
        conn.forEach((c) => SYNCOBJ.filter((o) => d.crm.obj[o]).forEach((o) => d.crm.log.unshift({ at: Date.now(), crm: c.name, obj: o, n: n[o], s: 'Success' })));
        d.contacts.forEach((c) => { if (c.phone && !/x/.test(c.phone)) c.crm = 'Synced'; });
        d.crm.log.length = Math.min(d.crm.log.length, 60); audit(d, 'Ran CRM sync');
      });
      setBusy(false); toast('Sync finished (simulated)');
    }, 1200);
  };
  return (
    <>
      <div className="grid gap-3.5 mb-4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,220px),1fr))' }}>
        {CRMS.map((c) => (
          <div key={c.id} className={`card grid gap-2 content-start ${k.conn[c.id] ? '!border-emerald-500' : ''}`}>
            <div className="row"><span className="w-11 h-11 rounded-xl grid place-items-center font-extrabold text-white" style={{ background: c.c }}>{c.ab}</span><div className="grow"><b>{c.name}</b><br /><span className="small">{k.conn[c.id] ? 'Connected' : 'Not connected'}</span></div></div>
            <span className="small">{k.conn[c.id] ? 'Last sync ' + (k.log.find((x) => x.crm === c.name) ? dt(k.log.find((x) => x.crm === c.name).at) : 'never') : 'Contacts, leads, calls and appointments'}</span>
            <button className={`btn ${k.conn[c.id] ? '' : 'btn-primary'}`} onClick={() => setK((x) => { x.conn[c.id] = !x.conn[c.id]; if (x.conn[c.id]) x.log.unshift({ at: Date.now(), crm: c.name, obj: 'Connection', n: 0, s: 'Success' }); })}>{k.conn[c.id] ? 'Disconnect' : 'Connect'}</button>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] mb-4">
        <Card title="Field mapping" right={<select className="input !w-auto" value={pick} onChange={(e) => setK((x) => { x.pick = e.target.value; })} aria-label="CRM to map">{conn.length ? conn.map((c) => <option key={c.id} value={c.id}>{c.name}</option>) : <option>Connect a CRM first</option>}</select>}>
          <DataTable rows={FMAP.map(([a]) => ({ id: a }))} cols={[
            { label: 'AutoRocket field', render: (r) => <b>{r.id}</b> },
            { label: 'CRM field', render: (r) => <select value={k.map[r.id] || "Don't sync"} aria-label={'CRM field for ' + r.id} onChange={(e) => setK((x) => { x.map[r.id] = e.target.value; })}>{[...CRMFIELDS, "Don't sync"].map((f) => <option key={f}>{f}</option>)}</select> },
          ]} />
        </Card>
        <div className="card grid gap-3 content-start">
          <h2 className="text-[19px]">Sync settings</h2>
          <label className="label">Direction<select className="input" value={k.dir} onChange={(e) => setK((x) => { x.dir = e.target.value; })}>{['Two-way', 'AutoRocket → CRM', 'CRM → AutoRocket'].map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="label">How often<select className="input" value={k.freq} onChange={(e) => setK((x) => { x.freq = e.target.value; })}>{['Real-time (webhooks)', 'Every 15 minutes', 'Every hour'].map((o) => <option key={o}>{o}</option>)}</select></label>
          <fieldset className="border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap gap-x-4"><legend className="font-bold text-sm px-1.5">What to sync</legend>
            {SYNCOBJ.map((o) => <label key={o} className="flex items-center gap-2 font-medium min-h-[32px]"><input type="checkbox" className="check" checked={!!k.obj[o]} onChange={(e) => setK((x) => { x.obj[o] = e.target.checked; })} />{o}</label>)}
          </fieldset>
          <button className="btn btn-primary" disabled={busy} onClick={syncNow}>{busy ? 'Syncing…' : 'Sync now'}</button>
        </div>
      </div>
      <Card title="Sync log">
        <DataTable rows={k.log.slice(0, 14).map((l, i) => ({ ...l, id: i }))} cols={[
          { label: 'When', render: (l) => dt(l.at) }, { label: 'CRM', render: (l) => l.crm }, { label: 'What', render: (l) => l.obj }, { label: 'Records', render: (l) => l.n },
          { label: 'Status', render: (l) => <Chip tone={l.s === 'Success' ? 'ok' : 'warn'}>{l.s}</Chip> },
        ]} />
      </Card>
    </>
  );
}
