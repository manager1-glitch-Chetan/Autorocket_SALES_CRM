import React, { useState } from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Av, IconBtn, St, Seg, Toggle, Table, Empty, cx } from '../../components/ui.jsx';

const { UI } = C;

function PlanCard() {
  const t = C.curTenant(); if (!t) return null; const S = C.S; const p = C.planOf(t), u = t.usage;
  const live = { contacts: Math.max(u.contacts, S.contacts.length), ai: u.ai + S.contacts.reduce((a, c) => a + c.msgs.filter((m) => m.dir === 'ai').length, 0), pages: Math.max(u.pages, (S.pages || []).length), users: Math.max(u.users, S.team.length) };
  const Meter = ({ v, max, l }) => { const pc = Math.min(100, Math.round((v / max) * 100)); return (
    <div className="min-w-[110px]"><div className="flex justify-between text-[13px]"><span className="text-muted">{l}</span><b>{pc}%</b></div><div className="text-xs text-muted">{v.toLocaleString('en-IN')} / {max.toLocaleString('en-IN')}</div>
      <div className="h-1.5 rounded-md bg-surface2 border border-line overflow-hidden mt-[3px]"><i className="block h-full" style={{ width: pc + '%', background: pc > 85 ? 'var(--danger)' : pc > 65 ? 'var(--warm)' : 'var(--ok)' }} /></div></div>); };
  return (
    <div className="card mb-4" style={{ borderTop: `4px solid ${p.color}` }}>
      <div className="card-head"><div><h3>Your plan: {p.name}</h3><span className="text-[13px] text-muted">{C.money(p.price)}/month · {t.status === 'trial' ? `trial ends ${C.dShort(t.expires)}` : `renews ${C.dShort(t.expires)}`}</span></div><Btn pri className="ml-auto" onClick={() => C.openModal('plans')}>Upgrade</Btn></div>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
        <Meter v={live.ai} max={p.ai} l="AI replies" /><Meter v={live.contacts} max={p.contacts} l="Contacts" /><Meter v={live.pages} max={p.pages} l="Landing pages" /><Meter v={live.users} max={p.users} l="Team users" />
      </div>
    </div>
  );
}

function Business() {
  const S = C.S; const B = S.biz || {}; const [f, setF] = useState({ ...B, hours: [...(B.hours || ['10:00', '20:00'])] });
  return (
    <div className="card">
      <div className="card-head"><h3>Business profile</h3><span className="text-muted text-[13px] ml-auto">Shown on landing pages, invoices and WhatsApp profile</span></div>
      <div className="grid md:grid-cols-2 gap-x-3">
        {[['name', 'Business name'], ['industry', 'Industry'], ['email', 'Business email'], ['website', 'Website'], ['address', 'Address'], ['city', 'City'], ['gstin', 'GSTIN (optional)']].map(([k, l]) => (
          <div key={k}><label className="lbl" htmlFor={'bz-' + k}>{l}</label><input className="input" id={'bz-' + k} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>))}
        <div><label className="lbl">Working hours</label><div className="flex gap-2.5 items-center"><input className="input" type="time" aria-label="Opens" value={f.hours[0]} onChange={(e) => setF({ ...f, hours: [e.target.value, f.hours[1]] })} /><span>to</span><input className="input" type="time" aria-label="Closes" value={f.hours[1]} onChange={(e) => setF({ ...f, hours: [f.hours[0], e.target.value] })} /></div></div>
      </div>
      <div className="flex justify-end mt-3.5"><Btn pri onClick={() => { const v = { ...f }; Object.keys(v).forEach((k) => { if (typeof v[k] === 'string') v[k] = v[k].trim(); }); if (!v.name) { C.toast('Business name is required.'); return; } S.biz = v; S.agent.business = v.name; const t = C.curTenant(); if (t) { t.business = v.name; C.savePlatform(); } C.save(); C.render(); C.toast('Business profile saved'); }}>Save profile</Btn></div>
    </div>
  );
}

