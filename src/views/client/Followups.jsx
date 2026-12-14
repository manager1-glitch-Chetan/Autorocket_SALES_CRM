import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Av, TempPill, St, Seg, Tabs, Table, Empty, cx } from '../../components/ui.jsx';

const { UI } = C;

export function Lifecycle({ items }) {
  return (
    <div className="flex gap-1.5 flex-wrap mb-4">
      {items.map(([l, v, c]) => (
        <div key={l} className="flex-1 min-w-[130px] border border-line rounded-xl px-3 py-2.5 bg-surface shadow-card" style={c ? { borderLeft: `4px solid ${c}` } : undefined}>
          <div className="text-xs text-muted font-semibold">{l}</div><div className="font-display text-xl md:text-2xl font-semibold">{v}</div>
        </div>
      ))}
    </div>
  );
}

function Actions({ f }) {
  const open = ['scheduled', 'todo'].includes(f.status);
  return (
    <div className="flex gap-1 flex-wrap items-center">
      {f.status === 'todo' ? <Btn sm pri icon="form" onClick={() => C.openModal('fuForm', { id: f.id })}>Fill form</Btn>
        : f.status === 'scheduled' && f.type === 'whatsapp' ? <><Btn sm pri onClick={() => A.fuSendNow(f.id)}>Send now</Btn><Btn sm onClick={() => C.openModal('fuForm', { id: f.id })}>Edit</Btn></>
        : f.status === 'scheduled' && !(f.type === 'call' && f.caller === 'ai') ? <><Btn sm pri icon="check" onClick={() => C.openModal('outcome', { id: f.id })}>Mark done</Btn><Btn sm onClick={() => C.openModal('fuForm', { id: f.id })}>Edit</Btn></>
        : f.status === 'scheduled' ? <Btn sm onClick={() => C.openModal('fuForm', { id: f.id })}>Edit</Btn>
        : f.status === 'failed' ? <Btn sm icon="retry" onClick={() => A.fuRetry(f.id)}>Retry</Btn> : null}
      {open && <Btn sm ghost danger icon="x" aria-label="Cancel" title="Cancel" onClick={() => A.fuCancel(f.id)} />}
    </div>
  );
}

