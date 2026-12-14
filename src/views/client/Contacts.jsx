import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Icon, IconBtn, Av, StagePill, PrioPill, SearchInput, Empty, cx } from '../../components/ui.jsx';

const { UI } = C;
const PER = 10;

function bulkMode(m) {
  UI.sel.forEach((cid) => { const c = C.byId(cid); if (c.fuMode !== m) { c.fuMode = m; if (m === 'auto' && !c.fuSeq) c.fuSeq = C.S.settings.defaultSeq; if (m === 'manual') C.S.followups.forEach((f) => { if (f.cid === c.id && f.status === 'scheduled' && f.source.startsWith('Sequence')) f.status = 'cancelled'; }); C.addTL(c, 'Follow-up set to ' + (m === 'auto' ? 'Auto' : 'Manual')); } });
  C.save(); C.render(); C.toast(`${UI.sel.length} contacts on <b>${m === 'auto' ? 'Auto' : 'Manual'}</b> follow-up`);
}

export default function Contacts() {
  const S = C.S; const q = (UI.cq || '').toLowerCase(); const F = UI.cf || {}; UI.sel = UI.sel || []; const so = UI.csort || { k: 'last', d: -1 };
  const list = S.contacts.filter((c) => (!q || (c.name + ' ' + c.phone + ' ' + (c.company || '') + ' ' + (c.interest || '') + ' ' + (c.email || '')).toLowerCase().includes(q)) && (!F.temp || c.temp === F.temp) && (!F.source || c.source === F.source) && (!F.owner || c.owner === F.owner) && (!F.stage || c.stage === F.stage) && (!F.priority || c.priority === F.priority));
  const key = (c) => ({ name: c.name.toLowerCase(), company: (c.company || '~').toLowerCase(), stage: C.STAGES.findIndex((s) => s[0] === c.stage), priority: { High: 3, Medium: 2, Low: 1 }[c.priority] || 0, value: +c.value || 0, owner: c.owner || '', last: C.lastMsg(c) ? C.lastMsg(c).t : 0, next: (C.nextFu(c) || {}).due || 9e15 })[so.k];
  list.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * so.d; });
  const pages = Math.max(1, Math.ceil(list.length / PER)); UI.cpage = Math.min(Math.max(1, UI.cpage || 1), pages); const pl = list.slice((UI.cpage - 1) * PER, UI.cpage * PER);
  const sel = UI.sel.filter((id) => list.some((c) => c.id === id));
  const setF = (k, v) => { UI.cf = Object.assign({}, UI.cf, { [k]: v }); UI.sel = []; C.render(); };
  const Sl = ({ k, l, opts }) => <select className="input !w-auto max-md:flex-1 max-md:min-w-[45%]" aria-label={l} value={F[k] || ''} onChange={(e) => setF(k, e.target.value)}><option value="">{l}</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>;
  const Th = ({ k, l }) => <th><button type="button" className={cx('inline-flex gap-1 items-center bg-transparent border-0 p-0 uppercase tracking-[inherit] text-inherit font-inherit', so.k === k && 'text-ink')} onClick={() => C.setUI({ csort: { k, d: so.k === k ? -so.d : 1 } })}>{l}<span className={cx('text-[10px]', so.k === k ? 'text-brand' : 'opacity-45')}>{so.k === k ? (so.d > 0 ? '▲' : '▼') : '↕'}</span></button></th>;
  const toggle = (id, on) => { UI.sel = on ? [...new Set([...UI.sel, id])] : UI.sel.filter((x) => x !== id); C.render(); };
  return (
    <>
      <div className="flex justify-between items-center gap-3.5 flex-wrap mb-3.5">
        <div className="flex gap-2 flex-wrap flex-1">
          <SearchInput className="min-w-[240px] flex-[0_1_300px] max-md:flex-[1_1_100%]" value={UI.cq || ''} onChange={(v) => C.setUI({ cq: v, cpage: 1 })} placeholder="Search name, phone, company" aria-label="Search contacts" />
          <Sl k="stage" l="All stages" opts={C.STAGES.map((x) => [x[0], x[1]])} />
          <Sl k="priority" l="Any priority" opts={[['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low']]} />
          <Sl k="source" l="All sources" opts={C.SOURCES.map((s) => [s, s])} />
          {!C.salesMe() && <Sl k="owner" l="All owners" opts={S.team.map((u) => [u.n, u.n])} />}
          {Object.values(F).some(Boolean) && <Btn sm ghost onClick={() => C.setUI({ cf: {} })}>Clear filters</Btn>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Btn icon="upload" onClick={() => C.openModal('importContacts')}>Import</Btn>
          <Btn icon="dl" onClick={() => C.openModal('exportContacts', {})}>Export CSV</Btn>
          <Btn pri icon="plus" onClick={() => C.openModal('contactForm', {})}>Add contact</Btn>
        </div>
      </div>
      {sel.length > 0 && (
        <div className="sticky top-0 z-[5] flex gap-2 items-center flex-wrap bg-brand-ink text-white px-3.5 py-2.5 rounded-xl mb-3 [&_.btn]:!bg-white/10 [&_.btn]:!text-white [&_.btn]:!border-white/25">
          <b className="text-[13px]">{sel.length} selected</b>
          <Btn sm onClick={() => bulkMode('auto')}>Auto follow-up</Btn><Btn sm onClick={() => bulkMode('manual')}>Manual follow-up</Btn>
          <Btn sm onClick={() => C.openModal('bulkTag')}>Add tag</Btn>{!C.salesMe() && <Btn sm onClick={() => C.openModal('bulkOwner')}>Assign owner</Btn>}
          <Btn sm icon="dl" onClick={() => C.openModal('exportContacts', { ids: sel })}>Export</Btn><span className="flex-1" /><Btn sm onClick={() => C.setUI({ sel: [] })}>Clear</Btn>
        </div>
      )}
      {/* desktop table */}
      <div className="tbl-wrap max-md:hidden">
        <table className="tbl">
          <thead><tr><th className="w-9"><input type="checkbox" className="accent-brand" aria-label="Select all" checked={!!sel.length && sel.length === list.length} onChange={(e) => C.setUI({ sel: e.target.checked ? list.map((c) => c.id) : [] })} /></th>
            <Th k="name" l="Contact" /><Th k="company" l="Company" /><Th k="stage" l="Stage" /><Th k="priority" l="Priority" /><Th k="value" l="Value" /><Th k="owner" l="Owner" /><Th k="next" l="Next follow-up" /><Th k="last" l="Last contact" /><th /></tr></thead>
          <tbody>
            {pl.map((c) => { const nf = C.nextFu(c), lm = C.lastMsg(c); return (
              <tr key={c.id}>
                <td><input type="checkbox" className="accent-brand" aria-label={`Select ${c.name}`} checked={sel.includes(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} /></td>
                <td><div className="flex items-center gap-2.5"><Av c={c} sm /><div><button type="button" className="link" onClick={() => A.openContact(c.id)}>{c.name}</button><span className="text-muted text-xs block">{c.phone} · {c.source}</span></div></div></td>
                <td className="text-[13px]">{c.company || '—'}</td><td><StagePill s={c.stage} /></td><td><PrioPill p={c.priority} /></td>
                <td className="text-[13px]"><b>{c.value ? C.money(c.value) : '—'}</b></td><td className="text-[13px]">{(c.owner || '').split(' ')[0] || '—'}</td>
                <td className={cx('text-[13px]', nf && nf.due < Date.now() && 'text-danger font-bold')}>{nf ? C.fmtDT(nf.due) : '—'}</td><td className="text-[13px] text-muted">{lm ? C.relDay(lm.t) : '—'}</td>
                <td className="whitespace-nowrap"><div className="flex gap-1 justify-end">
                  <IconBtn sm icon="inbox" label={`Chat with ${c.name}`} onClick={() => A.openChat(c.id)} />
                  <IconBtn sm icon="edit" label={`Edit ${c.name}`} onClick={() => C.openModal('contactForm', { id: c.id })} />
                  <IconBtn sm icon="trash" label={`Delete ${c.name}`} onClick={() => C.deleteContact(c.id)} />
                </div></td>
              </tr>); })}
            {!pl.length && <tr><td colSpan={10}><Empty>No contacts match. <Btn sm onClick={() => C.setUI({ cf: {}, cq: '' })}>Clear filters</Btn></Empty></td></tr>}
          </tbody>
        </table>
      </div>
      {/* mobile cards */}
      <div className="md:hidden grid gap-2.5">
        {pl.map((c) => { const nf = C.nextFu(c); return (
          <div key={c.id} className="card !p-3.5 flex gap-3 items-start">
            <input type="checkbox" className="accent-brand mt-3" aria-label={`Select ${c.name}`} checked={sel.includes(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} />
            <Av c={c} />
            <div className="flex-1 min-w-0">
              <button type="button" className="link truncate block max-w-full" onClick={() => A.openContact(c.id)}>{c.name}</button>
              <div className="text-xs text-muted truncate">{c.phone} · {c.source}{c.company ? ' · ' + c.company : ''}</div>
              <div className="flex gap-1.5 flex-wrap items-center mt-1.5"><StagePill s={c.stage} /><PrioPill p={c.priority} />{c.value ? <b className="text-[13px]">{C.money(c.value)}</b> : null}</div>
              {nf && <div className={cx('text-xs mt-1', nf.due < Date.now() ? 'text-danger font-bold' : 'text-muted')}>Next: {C.fmtDT(nf.due)}</div>}
            </div>
            <div className="flex flex-col gap-1"><IconBtn sm icon="inbox" label="Chat" onClick={() => A.openChat(c.id)} /><IconBtn sm icon="edit" label="Edit" onClick={() => C.openModal('contactForm', { id: c.id })} /></div>
          </div>); })}
        {!pl.length && <Empty className="card">No contacts match.</Empty>}
      </div>
      <div className="flex justify-between items-center gap-2.5 flex-wrap mt-3">
        <span className="text-[13px] text-muted">Showing {list.length ? (UI.cpage - 1) * PER + 1 : 0}–{Math.min(UI.cpage * PER, list.length)} of {list.length}</span>
        <div className="flex gap-1 flex-wrap">
          <Btn sm disabled={UI.cpage <= 1} onClick={() => C.setUI({ cpage: UI.cpage - 1 })}>‹ Prev</Btn>
          {Array.from({ length: pages }, (_, i) => <Btn key={i} sm pri={UI.cpage === i + 1} onClick={() => C.setUI({ cpage: i + 1 })}>{i + 1}</Btn>)}
          <Btn sm disabled={UI.cpage >= pages} onClick={() => C.setUI({ cpage: UI.cpage + 1 })}>Next ›</Btn>
        </div>
      </div>
    </>
  );
}