function Team() {
  const S = C.S; const t = C.curTenant(); const lim = t ? C.planOf(t).users : 5;
  return (
    <div className="card">
      <div className="card-head"><h3>Team & roles</h3><span className="text-muted text-[13px]">{S.team.length} of {lim} seats</span><Btn pri icon="plus" className="ml-auto" onClick={() => { if (S.team.length >= lim) { C.toast(`Your plan allows ${lim} users. Upgrade to add more.`); return; } C.openModal('invite'); }}>Invite</Btn></div>
      <Table wrapClass="!shadow-none" head={['Member', 'Role', 'Open chats', 'Status', '']}>
        {S.team.map((u, i) => (
          <tr key={u.n}><td><div className="flex items-center gap-2.5"><Av c={{ name: u.n }} sm /><b className="text-[13px] whitespace-nowrap">{u.n}</b></div></td>
            <td><select className="input !w-auto" aria-label="Role" disabled={u.r === 'Owner'} value={u.r} onChange={(e) => { u.r = e.target.value; C.save(); C.render(); C.toast('Role updated'); }}>{['Owner', 'Admin', 'Manager', 'Sales', 'Support', 'Claims'].map((r) => <option key={r}>{r}</option>)}</select></td>
            <td>{S.contacts.filter((c) => c.assignee === u.n && c.cstatus !== 'resolved').length}</td><td><St s={u.on ? 'done' : 'cancelled'}>{u.on ? 'Online' : 'Invited / offline'}</St></td>
            <td>{u.r !== 'Owner' && <IconBtn sm icon="trash" label={`Remove ${u.n}`} onClick={() => C.openModal('confirm', { title: 'Remove ' + u.n + '?', text: `${u.n} loses access. Their ${S.contacts.filter((c) => c.assignee === u.n).length} chats become unassigned.`, ok: 'Remove', run: () => { S.contacts.forEach((c) => { if (c.assignee === u.n) c.assignee = ''; }); S.team.splice(i, 1); C.save(); C.render(); C.toast('Member removed'); } })} />}</td></tr>
        ))}
      </Table>
      <h4 className="text-sm mt-4 mb-2">What each role can do</h4>
      <Table wrapClass="!shadow-none" head={['Permission', 'Owner', 'Admin', 'Manager', 'Sales', 'Support']}>
        {[['Reply to chats', 1, 1, 1, 1, 1], ['See all chats', 1, 1, 1, 0, 0], ['Edit AI agent', 1, 1, 0, 0, 0], ['Campaigns & automations', 1, 1, 1, 0, 0], ['Billing & plan', 1, 0, 0, 0, 0]].map((r) => <tr key={r[0]}><td className="text-[13px]">{r[0]}</td>{r.slice(1).map((x, i) => <td key={i}>{x ? '✓' : '—'}</td>)}</tr>)}
      </Table>
    </div>
  );
}

