import { useState } from 'react';
import { useStore, useAiCall, audit } from '../store.jsx';
import { STAGES } from '../lib/core.js';
import { C, allTags, cname, isExec, lscore, repName, reps, scopeLeads, temp, tempTone } from '../lib/logic.js';
import { Card, Chip, DataTable } from '../components/ui.jsx';

const QR = [['bud', 'Budget fits', 'Loan need of Rs 20 lakh or more'], ['needB', 'Clear need', 'Knows what property or loan they want'], ['time', 'Buying soon', 'Plans to buy within 6 months'], ['dm', 'Decision maker', 'Can decide, or the co-applicant is on the call']];

export default function Leads() {
  const { st, up, toast, setE, go } = useStore();
  const aiCall = useAiCall();
  const [stage, setStage] = useState(''); const [q, setQ] = useState(''); const [rate, setRate] = useState(''); const [owner, setOwner] = useState(''); const [list, setList] = useState('');
  const [sel, setSel] = useState(new Set()); const [to, setTo] = useState(reps(st)[0]?.id); const [tagIn, setTagIn] = useState('');
  const L = scopeLeads(st, st.leads);
  const rows = L.filter((x) => (!stage || x.stage === stage) && (!rate || temp(lscore(st, x)) === rate) && (!owner || x.owner === owner) && (!list || C(st, x.contactId)?.tags.includes(list)) && (!q || [cname(st, x.contactId), x.need, x.source, x.budget].join(' ').toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => lscore(st, b) - lscore(st, a));
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const bulk = (fn, msg) => { up((d) => { sel.forEach((id) => fn(d, d.leads.find((x) => x.id === id))); audit(d, msg); }); toast(msg); setSel(new Set()); };
  const roundRobin = () => { const av = reps(st).filter((r) => r.status !== 'Offline'); if (!av.length) return toast('No executive is available'); let i = 0; bulk((d, l) => { if (l) l.owner = av[i++ % av.length].id; }, `Shared ${sel.size} leads across ${av.length} available executives`); };

  return (
    <>
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-2.5 mb-4">
        {STAGES.map((s) => <button key={s} data-ro-ok aria-pressed={stage === s} onClick={() => setStage(stage === s ? '' : s)} className={`card !p-3 text-left font-medium ${stage === s ? '!border-brand !bg-brand-soft' : ''}`}><span className="small">{s}</span><b className="block text-[22px]">{L.filter((l) => l.stage === s).length}</b></button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="card !p-3">
          <div className="flex flex-wrap gap-2.5 mb-3">
            <input data-ro-ok className="input !w-auto grow min-w-[180px]" type="search" placeholder="Search leads" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" />
            <select data-ro-ok className="input !w-auto" value={rate} onChange={(e) => setRate(e.target.value)} aria-label="Rating"><option value="">All ratings</option>{['Hot', 'Warm', 'Cold', 'Not qualified'].map((x) => <option key={x}>{x}</option>)}</select>
            {!isExec(st) && <select data-ro-ok className="input !w-auto" value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Owner"><option value="">All owners</option>{reps(st).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}
            <select data-ro-ok className="input !w-auto" value={list} onChange={(e) => setList(e.target.value)} aria-label="Lead list"><option value="">All lead lists</option>{allTags(st).map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          {sel.size > 0 && !isExec(st) && (
            <div className="row mb-2.5 bg-brand-soft rounded-xl px-2.5 py-2">
              <b className="grow">{sel.size} selected</b>
              <select className="input !w-auto" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Assign to">{reps(st).map((r) => <option key={r.id} value={r.id}>{r.name} · {r.status}</option>)}</select>
              <button className="btn btn-primary" onClick={() => bulk((d, l) => { if (l) l.owner = to; }, `${sel.size} leads assigned to ${repName(st, to)}`)}>Assign</button>
              <button className="btn" onClick={roundRobin}>Round-robin to available</button>
              <input className="input !w-[150px]" placeholder="Add to list" value={tagIn} onChange={(e) => setTagIn(e.target.value)} aria-label="Add to list" />
              <button className="btn" onClick={() => { const tg = tagIn.trim().toLowerCase().replace(/\s+/g, '-'); if (!tg) return; bulk((d, l) => { const c = d.contacts.find((x) => x.id === l?.contactId); if (c && !c.tags.includes(tg)) c.tags.push(tg); }, `Added ${sel.size} leads to list "${tg}"`); setTagIn(''); }}>Add</button>
            </div>
          )}
          <DataTable rows={rows} empty="No leads match." cols={[
            { label: <input type="checkbox" className="check" aria-label="Select all" checked={rows.length > 0 && rows.every((r) => sel.has(r.id))} onChange={(e) => setSel(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())} />, render: (x) => <input type="checkbox" className="check" checked={sel.has(x.id)} onChange={() => toggle(x.id)} aria-label={'Select ' + cname(st, x.contactId)} /> },
            { label: 'Lead', render: (x) => { const c = C(st, x.contactId); return <><b>{c?.name}</b><br /><span className="small">{c?.phone} · {x.source}</span></>; } },
            { label: 'Score', render: (x) => { const s = lscore(st, x); return <div className="min-w-[150px]"><div className="flex items-center gap-2"><b>{s}</b><div className="bar flex-1"><i style={{ width: s + '%', background: s >= 70 ? '#e5484d' : s >= 40 ? '#f59e0b' : '#94a3b8' }} /></div><Chip tone={tempTone(s)}>{temp(s)}</Chip></div><span className="small">{QR.filter(([k]) => x[k]).map((r) => r[1]).join(', ') || 'No rules met yet'}</span></div>; } },
            { label: 'Stage', render: (x) => <select value={x.stage} aria-label="Stage" onChange={(e) => up((d) => { d.leads.find((y) => y.id === x.id).stage = e.target.value; })}>{STAGES.map((g) => <option key={g}>{g}</option>)}</select> },
            { label: 'Need', render: (x) => x.need }, { label: 'Budget', render: (x) => x.budget }, { label: 'Timeline', render: (x) => x.timeline },
            { label: 'Owner', render: (x) => <select value={x.owner} aria-label="Owner" disabled={isExec(st)} onChange={(e) => up((d) => { d.leads.find((y) => y.id === x.id).owner = e.target.value; audit(d, 'Reassigned lead ' + cname(d, x.contactId)); })}>{reps(st).map((r) => <option key={r.id} value={r.id}>{r.name.split(' ')[0]}</option>)}</select> },
            { label: 'Actions', render: (x) => <div className="flex flex-wrap gap-1.5"><button className="btn btn-sm btn-primary" onClick={() => aiCall('lead:' + x.id, 't-lead')}>AI call</button><button className="btn btn-sm" onClick={() => { setE({ dialContact: x.contactId }); go('dialer'); }}>Dial</button><button className="btn btn-sm" onClick={() => { setE({ cbPrefill: x.contactId }); go('callbacks'); }}>Follow-up</button></div> },
          ]} />
        </div>
        <Card title="How leads are scored" className="self-start">
          <div className="grid gap-2.5">
            {QR.map(([k, t, d]) => (
              <div key={k}><div className="row"><b className="grow">{t}</b><label className="small flex items-center gap-1 font-medium">+<input type="number" min={0} max={100} className="input !w-[70px] !min-h-[34px] !py-1" value={st.qr[k]} aria-label={'Points for ' + t} onChange={(e) => up((x) => { x.qr[k] = Math.max(0, +e.target.value || 0); })} /></label></div><span className="small">{d}</span></div>
            ))}
            <span className="small">Total possible: <b>{Object.values(st.qr).reduce((a, b) => a + b, 0)}</b></span>
          </div>
          <p className="small mb-0">The AI fills these in from each call. Hot is 70+, warm 40–69, cold 20–39, under 20 is not qualified.</p>
        </Card>
      </div>
    </>
  );
}
