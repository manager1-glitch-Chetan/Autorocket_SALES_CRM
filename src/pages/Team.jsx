import { useState } from 'react';
import { useStore } from '../store.jsx';
import { DAY, fmtDur, fmtHM, pct } from '../lib/core.js';
import { done, reps } from '../lib/logic.js';
import { Bar, Card, DataTable, HBar, KpiGrid } from '../components/ui.jsx';

export default function Team() {
  const { st } = useStore();
  const [p, setP] = useState('14');
  const cs = st.calls.filter((c) => c.at >= Date.now() - +p * DAY); const hum = cs.filter((c) => c.by === 'human'), ai = cs.filter((c) => c.by === 'ai');
  const rows = reps(st).map((r) => {
    const l = hum.filter((c) => c.repId === r.id); const con = l.filter((c) => c.dur > 0); const talk = con.reduce((a, c) => a + c.dur, 0);
    return { id: r.id, r, calls: l.length, con: con.length, conv: l.filter((c) => c.res?.outcome === 'Converted').length, talk, aht: con.length ? talk / con.length : 0, cbd: st.callbacks.filter((b) => b.who === 'rep:' + r.id && b.status === 'Done').length };
  }).sort((a, b) => b.conv - a.conv || b.calls - a.calls);
  const tConv = rows.reduce((a, x) => a + x.conv, 0), tCon = rows.reduce((a, x) => a + x.con, 0);
  const mx = Math.max(1, ...rows.map((x) => x.calls)); const cm = Math.max(1, ...rows.map((x) => x.conv));
  const m = (l) => { const k = l.filter((c) => c.dur > 0); return { calls: l.length, con: pct(k.length, l.length), goal: pct(k.filter(done).length, k.length), len: k.length ? k.reduce((a, c) => a + c.dur, 0) / k.length : 0 }; };
  const A = m(ai), H = m(hum);
  const pair = (label, a, h, fmt, max) => (
    <div className="mb-3.5"><b className="text-sm">{label}</b>
      <HBar label={<span className="small">AI agents</span>} value={a} max={max} right={fmt(a)} />
      <HBar label={<span className="small">Human reps</span>} value={h} max={max} right={fmt(h)} color="#ffd166" />
    </div>
  );
  return (
    <>
      <div className="row mb-3.5"><span className="grow small">Human reps and AI agents over the selected period.</span><select data-ro-ok className="input !w-auto" value={p} onChange={(e) => setP(e.target.value)} aria-label="Period"><option value="7">Last 7 days</option><option value="14">Last 14 days</option></select></div>
      <KpiGrid cols="sm:grid-cols-4" items={[['Team calls', hum.length], ['Talk time', fmtHM(rows.reduce((a, x) => a + x.talk, 0))], ['Conversions', tConv], ['Conversion rate', pct(tConv, tCon) + '%']]} />
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] mb-4">
        <Card title="Leaderboard">
          <DataTable rows={rows} cols={[
            { label: '#', render: (x) => <b>{rows.indexOf(x) + 1}</b> },
            { label: 'Rep', render: (x) => <><b>{x.r.name}</b><br /><span className="small">{x.r.role}</span></> },
            { label: 'Calls', render: (x) => <div className="flex items-center gap-2 min-w-[100px]"><b>{x.calls}</b><div className="flex-1"><Bar value={x.calls} max={mx} /></div></div> },
            { label: 'Connected', render: (x) => pct(x.con, x.calls) + '%' }, { label: 'Talk time', render: (x) => fmtHM(x.talk) }, { label: 'Avg call', render: (x) => fmtDur(x.aht) },
            { label: 'Converted', render: (x) => <><b>{x.conv}</b> <span className="small">({pct(x.conv, x.con)}%)</span></> }, { label: 'Follow-ups done', render: (x) => x.cbd },
          ]} />
        </Card>
        <Card title="AI agents vs human reps">
          {pair('Calls handled', A.calls, H.calls, (x) => x, Math.max(A.calls, H.calls, 1))}
          {pair('Connect rate', A.con, H.con, (x) => x + '%', 100)}
          {pair('Goal reached on connected calls', A.goal, H.goal, (x) => x + '%', 100)}
          {pair('Average call length', A.len, H.len, fmtDur, Math.max(A.len, H.len, 1))}
        </Card>
      </div>
      <Card title="Conversions by rep">{rows.map((x) => <HBar key={x.id} label={x.r.name} value={x.conv} max={cm} />)}</Card>
    </>
  );
}