function RoutingMsg() {
  const S = C.S; const R = S.routing; const [v, setV] = useState(R.msg); const u = C.sellers()[0] || S.team[0];
  return (
    <div className="card mt-4">
      <div className="card-head"><h3>Message sent to the customer</h3><Btn sm className="ml-auto" onClick={() => { R.msg = C.DEF_MSG; setV(C.DEF_MSG); C.save(); C.render(); C.toast('Default message restored'); }}>Default</Btn></div>
      <div className="grid lg:grid-cols-2 gap-3.5">
        <div><textarea className="input !text-[13px]" rows={11} value={v} onChange={(e) => setV(e.target.value)} /><p className="hint">Variables: {'{name} {business} {sp_name} {sp_phone} {sp_email} {source} {interest}'}</p><Btn pri onClick={() => C.rtSave(v.trim())}>Save message</Btn></div>
        <div><label className="lbl !mt-0">Preview</label><div className="whitespace-pre-wrap bg-ok-soft rounded-xl p-3 text-[13px]">{u ? C.fillRouting(v, { name: 'Kiran Sahu', source: 'IndiaMART', interest: 'Dashcam' }, u) : ''}</div></div>
      </div>
    </div>
  );
}
function Routing() {
  const S = C.S; const R = C.rState(); const L = C.sellers(); const w = R.when || 'ready';
  const save = () => { C.save(); C.render(); };
  return (<>
    <div className="card">
      <div className="card-head"><h3>Lead auto-assign</h3>{!C.salesMe() && <Btn sm pri icon="play" onClick={() => C.openModal('flowTest')}>Test the flow</Btn>}<St s={R.on ? 'done' : 'draft'} className="ml-auto">{R.on ? 'On' : 'Off'}</St></div>
      <div className="grid gap-3">
        <div><label className="lbl !mt-0">Hand over to a sales person when</label>
          <Seg value={w} onChange={(x) => { R.when = x; save(); C.toast(x === 'ready' ? 'Leads go to sales once the customer is ready to buy' : 'Leads go to sales at the score threshold'); }} options={[['ready', 'Customer is ready to buy (recommended)'], ['score', 'AI score reaches the threshold']]} />
          <p className="hint !mt-1.5">{w === 'ready' ? 'The AI handles pre-sales — answers, pitches, handles objections and asks for the booking. Once the customer agrees, the lead goes to sales with a confirmation message.' : 'The lead goes to sales as soon as the AI score reaches the threshold below.'}</p></div>
        <label className="flex items-center gap-2 text-[13px] cursor-pointer"><Toggle checked={R.greet} onChange={(v) => { R.greet = v; save(); }} label="AI auto chat" />AI starts a chat as soon as a new lead arrives</label>
        <label className="flex items-center gap-2 text-[13px] cursor-pointer"><Toggle checked={R.on} onChange={(v) => { R.on = v; save(); }} label="Auto assign" />Auto-assign interested leads to a sales person and send the customer their details</label>
        <div className={cx('grid gap-2.5 items-center text-sm md:grid-cols-[230px_1fr_52px] grid-cols-[1fr_52px]', w === 'ready' && 'opacity-50')}><label className="max-md:col-span-2">Treat as interested when AI score ≥</label><input type="range" min="20" max="90" step="5" value={R.minScore} aria-label="Minimum score" className="accent-brand" onChange={(e) => { R.minScore = +e.target.value; save(); }} /><b>{R.minScore}</b></div>
        <p className="hint !m-0">…or when the lead reaches Qualified, Proposal or Won, or turns Hot.</p>
      </div>
    </div>
    <div className="card mt-4">
      <div className="card-head"><h3>Sales persons</h3><span className="text-muted text-[13px] ml-auto">Leads are shared in turn (round robin)</span></div>
      <Table wrapClass="!shadow-none" head={['Gets leads', 'Name', 'Role', 'Phone (sent to customer)', 'Email', 'Assigned', 'Login']}>
        {S.team.map((u) => { const ex = C.staffLoginFor(u); return (
          <tr key={u.n}><td><input type="checkbox" className="accent-brand" aria-label={`${u.n} gets leads`} checked={!!u.leads} onChange={(e) => { u.leads = e.target.checked; save(); C.toast('Saved'); }} /></td><td><b className="text-[13px] whitespace-nowrap">{u.n}</b></td><td className="text-[13px]">{u.r}</td>
            <td><input className="input min-w-[130px]" placeholder="+91 …" defaultValue={u.phone || ''} onBlur={(e) => { if (e.target.value.trim() !== (u.phone || '')) { u.phone = e.target.value.trim(); C.save(); C.toast('Saved'); } }} /></td>
            <td><input className="input min-w-[170px]" placeholder="name@business.in" defaultValue={u.email || ''} onBlur={(e) => { if (e.target.value.trim() !== (u.email || '')) { u.email = e.target.value.trim(); C.save(); C.toast('Saved'); } }} /></td>
            <td>{S.contacts.filter((c) => c.assignee === u.n).length}</td>
            <td className="whitespace-nowrap">{u.r === 'Owner' ? <span className="text-xs text-muted">Owner login</span> : <>{ex && <St s="done">Active</St>} <Btn sm onClick={() => C.openModal('staffLogin', { n: u.n })}>{ex ? 'Edit' : 'Create login'}</Btn></>}</td></tr>); })}
      </Table>
      {!L.length && <p className="hint text-danger">No one is set to get leads — leads will go to the Owner.</p>}
    </div>
    <RoutingMsg />
  </>);
}

