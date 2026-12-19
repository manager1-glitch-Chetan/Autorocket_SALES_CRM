import { useState } from 'react';
import { useStore, useAiCall, audit } from '../store.jsx';
import { DAY, dayKey, dayLabel, dt, hhmm, localVal, parseLocal, rid, todayKey } from '../lib/core.js';
import { cbCheck, cname, isExec, repName, reps, scopeCb, whoName } from '../lib/logic.js';
import { Card, Chip, Seg } from '../components/ui.jsx';

/** Follow-up manager: list and week calendar, calling-hours and duplicate checks, audit trail. */
export default function FollowUps() {
  const { st, up, eph, setE, go } = useStore();
  const aiCall = useAiCall();
  const defAt = () => { const t = new Date(Date.now() + 2 * 3600e3); t.setMinutes(t.getMinutes() < 30 ? 30 : 60, 0, 0); return localVal(+t); };
  const [f, setF] = useState({ ct: eph.cbPrefill || st.contacts.find((c) => c.status !== 'DND')?.id, at: defAt(), who: isExec(st) ? 'rep:' + st.me : 'rep:' + reps(st)[0].id, rep: '', why: '' });
  const [msg, setMsg] = useState(['', false]);
  const [view, setView] = useState('List'); const [week, setWeek] = useState(0); const [selId, setSelId] = useState(null);
  const [moveAt, setMoveAt] = useState({});
  const by = () => (isExec(st) ? repName(st, st.me) : st.session?.name || 'You');
  const L = scopeCb(st, st.callbacks);
  const now = Date.now(), end = new Date().setHours(23, 59, 59, 999);
  const sch = L.filter((c) => c.status === 'Scheduled').sort((a, b) => a.at - b.at);

  const add = (e) => {
    e.preventDefault();
    const at = parseLocal(f.at); const err = isNaN(at) ? 'Pick a date and time' : cbCheck(st, f.ct, at);
    if (err) return setMsg([err, true]);
    up((d) => { d.callbacks.push({ id: rid('cb'), contactId: f.ct, at, who: f.who, why: f.why.trim() || 'Follow-up', status: 'Scheduled', rep: f.rep, log: [{ at: Date.now(), by: by(), text: 'Created' }] }); audit(d, 'Scheduled follow-up for ' + cname(d, f.ct)); });
    setF({ ...f, why: '' }); setMsg(['Follow-up added.', false]); setE({ cbPrefill: null });
  };
  const act = (c, kind) => {
    if (kind === 'call') { if (c.who.startsWith('ai:')) return aiCall('cb:' + c.id, c.who.slice(3)); up((d) => { d.me = c.who.slice(4); }); setE({ dialContact: c.contactId, dialCb: c.id }); return go('dialer'); }
    if (kind === 'move') { const at = parseLocal(moveAt[c.id] ?? localVal(c.at)); const err = isNaN(at) ? 'Pick a time' : cbCheck(st, c.contactId, at, c.id); if (err) return setMsg([err, true]); }
    up((d) => {
      const x = d.callbacks.find((y) => y.id === c.id); const log = (t) => x.log.push({ at: Date.now(), by: by(), text: t });
      if (kind === 'done') { x.status = 'Done'; log('Marked done'); if (x.rep) { const nx = x.at + (x.rep === 'daily' ? DAY : 7 * DAY); d.callbacks.push({ ...JSON.parse(JSON.stringify(x)), id: rid('cb'), at: nx, status: 'Scheduled', log: [{ at: Date.now(), by: 'System', text: 'Next repeat of ' + x.id }] }); } }
      if (kind === 'cancel') { x.status = 'Cancelled'; log('Cancelled'); }
      if (kind === 'move') { const at = parseLocal(moveAt[c.id] ?? localVal(c.at)); log(`Moved from ${dt(x.at)} to ${dt(at)}`); x.at = at; }
    });
  };
  const item = (c) => {
    const s = c.status === 'Scheduled';
    return (
      <div key={c.id} className="flex flex-wrap gap-3 items-start py-2.5 border-b border-line last:border-0">
        <span className="font-extrabold text-sm min-w-[62px]">{hhmm(c.at)}<br /><span className="small font-normal">{dayLabel(c.at)}</span></span>
        <div className="grow min-w-[180px]">
          <b className="block">{cname(st, c.contactId)}</b><span className="small">{c.why}{c.rep ? ' · repeats ' + c.rep : ''}</span><br />
          <Chip tone={c.who.startsWith('ai:') ? 'br' : ''}>{whoName(st, c.who)}</Chip>{!s && <> <Chip tone={c.status === 'Done' ? 'ok' : 'bad'}>{c.status}</Chip></>}
          <details><summary className="small cursor-pointer">History ({c.log.length})</summary><ul className="text-xs text-mut mt-1 pl-4 list-disc">{c.log.map((l, i) => <li key={i}>{dt(l.at)} · {l.by}: {l.text}</li>)}</ul></details>
        </div>
        {s && <div className="grid gap-1.5">
          <button className="btn btn-sm btn-primary" onClick={() => act(c, 'call')}>Call now</button>
          <button className="btn btn-sm" onClick={() => act(c, 'done')}>Mark done</button>
          <span className="flex gap-1"><input type="datetime-local" className="input !min-h-[34px] !py-1 !text-[13px]" value={moveAt[c.id] ?? localVal(c.at)} onChange={(e) => setMoveAt({ ...moveAt, [c.id]: e.target.value })} aria-label="New time" /><button className="btn btn-sm" onClick={() => act(c, 'move')}>Move</button></span>
          <button className="btn btn-sm btn-danger" onClick={() => act(c, 'cancel')}>Cancel</button>
        </div>}
      </div>
    );
  };
  const base = new Date(); base.setHours(0, 0, 0, 0); base.setDate(base.getDate() - ((base.getDay() + 6) % 7) + week * 7);
  const days = Array.from({ length: 7 }, (_, i) => +base + i * DAY);
  const selC = st.callbacks.find((x) => x.id === selId);

  return (
    <>
      <form className="card mb-4" onSubmit={add}>
        <h2 className="text-[19px] mb-3">Schedule a follow-up</h2>
        <div className="grid-auto">
          <label className="label">Contact<select className="input" value={f.ct} onChange={(e) => setF({ ...f, ct: e.target.value })}>{st.contacts.filter((c) => c.status !== 'DND').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="label">When<input className="input" type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} required /></label>
          <label className="label">Who calls<select className="input" value={f.who} onChange={(e) => setF({ ...f, who: e.target.value })}>{reps(st).map((r) => <option key={r.id} value={'rep:' + r.id}>{r.name} (executive)</option>)}{st.agents.map((a) => <option key={a.id} value={'ai:' + a.id}>AI · {a.name}</option>)}</select></label>
          <label className="label">Repeat<select className="input" value={f.rep} onChange={(e) => setF({ ...f, rep: e.target.value })}><option value="">Once</option><option value="daily">Every day</option><option value="weekly">Every week</option></select></label>
        </div>
        <label className="label mt-3">Reason<input className="input" value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} placeholder="e.g. Wants rate details" /></label>
        <div className="row mt-3"><button className="btn btn-primary">Add follow-up</button><span className={`small ${msg[1] ? '!text-red-600' : ''}`}>{msg[0]}</span></div>
      </form>
      <div className="mb-3"><Seg options={['List', 'Week calendar']} value={view} onChange={setView} /></div>
      {view === 'List' ? (
        <div className="grid lg:grid-cols-2 gap-4">
          {[['Overdue', sch.filter((c) => c.at < now)], ['Later today', sch.filter((c) => c.at >= now && c.at <= end)], ['Upcoming', sch.filter((c) => c.at > end)], ['Done, missed and cancelled', L.filter((c) => c.status !== 'Scheduled').sort((a, b) => b.at - a.at).slice(0, 8)]].map(([t, l]) => (
            <Card key={t} title={t} right={<Chip tone={t === 'Overdue' && l.length ? 'bad' : ''}>{l.length}</Chip>}>{l.length ? l.map((c) => item(c)) : <p className="small">Nothing here.</p>}</Card>
          ))}
        </div>
      ) : (
        <>
          <div className="row mb-2.5"><button className="btn" onClick={() => setWeek(week - 1)}>← Previous week</button><b className="grow text-center">{new Date(days[0]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {new Date(days[6]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</b><button className="btn" onClick={() => setWeek(week + 1)}>Next week →</button></div>
          {selC && <div className="card mb-3">{item(selC)}</div>}
          <div className="grid gap-2 md:grid-cols-7">
            {days.map((d) => {
              const evs = L.filter((c) => c.at >= d && c.at < d + DAY).sort((a, b) => a.at - b.at);
              return (
                <div key={d} className={`bg-white border rounded-xl p-2 grid content-start gap-1.5 md:min-h-[180px] ${dayKey(d) === todayKey() ? 'border-brand' : 'border-line'}`}>
                  <h3 className="text-[13px]">{new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</h3>
                  {evs.length ? evs.map((c) => (
                    <button key={c.id} data-ro-ok onClick={() => setSelId(c.id)} className={`text-left text-[12.5px] rounded-lg px-2 py-1.5 font-medium ${c.who.startsWith('rep') ? 'bg-amber-50' : 'bg-brand-soft'} ${c.status !== 'Scheduled' ? 'opacity-55' : ''}`}>
                      <b className="block text-xs">{hhmm(c.at)} · {cname(st, c.contactId)}</b>{whoName(st, c.who)}{c.status !== 'Scheduled' ? ' · ' + c.status : ''}
                    </button>
                  )) : <span className="small">–</span>}
                </div>
              );
            })}
          </div>
          <p className="small mt-2"><Chip tone="br">AI</Chip> <Chip tone="warn">Executive</Chip></p>
        </>
      )}
    </>
  );
}
