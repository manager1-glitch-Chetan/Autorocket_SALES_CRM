import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { fmtDur, rid } from '../lib/core.js';
import { cname, reps } from '../lib/logic.js';
import { KpiGrid } from '../components/ui.jsx';

export default function Executives() {
  const { st, up, eph, toast } = useStore();
  const [f, setF] = useState({ name: '', email: '', role: 'Sales rep', langs: '' });
  const today = new Date().setHours(0, 0, 0, 0); const R = reps(st);
  const add = (e) => {
    e.preventDefault();
    if (st.members.some((m) => m.email === f.email)) return toast('Someone with this email already exists');
    up((d) => { d.execs.push({ id: rid('r'), name: f.name.trim(), role: f.role, email: f.email.trim(), status: 'Offline', langs: f.langs.trim(), missed: 0 }); d.members.push({ name: f.name.trim(), email: f.email.trim(), role: 'executive', status: 'Invited' }); audit(d, 'Added executive ' + f.name); });
    setF({ name: '', email: '', role: 'Sales rep', langs: '' }); toast('Executive added and invited');
  };
  const N = ({ v, l }) => <div><b className="block text-[19px] text-ink">{v}</b>{l}</div>;
  return (
    <>
      <KpiGrid cols="sm:grid-cols-4" items={[['Available', R.filter((r) => r.status === 'Available').length], ['Busy', R.filter((r) => r.status === 'Busy').length], ['Offline', R.filter((r) => r.status === 'Offline').length], ['Follow-ups pending', st.callbacks.filter((c) => c.status === 'Scheduled' && c.who.startsWith('rep:')).length]]} />
      <div className="cards mb-4">
        {R.map((r) => {
          const tc = st.calls.filter((c) => c.repId === r.id && c.at >= today); const cn = tc.filter((c) => c.dur > 0); const live = eph.liveSim.find((l) => l.repId === r.id);
          return (
            <div key={r.id} className="card grid gap-2.5 content-start">
              <div className="row"><div className="w-[42px] h-[42px] rounded-full bg-brand-soft text-brand-text font-extrabold grid place-items-center">{r.name.split(' ').map((w) => w[0]).join('')}</div>
                <div className="grow"><b>{r.name}</b><br /><span className="small">{r.role} · {r.langs}</span></div>
                <select className="input !w-auto" value={r.status} aria-label="Status" onChange={(e) => up((d) => { const x = d.execs.find((y) => y.id === r.id); x.status = e.target.value; audit(d, `${x.name} set to ${x.status}`); })}>{['Available', 'Busy', 'Offline'].map((s) => <option key={s}>{s}</option>)}</select></div>
              <span className="small">{r.status === 'Busy' ? `On a call${live ? ' with ' + cname(st, live.contactId) + ' · ' + fmtDur((Date.now() - live.start) / 1000) : ''}` : r.status === 'Available' ? 'Ready for calls' : 'Not taking calls'}</span>
              <div className="grid grid-cols-3 gap-2 text-[12.5px] text-mut"><N v={tc.length} l="calls today" /><N v={cn.length} l="connected" /><N v={r.missed || 0} l="missed" /></div>
              <div className="grid grid-cols-3 gap-2 text-[12.5px] text-mut"><N v={fmtDur(cn.length ? cn.reduce((a, c) => a + c.dur, 0) / cn.length : 0)} l="avg length" /><N v={st.callbacks.filter((c) => c.who === 'rep:' + r.id && c.status === 'Scheduled').length} l="follow-ups" /><N v={st.leads.filter((l) => l.owner === r.id).length} l="leads" /></div>
              <span className="small">{r.email}</span>
            </div>
          );
        })}
      </div>
      <form className="card grid gap-2.5" onSubmit={add}>
        <h2 className="text-[19px]">Add an executive</h2>
        <div className="grid-auto">
          <label className="label">Name<input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label className="label">Email<input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="label">Role<select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{['Sales rep', 'Senior rep', 'Support rep', 'Team lead'].map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="label">Languages<input className="input" placeholder="Hindi, English" value={f.langs} onChange={(e) => setF({ ...f, langs: e.target.value })} /></label>
        </div>
        <div className="row"><button className="btn btn-primary">Add executive</button><span className="small">They also get a login with the Calling Executive role.</span></div>
      </form>
    </>
  );
}