function Integrations() {
  const S = C.S; C.igState(); const I2 = S.integ2; const on = C.IG.filter((x) => x.k !== 'gsheet' && I2[x.k].on).length; const R = I2._reports; const last = R[0]; const gx = C.IGK('gsheet');
  const Ic = ({ x }) => <div className="w-9 h-9 rounded-[10px] grid place-items-center text-lg flex-none" style={{ background: x.c + '22', color: x.c }} aria-hidden="true">{x.ic}</div>;
  return (
    <div className="card">
      <div className="card-head"><h3>Lead source integrations</h3><span className="text-muted text-[13px] ml-auto">{on} of {C.IG.length - 1} connected</span><Btn sm onClick={() => C.igSyncAll()}>Sync all</Btn></div>
      <p className="text-[13px] text-muted mb-3">Leads from every platform arrive in Contacts tagged with their source, and the AI scores each one.</p>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(250px,100%),1fr))' }}>
        <div className="border border-line rounded-xl p-3.5 bg-surface flex flex-col gap-2 col-span-full">
          <div className="flex items-center gap-2.5"><Ic x={gx} /><div className="flex-1"><b>Google Sheet import</b><div className="text-xs text-muted">Imported: {R.reduce((t, r) => t + r.ok, 0)} · {R.length} upload{R.length === 1 ? '' : 's'}</div></div><St s={I2.gsheet.on || R.length ? 'done' : 'draft'}>{I2.gsheet.on || R.length ? 'Active' : 'Not used yet'}</St></div>
          <div className="grid gap-2.5 mt-1" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
            {[['Step 1', 'Download the template', 'A CSV with fixed columns — open it in Google Sheets or Excel.', <Btn sm pri icon="dl" onClick={() => C.saveFile('lead-import-format.csv', C.tplCSV())}>Download template</Btn>],
              ['Step 2', 'Fill it in the same format', 'Don’t rename or reorder columns. Name and Phone are required.', <Btn sm onClick={() => C.openModal('igHelp')}>View columns</Btn>],
              ['Step 3', 'Upload → get the import report', 'Upload a CSV (.csv) or Excel (.xlsx) file.', <Btn sm pri icon="upload" onClick={() => C.openModal('igUpload')}>Upload sheet</Btn>]].map(([n, b, d, btn]) => (
              <div key={n} className="border border-dashed border-line rounded-[10px] p-3 flex flex-col gap-2 items-start"><span className="text-[11px] font-bold text-muted uppercase tracking-[.04em]">{n}</span><b className="text-[13px]">{b}</b><span className="text-xs text-muted">{d}</span>{btn}</div>))}
          </div>
          {last && <div className="flex flex-wrap gap-2 items-center mt-1"><span className="text-[13px]">Last import <b>{C.agoS(last.at)}</b> · <span className="text-ok">{last.ok} imported</span> · {last.dup} duplicate · <span className="text-danger">{last.err} error</span></span><Btn sm onClick={() => C.openModal('igReport', { R: last })}>View report</Btn>{R.length > 1 && <Btn sm ghost onClick={() => C.openModal('igReports')}>All reports</Btn>}</div>}
        </div>
        {C.IG.filter((x) => x.k !== 'gsheet').map((x) => { const s = I2[x.k]; const sub = s.on ? Object.values(s.cfg).filter((v) => v && typeof v === 'string' && !/^[a-z0-9]{10}$/.test(v))[0] || '' : ''; return (
          <div key={x.k} className="border border-line rounded-xl p-3.5 bg-surface flex flex-col gap-2">
            <div className="flex items-center gap-2.5"><Ic x={x} /><div className="min-w-0 flex-1"><b className="text-[13px]">{x.n}</b>{sub && <div className="text-xs text-muted truncate">{sub}</div>}</div><St s={s.on ? 'done' : 'draft'}>{s.on ? 'Connected' : 'Off'}</St></div>
            <p className="text-[13px] text-muted">{x.d}</p>
            <div className="flex gap-3 text-xs text-muted flex-wrap"><span>Leads: <b className="text-ink2">{C.srcCount(x.src)}</b></span><span>Last sync: <b className="text-ink2">{s.on ? C.agoS(s.last) : '—'}</b></span></div>
            <div className="flex flex-wrap gap-1.5 mt-auto"><Btn sm pri={!s.on} onClick={() => C.openModal('igCfg', { k: x.k })}>{s.on ? 'Configure' : 'Connect'}</Btn>
              {s.on && <><Btn sm onClick={() => { C.doSync(x.k); C.save(); C.render(); }}>Sync now</Btn><Btn sm ghost onClick={() => C.openModal('confirm', { title: 'Disconnect ' + x.n + '?', text: `New leads will stop coming from ${x.n}. Existing leads stay in Contacts.`, ok: 'Disconnect', run: () => C.igOff(x.k) })}>Disconnect</Btn></>}</div>
          </div>); })}
      </div>
    </div>
  );
}

