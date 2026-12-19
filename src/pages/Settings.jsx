import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { NAV, ROLES, digits, normPhone, roleCan } from '../lib/logic.js';
import { Card, Chip, Tabs } from '../components/ui.jsx';

const STABS = [['org', 'Organisation'], ['users', 'Users & permissions'], ['disp', 'Call dispositions'], ['notify', 'Notifications'], ['comp', 'Compliance'], ['sec', 'Security']];

export default function Settings() {
  const { st, up, toast } = useStore();
  const [tab, setTab] = useState('org');
  const [inv, setInv] = useState({ name: '', email: '', role: 'executive' }); const [dnd, setDnd] = useState('');
  const S = st.settings;
  const get = (p) => p.split('.').reduce((o, k) => o?.[k], S);
  const set = (p, v) => up((d) => { const ks = p.split('.'); let o = d.settings; ks.slice(0, -1).forEach((k) => (o = o[k])); o[ks.at(-1)] = v; if (p === 'org.name') d.org = v; });
  const fld = (p, label, type = 'text', extra = {}) => type === 'check'
    ? <label key={p} className="flex gap-2 items-center font-medium"><input type="checkbox" className="check" checked={!!get(p)} onChange={(e) => { set(p, e.target.checked); up((d) => audit(d, 'Changed setting ' + p)); }} />{label}</label>
    : <label key={p} className="label">{label}<input className="input" type={type} value={get(p) ?? ''} onChange={(e) => set(p, type === 'number' ? +e.target.value : e.target.value)} {...extra} /></label>;
  const sel = (p, label, opts) => <label key={p} className="label">{label}<select className="input" value={get(p)} onChange={(e) => set(p, e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>;
  const pages = NAV.flatMap((g) => g[1]);

  return (
    <>
      <div className="card !py-0 mb-4"><Tabs tabs={STABS} value={tab} onChange={setTab} className="!border-0" /></div>

      {tab === 'org' && <div className="card grid gap-3 max-w-[760px]">
        {fld('org.name', 'Organisation name')}
        <div className="grid-auto">{sel('org.industry', 'Industry', ['Financial services', 'Healthcare', 'E-commerce', 'Real estate', 'Education', 'Insurance', 'Other'])}{sel('org.size', 'Team size', ['1–10', '11–50', '51–200', '200+'])}{sel('org.tz', 'Time zone', ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York'])}</div>
        {fld('org.site', 'Website', 'url')}
        <p className="small m-0">Phone numbers are managed in <a href="#inbound" className="text-brand-text font-semibold">Inbound calling</a>; API keys in <a href="#developers" className="text-brand-text font-semibold">Webhooks & API keys</a>.</p>
      </div>}

      {tab === 'users' && <>
        <div className="grid lg:grid-cols-2 gap-4 mb-4">
          <Card title="Team members">
            <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>
              {st.members.map((m, i) => <tr key={m.email}><td><b>{m.name}</b></td><td>{m.email}</td>
                <td><select value={m.role} aria-label="Role" onChange={(e) => up((d) => { d.members[i].role = e.target.value; audit(d, `Changed ${m.name}'s role to ${ROLES[e.target.value].n}`); })}>{Object.entries(ROLES).filter(([k]) => k !== 'superadmin' || m.role === 'superadmin').map(([k, r]) => <option key={k} value={k}>{r.n}</option>)}</select></td>
                <td><Chip tone={m.status === 'Active' ? 'ok' : 'warn'}>{m.status}</Chip></td></tr>)}
            </tbody></table></div>
          </Card>
          <form className="card grid gap-2.5 content-start" onSubmit={(e) => { e.preventDefault(); if (st.members.some((m) => m.email === inv.email)) return toast('Already a member'); up((d) => { d.members.push({ name: inv.name.trim(), email: inv.email.trim(), role: inv.role, status: 'Invited' }); audit(d, 'Invited ' + inv.email); }); setInv({ name: '', email: '', role: 'executive' }); toast('Invite created (email is sent by the backend)'); }}>
            <h2 className="text-[19px]">Invite someone</h2>
            <label className="label">Name<input className="input" required value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} /></label>
            <label className="label">Email<input className="input" type="email" required value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} /></label>
            <label className="label">Role<select className="input" value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value })}>{Object.entries(ROLES).filter(([k]) => k !== 'superadmin').map(([k, r]) => <option key={k} value={k}>{r.n}</option>)}</select></label>
            <button className="btn btn-primary">Send invite</button>
          </form>
        </div>
        <Card title="What each role can open">
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Page</th>{Object.values(ROLES).map((r) => <th key={r.n} className="!text-center">{r.n}</th>)}</tr></thead><tbody>
            {pages.map(([h, l]) => <tr key={h}><td className="font-semibold">{l}</td>{Object.entries(ROLES).map(([k, r]) => <td key={k} className="text-center">{roleCan(k, h) ? (r.ro ? <Chip>View</Chip> : <Chip tone="ok">Edit</Chip>) : <span className="small">–</span>}</td>)}</tr>)}
          </tbody></table></div>
          <p className="small mb-0">Calling executives also only see leads, follow-ups and calls assigned to them. Every role only sees its own organisation's data (row-level security in the database).</p>
        </Card>
      </>}

      {tab === 'disp' && <div className="card grid gap-2 max-w-[640px]">
        <p className="small m-0">Executives pick one of these after each call. Ticked ones count as a successful conversation in analytics.</p>
        {S.disp.map((d, i) => <div key={i} className="flex gap-2 items-center">
          <input className="input" value={d.n} aria-label="Disposition name" onChange={(e) => up((x) => { x.settings.disp[i].n = e.target.value; })} />
          <label className="flex gap-1.5 items-center font-medium text-[13px] shrink-0"><input type="checkbox" className="check" checked={d.pos} onChange={(e) => up((x) => { x.settings.disp[i].pos = e.target.checked; })} />Success</label>
          <button className="btn btn-sm shrink-0" aria-label="Remove" onClick={() => up((x) => { x.settings.disp.splice(i, 1); })}>✕</button></div>)}
        <button className="btn" onClick={() => up((x) => { x.settings.disp.push({ n: 'New disposition', pos: false }); })}>+ Add disposition</button>
      </div>}

      {tab === 'notify' && <div className="card grid gap-2.5 max-w-[640px]">
        {[['notify.lowCredit', 'Low credit balance'], ['notify.missed', 'Missed inbound calls'], ['notify.transfer', 'AI hands a call to me'], ['notify.reminders', 'Follow-up reminders 15 minutes before'], ['notify.failedWebhook', 'Webhook deliveries failing'], ['notify.daily', 'Daily summary at 7 pm']].map(([p, l]) => fld(p, l, 'check'))}
        {sel('notify.channel', 'Send by', ['Email', 'WhatsApp', 'Email and WhatsApp', 'In-app only'])}
      </div>}

      {tab === 'comp' && <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Calling rules">
          <div className="grid gap-2.5">
            <div className="grid-auto">{fld('comp.from', 'Earliest call time', 'time')}{fld('comp.to', 'Latest call time', 'time')}</div>
            {fld('comp.consent', 'Only call contacts who have given consent', 'check')}{fld('comp.aiDisclose', 'Tell people they are speaking with an AI', 'check')}
            <label className="label">Opening disclosure<textarea className="input" rows={2} value={S.comp.disclose} onChange={(e) => set('comp.disclose', e.target.value)} /></label>
            {fld('comp.retention', 'Keep recordings for (days)', 'number', { min: 7, max: 3650 })}{fld('comp.delRec', 'Delete recordings automatically after that', 'check')}
            <p className="small m-0">Check TRAI rules for commercial calls (number series, registered headers, calling categories) and DPDP Act duties with your lawyer and telecom provider. This is not legal advice.</p>
          </div>
        </Card>
        <Card title="Do Not Call list">
          <form className="flex gap-2 mb-2" onSubmit={(e) => { e.preventDefault(); const n = normPhone(dnd); if (!n) return toast('Enter a valid 10-digit mobile number'); up((d) => { if (!d.settings.comp.dnd.includes(n)) d.settings.comp.dnd.push(n); d.contacts.forEach((c) => { if (digits(c.phone) === digits(n)) c.status = 'DND'; }); audit(d, 'Added ' + n + ' to DND'); }); setDnd(''); }}>
            <input className="input" placeholder="+91 98xxx xxxxx" value={dnd} onChange={(e) => setDnd(e.target.value)} aria-label="Number" /><button className="btn btn-primary shrink-0">Add</button></form>
          {S.comp.dnd.map((n, i) => <div key={n} className="flex justify-between items-center py-2 border-b border-line"><b>{n}</b><button className="btn btn-sm" onClick={() => up((d) => { d.settings.comp.dnd.splice(i, 1); audit(d, 'Removed ' + n + ' from DND'); })}>Remove</button></div>)}
          <p className="small mb-0">Numbers here are skipped by campaigns, the dialer and follow-ups. Sync with the national DND registry through your telephony provider.</p>
        </Card>
      </div>}

      {tab === 'sec' && <div className="card grid gap-2.5 max-w-[640px]">
        {fld('sec.twofa', 'Require 2-step verification for everyone', 'check')}{fld('sec.session', 'Sign out after inactivity (minutes)', 'number', { min: 5, max: 480 })}{fld('sec.pwdLen', 'Minimum password length', 'number', { min: 8, max: 64 })}
        {sel('sec.download', 'Who can download recordings', ['Owner and admins', 'Managers and above', 'Nobody'])}
        <label className="label">Allowed IP addresses (one per line, blank = any)<textarea className="input" rows={3} value={S.sec.ips} onChange={(e) => set('sec.ips', e.target.value)} /></label>
        <p className="small m-0">Provider keys are encrypted on the server and never sent to the browser. Every change here is written to the audit log.</p>
      </div>}
    </>
  );
}
