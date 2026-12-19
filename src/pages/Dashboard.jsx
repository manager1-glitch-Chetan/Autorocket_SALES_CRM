import { useStore } from '../store.jsx';
import { DAY, dt, hhmm, dayLabel, fmtDur, pct } from '../lib/core.js';
import { cname, byLabel, done, outcome, lscore, reps, whoName, inr } from '../lib/logic.js';
import { Card, Chip, DataTable, HBar, KpiGrid } from '../components/ui.jsx';

export default function Dashboard() {
  const { st, eph, setE, go } = useStore();
  const now = Date.now();
  const cs = st.calls.filter((c) => c.at >= now - 14 * DAY);
  const con = cs.filter((c) => c.dur > 0);
  const endToday = new Date().setHours(23, 59, 59, 999);
  const kpis = [
    ['Calls, last 14 days', cs.length],
    ['Handled by AI', pct(cs.filter((c) => c.by === 'ai').length, cs.length) + '%'],
    ['Connect rate', pct(con.length, cs.length) + '%'],
    ['Hot leads', st.leads.filter((l) => lscore(st, l) >= 70 && !['Won', 'Lost'].includes(l.stage)).length],
    ['Appointments, next 7 days', st.appts.filter((a) => a.at > now && a.at < now + 7 * DAY && a.status !== 'Cancelled').length],
    ['Follow-ups due today', st.callbacks.filter((c) => c.status === 'Scheduled' && c.at < endToday).length],
  ];
  const days = Array.from({ length: 14 }, (_, i) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - 13 + i); return +x; });
  const per = days.map((x) => { const l = cs.filter((c) => c.at >= x && c.at < x + DAY); return { d: x, ai: l.filter((c) => c.by === 'ai').length, h: l.filter((c) => c.by === 'human').length }; });
  const mx = Math.max(1, ...per.map((p) => p.ai + p.h));
  const oc = {}; cs.forEach((c) => { oc[outcome(c)] = (oc[outcome(c)] || 0) + 1; });
  const top = Object.entries(oc).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const mStart = new Date(); mStart.setDate(1); mStart.setHours(0, 0, 0, 0);
  const mc = st.calls.filter((c) => c.at >= +mStart);
  const aiM = Math.round(mc.filter((c) => c.by === 'ai').reduce((a, c) => a + c.dur, 0) / 60), hM = Math.round(mc.filter((c) => c.by === 'human').reduce((a, c) => a + c.dur, 0) / 60);
  const plan = st.plans.find((p) => p.name === st.billing.plan) || st.plans[1];
  const liveN = (eph.testCall ? 1 : 0) + (eph.liveSim.length || st.campaigns.filter((c) => c.status === 'Running').length * 2 + reps(st).filter((r) => r.status === 'Busy').length + 1);

  return (
    <>
      <KpiGrid items={kpis} />
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Usage this month" right={<a className="small" href="#usage">Usage & costs</a>}>
          <HBar label="AI minutes" value={aiM} max={plan.mins} />
          <HBar label="Human minutes" value={hM} max={plan.mins} color="#ffd166" />
          <p className="small m-0">{plan.name} plan includes {plan.mins.toLocaleString('en-IN')} minutes · credits {inr(st.billing.credits)}{st.billing.credits < st.billing.th && <b className="text-red-600"> · low balance</b>}</p>
        </Card>
        <Card title="Live now" right={<a className="small" href="#live">Live calls</a>}>
          <div className="grid grid-cols-3 gap-3">
            {[[liveN, 'calls in progress'], [reps(st).filter((r) => r.status === 'Available').length, 'executives available'], [st.jobs.filter((j) => ['Queued', 'Retry wait'].includes(j.status)).length, 'calls waiting in queue']].map(([n, l]) => (
              <div key={l}><b className="text-[28px] font-extrabold">{n}</b><br /><span className="small">{l}</span></div>
            ))}
          </div>
        </Card>
      </div>
      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4 mb-4">
        <Card title="Calls per day · AI and team">
          <div className="flex items-end gap-1 h-[210px] pt-5 border-b border-line">
            {per.map((p) => (
              <div key={p.d} className="flex-1 flex flex-col justify-end h-full relative" title={`${p.ai} AI, ${p.h} human`}>
                <span className="absolute -top-4 w-full text-center text-[11px] text-mut">{p.ai + p.h || ''}</span>
                <i className="block bg-flame rounded-t" style={{ height: `${(p.h / mx) * 90}%` }} />
                <i className="block bg-brand" style={{ height: `${(p.ai / mx) * 90}%` }} />
              </div>
            ))}
          </div>
          <div className="flex gap-1 text-[11px] text-mut mt-1">{per.map((p, i) => <span key={p.d} className="flex-1 text-center">{i % 2 ? '' : new Date(p.d).getDate()}</span>)}</div>
          <div className="flex gap-4 small mt-2.5"><span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-brand mr-1.5" />AI agents</span><span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-flame mr-1.5" />Human reps</span></div>
        </Card>
        <Card title="Top call outcomes">{top.map(([o, n]) => <HBar key={o} label={o} value={n} max={top[0][1]} />)}</Card>
      </div>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Follow-ups due" right={<a className="small" href="#callbacks">All follow-ups</a>}>
          {st.callbacks.filter((c) => c.status === 'Scheduled').sort((a, b) => a.at - b.at).slice(0, 5).map((c) => (
            <div key={c.id} className="flex gap-3 items-center py-2.5 border-b border-line last:border-0">
              <span className={`font-extrabold text-sm min-w-[62px] ${c.at < now ? 'text-red-600' : ''}`}>{c.at < now ? 'Overdue' : hhmm(c.at)}</span>
              <div className="grow"><b className="block text-[14.5px]">{cname(st, c.contactId)}</b><span className="small">{c.why} · {whoName(st, c.who)}</span></div>
              <span className="small">{dayLabel(c.at)}</span>
            </div>
          ))}
        </Card>
        <Card title="Upcoming appointments" right={<a className="small" href="#appointments">All appointments</a>}>
          {st.appts.filter((a) => a.at > now && a.status !== 'Cancelled').sort((a, b) => a.at - b.at).slice(0, 5).map((a) => (
            <div key={a.id} className="flex gap-3 items-center py-2.5 border-b border-line last:border-0">
              <span className="font-extrabold text-sm min-w-[62px]">{hhmm(a.at)}</span>
              <div className="grow"><b className="block text-[14.5px]">{cname(st, a.contactId)}</b><span className="small">{a.doctor} · {dayLabel(a.at)}</span></div>
              <Chip tone={a.status === 'Rescheduled' ? 'warn' : 'ok'}>{a.status}</Chip>
            </div>
          ))}
        </Card>
      </div>
      <Card title="Recent calls" right={<a className="small" href="#calls">Call log</a>}>
        <DataTable rows={st.calls.slice(0, 8)} onRow={(c) => { setE({ selCall: c.id }); go('calls'); }} cols={[
          { label: 'Contact', render: (c) => <b>{cname(st, c.contactId)}</b> },
          { label: 'Handled by', render: (c) => <>{byLabel(st, c)} <Chip tone={c.by === 'ai' ? 'br' : ''}>{c.by === 'ai' ? 'AI' : 'Human'}</Chip></> },
          { label: 'Result', render: (c) => <Chip tone={done(c) ? 'ok' : 'bad'}>{outcome(c)}</Chip> },
          { label: 'Length', render: (c) => (c.dur ? fmtDur(c.dur) : '–') },
          { label: 'When', render: (c) => dt(c.at), className: 'whitespace-nowrap' },
        ]} />
      </Card>
    </>
  );
}
