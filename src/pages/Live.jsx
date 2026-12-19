import { useEffect, useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { SCRIPTS, HSCRIPT, fmtDur, hhmm, rid } from '../lib/core.js';
import { C, agentName, repName, reps } from '../lib/logic.js';
import { Chip, Empty, KpiGrid } from '../components/ui.jsx';

/** Live call monitoring. Sample calls are simulated; production feeds this from provider events. */
export default function Live() {
  const { st, up, eph, setE, toast } = useStore();
  const [, tick] = useState(0);

  useEffect(() => {
    if (eph.liveSim.length) return;
    const pool = st.contacts.filter((c) => c.status !== 'DND'); let k = 0; const list = [];
    st.campaigns.filter((c) => c.status === 'Running').forEach((c) => {
      for (let i = 0; i < 2; i++) list.push({ id: rid('L'), kind: 'ai', agentId: c.agentId, contactId: pool[(k++ * 5 + 2) % pool.length].id, camp: c.name, num: st.numbers.find((n) => n.id === c.num) || st.numbers[0], start: Date.now() - Math.floor(20 + Math.random() * 200) * 1000, lines: [], open: false, li: 0 });
    });
    reps(st).filter((r) => r.status === 'Busy').forEach((r) => list.push({ id: rid('L'), kind: 'human', repId: r.id, contactId: pool[(k++ * 7 + 4) % pool.length].id, camp: 'Manual dialer', num: st.numbers[3] || st.numbers[0], start: Date.now() - Math.floor(30 + Math.random() * 300) * 1000, lines: [], open: false, li: 0 }));
    const n0 = st.numbers[0];
    list.push({ id: rid('L'), kind: 'ai', agentId: n0.agentId, contactId: pool[(k * 3 + 1) % pool.length].id, camp: 'Inbound', num: n0, start: Date.now() - 45000, lines: [], open: false, li: 0 });
    setE({ liveSim: list });
  }, []); // eslint-disable-line

  useEffect(() => {
    const t = setInterval(() => {
      tick((x) => x + 1);
      setE((e) => ({ liveSim: e.liveSim.map((l) => { if (!l.open) return l; const sc = l.kind === 'ai' ? SCRIPTS[l.agentId] : HSCRIPT; return l.li < sc.length ? { ...l, lines: [...l.lines, { who: sc[l.li][0], text: sc[l.li][1] }], li: l.li + 1 } : l; }) }));
    }, 1800);
    return () => clearInterval(t);
  }, [setE]);

  const sim = eph.liveSim;
  const patch = (id, p) => setE((e) => ({ liveSim: e.liveSim.map((l) => (l.id === id ? { ...l, ...p } : l)) }));
  const cap = (num, k) => st.providers.find((p) => p.name === num?.provider)?.caps?.[k] || 'check';
  const av = reps(st).filter((r) => r.status === 'Available');
  const longest = Math.max(0, ...sim.map((l) => Date.now() - l.start));

  const end = (l) => {
    setE((e) => ({ liveSim: e.liveSim.filter((x) => x.id !== l.id) }));
    up((d) => { if (l.repId) { const r = d.execs.find((x) => x.id === l.repId); if (r) r.status = 'Available'; } audit(d, `Supervisor ended a live call with ${C(d, l.contactId)?.name}`); });
    toast('Call ended by supervisor');
  };
  const transfer = (l, to) => {
    if (!to) return;
    patch(l.id, { xfer: to });
    up((d) => {
      const r = d.execs.find((x) => x.id === to); if (r) r.status = 'Busy';
      d.transfers.unshift({ id: rid('T'), at: Date.now(), callId: null, contactId: l.contactId, from: 'ai:' + l.agentId, to, trigger: 'Supervisor transfer', status: 'Connected', ctx: { summary: 'Transferred by a supervisor from live monitoring.', intent: '', statements: l.lines.filter((x) => x.who === 'caller').map((x) => x.text).slice(-2), actions: [], reason: 'Supervisor decision' } });
      audit(d, 'Supervisor transferred a live call to ' + repName(d, to));
    });
    toast('Transferred to ' + repName(st, to));
  };

  return (
    <>
      <p className="note mb-3.5">Sample calls are simulated here. In production this page is fed by provider call events over Supabase Realtime. Whisper and barge-in work only where the provider supports them.</p>
      <KpiGrid cols="sm:grid-cols-4" items={[['Active AI calls', sim.filter((l) => l.kind === 'ai').length + (eph.testCall ? 1 : 0)], ['Active human calls', sim.filter((l) => l.kind === 'human').length], ['Longest call', fmtDur(longest / 1000)], ['Waiting in queue', st.jobs.filter((j) => j.status === 'Queued').length]]} />
      <div className="grid gap-2.5">
        {eph.testCall && (
          <div className="card !p-3 border-brand row">
            <div className="grow"><span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse2" /><b>Test call with {eph.testCall.agent}</b> <Chip tone="br">AI · live in this browser</Chip><br /><span className="small">{eph.testCall.label} · {fmtDur((Date.now() - eph.testCall.start) / 1000)}</span></div>
            <a href="#agents" className="btn">Open console</a>
          </div>
        )}
        {!sim.length && !eph.testCall && <Empty>No calls in progress.</Empty>}
        {sim.map((l) => {
          const ct = C(st, l.contactId); const by = l.kind === 'ai' ? 'AI · ' + agentName(st, l.agentId) : repName(st, l.repId);
          const why = `${l.num?.provider || 'This provider'} support not confirmed in the capability matrix`;
          return (
            <div key={l.id} className="card !p-3 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-2 items-center">
              <div>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse2" /><b>{ct?.name}</b> <span className="small">{ct?.phone}</span> <Chip tone={l.kind === 'ai' ? 'br' : 'warn'}>{by}</Chip><br />
                <span className="small">{l.camp} · on {l.num?.e164} · started {hhmm(l.start)} · <b>{fmtDur((Date.now() - l.start) / 1000)}</b> · {l.xfer ? 'Transferred to ' + repName(st, l.xfer) : 'In progress'}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 md:justify-end">
                <button className="btn btn-sm" onClick={() => patch(l.id, { open: !l.open })}>{l.open ? 'Stop listening' : 'Listen'}</button>
                {l.kind === 'human' && <button className="btn btn-sm" disabled={cap(l.num, 'whisper') !== 'yes'} title={cap(l.num, 'whisper') !== 'yes' ? why : ''} onClick={() => toast(`Whispering to ${repName(st, l.repId)}: only they can hear you.`)}>Whisper</button>}
                <button className="btn btn-sm" disabled={cap(l.num, 'barge') !== 'yes'} title={cap(l.num, 'barge') !== 'yes' ? why : ''} onClick={() => toast(l.kind === 'ai' ? 'You have taken over from the AI agent.' : 'You joined the call; both sides can hear you.')}>{l.kind === 'ai' ? 'Take over' : 'Barge in'}</button>
                {l.kind === 'ai' && !l.xfer && <select className="input !min-h-[34px] !w-auto !py-1 !text-[13px]" value="" onChange={(e) => transfer(l, e.target.value)} aria-label="Transfer to"><option value="">Transfer to…</option>{av.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}
                <button className="btn btn-sm btn-danger" onClick={() => end(l)}>End</button>
              </div>
              {l.open && (
                <div className="md:col-span-2 bg-soft rounded-xl p-2.5 text-sm grid gap-1 max-h-[200px] overflow-y-auto">
                  {l.lines.length ? l.lines.map((x, i) => <div key={i}><b>{x.who === 'agent' ? by : 'Customer'}:</b> {x.text}</div>) : <span className="small">Connecting to the audio stream…</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
