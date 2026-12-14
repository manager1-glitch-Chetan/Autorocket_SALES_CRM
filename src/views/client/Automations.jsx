import React, { useState } from 'react';
import * as C from '../../lib/core.js';
import { Btn, IconBtn, St, Tabs, Table, Empty, DemoNote, cx } from '../../components/ui.jsx';
import Modal from '../../modals/Modal.jsx';
import { Lifecycle } from './Followups.jsx';

const { UI } = C;
const runSt = (s) => (s === 'success' ? 'done' : s === 'failed' ? 'failed' : 'cancelled');
const NODE_BG = { trig: 'bg-brand-soft', cond: 'bg-warm-soft', act: 'bg-ok-soft' };
function Node({ k, ic, label, text }) {
  return (<div className="flex gap-2 items-center bg-surface border border-line rounded-[10px] px-3 py-2 min-w-[170px] flex-none">
    <span className={cx('w-7 h-7 rounded-lg grid place-items-center flex-none', NODE_BG[k])}>{ic}</span>
    <div><small className="block text-[10.5px] uppercase tracking-[.06em] text-muted font-bold">{label}</small><b className="text-[13px] font-semibold">{text}</b></div></div>);
}
export function TestBox({ r, note }) {
  const cls = r.status === 'success' ? 'border-ok/35 bg-ok-soft' : r.status === 'failed' ? 'border-danger/35 bg-danger-soft' : 'border-line bg-surface2';
  return (
    <div className={cx('rounded-[10px] px-3.5 py-3 mt-3.5 border', cls)}>
      <b>{note || 'Test run (simulated)'} · {r.status === 'success' ? '✓ Success' : r.status === 'failed' ? '✕ Failed' : 'Skipped'}</b>
      <ol className="my-2 pl-5 text-[13px] list-decimal">{r.steps.map((s, i) => <li key={i} className="my-0.5">{s}</li>)}</ol>
      <span className="text-xs text-muted">Nothing was changed — tests only show what would happen.</span>
    </div>
  );
}
export function WfTest({ id }) {
  const w = C.S.automations.find((x) => x.id === id); const c = C.S.contacts[0];
  const [r] = useState(() => { const x = C.runWorkflow(w, { c, intent: 'ORDER_INTENT', order: C.S.orders[0], note: 'test with ' + (c ? c.name : 'sample') }, true); setTimeout(C.render, 0); return x; });
  return <Modal title={'Test run · ' + w.name}><TestBox r={r} note={`Simulated test on ${c ? c.name : 'sample'}`} /></Modal>;
}

