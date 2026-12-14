import React, { useState } from 'react';
import * as C from '../lib/core.js';
import Modal from './Modal.jsx';
import { Btn, St, Table } from '../components/ui.jsx';

const { UI } = C;

export function Invite() {
  return (
    <Modal title="Invite team member" ok="Send invite" onOk={(el) => { const n = el.querySelector('#iv-n').value.trim(); if (!n) { C.toast('Add a name.'); return false; }
      C.S.team.push({ n, r: el.querySelector('#iv-r').value, on: false, email: el.querySelector('#iv-e').value.trim() }); C.S.ob = C.S.ob || {}; C.S.ob.team = true; C.save(); C.render(); C.toast(`Invite sent to <b>${C.esc(n)}</b>`); }}>
      <label className="lbl" htmlFor="iv-n">Name</label><input className="input" id="iv-n" />
      <label className="lbl" htmlFor="iv-e">Email</label><input className="input" id="iv-e" type="email" />
      <label className="lbl" htmlFor="iv-r">Role</label><select className="input" id="iv-r"><option>Sales</option><option>Support</option><option>Manager</option></select>
    </Modal>
  );
}

export function StaffLogin({ n }) {
  const u = C.S.team.find((x) => x.n === n); C.ensureStaff(); const ex = C.staffLoginFor(u);
  return (
    <Modal title={`${ex ? 'Edit login' : 'Create login'} — ${u.n}`} ok={ex ? 'Save' : 'Create login'} alt={ex ? 'Remove login' : null}
      onAlt={() => C.staffSave(u, '', '', true)} onOk={(el) => C.staffSave(u, el.querySelector('#sl-e').value, el.querySelector('#sl-p').value)}>
      <p className="text-[13px] text-muted mt-3">{u.n} can sign in with this email and password to see only their assigned leads, chat with them and add new leads.</p>
      <label className="lbl" htmlFor="sl-e">Login email</label><input className="input" id="sl-e" type="email" defaultValue={(ex && ex.email) || u.email || ''} />
      <label className="lbl" htmlFor="sl-p">{ex ? 'New password (leave blank to keep the current one)' : 'Password'}</label><input className="input" id="sl-p" type="text" placeholder="At least 6 characters" />
    </Modal>
  );
}

export function IgCfg({ k }) {
  const x = C.IGK(k); const s = C.S.integ2[k];
  if (x.hook && !s.cfg._sec) s.cfg._sec = Math.random().toString(36).slice(2, 12);
  return (
    <Modal title={(s.on ? 'Configure ' : 'Connect ') + x.n} ok={s.on ? 'Save' : 'Connect'} onOk={(el) => { const cfg = {}; el.querySelectorAll('[data-igf]').forEach((i) => (cfg[i.dataset.igf] = i.value.trim())); return C.igSave(k, cfg); }}>
      <p className="text-[13px] text-muted mt-3">{x.d}</p>
      {x.f.map(([fk, l, ph, req]) => <div key={fk}><label className="lbl" htmlFor={'ig-' + fk}>{l}{req ? ' *' : ''}</label><input className="input" id={'ig-' + fk} data-igf={fk} placeholder={ph} defaultValue={s.cfg[fk] || ''} /></div>)}
      {k === 'website' && <><label className="lbl">Embed code — paste it before &lt;/body&gt; on your website</label><textarea className="input font-mono !text-xs" rows={3} readOnly value={`<script src="https://cdn.autorocket.in/form.js" data-id="${(C.curTenant() && C.curTenant().id) || 't1'}" async></script>`} /></>}
      {x.hook && <><label className="lbl">Webhook URL — {x.n} panel</label><input className="input font-mono !text-xs" readOnly value={C.hookUrl(k)} /><label className="lbl">Secret key</label><input className="input font-mono !text-xs" readOnly value={`ar_${k}_${s.cfg._sec}`} /></>}
      <p className="hint">Saves the connection details. Leads arrive once this source is set up to send them to your webhook.</p>
    </Modal>
  );
}

export function IgHelp() {
  const rows = [['Name', 'Yes', 'Kiran Sahu'], ['Phone', 'Yes', '+91 98000 11223 — 10-digit mobile'], ['Email', 'No', 'kiran@gmail.com'], ['City', 'No', 'Raipur (blank = Raipur)'], ['Source', 'No', C.SOURCES.filter((s) => s !== 'AI call').join(', ') + ' — blank = Google Sheet'], ['Interest', 'No', 'Dashcam'], ['Budget', 'No', '5000'], ['Tags', 'No', 'vip; repeat — separate with ;'], ['Notes', 'No', 'Any note']];
  return (
    <Modal title="Sheet template" ok="Download template" onOk={() => { C.saveFile('lead-import-format.csv', C.tplCSV()); }}>
      <div className="mt-3"><Table wrapClass="!shadow-none" head={['Column', 'Required', 'Example / rule']}>{rows.map((r) => <tr key={r[0]}><td><b className="text-[13px]">{r[0]}</b></td><td className="text-[13px]">{r[1]}</td><td className="text-[13px] text-muted">{r[2]}</td></tr>)}</Table></div>
      <p className="hint">The header row must use exactly these names in this order. The example row is skipped on import.</p>
    </Modal>
  );
}