function AiSettings() {
  const S = C.S;
  return (
    <div className="card">
      <div className="card-head"><h3>AI agent settings</h3><Btn className="ml-auto" onClick={() => A.nav('agent')}>Open full AI Agent page</Btn></div>
      <label className="flex items-center gap-2 text-[13px] cursor-pointer"><Toggle checked={S.agent.live} label="AI live" onChange={(v) => { S.agent.live = v; C.save(); C.render(); C.toast(v ? `<b>${C.esc(S.agent.name)}</b> is replying again` : 'AI paused — your team replies to all chats'); }} />{S.agent.name} replies automatically on WhatsApp</label>
      <div className="grid gap-2.5 items-center text-sm mt-3.5 md:grid-cols-[220px_1fr_52px] grid-cols-[1fr_52px]"><label className="max-md:col-span-2">Hand over to team below confidence</label><input type="range" min="20" max="90" value={S.agent.threshold} className="accent-brand" aria-label="Confidence threshold" onChange={(e) => { S.agent.threshold = +e.target.value; C.save(); C.render(); }} /><b>{S.agent.threshold}%</b></div>
      <label className="lbl">Follow-up default for new customers</label>
      <Seg value={S.settings.fuDefault} onChange={(m) => { S.settings.fuDefault = m; C.save(); C.render(); }} options={[['auto', 'Auto'], ['manual', 'Manual']]} />
      <p className="hint">AI replies are written by the built-in rule engine from your products, FAQs and knowledge base.</p>
    </div>
  );
}
function Data() {
  return (
    <div className="card">
      <div className="card-head"><h3>Your data</h3><span className="pill ml-auto">Saved in the cloud</span></div>
      <p className="text-[13px]">Everything in this workspace is saved to your secure database and is available on every device you sign in from. Download a copy any time.</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <Btn icon="dl" onClick={() => C.saveFile(`autorocket-workspace-${C.dayKey(Date.now())}.json`, JSON.stringify(C.S, null, 1))}>Export workspace (JSON)</Btn>
        <Btn icon="dl" onClick={() => C.openModal('exportContacts', {})}>Export contacts (CSV)</Btn>
      </div>
    </div>
  );
}

export default function Settings() {
  const sec = UI.sset || 'business';
  const body = sec === 'team' ? <Team /> : sec === 'routing' ? <Routing /> : sec === 'integrations' ? <Integrations /> : sec === 'ai' ? <AiSettings /> : sec === 'data' ? <Data /> : <Business key={C.S.biz && C.S.biz.name} />;
  return (<>
    <PlanCard />
    <div className="grid lg:grid-cols-[220px_1fr] gap-4 items-start">
      <nav className="lg:sticky lg:top-0 bg-surface border border-line rounded-xl p-1.5 flex lg:grid gap-0.5 overflow-x-auto no-scrollbar" aria-label="Settings sections">
        {C.SETS.map(([k, l, ic]) => (
          <button key={k} type="button" onClick={() => C.setUI({ sset: k })} className={cx('flex gap-2.5 items-center px-2.5 py-[9px] rounded-lg text-sm whitespace-nowrap border-0 text-left', sec === k ? 'bg-brand-soft text-brand-ink font-semibold' : 'bg-transparent text-ink2 font-medium hover:bg-surface2')}>
            <span aria-hidden="true">{ic}</span>{l}</button>
        ))}
      </nav>
      <div className="min-w-0">{body}</div>
    </div>
  </>);
}
