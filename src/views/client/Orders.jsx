import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, St, Seg, SrcBadge, OriginPill, Table } from '../../components/ui.jsx';
import { Board, Col, KCard, Cnt } from '../../components/board.jsx';
import { Lifecycle } from './Followups.jsx';

const { UI } = C;
const payS = (p) => (p === 'Paid' ? 'done' : p === 'Refunded' ? 'cancelled' : p === 'Partial' ? 'todo' : 'scheduled');
const StatusSel = ({ o, className }) => (
  <select className={className || 'text-xs px-1.5 py-[3px] rounded-md border border-line bg-surface'} aria-label="Order status" value={o.status} onChange={(e) => A.setOrderStatus(o.id, e.target.value)}>
    {C.OSTAT.map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}
  </select>
);

export default function Orders() {
  const S = C.S; const v = UI.orderView || 'board'; const f = UI.oOrig || '';
  const full = S.orders; const orders = f ? full.filter((o) => C.orderOrigin(o).ai === (f === 'ai')) : full;
  const act = orders.filter((o) => o.status !== 'cancelled'); const tot = act.reduce((a, o) => a + C.orderTotal(o), 0);
  const due = act.reduce((a, o) => a + (o.pay === 'Paid' ? 0 : C.orderTotal(o) - (o.pay === 'Partial' ? +o.paid : 0)), 0);
  const byAI = act.filter((o) => C.orderOrigin(o).ai), byTeam = act.filter((o) => !C.orderOrigin(o).ai); const sum = (l) => C.money(l.reduce((a, o) => a + C.orderTotal(o), 0));
  const n = (k) => full.filter((o) => k === '' || C.orderOrigin(o).ai === (k === 'ai')).length;
  const open = (o) => C.openModal('orderForm', { oid: o.id });
  return (
    <>
      <Lifecycle items={[['Open order value', C.money(tot)], ['To collect', C.money(due)], ['🤖 By AI', <>{byAI.length} <span className="text-[13px] text-muted font-medium">· {sum(byAI)}</span></>], ['👤 By sales team', <>{byTeam.length} <span className="text-[13px] text-muted font-medium">· {sum(byTeam)}</span></>], ['Avg order', C.money(tot / (act.length || 1))]]} />
      <div className="flex flex-wrap items-center gap-2 mb-3.5">
        <Seg value={v} onChange={(x) => C.setUI({ orderView: x })} options={[['board', 'Pipeline'], ['table', 'All orders']]} />
        <Seg label="Created by" value={f} onChange={(x) => C.setUI({ oOrig: x })} options={[['', <>All <span className="text-xs text-muted">{n('')}</span></>], ['ai', <>🤖 By AI <span className="text-xs text-muted">{n('ai')}</span></>], ['team', <>👤 By sales team <span className="text-xs text-muted">{n('team')}</span></>]]} />
        <span className="text-muted text-[13px]">Click an order to open the full form.</span>
      </div>
      {v === 'table' ? (
        <Table head={['Order', 'Created by', 'Customer', 'Platform', 'Products', 'Amount', 'Payment', 'Status', 'Created']}>
          {orders.map((o) => { const c = C.byId(o.cid); return (
            <tr key={o.id}><td><button type="button" className="link" onClick={() => open(o)}>{o.id}</button></td><td><OriginPill o={o} /></td>
              <td><b className="text-[13px] whitespace-nowrap">{c ? c.name : ''}</b>{c && c.assignee && <div className="text-xs text-muted">👤 {c.assignee}</div>}</td><td>{c ? <SrcBadge s={c.source} sm /> : '—'}</td>
              <td className="text-[13px]">{o.items.map((i) => <div key={i.n}>{i.n} × {i.q}</div>)}</td><td><b>{C.money(C.orderTotal(o))}</b></td>
              <td><St s={payS(o.pay)}>{o.pay}</St><div className="text-xs text-muted">{o.method}</div></td><td><StatusSel o={o} className="input !w-auto" /></td><td className="text-[13px] whitespace-nowrap">{C.whenLabel(o.created)}</td></tr>); })}
        </Table>
      ) : (
        <Board>
          {C.OSTAT.map(([k, l]) => { const list = orders.filter((o) => o.status === k); return (
            <Col key={k} onDrop={(p) => A.dropOrder(k, p)} head={<>{l}<Cnt>{list.length} · {C.money(list.reduce((a, o) => a + C.orderTotal(o), 0))}</Cnt></>}>
              {list.map((o) => { const c = C.byId(o.cid); return (
                <KCard key={o.id} drag={'o:' + o.id}>
                  <div className="flex items-center gap-2 mb-1.5"><button type="button" className="link" onClick={() => open(o)}>{o.id}</button><span className="ml-auto"><OriginPill o={o} sm /></span></div>
                  <div className="text-[13px] flex gap-1.5 flex-wrap items-center"><b>{c ? c.name : '—'}</b>{c && <SrcBadge s={c.source} sm />}</div>
                  <div className="text-xs text-muted mt-1 mb-2">{o.items.map((i) => <div key={i.n}>{i.n} × {i.q}</div>)}</div>
                  <div className="flex items-center"><span className="font-display font-semibold text-[17px]">{C.money(C.orderTotal(o))}</span><span className="flex-1" /><St s={payS(o.pay)}>{o.pay}</St></div>
                  <div className="flex items-center mt-2"><StatusSel o={o} /><span className="flex-1" /><span className="text-xs text-muted">{C.relDay(o.created)}</span></div>
                </KCard>); })}
            </Col>); })}
        </Board>
      )}
    </>
  );
}