export function IgUpload() {
  const [rows, setRows] = useState(null); const [fname, setFname] = useState(''); const [msg, setMsg] = useState('No file selected'); const [def, setDef] = useState('Google Sheet');
  return (
    <Modal title="Upload Google Sheet" ok="Upload & check" onOk={() => { if (!rows) { C.toast('Select a file first'); return false; } const R = C.runImport(rows, fname, def); setTimeout(() => C.openModal('igReport', { R }), 0); }}>
      <p className="text-[13px] text-muted mt-3">Upload the same template you got from <b>Download template</b>. In Google Sheets: File › Download › Comma-separated values (.csv).</p>
      <input type="file" className="input" accept=".csv,.txt,.xlsx,.xls" onChange={async (e) => { const f = e.target.files[0]; setRows(null); if (!f) return; setMsg('Reading…'); try { const r = await C.readRows(f); setRows(r); setFname(f.name); setMsg(`${f.name} · ${Math.max(0, r.length - 1)} rows`); } catch (err) { setMsg(/xlsx/.test(err.message) ? 'Could not read the Excel file — download the sheet as .csv and upload that.' : 'Could not read the file.'); } }} />
      <div className="hint">{msg}</div>
      <label className="lbl">If the Source column is blank, use</label>
      <select className="input" value={def} onChange={(e) => setDef(e.target.value)}>{C.SOURCES.filter((s) => s !== 'AI call').map((s) => <option key={s}>{s}</option>)}</select>
      <p className="text-[13px] mt-3">Don’t have the template? <Btn sm ghost icon="dl" onClick={() => C.saveFile('lead-import-format.csv', C.tplCSV())}>Download template</Btn></p>
    </Modal>
  );
}

const LAB = { ok: ['done', 'Imported'], dup: ['todo', 'Duplicate'], error: ['rejected', 'Error'] };
export function IgReport({ R }) {
  return (
    <Modal title="Import report" wide ok={R.rows.length ? 'Download report' : null} onOk={() => { C.saveFile(`import-report-${new Date(R.at).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`, C.reportCSV(R)); return false; }}
      footLeft={R.ok ? <Btn onClick={() => { C.closeModal(); UI.view = 'contacts'; C.render(); }}>View contacts</Btn> : null}>
      <div className="text-[13px] text-muted mt-2 mb-3">{R.file} · {new Date(R.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
      {R.fmt && <div className="card !border-danger mb-3"><b className="text-[13px] text-danger">{R.fmt}</b><p className="text-[13px] text-muted mt-1.5">Nothing was imported. Get the correct sheet from <b>Download template</b> and upload again.</p></div>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">{[['Total rows', R.total, ''], ['Imported', R.ok, 'var(--ok)'], ['Duplicate', R.dup, 'var(--warm)'], ['Errors', R.err, 'var(--danger)']].map(([l, v, c]) => <div key={l} className="border border-line rounded-[10px] p-2.5 text-center"><b className="block text-xl" style={{ color: c || undefined }}>{v}</b><span className="text-xs text-muted">{l}</span></div>)}</div>
      {R.rows.length > 0 && <div className="max-h-[300px] overflow-auto"><Table wrapClass="!shadow-none" head={['Row', 'Name', 'Phone', 'Status', 'Reason']}>{R.rows.map((x, i) => <tr key={i}><td>{x.row}</td><td className="text-[13px]">{x.name || '—'}</td><td className="text-[13px]">{x.phone || '—'}</td><td><St s={LAB[x.st][0]}>{LAB[x.st][1]}</St></td><td className="text-xs text-muted">{x.why}</td></tr>)}</Table></div>}
    </Modal>
  );
}
export function IgReports() {
  const L = C.S.integ2._reports;
  return (
    <Modal title="All import reports" wide>
      <div className="mt-3"><Table wrapClass="!shadow-none" head={['When', 'File', 'Imported', 'Duplicate', 'Errors', '']}>{L.map((R, i) => <tr key={i}><td className="text-[13px]">{C.agoS(R.at)}</td><td className="text-[13px]">{R.file}</td><td>{R.ok}</td><td>{R.dup}</td><td>{R.err}</td><td><Btn sm onClick={() => C.openModal('igReport', { R })}>Open</Btn></td></tr>)}</Table></div>
    </Modal>
  );
}
