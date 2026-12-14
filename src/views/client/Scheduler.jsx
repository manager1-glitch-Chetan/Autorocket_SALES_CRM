import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, IconBtn, St, Toggle, Tabs, Table, Empty, cx } from '../../components/ui.jsx';
import { Legend } from '../../components/charts.jsx';

const { UI } = C;
const EVC = { fu: 'bg-brand-soft text-brand-ink', cp: 'bg-violet-soft text-violet', sc: 'bg-warm-soft text-warm', tk: 'bg-hot-soft text-hot' };
const EVD = { fu: 'var(--brand)', tk: 'var(--hot)', sc: 'var(--warm)', cp: 'var(--violet)' };

function Calendar() {
  const m0 = new Date(UI.calMonth); m0.setDate(1); const first = C.sod(m0.getTime()); const start = first - new Date(first).getDay() * C.D; const cells = []; for (let i = 0; i < 42; i++) cells.push(start + i * C.D);
  const selEv = C.dayEvents(new Date(UI.calSel + 'T00:00').getTime());
  const navM = (d) => { const x = new Date(UI.calMonth); x.setDate(1); x.setMonth(x.getMonth() + d); C.setUI({ calMonth: x.getTime() }); };
  return (
    <div className="grid xl:grid-cols-[1fr_340px] gap-4 items-start">
      <div>
        <div className="flex items-center gap-2.5 mb-3 flex-wrap">
          <IconBtn sm icon="back" label="Previous month" onClick={() => navM(-1)} /><h3 className="text-lg min-w-[150px] text-center">{C.MON[m0.getMonth()]} {m0.getFullYear()}</h3><IconBtn sm icon="fwd" label="Next month" onClick={() => navM(1)} />
          <Btn sm onClick={() => C.setUI({ calMonth: Date.now(), calSel: C.dayKey(Date.now()) })}>Today</Btn>
          <Legend items={[['Follow-up', 'var(--brand)'], ['Task', 'var(--hot)'], ['Schedule', 'var(--warm)'], ['Campaign', 'var(--violet)']]} />
        </div>
        <div className="grid grid-cols-7 border border-line rounded-xl2 overflow-hidden bg-surface shadow-card">
          {C.DOW.map((d) => <div key={d} className="text-xs font-bold text-muted p-2 bg-surface2 border-b border-line text-center">{d}</div>)}
          {cells.map((d, i) => { const ev = C.dayEvents(d); const k = C.dayKey(d); const today = C.sod(d) === C.sod(Date.now());
            return (
              <button key={k} type="button" aria-label={`${C.dShort(d)}, ${ev.length} items`} onClick={() => C.setUI({ calSel: k })}
                className={cx('min-h-[62px] md:min-h-[92px] px-1.5 md:px-[7px] py-1.5 border-0 border-b border-line flex flex-col gap-[3px] min-w-0 text-left bg-transparent hover:bg-surface2', (i + 1) % 7 && 'border-r', new Date(d).getMonth() !== m0.getMonth() && 'opacity-40', k === UI.calSel && '!bg-brand-soft shadow-[inset_0_0_0_2px_var(--brand)]')}>
                <span className={cx('font-display font-semibold text-sm self-start', today && 'bg-brand text-white rounded-md px-1.5')}>{new Date(d).getDate()}</span>
                {ev.slice(0, 3).map((e, j) => <span key={j} className={cx('hidden md:block text-[11px] font-semibold px-1.5 py-px rounded-[5px] truncate', EVC[e.k])}>{C.hm(e.t)} {e.label}</span>)}
                {ev.length > 3 && <span className="hidden md:block text-xs text-muted">+{ev.length - 3} more</span>}
                {ev.length > 0 && <span className="md:hidden text-xs text-brand-ink font-bold">{ev.length}</span>}
              </button>); })}
        </div>
      </div>
      <div className="card">
        <div className="card-head"><h3>{C.relDay(new Date(UI.calSel + 'T00:00').getTime())}</h3><Btn sm icon="plus" className="ml-auto" onClick={() => C.openModal('schedule', { date: UI.calSel })}>Schedule</Btn></div>
        {selEv.map((e, i) => (
          <div key={i} className="flex items-center gap-2.5 py-[9px] border-b border-line last:border-b-0">
            <b className="text-[13px] w-[42px]">{C.hm(e.t)}</b><span className="w-[9px] h-[9px] rounded-full flex-none" style={{ background: EVD[e.k] }} />
            <div className="flex-1 min-w-0"><b className="text-[13px]">{e.label}</b><div className="text-xs text-muted truncate">{e.sub}</div></div>
            {e.f && <St s={e.f.status}>{e.f.status === 'todo' ? 'form' : e.f.status}</St>}
          </div>
        ))}
        {!selEv.length && <Empty>Nothing scheduled. Pick “Schedule” to add a message for this day.</Empty>}
      </div>
    </div>
  );
}

