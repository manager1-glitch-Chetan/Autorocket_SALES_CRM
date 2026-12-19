import { useStore, audit } from '../store.jsx';
import { csvOf, saveFile } from '../lib/files.js';
import { inr } from '../lib/logic.js';
import { Bar, Card, Chip, DataTable } from '../components/ui.jsx';

export default function Billing() {
  const { st, up, toast } = useStore();
  const b = st.billing;
  const mStart = new Date(); mStart.setDate(1); mStart.setHours(0, 0, 0, 0);
  const used = Math.round(st.calls.filter((c) => c.at >= +mStart).reduce((a, c) => a + c.dur, 0) / 60);
  const setB = (k, v) => up((d) => { d.billing[k] = v; });
  return (
    <>
      <p className="note mb-3.5">Test mode: plans and prices are sample values set by the Super Admin, and no payment is taken.</p>
      <div className="cards mb-4">
        {st.plans.map((p) => (
          <div key={p.name} className={`card grid gap-2 content-start ${p.name === b.plan ? '!border-brand ring-4 ring-brand-soft' : ''}`}>
            <div className="row"><h3 className="grow text-base">{p.name}</h3>{p.name === b.plan && <Chip tone="br">Current plan</Chip>}</div>
            <b className="text-[26px] font-extrabold">{inr(p.price)}<span className="small font-normal"> / month</span></b>
            <span className="small">{p.mins.toLocaleString('en-IN')} AI minutes · {p.agents} agents · {p.seats} users</span>
            {p.name === b.plan ? <><Bar value={used} max={p.mins} /><span className="small">{used.toLocaleString('en-IN')} of {p.mins.toLocaleString('en-IN')} minutes used · renews {new Date(b.renew).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></>
              : <button className="btn" onClick={() => { up((d) => { d.billing.plan = p.name; audit(d, 'Switched plan to ' + p.name + ' (test mode)'); }); toast('Plan switched (test mode, no charge)'); }}>Switch to {p.name}</button>}
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Credits">
          <div className="grid gap-3">
            <b className="text-[32px] font-extrabold">{inr(b.credits)}</b>
            {b.credits < b.th && <p className="note !text-red-700 m-0">Low balance: below your alert level.</p>}
            <span className="small">Used for minutes beyond your plan and pay-as-you-go calls.</span>
            <div className="row">{[5000, 10000, 25000].map((a) => <button key={a} className="btn" onClick={() => { up((d) => { d.billing.credits += a; d.billing.inv.unshift({ id: 'INV-2026-' + (121 + d.billing.inv.length), at: Date.now(), amt: a, st: 'Paid (test)', lines: [['Credit top-up', a]] }); audit(d, 'Added credits ' + inr(a) + ' (test mode)'); }); toast('Credits added (test mode, no payment taken)'); }}>+ {inr(a)}</button>)}</div>
            <label className="label">Alert me when credits fall below (₹)<input className="input" type="number" min={0} step={500} value={b.th} onChange={(e) => setB('th', +e.target.value || 0)} /></label>
          </div>
        </Card>
        <Card title="Usage limits">
          <div className="grid gap-3">
            <label className="label">Monthly AI minutes cap<input className="input" type="number" min={0} step={100} value={b.cap} onChange={(e) => setB('cap', +e.target.value || 0)} /></label>
            <label className="label">Daily spend cap (₹)<input className="input" type="number" min={0} step={500} value={b.day} onChange={(e) => setB('day', +e.target.value || 0)} /></label>
            <label className="flex gap-2 items-center font-medium"><input type="checkbox" className="check" checked={b.stop} onChange={(e) => setB('stop', e.target.checked)} />Pause campaigns when a cap is reached</label>
          </div>
        </Card>
      </div>
      <Card title="Invoices">
        <DataTable rows={b.inv} cols={[
          { label: 'Invoice', render: (i) => <b>{i.id}</b> }, { label: 'Date', render: (i) => new Date(i.at).toLocaleDateString('en-IN') },
          { label: 'Amount', render: (i) => inr(i.amt) }, { label: 'Status', render: (i) => <Chip tone="ok">{i.st}</Chip> },
          { label: '', render: (i) => <button data-ro-ok className="btn btn-sm" onClick={() => saveFile(i.id + '.csv', csvOf([['Invoice', i.id], ['Date', new Date(i.at).toLocaleDateString('en-IN')], ['Organisation', st.settings.org.name], [], ['Item', 'Amount (INR)'], ...i.lines, ['Total', i.amt]]), toast)}>Download</button> },
        ]} />
      </Card>
    </>
  );
}
