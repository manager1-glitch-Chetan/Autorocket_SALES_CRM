import { useState } from 'react';
import { useStore, useAiCall } from '../store.jsx';
import { DAY, SLOTS, dayKey, dayLabel, dt, hhmm, pad2, parseDT } from '../lib/core.js';
import { cname } from '../lib/logic.js';
import { Chip, Empty, KpiGrid } from '../components/ui.jsx';

const TONE = { Confirmed: 'ok', Rescheduled: 'warn', Cancelled: 'bad', 'No-show': 'bad', Completed: '' };

export default function Appointments() {
  const { st, up } = useStore();
  const aiCall = useAiCall();
  const [rs, setRs] = useState(null); // { id, date, slot }
  const now = Date.now();
  const byDay = {};
  st.appts.filter((a) => a.at > now - 2 * DAY).sort((a, b) => a.at - b.at).forEach((a) => { (byDay[dayKey(a.at)] ||= []).push(a); });
  const upd = (id, fn) => up((d) => fn(d.appts.find((a) => a.id === id)));
  const taken = (a) => st.appts.filter((x) => x.id !== a.id && dayKey(x.at) === rs?.date && x.status !== 'Cancelled').map((x) => { const d = new Date(x.at); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); });

  return (
    <>
      <KpiGrid cols="sm:grid-cols-4" items={[['Upcoming', st.appts.filter((a) => a.at > now && a.status !== 'Cancelled').length], ['Rescheduled by AI', st.appts.filter((a) => a.hist.some((h) => /by AI/.test(h) && /Resched/.test(h))).length], ['Cancelled', st.appts.filter((a) => a.status === 'Cancelled').length], ['No-shows', st.appts.filter((a) => a.status === 'No-show').length]]} />
      <div className="grid gap-4">
        {Object.values(byDay).length ? Object.values(byDay).map((l) => (
          <div key={dayKey(l[0].at)}>
            <h3 className="mb-2">{dayLabel(l[0].at)}</h3>
            {l.map((a) => {
              const past = a.at < now;
              return (
                <div key={a.id} className="bg-white border border-line rounded-xl px-3.5 py-3 mb-2 grid grid-cols-[60px_minmax(0,1fr)] sm:grid-cols-[70px_minmax(0,1fr)_auto] gap-x-3.5 gap-y-1 items-center">
                  <span className="font-extrabold">{hhmm(a.at)}</span>
                  <div><b>{cname(st, a.contactId)}</b><span className="small"> · {a.doctor}</span><br /><Chip tone={TONE[a.status]}>{a.status}</Chip></div>
                  <div className="flex flex-wrap gap-1.5 col-span-2 sm:col-span-1">
                    {!past && a.status !== 'Cancelled' && <>
                      <button className="btn btn-sm" onClick={() => setRs({ id: a.id, date: dayKey(a.at), slot: '' })}>Reschedule</button>
                      <button className="btn btn-sm btn-primary" onClick={() => aiCall('ap:' + a.id, 't-clinic')}>AI reminder call</button>
                      <button className="btn btn-sm btn-danger" onClick={() => upd(a.id, (x) => { x.status = 'Cancelled'; x.hist.push('Cancelled by front desk'); })}>Cancel</button>
                    </>}
                    {past && a.status === 'Confirmed' && <button className="btn btn-sm" onClick={() => upd(a.id, (x) => { x.status = 'No-show'; x.hist.push('Marked no-show'); })}>Mark no-show</button>}
                  </div>
                  <span className="col-start-2 col-span-2 text-[12.5px] text-mut">{a.hist.at(-1)}</span>
                  {rs?.id === a.id && (
                    <div className="col-span-full flex flex-wrap gap-2 items-center pt-2 mt-1.5 border-t border-dashed border-line">
                      <input type="date" className="input !w-auto !min-h-[36px]" value={rs.date} onChange={(e) => setRs({ ...rs, date: e.target.value, slot: '' })} aria-label="New date" />
                      {SLOTS.map((s) => <button key={s} className={`btn btn-sm ${rs.slot === s ? 'btn-primary' : ''}`} disabled={taken(a).includes(s)} title={taken(a).includes(s) ? 'Taken' : ''} onClick={() => setRs({ ...rs, slot: s })}>{s}</button>)}
                      <button className="btn btn-sm btn-primary" disabled={!rs.slot} onClick={() => { upd(a.id, (x) => { const from = dt(x.at); x.at = parseDT(rs.date, rs.slot); x.status = 'Rescheduled'; x.hist.push('Rescheduled by front desk from ' + from + ' to ' + dt(x.at)); }); setRs(null); }}>Save</button>
                      <button className="btn btn-sm" onClick={() => setRs(null)}>Close</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )) : <Empty>No appointments.</Empty>}
      </div>
    </>
  );
}