const ICS = { once: ['📅', 'var(--brand-soft)'], daily: ['🔁', 'var(--ok-soft)'], weekly: ['🗓️', 'var(--violet-soft)'], monthly: ['📆', 'var(--warm-soft)'], event: ['⚡', 'var(--hot-soft)'] };
function Schedules() {
  const S = C.S;
  return (<>
    <p className="text-muted text-[13px] mb-3">One-time, repeating and event-based messages. Every approved template from Campaigns appears in the template list.</p>
    {S.schedules.map((s) => { const tp = C.tplByName(s.tpl); const nr = C.nextRun(s); const ic = ICS[s.repeat]; return (
      <div key={s.id} className="flex gap-3.5 items-center px-4 py-3.5 border border-line rounded-xl2 bg-surface mb-2.5 flex-wrap shadow-card">
        <span className="w-[42px] h-[42px] rounded-xl grid place-items-center flex-none text-[19px]" style={{ background: ic[1] }}>{ic[0]}</span>
        <div className="flex-1 min-w-[220px]">
          <div className="flex gap-2 items-center"><b>{s.name}</b><St s={s.active ? 'active' : 'paused'}>{s.active ? 'Active' : 'Paused'}</St></div>
          <div className="text-[13px] text-muted">{C.repeatLabel(s)} · {C.audLabel(s.aud)}{s.aud.type !== 'event' ? ' (' + C.audienceList(s.aud).length + ')' : ''}</div>
          <div className="text-xs text-muted">Template <b>{s.tpl}</b>{tp && tp.status !== 'approved' && <> <St s={tp.status}>{tp.status === 'review' ? 'in review' : tp.status}</St></>} · sent {s.sentCount} times{s.lastRun ? ' · last ' + C.relDay(s.lastRun) : ''}</div>
        </div>
        <div className="md:text-right min-w-[120px]"><div className="text-xs text-muted">Next run</div><b className="text-[13px]">{nr ? C.whenLabel(nr) : s.repeat === 'event' ? 'On event' : '—'}</b></div>
        <Toggle checked={s.active} label="Active" onChange={(v) => { s.active = v; C.save(); C.render(); }} />
        <div className="flex gap-1.5">
          <Btn sm icon="play" disabled={s.repeat === 'event'} onClick={() => C.runSchedule(s)}>Run now</Btn>
          <Btn sm onClick={() => C.openModal('schedule', { id: s.id })}>Edit</Btn>
          <Btn sm ghost danger icon="trash" aria-label="Delete" onClick={() => C.openModal('confirm', { title: 'Delete scheduled message?', text: `“${s.name}” will stop sending. Messages already in the queue stay.`, ok: 'Delete', run: () => { C.S.schedules = C.S.schedules.filter((x) => x.id !== s.id); C.save(); C.render(); C.toast('Schedule deleted'); } })} />
        </div>
      </div>); })}
  </>);
}
function Sequences() {
  const S = C.S;
  return (<>
    <p className="text-muted text-[13px] mb-3">Customers on <b>Auto</b> follow-up get these messages. Steps can use a template or your own text.</p>
    {S.sequences.map((s) => { const enrolled = S.contacts.filter((c) => c.seqStarted.includes(s.id)).length; return (
      <div key={s.id} className="border border-line rounded-xl2 bg-surface mb-3.5 shadow-card">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line flex-wrap">
          <Toggle checked={s.active} label="Active" onChange={(v) => { s.active = v; C.save(); C.render(); C.toast(`${C.esc(s.name)} ${s.active ? 'is on' : 'is paused'}`); }} />
          <div className="min-w-0"><h3 className="text-base">{s.name}</h3><span className="text-[13px] text-muted">{s.steps.length} messages · {enrolled} customers enrolled · started {s.runs} times</span></div>
          <span className="flex-1" />
          <Btn sm onClick={() => C.openModal('seq', { id: s.id })}>Edit</Btn>
          <Btn sm ghost danger icon="trash" aria-label="Delete sequence" onClick={() => C.openModal('confirm', { title: 'Delete sequence?', text: `“${s.name}” stops for new customers. Messages already scheduled stay in the queue.`, ok: 'Delete sequence', run: () => { C.S.sequences = C.S.sequences.filter((x) => x.id !== s.id); C.S.contacts.forEach((c) => { if (c.fuSeq === s.id) c.fuSeq = C.S.settings.defaultSeq; }); C.save(); C.render(); C.toast('Sequence deleted'); } })} />
        </div>
        <div className="flex items-stretch p-4 overflow-x-auto">
          <div className="min-w-[200px] max-w-[230px] rounded-xl px-3 py-2.5 bg-brand-soft text-[13px] flex-none"><div className="font-bold text-[12.5px] mb-1">⚡ When</div><b className="text-[13px]">{C.TRIG[s.trigger] || s.trigger}</b></div>
          {s.steps.map((st, i) => (
            <React.Fragment key={i}>
              <div className="flex items-center justify-center min-w-[96px] flex-none text-xs font-bold text-warm relative"><span className="absolute left-1.5 right-1.5 top-1/2 border-t-2 border-dashed border-line" /><span className="bg-surface px-2 py-0.5 rounded-full border border-warm-soft relative text-center">{st.wait === 0 ? 'Instantly' : `${st.wait} ${st.unit}${st.wait > 1 ? 's' : ''}`}{st.time && st.unit === 'day' && <><br />{st.time}</>}</span></div>
              <div className="min-w-[200px] max-w-[230px] border border-line rounded-xl px-3 py-2.5 bg-surface2 text-[13px] flex-none">
                <div className="font-bold text-[12.5px] mb-1 flex items-center gap-1.5 flex-wrap">{st.channel === 'call' ? '📞 AI call' : '💬 Message'} {i + 1}{st.tpl && st.channel !== 'call' && <span className="pill !text-[10px]">{st.tpl}</span>}</div>
                <p className="text-muted clamp-3">{st.channel === 'call' ? st.text || 'AI calls, talks and books the next step' : st.tpl && C.tplByName(st.tpl) ? C.tplByName(st.tpl).body : st.text}</p>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>); })}
  </>);
}
function Queue() {
  const S = C.S; const today = S.followups.filter((f) => f.type === 'whatsapp' && f.due >= C.sod(Date.now()) - C.D && f.due < C.sod(Date.now()) + 2 * C.D).sort((a, b) => a.due - b.due);
  const cnt = (s) => S.followups.filter((f) => f.type === 'whatsapp' && (Array.isArray(s) ? s.includes(f.status) : f.status === s)).length;
  return (<>
    <div className="flex gap-1.5 flex-wrap items-center mb-3">
      {[['Scheduled', 'scheduled', 'var(--brand)'], ['In queue', ['queued', 'sending'], 'var(--violet)'], ['Sent', 'sent', 'var(--ok)'], ['Delivered', ['delivered', 'read'], 'var(--ok)'], ['Failed', 'failed', 'var(--danger)']].map(([l, s, c], i) => (
        <React.Fragment key={l}>{i > 0 && <span className="text-muted max-md:hidden">›</span>}<div className="flex-1 min-w-[110px] border border-line rounded-xl px-3 py-2.5 bg-surface" style={{ borderTop: `3px solid ${c}` }}><div className="text-xs text-muted font-semibold">{l}</div><div className="font-display text-2xl font-semibold">{cnt(s)}</div></div></React.Fragment>
      ))}
    </div>
    <p className="text-[13px] text-muted mb-3">Scheduler checks every 30 seconds → due messages go to the queue → worker sends via WhatsApp API → delivery status comes back by webhook. Failed messages can be retried.</p>
    <Table head={['Time', 'To', 'Message', 'Source', 'Status', '']}>
      {today.map((f) => { const c = C.byId(f.cid); return c ? (
        <tr key={f.id}><td className="text-[13px] whitespace-nowrap">{C.whenLabel(f.due)}</td><td className="whitespace-nowrap">{c.name}</td><td className="text-[13px] max-w-[340px]">{f.text}</td><td className="text-xs text-muted">{f.source}</td><td><St s={f.status} /></td>
          <td>{f.status === 'failed' ? <Btn sm icon="retry" onClick={() => A.fuRetry(f.id)}>Retry</Btn> : f.status === 'scheduled' ? <Btn sm onClick={() => A.fuSendNow(f.id)}>Send now</Btn> : null}</td></tr>) : null; })}
      {!today.length && <tr><td colSpan={6}><Empty>Queue is empty.</Empty></td></tr>}
    </Table>
  </>);
}

export default function Scheduler() {
  const t = UI.schedTab || 'calendar';
  return (<>
    <Tabs value={t} onChange={(k) => C.setUI({ schedTab: k })} tabs={[['calendar', 'Calendar'], ['schedules', 'Scheduled messages'], ['sequences', 'Sequences'], ['queue', 'Send queue']]} />
    {t === 'calendar' ? <Calendar /> : t === 'schedules' ? <Schedules /> : t === 'sequences' ? <Sequences /> : <Queue />}
  </>);
}