export default function Followups() {
  const S = C.S; const n = Date.now(), eod = C.sod(n) + C.D, all = S.followups; if (!UI.fuTab) UI.fuTab = 'due';
  const G = { due: all.filter((f) => ['scheduled', 'todo'].includes(f.status) && f.due < eod), upcoming: all.filter((f) => f.status === 'scheduled' && f.due >= eod), manual: all.filter((f) => f.mode === 'manual' && ['todo', 'scheduled'].includes(f.status)), sent: all.filter((f) => ['sent', 'delivered', 'queued', 'sending', 'failed', 'calling'].includes(f.status)), done: all.filter((f) => ['done', 'cancelled'].includes(f.status)) };
  const autoN = S.contacts.filter((c) => c.fuMode === 'auto').length;
  const tabs = [['due', 'Due today & overdue'], ['upcoming', 'Upcoming'], ['manual', 'Manual tasks'], ['sent', 'Sent'], ['done', 'Done & cancelled'], ['setup', 'Auto / manual setup']].map(([k, l]) => [k, l, G[k] ? G[k].length : null]);
  const seqs = S.sequences.filter((s) => ['lead_interested', 'lead_hot', 'renewal_due', 'lead_cold'].includes(s.trigger));
  let body;
  if (UI.fuTab === 'setup') {
    const list = S.contacts.filter((c) => c.stage !== 'lost').sort((a, b) => b.score - a.score);
    const bulk = (m) => { S.contacts.filter((c) => c.stage !== 'lost').forEach((c) => { if (c.fuMode !== m) { c.fuMode = m; if (m === 'auto' && !c.fuSeq) c.fuSeq = S.settings.defaultSeq; if (m === 'manual') S.followups.forEach((f) => { if (f.cid === c.id && f.status === 'scheduled' && f.source.startsWith('Sequence')) f.status = 'cancelled'; }); } }); C.save(); C.render(); C.toast('All customers set to <b>' + (m === 'auto' ? 'Auto' : 'Manual') + '</b>'); };
    body = (<>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <div className="card"><h3>How follow-up works</h3><div className="grid gap-2.5 mt-3">
          <div className="flex gap-2.5 items-start"><St s="active">Auto</St><p className="text-[13px]">Messages go out on their own from the campaign sequence you pick for that customer. AI also books a reminder when a customer says “kal bataunga”.</p></div>
          <div className="flex gap-2.5 items-start"><St s="todo">Manual</St><p className="text-[13px]">No automatic messages. Your team fills the follow-up form (message, call or visit) and the order form from here or from the chat.</p></div></div></div>
        <div className="card"><h3>Default for new customers</h3>
          <div className="flex flex-wrap gap-2.5 mt-3"><Seg value={S.settings.fuDefault} onChange={(m) => { S.settings.fuDefault = m; C.save(); C.render(); }} options={[['auto', 'Auto'], ['manual', 'Manual']]} />
            <select className="input flex-1 min-w-[180px]" aria-label="Default sequence" disabled={S.settings.fuDefault === 'manual'} value={S.settings.defaultSeq} onChange={(e) => { S.settings.defaultSeq = e.target.value; C.save(); C.render(); }}>{seqs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <p className="hint">{autoN} customers on Auto · {S.contacts.length - autoN} on Manual</p>
          <div className="flex gap-2 mt-2"><Btn sm onClick={() => bulk('auto')}>Set all to Auto</Btn><Btn sm onClick={() => bulk('manual')}>Set all to Manual</Btn></div></div>
      </div>
      <Table head={['Customer', 'Temperature', 'Follow-up mode', 'Campaign / action', 'Next']}>
        {list.map((c) => { const nx = all.filter((f) => f.cid === c.id && ['scheduled', 'todo'].includes(f.status)).sort((a, b) => a.due - b.due)[0]; return (
          <tr key={c.id}><td><div className="flex items-center gap-2.5"><Av c={c} sm /><div><b className="whitespace-nowrap">{c.name}</b><span className="text-xs text-muted block">{c.interest || '—'}</span></div></div></td><td><TempPill c={c} /></td>
            <td><Seg value={c.fuMode} onChange={(m) => A.setFuMode(c.id, m)} options={[['auto', 'Auto'], ['manual', 'Manual']]} /></td>
            <td>{c.fuMode === 'auto' ? <select className="input min-w-[200px]" value={c.fuSeq} onChange={(e) => A.setFuSeq(c.id, e.target.value)} aria-label={`Sequence for ${c.name}`}>{seqs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              : <div className="flex gap-2"><Btn sm pri icon="form" onClick={() => C.openModal('fuForm', { cid: c.id })}>Follow-up form</Btn><Btn sm icon="cart" onClick={() => C.openModal('orderForm', { cid: c.id })}>Order form</Btn></div>}</td>
            <td className="text-[13px] whitespace-nowrap">{nx ? `${C.TYPEIC[nx.type]} ${C.whenLabel(nx.due)}` : <span className="text-muted">—</span>}</td></tr>); })}
      </Table></>);
  } else {
    const list = [...G[UI.fuTab]].sort((a, b) => (['sent', 'done'].includes(UI.fuTab) ? b.due - a.due : a.due - b.due)).filter((f) => C.byId(f.cid));
    const emptyMsg = UI.fuTab === 'due' ? 'Nothing due today.' : UI.fuTab === 'manual' ? 'No manual tasks. Customers on Manual mode show up here when AI needs your team.' : 'Nothing here yet.';
    body = (<>
      <div className="max-lg:hidden">
        <Table head={['Customer', 'Follow-up', 'When', 'Mode', 'Created by', 'Status', '']}>
          {list.map((f) => { const c = C.byId(f.cid); const over = ['scheduled', 'todo'].includes(f.status) && f.due < n; return (
            <tr key={f.id}>
              <td><div className="flex items-center gap-2.5"><Av c={c} sm /><div><b className="block whitespace-nowrap">{c.name}</b><TempPill c={c} /></div></div></td>
              <td className="max-w-[380px]"><div className="text-xs text-muted font-bold">{C.fuLabel(f)}{f.priority === 'High' && <> · <span className="text-hot">High priority</span></>}{f.assignee ? ' · ' + f.assignee : ''}</div>{f.text}
                {f.outcome && <div className="text-xs text-ok font-semibold">Outcome: {f.outcome}</div>}{f.error && <div className="text-xs text-danger">{f.error}</div>}</td>
              <td className={cx('text-[13px] whitespace-nowrap', over && 'text-danger font-bold')}>{C.whenLabel(f.due)}{over && <><br />Overdue</>}</td>
              <td><St s={f.mode === 'auto' ? 'active' : 'todo'}>{f.mode === 'auto' ? 'Auto' : 'Manual'}</St></td>
              <td className="text-[13px] text-muted">{f.source}</td><td><St s={f.status}>{f.status === 'todo' ? 'needs form' : f.status}</St></td>
              <td className="whitespace-nowrap"><Actions f={f} /></td>
            </tr>); })}
          {!list.length && <tr><td colSpan={7}><Empty>{emptyMsg}</Empty></td></tr>}
        </Table>
      </div>
      <div className="lg:hidden grid gap-2.5">
        {list.map((f) => { const c = C.byId(f.cid); const over = ['scheduled', 'todo'].includes(f.status) && f.due < n; return (
          <div key={f.id} className="card !p-3.5">
            <div className="flex items-center gap-2.5"><Av c={c} sm /><b className="truncate">{c.name}</b><TempPill c={c} /><span className="ml-auto"><St s={f.status}>{f.status === 'todo' ? 'needs form' : f.status}</St></span></div>
            <div className="text-xs text-muted font-bold mt-2">{C.fuLabel(f)}{f.priority === 'High' && <> · <span className="text-hot">High</span></>} · <St s={f.mode === 'auto' ? 'active' : 'todo'}>{f.mode === 'auto' ? 'Auto' : 'Manual'}</St></div>
            <div className="text-[13.5px] mt-1">{f.text}</div>{f.error && <div className="text-xs text-danger">{f.error}</div>}
            <div className="flex items-center gap-2 mt-2 flex-wrap"><span className={cx('text-xs', over ? 'text-danger font-bold' : 'text-muted')}>{C.whenLabel(f.due)}{over ? ' · Overdue' : ''}</span><span className="ml-auto"><Actions f={f} /></span></div>
          </div>); })}
        {!list.length && <Empty className="card">{emptyMsg}</Empty>}
      </div></>);
  }
  return (
    <>
      <Lifecycle items={[['Due today', G.due.length, 'var(--brand)'], ['Overdue', G.due.filter((f) => f.due < n).length, 'var(--danger)'], ['Forms to fill', all.filter((f) => f.status === 'todo').length, 'var(--warm)'], ['Upcoming auto', G.upcoming.filter((f) => f.mode === 'auto').length, 'var(--violet)'], ['Sent this week', G.sent.filter((f) => f.due > n - 7 * C.D).length + 412, 'var(--ok)']]} />
      <Tabs value={UI.fuTab} onChange={(k) => C.setUI({ fuTab: k })} tabs={tabs} />
      {body}
    </>
  );
}