export default function Automations() {
  const S = C.S; const tab = UI.wtab || 'flows'; const A = S.automations || []; const runs = S.autoRuns || [];
  const ok = runs.filter((r) => r.status === 'success' && !r.test).length, fail = runs.filter((r) => r.status === 'failed' && !r.test).length;
  const head = (<>
    <DemoNote>Automations run inside the app while it is open. Messages they send are added to the chat; delivery on WhatsApp needs the WhatsApp Business API connection.</DemoNote>
    <div className="flex justify-between md:items-center gap-x-3.5 max-md:flex-col mb-1">
      <div className="flex-1 min-w-0"><Lifecycle items={[['Active workflows', A.filter((w) => w.status === 'active').length], ['Runs (all time)', runs.filter((r) => !r.test).length], ['Successful runs', ok], ['Failed runs', fail]]} /></div>
      <Btn pri icon="plus" className="mb-4 max-md:justify-center" onClick={() => C.openModal('wfEditor', {})}>Create automation</Btn>
    </div>
    <Tabs value={tab} onChange={(k) => C.setUI({ wtab: k })} tabs={[['flows', 'Workflows'], ['history', 'Execution history', runs.length]]} />
  </>);
  if (tab === 'history') {
    const f = UI.wrf || 'all'; const list = runs.filter((r) => f === 'all' || (f === 'test' ? r.test : r.status === f));
    return (<>{head}
      <div className="flex gap-1.5 overflow-x-auto mb-3 no-scrollbar">{[['all', 'All'], ['success', 'Success'], ['failed', 'Failed'], ['skipped', 'Skipped'], ['test', 'Test runs']].map(([k, l]) => <button key={k} type="button" className={cx('chip', f === k && 'on')} onClick={() => C.setUI({ wrf: k })}>{l}</button>)}</div>
      <Table head={['Time', 'Workflow', 'Contact', 'Status', 'Details']}>
        {list.slice(0, 80).map((r) => { const w = A.find((x) => x.id === r.wid); return (
          <tr key={r.id}><td className="text-[13px] whitespace-nowrap">{C.fmtDT(r.t)}</td><td><b className="text-[13px]">{w ? w.name : 'Deleted workflow'}</b>{r.test && <span className="pill ml-1">Test</span>}</td><td className="text-[13px] whitespace-nowrap">{r.target}</td>
            <td><St s={runSt(r.status)}>{r.status === 'success' ? 'Success' : r.status === 'failed' ? 'Failed' : 'Skipped'}</St></td>
            <td className="text-[13px] min-w-[220px]"><details><summary className="cursor-pointer">{r.error || r.steps[r.steps.length - 1]}</summary><ol className="my-2 pl-5 list-decimal">{r.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></details></td></tr>); })}
        {!list.length && <tr><td colSpan={5}><Empty>No runs match.</Empty></td></tr>}
      </Table></>);
  }
  return (<>{head}
    <div className="grid gap-4">
      {A.map((w) => (
        <div key={w.id} className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
          <div className="flex gap-3 items-start flex-wrap px-4 py-3.5">
            <div className="min-w-0 flex-1"><div className="flex gap-2 flex-wrap items-center"><h3 className="text-base">{w.name}</h3><St s={C.WST[w.status][1]}>{C.WST[w.status][0]}</St></div><p className="text-[13px] text-muted mt-1">{w.desc || ''}</p></div>
            <div className="flex flex-wrap gap-1.5">
              <Btn sm icon="play" onClick={() => C.openModal('wfTest', { id: w.id })}>Test</Btn>
              <Btn sm icon="edit" onClick={() => C.openModal('wfEditor', { id: w.id })}>Edit</Btn>
              {w.status === 'active' ? <Btn sm onClick={() => { w.status = 'paused'; C.save(); C.render(); C.toast(`${C.esc(w.name)} paused`); }}>Pause</Btn> : <Btn sm pri onClick={() => { w.status = 'active'; C.save(); C.render(); C.toast(`${C.esc(w.name)} activated`); }}>Activate</Btn>}
              <Btn sm icon="copy" onClick={() => { const x = JSON.parse(JSON.stringify(w)); x.id = C.uid('w'); x.name += ' (copy)'; x.status = 'draft'; x.runs = 0; x.lastRun = 0; S.automations.unshift(x); C.save(); C.render(); C.toast('Workflow duplicated as draft'); }}>Duplicate</Btn>
              <IconBtn sm icon="trash" label="Delete workflow" onClick={() => C.openModal('confirm', { title: 'Delete automation?', text: `“${w.name}” will stop running. Its history stays in the log.`, ok: 'Delete', run: () => { C.S.automations = C.S.automations.filter((x) => x.id !== w.id); C.save(); C.render(); C.toast('Automation deleted'); } })} />
            </div>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto px-4 py-3 bg-surface2 border-y border-line">
            <Node k="trig" ic={C.WTRIG[w.trigger][1]} label="Trigger" text={C.WTRIG[w.trigger][0]} />
            {w.conds.map((k, i) => <React.Fragment key={'c' + i}><span className="text-muted flex-none">→</span><Node k="cond" ic="⑂" label="Condition" text={`${C.WFIELD[k.f]} ${C.WOPS[k.op]} “${k.v}”`} /></React.Fragment>)}
            {w.acts.map((a, i) => <React.Fragment key={'a' + i}><span className="text-muted flex-none">→</span><Node k="act" ic={C.WACT[a.type][1]} label="Action" text={C.WACT[a.type][0].replace(/ \(.*\)| — template/, '') + (a.val ? ': ' + (a.type === 'assign' && a.val === 'round' ? 'round robin' : a.type === 'stage' ? C.stageName(a.val) : a.type === 'followup' ? a.val + ' min' : a.val) : '')} /></React.Fragment>)}
          </div>
          <div className="px-4 py-2.5 text-xs text-muted">Runs {w.freq === 'realtime' ? 'instantly' : w.freq} · {w.runs} runs · last run {w.lastRun ? C.fmtDT(w.lastRun) : 'never'}{w.status === 'error' && <> · <b className="text-danger">{((runs.find((r) => r.wid === w.id && r.status === 'failed') || {}).error) || 'Last run failed'}</b></>}</div>
        </div>
      ))}
      {!A.length && <Empty>No automations yet.</Empty>}
    </div></>);
}

/* ---------- workflow editor ---------- */
const Step = ({ n, k, title, children }) => (<div className="border border-line rounded-xl p-3 mt-3.5"><div className="flex gap-2.5 items-center mb-2.5"><span className={cx('w-6 h-6 rounded-full grid place-items-center text-xs font-extrabold text-white', k === 'trig' ? 'bg-brand' : k === 'cond' ? 'bg-warm' : 'bg-ok')}>{n}</span><b>{title}</b></div>{children}</div>);

export function WfEditor({ id }) {
  const S = C.S; const ex = id && S.automations.find((w) => w.id === id);
  const [w, setW] = useState(() => (ex ? JSON.parse(JSON.stringify(ex)) : { id: C.uid('w'), name: '', desc: '', status: 'draft', trigger: 'lead_created', conds: [], acts: [{ type: 'followup', val: '30' }], freq: 'realtime', runs: 0, lastRun: 0, created: Date.now() }));
  const [test, setTest] = useState(null);
  const set = (p) => setW((o) => ({ ...o, ...p }));
  const setC = (i, p) => set({ conds: w.conds.map((k, j) => (j === i ? { ...k, ...p } : k)) });
  const setA = (i, p) => set({ acts: w.acts.map((a, j) => (j === i ? { ...a, ...p } : a)) });
  const save = (draft) => { if (!w.name.trim()) { C.toast('Give the workflow a name.'); return false; } if (!w.acts.length) { C.toast('Add at least one action.'); return false; }
    const rec = { ...w, name: w.name.trim(), status: draft ? 'draft' : 'active' }; const i = S.automations.findIndex((x) => x.id === rec.id); if (i >= 0) S.automations[i] = rec; else S.automations.unshift(rec);
    C.save(); C.render(); C.toast(draft ? `<b>${C.esc(rec.name)}</b> saved as draft` : `<b>${C.esc(rec.name)}</b> is active`); };
  const valInput = (a, i) => {
    const on = (e) => setA(i, { val: e.target.value });
    switch (a.type) {
      case 'assign': return <select className="input" value={a.val} onChange={on}><option value="round">Round robin</option>{S.team.map((u) => <option key={u.n}>{u.n}</option>)}</select>;
      case 'stage': return <select className="input" value={a.val} onChange={on}>{C.STAGES.map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select>;
      case 'notify': return <select className="input" value={a.val} onChange={on}>{S.templates.map((t) => <option key={t.id}>{t.name}</option>)}</select>;
      case 'followup': return <input className="input" type="number" min="1" value={a.val || 30} onChange={on} />;
      default: return <input className="input" value={a.val || ''} onChange={on} placeholder={a.type === 'tag' ? 'Tag name' : a.type === 'team' ? 'Team member' : 'Reminder text'} />;
    }
  };
  const rowCls = 'grid gap-1.5 mb-1.5 items-center grid-cols-[1fr_1fr_32px] md:grid-cols-[1.2fr_1fr_1fr_32px]';
  return (
    <Modal title={ex ? 'Edit automation' : 'Create automation'} ok="Save & activate" onOk={() => save(false)} wide
      footLeft={<><Btn icon="play" onClick={() => { const c = S.contacts[0]; setTest(C.runWorkflow(w, { c, intent: 'ORDER_INTENT', note: 'test with ' + (c ? c.name : 'sample'), order: S.orders[0] }, true)); }}>Test workflow</Btn><Btn onClick={() => { if (save(true) !== false) C.closeModal(); }}>Save draft</Btn></>}>
      <div className="grid md:grid-cols-2 gap-x-3">
        <div><label className="lbl">Workflow name *</label><input className="input" placeholder="e.g. New lead → assign & follow up" value={w.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><label className="lbl">Runs</label><select className="input" value={w.freq} onChange={(e) => set({ freq: e.target.value })}>{[['realtime', 'Instantly when triggered'], ['every 15 min', 'Every 15 minutes'], ['hourly', 'Every hour'], ['daily', 'Once a day']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </div>
      <label className="lbl">Description</label><input className="input" placeholder="What does this automation do?" value={w.desc} onChange={(e) => set({ desc: e.target.value })} />
      <Step n={1} k="trig" title="Trigger — when this happens"><select className="input" value={w.trigger} onChange={(e) => set({ trigger: e.target.value })}>{Object.entries(C.WTRIG).map(([k, v]) => <option key={k} value={k}>{v[1]} {v[0]}</option>)}</select></Step>
      <Step n={2} k="cond" title="Conditions — only if (optional)">
        {w.conds.map((k, i) => (
          <div key={i} className={rowCls}>
            <select className="input" value={k.f} onChange={(e) => setC(i, { f: e.target.value })}>{Object.entries(C.WFIELD).map(([f, l]) => <option key={f} value={f}>{l}</option>)}</select>
            <select className="input" value={k.op} onChange={(e) => setC(i, { op: e.target.value })}>{Object.entries(C.WOPS).map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
            <input className="input max-md:col-span-2 max-md:order-last" placeholder="Value" value={k.v} onChange={(e) => setC(i, { v: e.target.value })} />
            <IconBtn sm icon="x" label="Remove condition" onClick={() => set({ conds: w.conds.filter((_, j) => j !== i) })} />
          </div>
        ))}
        {!w.conds.length && <p className="hint !mt-0 mb-1.5">No conditions — runs every time the trigger happens.</p>}
        <Btn sm icon="plus" onClick={() => set({ conds: [...w.conds, { f: 'source', op: 'is', v: '' }] })}>Add condition</Btn>
      </Step>
      <Step n={3} k="act" title="Actions — then do this">
        {w.acts.map((a, i) => (
          <div key={i} className="grid gap-1.5 mb-1.5 items-center grid-cols-[1fr_1fr_32px] md:grid-cols-[1.2fr_1.4fr_32px]">
            <select className="input" value={a.type} onChange={(e) => { const t = e.target.value; setA(i, { type: t, val: t === 'assign' ? 'round' : t === 'stage' ? 'qualified' : t === 'followup' ? 30 : t === 'notify' ? (S.templates[0] || {}).name : '' }); }}>{Object.entries(C.WACT).map(([k, v]) => <option key={k} value={k}>{v[1]} {v[0]}</option>)}</select>
            {valInput(a, i)}
            <IconBtn sm icon="x" label="Remove action" disabled={w.acts.length < 2} onClick={() => set({ acts: w.acts.filter((_, j) => j !== i) })} />
          </div>
        ))}
        <Btn sm icon="plus" onClick={() => set({ acts: [...w.acts, { type: 'tag', val: '' }] })}>Add action</Btn>
      </Step>
      {test && <TestBox r={test} />}
    </Modal>
  );
}
