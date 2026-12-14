import React, { useEffect, useRef, useState } from 'react';
import * as C from '../lib/core.js';
import Modal from './Modal.jsx';
import { SrcBadge, Btn, cx } from '../components/ui.jsx';
import { Journey } from '../components/journey.jsx';

const { UI } = C;
const g = (el, s) => { const x = el.querySelector(s); return x ? x.value.trim() : ''; };
const Row = ({ cols = 2, children }) => <div className={cx('grid gap-x-3', cols === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>{children}</div>;
const L = ({ f, children }) => <label className="lbl" htmlFor={f}>{children}</label>;

export function ContactForm({ id, lead }) {
  const S = C.S; const ex = id && C.byId(id); const me = C.salesMe();
  const c = ex || { name: '', phone: '', email: '', company: '', city: 'Raipur', stage: 'new', priority: 'Medium', value: 0, owner: C.meName(), source: 'Manual', interest: '', tags: [], notes: '' };
  const [err, setErr] = useState('');
  const save = (el) => {
    const v = { name: g(el, '#cf2-n'), phone: g(el, '#cf2-p'), email: g(el, '#cf2-e'), company: g(el, '#cf2-co'), stage: g(el, '#cf2-st'), priority: g(el, '#cf2-pr'), value: +g(el, '#cf2-v') || 0, owner: g(el, '#cf2-o'), source: g(el, '#cf2-s'), city: g(el, '#cf2-c'), interest: g(el, '#cf2-i'), tags: g(el, '#cf2-t').split(',').map((x) => x.trim()).filter(Boolean), notes: g(el, '#cf2-no') };
    if (!v.name) { setErr('Name is required.'); return false; }
    if (v.phone.replace(/\D/g, '').length < 10) { setErr('Enter a 10-digit WhatsApp number.'); return false; }
    if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { setErr('Email looks wrong.'); return false; }
    if (S.contacts.some((x) => x !== ex && x.phone.replace(/\D/g, '').slice(-10) === v.phone.replace(/\D/g, '').slice(-10))) { setErr('A contact with this number already exists.'); return false; }
    if (ex) { Object.assign(ex, v); C.addTL(ex, 'Details edited'); C.toast(`<b>${C.esc(ex.name)}</b> saved`); }
    else { const nc = C.newContact(Object.assign(v, { score: v.stage === 'new' ? 20 : 40, assignee: v.owner })); const fu = g(el, '#cf2-fu');
      if (fu) S.followups.push(C.newFu({ cid: nc.id, due: new Date(fu).getTime(), text: 'Follow up with ' + nc.name, type: 'call', caller: 'team', mode: 'manual', assignee: v.owner, source: 'Manual' })); C.toast(`<b>${C.esc(nc.name)}</b> added`); }
    C.save(); C.render();
  };
  return (
    <Modal title={ex ? 'Edit ' + ex.name : lead ? 'New lead' : 'New contact'} ok={ex ? 'Save changes' : 'Add'} onOk={save} wide>
      <Row><div><L f="cf2-n">Full name *</L><input className="input" id="cf2-n" defaultValue={c.name} /></div><div><L f="cf2-p">WhatsApp number *</L><input className="input" id="cf2-p" defaultValue={c.phone} inputMode="tel" placeholder="+91 98xxx xxxxx" /></div></Row>
      <Row><div><L f="cf2-e">Email</L><input className="input" id="cf2-e" type="email" defaultValue={c.email || ''} /></div><div><L f="cf2-co">Company</L><input className="input" id="cf2-co" defaultValue={c.company || ''} /></div></Row>
      <Row cols={3}>
        <div><L f="cf2-st">Lead stage</L><select className="input" id="cf2-st" defaultValue={c.stage}>{C.STAGES.map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></div>
        <div><L f="cf2-pr">Priority</L><select className="input" id="cf2-pr" defaultValue={c.priority}>{['High', 'Medium', 'Low'].map((x) => <option key={x}>{x}</option>)}</select></div>
        <div><L f="cf2-v">Expected value ₹</L><input className="input" type="number" min="0" id="cf2-v" defaultValue={+c.value || 0} /></div>
      </Row>
      <Row cols={3}>
        <div><L f="cf2-o">Owner</L><select className="input" id="cf2-o" defaultValue={me || c.owner} disabled={!!me} title={me ? 'Leads you add are assigned to you' : undefined}>{S.team.map((u) => <option key={u.n}>{u.n}</option>)}</select></div>
        <div><L f="cf2-s">Source</L><select className="input" id="cf2-s" defaultValue={c.source}>{C.SOURCES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><L f="cf2-c">City</L><input className="input" id="cf2-c" defaultValue={c.city || ''} /></div>
      </Row>
      <Row>
        <div><L f="cf2-i">Product interest</L><input className="input" id="cf2-i" defaultValue={c.interest || ''} list="cf2-pl" /><datalist id="cf2-pl">{S.products.map((p) => <option key={p.id} value={p.name} />)}</datalist></div>
        <div><L f="cf2-t">Tags (comma separated)</L><input className="input" id="cf2-t" defaultValue={(c.tags || []).join(', ')} /></div>
      </Row>
      {!ex && <><L f="cf2-fu">Next follow-up <span className="text-xs text-muted">optional</span></L><input className="input" type="datetime-local" id="cf2-fu" /></>}
      <L f="cf2-no">Notes</L><textarea className="input" id="cf2-no" rows={2} defaultValue={c.notes || ''} />
      <div className="text-danger text-[13px] font-semibold min-h-[18px] mt-2.5" role="alert">{err}</div>
    </Modal>
  );
}

export function ConfirmDelete({ id }) {
  const c = C.byId(id); if (!c) return null; const fu = C.S.followups.filter((f) => f.cid === id && ['scheduled', 'todo'].includes(f.status)).length;
  return (
    <Modal title={'Delete ' + c.name + '?'} ok="Delete contact" danger onOk={() => C.deleteContactNow(id)}>
      <p className="mt-3 text-sm">This removes the contact, the chat history and {fu} open follow-up{fu === 1 ? '' : 's'}. Orders stay in Orders for your records.</p><p className="text-[13px] text-muted">This cannot be undone.</p>
    </Modal>
  );
}

const SAMPLE = 'name,phone,city,source,interest\nKiran Sahu,+91 98000 11223,Raipur,Facebook Ads,Dashcam\nAman Gupta,+91 98000 44556,Bhilai,Website,Ceramic coating';
export function ImportContacts() {
  const [txt, setTxt] = useState(SAMPLE);
  const n = Math.max(0, C.parseCSV(txt).length - 1);
  const run = () => {
    const rows = C.parseCSV(txt); if (rows.length < 2) { C.toast('Add a header row and at least one contact.'); return false; }
    const h = rows[0].map((x) => x.trim().toLowerCase()); const ix = (k) => h.indexOf(k); if (ix('name') < 0 || ix('phone') < 0) { C.toast('The CSV needs name and phone columns.'); return false; }
    const ids = []; rows.slice(1).forEach((r) => { const gg = (k) => (ix(k) >= 0 ? (r[ix(k)] || '').trim() : ''); if (!gg('name') || !gg('phone')) return; if (C.S.contacts.some((c) => c.phone.replace(/\D/g, '') === gg('phone').replace(/\D/g, ''))) return;
      ids.push(C.newContact({ name: gg('name'), phone: gg('phone'), city: gg('city') || 'Raipur', source: C.SOURCES.includes(gg('source')) ? gg('source') : 'Import', interest: gg('interest'), tags: gg('tags') ? gg('tags').split(/[;|]/).map((x) => x.trim()).filter(Boolean) : [] }).id); });
    C.save(); C.render(); const sk = rows.length - 1 - ids.length; C.toast(`<b>${ids.length} contacts</b> imported${sk ? ` · ${sk} skipped (duplicate or missing data)` : ''}`);
  };
  return (
    <Modal title="Import contacts" ok="Import contacts" onOk={run}>
      <p className="text-[13px] text-muted">Paste CSV with a header row — name and phone are required; city, source, interest and tags are optional. Or choose a .csv file.</p>
      <input type="file" accept=".csv,.txt" className="input" onChange={async (e) => { const f = e.target.files[0]; if (f) setTxt(await f.text()); }} />
      <textarea className="input mt-2.5 font-mono !text-xs" rows={7} aria-label="CSV" value={txt} onChange={(e) => setTxt(e.target.value)} />
      <div className="hint">{n} rows found</div>
    </Modal>
  );
}
export function ExportContacts({ ids }) {
  const list = ids && ids.length ? C.S.contacts.filter((c) => ids.includes(c.id)) : C.S.contacts; const csv = C.toCSV(list);
  return (
    <Modal title={`Export ${list.length} contacts`} ok="Download CSV" onOk={() => { C.saveFile(`contacts-${C.dayKey(Date.now())}.csv`, csv); }}
      footLeft={<Btn onClick={() => { try { navigator.clipboard.writeText(csv).then(() => C.toast('CSV copied')); } catch (e) {} }}>Copy</Btn>}>
      <p className="text-[13px] text-muted">Download, or copy this CSV and paste it into Excel or Google Sheets.</p>
      <textarea className="input font-mono !text-xs" rows={10} readOnly value={csv} />
    </Modal>
  );
}
export function BulkTag() {
  return (
    <Modal title="Add tag" ok="Add tag" onOk={(el) => { const t = g(el, '#bt'); if (!t) { C.toast('Type a tag.'); return false; } UI.sel.forEach((cid) => { const c = C.byId(cid); if (!c.tags.includes(t)) c.tags.push(t); }); C.save(); C.render(); C.toast(`Tagged ${UI.sel.length} contacts <b>${C.esc(t)}</b>`); }}>
      <label className="lbl" htmlFor="bt">Tag</label><input className="input" id="bt" list="tagl" /><datalist id="tagl">{C.allTags().map((t) => <option key={t} value={t} />)}</datalist>
    </Modal>
  );
}
export function BulkOwner() {
  return (
    <Modal title="Assign owner" ok="Assign" onOk={(el) => { const o = g(el, '#bo'); UI.sel.forEach((cid) => { C.byId(cid).owner = o; C.addTL(C.byId(cid), 'Owner: ' + o); }); C.save(); C.render(); C.toast(`${UI.sel.length} contacts assigned to <b>${C.esc(o)}</b>`); }}>
      <label className="lbl" htmlFor="bo">Owner</label><select className="input" id="bo">{C.S.team.map((u) => <option key={u.n}>{u.n}</option>)}</select>
    </Modal>
  );
}

export function JourneyModal({ id }) {
  const c = C.byId(id); if (!c) return null;
  return (
    <Modal title={c.name + ' — lead journey'} ok="Open chat" onOk={() => { UI.view = 'inbox'; UI.active = c.id; UI.mobileChat = true; C.render(); }}>
      <div className="flex gap-2 items-center my-3.5"><SrcBadge s={c.source} /><span className="text-[13px] text-muted">{c.phone}</span></div>
      <Journey c={c} />
    </Modal>
  );
}
export function AiMeta({ m }) {
  return (
    <Modal title="AI decision">
      <dl className="kv mt-3">
        <dt>Intent</dt><dd>{m.meta.intent}</dd><dt>Score</dt><dd>{m.meta.score}</dd><dt>Temperature</dt><dd>{m.meta.temp ? C.tempName(m.meta.temp) : '—'}</dd>
        <dt>Confidence</dt><dd>{m.meta.conf ? Math.round(m.meta.conf * 100) + '%' : '—'}</dd><dt>Product</dt><dd>{m.meta.product || '—'}</dd><dt>Sources</dt><dd>{(m.meta.sources || []).join(', ') || 'Catalogue / rules'}</dd>
      </dl>
    </Modal>
  );
}

/* live test of the whole lead flow */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function FlowTest() {
  const S = C.S; const R = S.routing || {}; const sl = S.team.filter((u) => u.leads); const next = sl.length ? sl[(R.rr || 0) % sl.length] : S.team.find((u) => u.r === 'Owner');
  const issues = [!R.on && 'Auto-assign is off', !R.greet && 'AI auto-chat is off', !S.agent.live && 'AI replies are off'].filter(Boolean);
  const srcs = C.SOURCES.filter((s) => !['AI call', 'Import', 'Manual'].includes(s));
  const [f, setF] = useState({ name: `Test Customer ${S.contacts.filter((c) => /^Test Customer/.test(c.name)).length + 1}`, src: 'IndiaMART', prod: (S.products[0] || {}).name || '', beh: 'yes', fix: true });
  const [cid, setCid] = useState(null); const [t0, setT0] = useState(0); const [, tick] = useState(0);
  useEffect(() => { if (!cid) return; const iv = setInterval(() => tick((x) => x + 1), 400); return () => clearInterval(iv); }, [cid]);
  const chat = useRef(null); useEffect(() => { if (chat.current) chat.current.scrollTop = chat.current.scrollHeight; });
  const c = cid && C.byId(cid);
  if (!c) return (
    <Modal title="Test the lead flow" wide ok="Start test" onOk={() => { const nc = C.flowTestStart({ ...f, fix: issues.length && f.fix }); setCid(nc.id); setT0(Date.now()); return false; }}>
      {issues.length > 0 && <div className="bg-warm-soft text-warm rounded-[10px] px-3 py-2.5 text-[13px] my-3">⚠️ {issues.join(' · ')}. <label className="font-semibold cursor-pointer"><input type="checkbox" className="accent-brand" checked={f.fix} onChange={(e) => setF({ ...f, fix: e.target.checked })} /> Turn on for this test</label></div>}
      <p className="text-[13px] text-muted mt-3">Creates a test lead and plays the customer’s side, so you can watch each step happen live — exactly what a real lead goes through.</p>
      <div className="grid md:grid-cols-2 gap-x-3">
        <div><label className="lbl">Customer name</label><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="lbl">Comes from</label><select className="input" value={f.src} onChange={(e) => setF({ ...f, src: e.target.value })}>{srcs.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="lbl">Asks about</label><select className="input" value={f.prod} onChange={(e) => setF({ ...f, prod: e.target.value })}>{S.products.map((p) => <option key={p.id}>{p.name}</option>)}</select></div>
        <div><label className="lbl">Customer behaviour</label><select className="input" value={f.beh} onChange={(e) => setF({ ...f, beh: e.target.value })}><option value="yes">Interested — asks price, then agrees to buy</option><option value="obj">Interested but says it’s too expensive</option><option value="no">Not interested</option></select></div>
      </div>
      <p className="hint">If interested, this lead will be assigned to <b>{next ? next.n : '—'}</b> (next in turn). You can delete the test lead afterwards.</p>
    </Modal>
  );
  const j = C.journey(c); const secs = Math.round((Date.now() - t0) / 1000);
  let res = null;
  if (c.spAt && j.st[5].ok) res = <div className="rounded-xl px-3.5 py-3 text-[13.5px] mt-1 bg-ok-soft text-ok">✅ <b>Flow working.</b> Assigned to <b>{c.assignee}</b> in {Math.round((c.spAt - t0) / 1000)}s and the customer received the confirmation with their details. {c.assignee} will see this lead under <b>My leads</b> when they sign in.</div>;
  else if (j.stopped && Date.now() - t0 > 9500) res = <div className="rounded-xl px-3.5 py-3 text-[13.5px] mt-1 bg-surface2 text-ink2">ℹ️ Customer was not interested, so the lead stays with the AI and is <b>not</b> assigned — as expected.</div>;
  else if (Date.now() - t0 > 30000 && !c.spAt) res = <div className="rounded-xl px-3.5 py-3 text-[13.5px] mt-1 bg-surface2 text-ink2">⏱ Not assigned yet — AI score is {c.score}, the threshold is {C.minScore()}. Lower it in Settings › Lead auto-assign, or reply as the customer in the chat.</div>;
  const first = c.name.split(' ')[0];
  return (
    <Modal title="Test the lead flow" wide ok="Open chat" onOk={() => { UI.view = 'inbox'; UI.active = c.id; UI.filter = 'all'; UI.isrc = ''; UI.mobileChat = true; C.render(); }} alt="Delete test lead" onAlt={() => C.deleteContactNow(c.id)}>
      <div className="grid md:grid-cols-2 gap-[18px] mt-3">
        <div><div className="flex items-center gap-2 mb-3"><SrcBadge s={c.source} /><b>{c.name}</b><span className="text-xs text-muted ml-auto">{secs}s</span></div><Journey c={c} />{res}</div>
        <div><div className="flex mb-2"><b className="text-[13px]">Live chat</b><span className="text-xs text-muted ml-auto">what the customer sees</span></div>
          <div ref={chat} className="bg-surface2 border border-line rounded-xl p-3 h-[260px] md:h-[400px] overflow-y-auto flex flex-col gap-2">
            {c.msgs.map((m) => { const asg = m.meta && m.meta.intent === 'ASSIGNED'; return (
              <div key={m.id} className={cx('max-w-[85%] px-[11px] py-2 rounded-xl text-[13px] whitespace-pre-wrap leading-[1.45]', m.dir === 'in' ? 'bg-surface border border-line self-start' : asg ? 'bg-ok-soft self-end' : 'bg-brand-soft self-end')}>
                <small className="block text-[10.5px] text-muted mb-[3px] font-bold uppercase tracking-[.03em]">{m.dir === 'in' ? first : asg ? 'Enquiry confirmation' : C.S.agent.name + ' · AI'}</small>{m.text}</div>); })}
            {UI.typing[c.id] && <div className="max-w-[85%] px-[11px] py-2 rounded-xl text-[13px] bg-brand-soft self-end"><small className="block text-[10.5px] text-muted font-bold">{C.S.agent.name}</small>typing…</div>}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function Install() {
  return (
    <Modal title="Install on your phone">
      <div className="grid gap-3 mt-2.5">
        <div className="border border-line rounded-xl p-2.5 bg-surface2"><b className="text-[13px]">Android (Chrome)</b><p className="text-[13px] mt-1">Open the app link in Chrome → tap <b>⋮</b> → <b>Install app</b> / <b>Add to Home screen</b>.</p></div>
        <div className="border border-line rounded-xl p-2.5 bg-surface2"><b className="text-[13px]">iPhone (Safari)</b><p className="text-[13px] mt-1">Open the app link in Safari → tap <b>Share</b> → <b>Add to Home Screen</b>.</p></div>
        <p className="text-xs text-muted">It opens full screen with the AutoRocket icon, like a normal app.</p>
      </div>
    </Modal>
  );
}
export function Plans() {
  const t = C.curTenant();
  return (
    <Modal title="Choose a plan" wide>
      <div className="grid md:grid-cols-3 gap-3 mt-3">
        {C.P.plans.map((p) => (
          <div key={p.id} className="card" style={{ borderTop: `4px solid ${p.color}` }}>
            <h3>{p.name}</h3><div className="font-display text-2xl font-bold my-1">{C.money(p.price)}<span className="text-sm text-muted font-body">/month</span></div>
            <ul className="text-[13px] grid gap-1.5 my-3">{[`${p.users} team users`, `${p.contacts.toLocaleString('en-IN')} contacts`, `${p.ai.toLocaleString('en-IN')} AI replies`, `${p.pages} landing pages`].map((x) => <li key={x}><span className="text-ok font-extrabold">✓ </span>{x}</li>)}</ul>
            <Btn pri={t && t.plan !== p.id} className="w-full justify-center" disabled={t && t.plan === p.id} onClick={() => { C.toast(`Request sent — ${C.esc(C.P.settings.brand)} support will contact you to activate <b>${p.name}</b>`); C.closeModal(); }}>{t && t.plan === p.id ? 'Current plan' : 'Choose ' + p.name}</Btn>
          </div>
        ))}
      </div>
      <p className="hint">Plan changes are handled by support{C.P.settings.support ? ` on ${C.P.settings.support}` : ""}.</p>
    </Modal>
  );
}
