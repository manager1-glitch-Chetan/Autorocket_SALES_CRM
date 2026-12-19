import { useState } from 'react';
import { useStore, useAiCall, audit } from '../store.jsx';
import { hhmm, pct, rid } from '../lib/core.js';
import { agentName, allTags, lscore } from '../lib/logic.js';
import { Bar, Chip } from '../components/ui.jsx';

const CST = { Running: 'ok', Paused: 'warn', Completed: 'br', Scheduled: '', Draft: '', Cancelled: 'bad', Failed: 'bad' };
const ACTIONS = { Running: ['Pause', 'Cancel'], Paused: ['Resume', 'Cancel'], Scheduled: ['Start now', 'Cancel'], Draft: ['Schedule'], Failed: ['Retry'], Completed: [], Cancelled: [] };
const blank = { name: '', desc: '', agentId: '', list: 'All contacts', num: '', date: '', end: '', tz: 'Asia/Kolkata', win: '9 am – 9 pm', ret: 3, gap: 120, conc: 5, pri: 'Normal', recur: false };

export default function Campaigns() {
  const { st, up, eph, toast } = useStore();
  const aiCall = useAiCall();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const act = (c, a) => {
    if (a === 'Retry') { const p = st.providers.find((x) => x.name === st.numbers.find((n) => n.id === c.num)?.provider); if (!p || p.status === 'Not connected') return toast('Reconnect the telephony provider first (Integrations → Telephony & AI providers).'); }
    up((d) => {
      const x = d.campaigns.find((y) => y.id === c.id);
      if (a === 'Pause') x.status = 'Paused'; if (a === 'Resume' || a === 'Start now') x.status = 'Running'; if (a === 'Cancel') x.status = 'Cancelled';
      if (a === 'Schedule') { x.status = 'Scheduled'; if (x.start === 'not set') x.start = 'today'; } if (a === 'Retry') { x.status = 'Running'; x.err = ''; }
      if (x.status === 'Running' && !d.jobs.some((j) => j.campId === x.id && j.status === 'Queued')) d.contacts.filter((ct) => ct.status !== 'DND').slice(0, 6).forEach((ct, i) => d.jobs.unshift({ id: 'J' + rid(''), campId: x.id, contactId: ct.id, status: 'Queued', attempt: 1, next: Date.now() + i * 30000, err: '' }));
      audit(d, `${a} campaign "${x.name}"`);
    });
  };
  const create = (e) => {
    e.preventDefault();
    const draft = e.nativeEvent.submitter?.value === 'draft';
    if (!f.name.trim()) return;
    if (f.date && f.end && f.end < f.date) return toast('End date is before the start date');
    const tag = f.list.startsWith('Tag: ') ? f.list.slice(5) : null;
    const total = f.list === 'Hot leads' ? st.leads.filter((l) => lscore(st, l) >= 70).length : st.contacts.filter((c) => c.status !== 'DND' && c.consent !== false && (!tag || c.tags.includes(tag))).length;
    const fd = (x) => (x ? new Date(x + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');
    up((d) => { d.campaigns.unshift({ id: rid('cp'), name: f.name.trim(), desc: f.desc, agentId: f.agentId || st.agents[0].id, list: f.list, num: f.num || st.numbers[0].id, status: draft ? 'Draft' : 'Scheduled', total, done: 0, connected: 0, success: 0, start: fd(f.date) || 'today', end: fd(f.end), tz: f.tz, win: f.win, ret: +f.ret || 3, gap: +f.gap || 120, conc: +f.conc || 5, pri: f.pri, recur: f.recur }); audit(d, `Created campaign "${f.name}"`); });
    setF(blank); setOpen(false); toast(draft ? 'Saved as draft' : 'Campaign scheduled');
  };
  const run = st.campaigns.filter((c) => c.status === 'Running').length;

  return (
    <>
      <details className="card mb-4" open={open} onToggle={(e) => setOpen(e.target.open)}>
        <summary className="btn btn-primary list-none inline-flex">+ New campaign</summary>
        <form onSubmit={create} className="grid gap-3 mt-3.5">
          <div className="grid-auto">
            <label className="label">Campaign name<input className="input" value={f.name} onChange={set('name')} placeholder="e.g. January EMI reminders" required /></label>
            <label className="label">AI agent<select className="input" value={f.agentId} onChange={set('agentId')}>{st.agents.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.category}</option>)}</select></label>
            <label className="label">Contact list<select className="input" value={f.list} onChange={set('list')}>{['All contacts', 'Hot leads', ...allTags(st).map((t) => 'Tag: ' + t)].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="label">Calling number<select className="input" value={f.num} onChange={set('num')}>{st.numbers.map((n) => <option key={n.id} value={n.id}>{n.e164} · {n.provider}</option>)}</select></label>
          </div>
          <label className="label">Description<input className="input" value={f.desc} onChange={set('desc')} placeholder="What this campaign is for" /></label>
          <div className="grid-auto">
            <label className="label">Start date<input className="input" type="date" value={f.date} onChange={set('date')} /></label>
            <label className="label">End date<input className="input" type="date" value={f.end} onChange={set('end')} /></label>
            <label className="label">Time zone<select className="input" value={f.tz} onChange={set('tz')}>{['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York'].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="label">Calling hours<select className="input" value={f.win} onChange={set('win')}>{['9 am – 9 pm', '10 am – 7 pm', '11 am – 8 pm'].map((o) => <option key={o}>{o}</option>)}</select></label>
          </div>
          <div className="grid-auto">
            <label className="label">Max attempts<input className="input" type="number" min={1} max={6} value={f.ret} onChange={set('ret')} /></label>
            <label className="label">Retry after (minutes)<input className="input" type="number" min={15} max={1440} step={15} value={f.gap} onChange={set('gap')} /></label>
            <label className="label">Max calls at once<input className="input" type="number" min={1} max={50} value={f.conc} onChange={set('conc')} /></label>
            <label className="label">Priority<select className="input" value={f.pri} onChange={set('pri')}>{['Normal', 'High', 'Low'].map((o) => <option key={o}>{o}</option>)}</select></label>
          </div>
          <label className="flex gap-2 items-center font-medium"><input type="checkbox" className="check" checked={f.recur} onChange={set('recur')} />Repeat every week</label>
          <div className="row"><button className="btn btn-primary" value="sched">Schedule campaign</button><button className="btn" value="draft">Save as draft</button><span className="small">Consent and DND are checked for every number before it is dialled.</span></div>
        </form>
      </details>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="cards">
          {st.campaigns.map((c) => (
            <div key={c.id} className="card grid gap-2.5 content-start">
              <div className="row"><Chip tone={CST[c.status]}>{c.status}</Chip>{c.pri && c.pri !== 'Normal' && <Chip>{c.pri} priority</Chip>}<span className="small grow text-right">{c.win} · {c.ret} tries · {c.conc || 5} at once</span></div>
              <h3 className="text-base">{c.name}</h3>
              {c.desc && <span className="small">{c.desc}</span>}
              <span className="small">AI {agentName(st, c.agentId)} · {c.list} · from {st.numbers.find((n) => n.id === c.num)?.e164 || '–'} · {['Scheduled', 'Draft'].includes(c.status) ? 'starts' : 'started'} {c.start}{c.end ? ' · ends ' + c.end : ''}</span>
              {c.err && <p className="note !text-red-700">{c.err}</p>}
              <Bar value={c.done} max={c.total} h="h-2.5" />
              <span className="small">{c.done.toLocaleString('en-IN')} of {c.total.toLocaleString('en-IN')} dialled ({pct(c.done, c.total)}%)</span>
              <div className="grid grid-cols-3 gap-2 text-[12.5px] text-mut">
                <div><b className="block text-[19px] text-ink">{pct(c.connected, c.done)}%</b>connected</div>
                <div><b className="block text-[19px] text-ink">{pct(c.success, c.connected)}%</b>goal reached</div>
                <div><b className="block text-[19px] text-ink">{c.success.toLocaleString('en-IN')}</b>successes</div>
              </div>
              <div className="row">
                {ACTIONS[c.status].map((a) => <button key={a} className={`btn ${/Start|Resume|Schedule|Retry/.test(a) ? 'btn-primary' : a === 'Cancel' ? 'btn-danger' : ''}`} onClick={() => act(c, a)}>{a}</button>)}
                <button className="btn" onClick={() => aiCall(c.agentId === 't-lead' && st.leads[0] ? 'lead:' + st.leads[0].id : 'in', c.agentId)}>Test the agent</button>
              </div>
            </div>
          ))}
        </div>
        <div className="card self-start">
          <div className="row"><h2 className="text-[19px] grow">Live dialer</h2><Chip tone="br">{run} running</Chip></div>
          <p className="small mt-1.5 mb-2.5">Running campaigns place calls automatically. This feed is simulated while the page is open.</p>
          {eph.feed.length ? eph.feed.map((x) => (
            <div key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 py-2 border-b border-line text-sm">
              <b>{x.name}</b><Chip tone={x.state === 'Ringing…' ? 'br' : x.state.startsWith('Connected') ? 'ok' : ''}>{x.state}</Chip><span className="small">{x.camp} · {hhmm(x.at)}</span>
            </div>
          )) : <p className="small">Start a campaign to see calls go out.</p>}
        </div>
      </div>
    </>
  );
}
