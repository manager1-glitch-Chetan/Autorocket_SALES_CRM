import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Av, SrcBadge, OriginPill, Seg, Table, cx } from '../../components/ui.jsx';

const { UI } = C;

export default function Conversions() {
  const S = C.S; const src = UI.convSrc || ''; const r = UI.convR || 'all'; const inR = (t) => r === 'all' || t >= Date.now() - r * C.D;
  const list = S.contacts.filter(C.isConv).filter((c) => !src || c.source === src);
  const rows = list.map((c) => { const os = C.okO().filter((o) => o.cid === c.id && inR(o.created || 0)); const first = os.slice().sort((x, y) => x.created - y.created)[0]; return { c, os, rev: os.reduce((x, o) => x + C.orderTotal(o), 0), at: first ? first.created : (c.timeline.slice(-1)[0] || {}).t }; })
    .filter((x) => x.os.length || r === 'all').sort((x, y) => (y.at || 0) - (x.at || 0));
  const tot = rows.reduce((x, y) => x + y.rev, 0);
  const allConv = S.contacts.filter(C.isConv); const bySrc = C.sources(allConv).map((s) => [s, allConv.filter((c) => c.source === s).length]).sort((x, y) => y[1] - x[1]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5 mb-3">
        <Seg value={String(r)} onChange={(k) => C.setUI({ convR: k === 'all' ? 'all' : +k })} options={[['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['all', 'All time']]} />
        <select className="input !w-auto" aria-label="Platform" value={src} onChange={(e) => C.setUI({ convSrc: e.target.value })}><option value="">All platforms</option>{C.sources(allConv).sort().map((s) => <option key={s} value={s}>{s}</option>)}</select>
        <span className="text-muted text-[13px]">Full platform report is on the <button type="button" className="link !text-brand-ink" onClick={() => A.nav('dashboard')}>Dashboard</button>.</span>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {bySrc.map(([s, n]) => <Btn key={s} sm pri={src === s} onClick={() => C.setUI({ convSrc: src === s ? '' : s })}>{(C.SRCM[s] || ['🔗'])[0]} {s} · {n}</Btn>)}
        {src && <Btn sm ghost onClick={() => C.setUI({ convSrc: '' })}>Clear</Btn>}
      </div>
      <div className="card mb-4 flex gap-7 flex-wrap">
        <div><div className="text-muted text-[13px]">Converted customers</div><b className="text-2xl">{rows.length}</b></div>
        <div><div className="text-muted text-[13px]">Orders</div><b className="text-2xl">{rows.reduce((x, y) => x + y.os.length, 0)}</b></div>
        <div><div className="text-muted text-[13px]">Revenue</div><b className="text-2xl">{C.money(tot)}</b></div>
      </div>
      <Table head={['Customer', 'Platform', 'Product', 'Sales person', 'Orders', 'Revenue', 'Converted', '']}>
        {rows.map(({ c, os, rev, at }) => (
          <tr key={c.id}>
            <td><div className="flex items-center gap-2.5"><Av c={c} sm /><div><b className="text-[13px] whitespace-nowrap">{c.name}</b><div className="text-xs text-muted whitespace-nowrap">{c.phone} · {c.city || ''}</div></div></div></td>
            <td><SrcBadge s={c.source} /></td><td className="text-[13px]">{c.interest || '—'}</td><td className="text-[13px]">{c.assignee || '—'}</td>
            <td>{os.length ? os.map((o) => <div key={o.id} className="whitespace-nowrap flex items-center gap-1"><button type="button" className="btn btn-sm btn-ghost !px-1 !py-0" onClick={() => C.openModal('orderForm', { oid: o.id })}>{o.id}</button><OriginPill o={o} sm /></div>) : '—'}</td>
            <td><b>{C.money(rev)}</b></td><td className="text-[13px]">{at ? C.dShort(at) : '—'}</td><td><Btn sm onClick={() => A.openChat(c.id)}>Chat</Btn></td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={8} className="text-muted text-[13px]">No conversions for this filter.</td></tr>}
      </Table>
    </>
  );
}
