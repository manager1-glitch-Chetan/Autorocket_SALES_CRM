import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Av, TempPill, StagePill, OriginPill, St, Seg, Toggle, Tabs, Table, Empty, Html, cx } from '../../components/ui.jsx';
import { FuModeBox } from './Inbox.jsx';

const { UI } = C;

function setField(c, k, v) {
  if (k === 'tags') c.tags = v.split(',').map((x) => x.trim()).filter(Boolean); else if (k === 'dnd') c.dnd = v; else c[k] = v;
  C.addTL(c, `${k === 'dnd' ? 'DND' : k.replace(/^./, (x) => x.toUpperCase())} updated`); C.save(); C.render();
}
function F({ c, k, l, type }) {
  return (<><label className="lbl" htmlFor={'cf-' + k}>{l}</label>
    <input className="input" id={'cf-' + k} type={type || 'text'} key={c.id + k} defaultValue={k === 'tags' ? c.tags.join(', ') : c[k] || ''} onBlur={(e) => { const cur = k === 'tags' ? c.tags.join(', ') : c[k] || ''; if (e.target.value !== cur) setField(c, k, e.target.value); }} /></>);
}

export default function Contact() {
  const S = C.S; const c = C.byId(UI.contactId) || S.contacts[0]; if (!c) return <Empty>No contact.</Empty>; UI.contactId = c.id; const t = UI.cTab === 'calls' ? 'activity' : UI.cTab || 'activity';
  const ords = S.orders.filter((o) => o.cid === c.id), fus = S.followups.filter((f) => f.cid === c.id);
  const nx = fus.filter((f) => ['scheduled', 'todo'].includes(f.status)).sort((a, b) => a.due - b.due)[0]; const val = ords.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + C.orderTotal(o), 0);
  let body = null;
  if (t === 'activity') {
    const items = [];
    c.msgs.forEach((m) => items.push({ t: m.t, ic: m.dir === 'in' ? '💬' : m.dir === 'ai' ? '🤖' : m.dir === 'note' ? '📝' : '👤', bg: m.dir === 'in' ? 'var(--surface-2)' : m.dir === 'ai' ? 'var(--brand-soft)' : 'var(--ok-soft)', h: m.dir === 'in' ? c.name.split(' ')[0] + ' on WhatsApp' : m.dir === 'ai' ? S.agent.name + ' replied' : m.dir === 'note' ? 'Internal note' : (m.meta && m.meta.source) || 'Team replied', x: m.text || (m.att ? '📎 ' + m.att.name : '') }));
    ords.forEach((o) => items.push({ t: o.created, ic: '🛒', bg: 'var(--ok-soft)', h: <>Order {o.id} · {C.money(C.orderTotal(o))} <St s={o.status === 'cancelled' ? 'cancelled' : 'done'}>{o.status}</St></>, x: o.items.map((i) => i.n + ' × ' + i.q).join(', '), open: () => C.openModal('orderForm', { oid: o.id }) }));
    c.timeline.filter((e) => !e.x.startsWith('AI call ·')).forEach((e) => items.push({ t: e.t, ic: '•', bg: 'var(--surface-2)', h: e.x, x: '' }));
    items.sort((a, b) => b.t - a.t);
    body = (
      <div className="card">
        {items.slice(0, 40).map((i, n) => (
          <div key={n} className="flex gap-3 py-2.5 border-b border-line last:border-b-0">
            <span className="w-8 h-8 rounded-[10px] grid place-items-center flex-none text-[15px]" style={{ background: i.bg }}>{i.ic}</span>
            <div className="flex-1 min-w-0">
              <div className="flex gap-1.5 flex-wrap items-center"><span className="text-[13px] font-semibold">{i.h}</span><span className="text-xs text-muted ml-auto">{C.whenLabel(i.t)}</span></div>
              {i.x && <div className="text-[13px] text-muted mt-0.5 whitespace-pre-wrap">{i.x}</div>}
              {i.open && <Btn sm ghost className="!p-0 mt-1" onClick={i.open}>Open</Btn>}
            </div>
          </div>
        ))}
        {!items.length && <Empty>No activity yet.</Empty>}
      </div>
    );
  }
  if (t === 'orders') body = ords.length ? (
    <Table head={['Order', 'Created by', 'Products', 'Amount', 'Payment', 'Status', 'Created']}>
      {ords.map((o) => (
        <tr key={o.id}><td><button type="button" className="link" onClick={() => C.openModal('orderForm', { oid: o.id })}>{o.id}</button></td><td><OriginPill o={o} /></td>
          <td className="text-[13px]">{o.items.map((i) => <div key={i.n}>{i.n} × {i.q}</div>)}</td><td><b>{C.money(C.orderTotal(o))}</b></td><td>{o.pay}</td><td>{o.status}</td><td className="text-[13px]">{C.whenLabel(o.created)}</td></tr>
      ))}
    </Table>) : <Empty className="card">No orders yet.<br /><br /><Btn pri onClick={() => C.openModal('orderForm', { cid: c.id })}>Create order</Btn></Empty>;
  if (t === 'fu') body = fus.length ? (
    <Table head={['Follow-up', 'When', 'Created by', 'Status']}>
      {[...fus].sort((a, b) => b.due - a.due).map((f) => (
        <tr key={f.id}><td><div className="text-xs text-muted font-bold">{C.fuLabel(f)}</div><span className="text-[13px]">{f.text}</span>{f.outcome && <div className="text-xs text-ok font-semibold">{f.outcome}</div>}</td>
          <td className="text-[13px] whitespace-nowrap">{C.whenLabel(f.due)}</td><td className="text-xs text-muted">{f.source}</td><td><St s={f.status}>{f.status === 'todo' ? 'needs form' : f.status}</St></td></tr>
      ))}
    </Table>) : <Empty className="card">No follow-ups.</Empty>;
  if (t === 'notes') body = (
    <div className="card"><textarea className="input" rows={8} key={c.id} defaultValue={c.notes} placeholder="Private notes about this customer" onChange={(e) => { c.notes = e.target.value; C.save(); }} /><p className="hint">Saved automatically. Only your team sees notes.</p></div>);

  return (
    <>
      <div className="card mb-4">
        <div className="flex gap-4 items-center flex-wrap">
          <Av c={c} lg />
          <div className="min-w-0">
            <h2 className="text-[22px]">{c.name}</h2>
            <div className="text-[13px] text-muted">{c.phone} · {c.city} · {c.source} · owner {c.owner}</div>
            <div className="flex gap-1.5 flex-wrap mt-1.5"><TempPill c={c} mode /><StagePill s={c.stage} />{c.dnd && <span className="pill !bg-danger-soft !text-danger !border-transparent">DND</span>}{c.tags.map((x) => <span key={x} className="pill">{x}</span>)}</div>
          </div>
          <span className="flex-1" />
          <div className="flex gap-2 flex-wrap">
            <Btn icon="inbox" onClick={() => A.openChat(c.id)}>WhatsApp</Btn>
            <Btn icon="form" onClick={() => C.openModal('fuForm', { cid: c.id })}>Follow-up</Btn>
            <Btn pri icon="cart" onClick={() => C.openModal('orderForm', { cid: c.id })}>Order</Btn>
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap mt-3.5">
          {[['Score', c.score], ['Messages', c.msgs.length], ['Order value', C.money(val)], ['Next follow-up', nx ? C.fuLabel(nx) + ' · ' + C.whenLabel(nx.due) : 'None']].map(([l, v]) => (
            <div key={l} className="flex-1 min-w-[130px] border border-line rounded-xl px-3 py-2.5 bg-surface"><div className="text-xs text-muted font-semibold">{l}</div><div className="font-display font-semibold" style={{ fontSize: String(v).length > 10 ? 14 : 20 }}>{v}</div></div>
          ))}
        </div>
        <div className="border border-line rounded-xl p-2.5 bg-surface2 mt-3"><b className="text-[13px]">AI memory</b><p className="text-[13px] mt-1">{c.summary || 'Nothing yet — AI writes this from chats and calls.'}</p></div>
      </div>
      <div className="grid lg:grid-cols-[330px_1fr] gap-4 items-start">
        <div className="grid gap-4">
          <div className="card">
            <h3>Details</h3>
            <F c={c} k="name" l="Name" /><F c={c} k="phone" l="WhatsApp number" /><F c={c} k="email" l="Email" type="email" /><F c={c} k="city" l="City" />
            <div className="grid grid-cols-2 gap-x-3">
              <div><label className="lbl" htmlFor="cf-source">Source</label><select id="cf-source" className="input" value={c.source} onChange={(e) => setField(c, 'source', e.target.value)}>{C.SOURCES.map((s) => <option key={s}>{s}</option>)}</select></div>
              <div><label className="lbl" htmlFor="cf-owner">Owner</label><select id="cf-owner" className="input" value={c.owner} onChange={(e) => setField(c, 'owner', e.target.value)}>{S.team.map((u) => <option key={u.n}>{u.n}</option>)}</select></div>
            </div>
            <F c={c} k="interest" l="Product interest" /><F c={c} k="budget" l="Budget" /><F c={c} k="tags" l="Tags" />
            <label className="flex items-center gap-2 text-[13px] mt-3 cursor-pointer"><Toggle checked={c.dnd} onChange={(v) => setField(c, 'dnd', v)} label="Do not call" />Do not call (DND)</label>
          </div>
          <div className="card">
            <FuModeBox c={c} />
            <div className="flex items-center mt-3"><b className="text-[13px]">Temperature</b><span className="flex-1" /><Seg value={c.tempMode} onChange={(m) => A.setTempMode(c.id, m)} options={[['auto', 'AI auto'], ['manual', 'Manual']]} /></div>
            {c.tempMode === 'manual' && <Seg className="mt-2" value={c.temp} onChange={(x) => A.setTemp(c.id, x)} options={C.TEMPS.map(([x, l]) => [x, l])} />}
          </div>
        </div>
        <div className="min-w-0">
          <Tabs value={t} onChange={(k) => C.setUI({ cTab: k })} tabs={[['activity', 'Activity'], ['orders', `Orders (${ords.length})`], ['fu', `Follow-ups (${fus.length})`], ['notes', 'Notes']]} />
          {body}
        </div>
      </div>
    </>
  );
}
