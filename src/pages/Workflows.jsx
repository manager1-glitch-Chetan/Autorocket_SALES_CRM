import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { rid } from '../lib/core.js';
import { cname } from '../lib/logic.js';
import { Chip } from '../components/ui.jsx';

const STYPES = { trigger: ['Trigger', '#2563eb'], condition: ['Condition', '#d97706'], action: ['Action', '#059669'], call: ['Call action', '#2563eb'], delay: ['Delay', '#7c3aed'], branch: ['Branch', '#0891b2'], api: ['API request', '#475467'], webhook: ['Webhook', '#475467'], crm: ['CRM update', '#dc2626'], notify: ['Notification', '#059669'] };
// A step is addressed by its path: "3" in the main list, or "6.1.0" = step 6 (a branch), path 1, step 0.
const getAt = (w, path) => { const p = path.split('.').map(Number); if (p.length === 1) return { list: w.steps, i: p[0], s: w.steps[p[0]] }; const cs = w.steps[p[0]].cases[p[1]]; return { list: cs.steps, i: p[2], s: cs.steps[p[2]] }; };

export default function Workflows() {
  const { st, up, toast } = useStore();
  const [selId, setSelId] = useState(st.workflows[0]?.id); const [path, setPath] = useState(null); const [hits, setHits] = useState(new Set()); const [log, setLog] = useState([]);
  const [newKey, setNewKey] = useState(''); const [lead, setLead] = useState(st.leads[0]?.id); const [res, setRes] = useState('Interested');
  const w = st.workflows.find((x) => x.id === selId) || st.workflows[0];
  const edit = (fn) => up((d) => fn(d.workflows.find((x) => x.id === w.id)));
  const sel = path !== null && w ? getAt(w, path).s : null;

  const Step = (s, p) => {
    const [tn, col] = STYPES[s.t] || ['Step', '#475467'];
    return (
      <button key={p} type="button" onClick={() => setPath(p)} aria-pressed={path === p}
        className={`w-full max-w-[420px] text-left rounded-xl border px-3 py-2.5 grid gap-0.5 font-medium bg-white ${path === p ? 'border-brand ring-4 ring-brand-soft' : 'border-line'} ${hits.has(p) ? '!border-emerald-500 !bg-emerald-50' : ''}`}>
        <span className="text-[11px] font-bold" style={{ color: col }}>{tn}</span><b className="text-sm">{s.l}</b>
        {Object.keys(s.c || {}).length > 0 && <span className="text-xs text-mut">{Object.entries(s.c).map(([k, v]) => k + ': ' + v).join(' · ')}</span>}
      </button>
    );
  };
  const Arrow = () => <div className="w-0.5 h-[18px] bg-line" />;
  const addStep = (where) => {
    const ns = { id: rid('w'), t: 'action', l: 'New step', c: {} };
    edit((x) => { if (where === 'main') { x.steps.push(ns); setPath(String(x.steps.length - 1)); } else { const [i, ci] = where.split('.').map(Number); x.steps[i].cases[ci].steps.push(ns); setPath(`${i}.${ci}.${x.steps[i].cases[ci].steps.length - 1}`); } });
  };
  const editSel = (fn) => edit((x) => fn(getAt(x, path)));
  const run = () => {
    const ld = st.leads.find((x) => x.id === lead); const c = st.contacts.find((x) => x.id === ld?.contactId);
    const h = new Set(); const lg = []; let stop = false;
    const runStep = (s, p) => {
      if (stop) return; h.add(p);
      if (s.t === 'condition') { const lbl = s.l.toLowerCase(); let ok = true; if (lbl.includes('consent')) ok = c?.consent !== false; if (lbl.includes('dnd')) ok = c?.status !== 'DND' && !st.settings.comp.dnd.includes(c?.phone); if (lbl.includes('appointment')) ok = st.appts.some((a) => a.contactId === c?.id && a.at > Date.now()); lg.push(`${ok ? '✓' : '✗'} ${s.l}`); if (!ok) { stop = true; lg.push('Stopped here: condition not met.'); } return; }
      if (s.t === 'branch') { const k = res.toLowerCase(); let ci = s.cases.findIndex((x) => x.label.toLowerCase() === k); if (ci < 0) ci = s.cases.findIndex((x) => k.includes(x.label.toLowerCase()) || x.label.toLowerCase().includes(k.split(' ')[0])); lg.push(`↳ ${s.l}: "${res}" → ${ci > -1 ? s.cases[ci].label : 'no matching path'}`); if (ci > -1) s.cases[ci].steps.forEach((x, xi) => runStep(x, `${p}.${ci}.${xi}`)); return; }
      lg.push(`✓ ${STYPES[s.t]?.[0] || 'Step'}: ${s.l}${s.t === 'call' ? ` (simulated call to ${c?.name})` : ''}${s.t === 'delay' ? ' (skipped in test)' : ''}`);
    };
    w.steps.forEach((s, i) => runStep(s, String(i)));
    setHits(h); setLog(lg); up((d) => audit(d, `Test-ran workflow "${w.name}"`));
  };
  if (!w) return null;
  const inCase = path?.includes('.');

  return (
    <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)] 2xl:grid-cols-[240px_minmax(0,1fr)_320px] items-start">
      <div className="grid gap-2 content-start">
        {st.workflows.map((x) => (
          <button key={x.id} onClick={() => { setSelId(x.id); setPath(null); setHits(new Set()); setLog([]); }} aria-pressed={x.id === w.id} className={`card !p-3 text-left grid gap-1 ${x.id === w.id ? '!border-brand ring-4 ring-brand-soft' : ''}`}>
            <b className="text-sm">{x.name}</b><span className="small"><Chip tone={x.status === 'Active' ? 'ok' : 'warn'}>{x.status}</Chip> v{x.ver} · {x.runs} runs</span>
          </button>
        ))}
        <button className="btn" onClick={() => { const n = { id: rid('wf'), name: 'New workflow', status: 'Paused', ver: 1, runs: 0, steps: [{ id: rid('w'), t: 'trigger', l: 'Choose a trigger', c: {} }] }; up((d) => { d.workflows.unshift(n); }); setSelId(n.id); setPath('0'); }}>+ New workflow</button>
      </div>
      <div className="card">
        <div className="row mb-3">
          <input className="input basis-full font-bold" value={w.name} onChange={(e) => edit((x) => { x.name = e.target.value; })} aria-label="Workflow name" />
          <Chip tone={w.status === 'Active' ? 'ok' : 'warn'}>{w.status} · v{w.ver}</Chip><span className="grow" />
          <button className="btn" onClick={() => edit((x) => { x.status = x.status === 'Active' ? 'Paused' : 'Active'; })}>{w.status === 'Active' ? 'Pause' : 'Activate'}</button>
          <button className="btn btn-primary" onClick={() => { edit((x) => { x.ver++; }); up((d) => audit(d, `Saved workflow "${w.name}" v${w.ver + 1}`)); toast('Saved as v' + (w.ver + 1)); }}>Save version</button>
        </div>
        <div className="grid justify-items-center">
          {w.steps.map((s, i) => (
            <div key={s.id} className="w-full grid justify-items-center">
              {i > 0 && <Arrow />}
              {Step(s, String(i))}
              {s.t === 'branch' && (
                <div className="grid gap-2.5 w-full mt-1.5" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,170px),1fr))' }}>
                  {s.cases.map((c, ci) => (
                    <div key={ci} className="border border-dashed border-line rounded-xl p-2 grid justify-items-center content-start">
                      <span className="text-xs font-bold text-brand-text mb-1.5">{c.label}</span>
                      {c.steps.map((x, xi) => <div key={x.id} className="w-full grid justify-items-center">{xi > 0 && <Arrow />}{Step(x, `${i}.${ci}.${xi}`)}</div>)}
                      <button className="btn btn-sm mt-1.5" onClick={() => addStep(`${i}.${ci}`)}>+ Step</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          <Arrow /><button className="btn btn-sm" onClick={() => addStep('main')}>+ Add step</button>
        </div>
      </div>
      <div className="card grid gap-3 content-start md:col-span-2 2xl:col-span-1">
        <h2 className="text-[19px]">Step settings</h2>
        {!sel ? <p className="small">Select a step to edit it.</p> : <>
          <label className="label">Type<select className="input" value={sel.t} onChange={(e) => editSel(({ s }) => { s.t = e.target.value; if (s.t === 'branch' && !s.cases) s.cases = [{ label: 'Yes', steps: [] }, { label: 'No', steps: [] }]; })}>{Object.entries(STYPES).filter(([k]) => !(inCase && k === 'branch')).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="label">Label<input className="input" value={sel.l} onChange={(e) => editSel(({ s }) => { s.l = e.target.value; })} /></label>
          {Object.entries(sel.c || {}).map(([k, v]) => <label key={k} className="label">{k}<input className="input" value={v} onChange={(e) => editSel(({ s }) => { s.c[k] = e.target.value; })} /></label>)}
          <div className="flex gap-2"><input className="input" placeholder="New setting name" value={newKey} onChange={(e) => setNewKey(e.target.value)} /><button className="btn shrink-0" onClick={() => { if (!newKey.trim()) return; editSel(({ s }) => { s.c = s.c || {}; s.c[newKey.trim()] = ''; }); setNewKey(''); }}>Add setting</button></div>
          {sel.t === 'branch' && <><b className="text-sm">Paths</b>
            {sel.cases.map((c, i) => <div key={i} className="flex gap-2"><input className="input" value={c.label} aria-label="Path name" onChange={(e) => editSel(({ s }) => { s.cases[i].label = e.target.value; })} /><button className="btn btn-sm shrink-0" onClick={() => { if (sel.cases.length < 2) return toast('A branch needs at least one path'); editSel(({ s }) => { s.cases.splice(i, 1); }); }}>✕</button></div>)}
            <button className="btn" onClick={() => editSel(({ s }) => { s.cases.push({ label: 'New path', steps: [] }); })}>+ Add path</button></>}
          <div className="row">
            <button className="btn" onClick={() => { const { i } = getAt(w, path); if (i < 1) return; editSel(({ list, i: j }) => { [list[j - 1], list[j]] = [list[j], list[j - 1]]; }); setPath(path.replace(/\d+$/, String(i - 1))); }}>↑ Move up</button>
            <button className="btn" onClick={() => { const { i, list } = getAt(w, path); if (i >= list.length - 1) return; editSel(({ list: l, i: j }) => { [l[j + 1], l[j]] = [l[j], l[j + 1]]; }); setPath(path.replace(/\d+$/, String(i + 1))); }}>↓ Move down</button>
            <button className="btn btn-danger" onClick={() => { editSel(({ list, i }) => { list.splice(i, 1); }); setPath(null); }}>Delete step</button>
          </div>
        </>}
        <hr className="border-line" />
        <h2 className="text-[19px]">Test run</h2>
        <select className="input" value={lead} onChange={(e) => setLead(e.target.value)} aria-label="Test lead">{st.leads.slice(0, 12).map((l) => <option key={l.id} value={l.id}>{cname(st, l.contactId)}</option>)}</select>
        <select className="input" value={res} onChange={(e) => setRes(e.target.value)} aria-label="Simulated call result">{['Interested', 'Callback requested', 'Not interested'].map((o) => <option key={o}>{o}</option>)}</select>
        <button className="btn btn-primary" onClick={run}>Run test</button>
        {!!log.length && <ol className="small m-0 pl-5 grid gap-1 list-decimal">{log.map((x, i) => <li key={i}>{x}</li>)}</ol>}
      </div>
    </div>
  );
}
