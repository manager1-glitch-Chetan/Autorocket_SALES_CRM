import { useMemo, useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { dt, rid, todayKey } from '../lib/core.js';
import { allTags, digits, normPhone, reps } from '../lib/logic.js';
import { loadScript, parseCSV, XLSX_URL } from '../lib/files.js';
import { Card, Chip, DataTable } from '../components/ui.jsx';

const IMPF = [['name', 'Customer name', /name|customer/i], ['phone', 'Phone number', /phone|mobile|number|contact/i], ['email', 'Email', /mail/i], ['company', 'Company', /company|org|business/i], ['product', 'Product', /product|interest|plan/i], ['source', 'Lead source', /source|campaign|channel/i], ['city', 'City', /city|town|location/i], ['custom', 'Custom variable', /note|custom|remark/i]];
const blank = { name: '', phone: '', email: '', company: '', city: '', tag: '', consent: true };

export default function Contacts() {
  const { st, up, toast, setE, go } = useStore();
  const [f, setF] = useState(blank); const [msg, setMsg] = useState(['', false]);
  const [q, setQ] = useState(''); const [stt, setStt] = useState(''); const [tag, setTag] = useState('');
  const [imp, setImp] = useState(null); const [impErr, setImpErr] = useState(''); const [impTag, setImpTag] = useState('import-' + todayKey()); const [mkLead, setMkLead] = useState(true);

  const add = (e) => {
    e.preventDefault();
    const ph = normPhone(f.phone); if (!ph) return setMsg(['Enter a valid 10-digit Indian mobile number.', true]);
    const ex = st.contacts.find((c) => digits(c.phone) === digits(ph)); if (ex) return setMsg(['Already a contact: ' + ex.name + '. Not added again.', true]);
    const tg = f.tag.trim().toLowerCase().replace(/\s+/g, '-');
    up((d) => { d.contacts.unshift({ id: rid('ct'), name: f.name.trim(), phone: ph, email: f.email.trim(), company: f.company.trim(), city: f.city.trim(), tags: [tg || 'manual'], status: d.settings.comp.dnd.includes(ph) ? 'DND' : 'New', consent: f.consent, last: null, crm: 'Pending' }); audit(d, 'Added contact ' + f.name.trim()); });
    setF(blank); setMsg(['Contact added.', false]);
  };
  const onFile = async (file) => {
    if (!file) return; setImpErr(''); setImp({ loading: true });
    try {
      let rows;
      if (/\.xlsx?$/i.test(file.name)) { await loadScript(XLSX_URL); const wb = window.XLSX.read(await file.arrayBuffer()); rows = parseCSV(window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]])); }
      else rows = parseCSV(await file.text());
      if (rows.length < 2) throw new Error('No rows found');
      const head = rows[0].map((h) => h.trim()); const map = {};
      IMPF.forEach(([k, , re]) => { const i = head.findIndex((h) => re.test(h)); if (i > -1 && !Object.values(map).includes(i)) map[k] = i; });
      setImp({ head, rows: rows.slice(1, 5001), map });
    } catch (err) { setImp(null); setImpErr(`Could not read this file (${err.message || 'unknown error'}). Save it as CSV and try again.`); }
  };
  const check = useMemo(() => {
    if (!imp?.rows || imp.map.phone === undefined || imp.map.name === undefined) return null;
    const seen = new Set(st.contacts.map((c) => digits(c.phone))); const out = { ok: [], dup: [], bad: [], dnd: [] }; const m = imp.map;
    for (const r of imp.rows) {
      const name = (r[m.name] ?? '').trim(); const ph = normPhone(r[m.phone]);
      if (!ph || !name) { out.bad.push(r); continue; } const d = digits(ph);
      if (seen.has(d)) { out.dup.push(r); continue; } seen.add(d);
      if (st.settings.comp.dnd.includes(ph)) { out.dnd.push(r); continue; }
      const g = (k) => (m[k] !== undefined ? (r[m[k]] ?? '').trim() : '');
      out.ok.push({ name, phone: ph, email: g('email'), company: g('company'), city: g('city'), product: g('product'), source: g('source'), custom: g('custom') });
    }
    return out;
  }, [imp, st.contacts, st.settings.comp.dnd]);
  const doImport = () => {
    const tg = (impTag || 'import').trim().toLowerCase().replace(/\s+/g, '-');
    up((d) => {
      const owner = reps(d).find((x) => x.status !== 'Offline')?.id || 'r1';
      check.ok.forEach((r) => { const id = rid('ct'); d.contacts.unshift({ id, name: r.name, phone: r.phone, email: r.email, company: r.company, city: r.city, tags: [tg], status: 'New', consent: true, last: null, crm: 'Pending', custom: r.custom });
        if (mkLead) d.leads.unshift({ id: rid('ld'), contactId: id, need: r.product || '', budget: 'Not shared', timeline: 'Unknown', bud: false, needB: !!r.product, time: false, dm: false, owner, source: r.source || 'CSV import', stage: 'New' }); });
      audit(d, `Imported ${check.ok.length} contacts from file`);
    });
    toast(`Imported ${check.ok.length} contacts. Skipped ${check.dup.length} duplicates, ${check.bad.length} invalid and ${check.dnd.length} DND.`); setImp(null);
  };
  const list = st.contacts.filter((c) => (!stt || c.status === stt) && (!tag || c.tags.includes(tag)) && (!q || [c.name, c.phone, c.city, c.email, c.company, ...c.tags].join(' ').toLowerCase().includes(q.toLowerCase())));
  const inp = (k, label, props = {}) => <label className="label">{label}<input className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></label>;

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <form className="card grid gap-2.5 content-start" onSubmit={add}>
          <h2 className="text-[19px]">Add a contact</h2>
          <div className="grid-auto">{inp('name', 'Name', { required: true })}{inp('phone', 'Mobile', { required: true, inputMode: 'tel' })}{inp('email', 'Email', { type: 'email' })}{inp('company', 'Company')}{inp('city', 'City')}{inp('tag', 'Lead list (tag)', { placeholder: 'e.g. website-lead' })}</div>
          <label className="flex gap-2 items-center font-medium"><input type="checkbox" className="check" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />Has given consent to be called</label>
          <div className="row"><button className="btn btn-primary">Add contact</button><span className={`small ${msg[1] ? '!text-red-600' : ''}`}>{msg[0]}</span></div>
        </form>
        <div className="card grid gap-3 content-start">
          <h2 className="text-[19px]">Import contacts</h2>
          <p className="small m-0">CSV or Excel. Phone numbers are checked, duplicates and DND numbers are skipped. Google Sheets, CRM and webhook imports are set up in CRM & data sync.</p>
          <input type="file" accept=".csv,.xlsx,.xls,text/csv" aria-label="Contacts file" onChange={(e) => { onFile(e.target.files[0]); e.target.value = ''; }} />
          {impErr && <p className="text-red-600 text-[13px] m-0">{impErr}</p>}
          {imp?.loading && <p className="small">Reading…</p>}
          {imp?.head && <>
            <div className="grid-auto">{IMPF.map(([k, l]) => <label key={k} className="label">{l}<select className="input" value={imp.map[k] ?? ''} onChange={(e) => setImp({ ...imp, map: { ...imp.map, [k]: e.target.value === '' ? undefined : +e.target.value } })}><option value="">Don't import</option>{imp.head.map((h, i) => <option key={i} value={i}>{h}</option>)}</select></label>)}</div>
            {check ? <>
              <div className="row"><Chip tone="ok">{check.ok.length} ready</Chip><Chip tone="warn">{check.dup.length} duplicates skipped</Chip><Chip tone="bad">{check.bad.length} invalid</Chip><Chip>{check.dnd.length} on DND list</Chip></div>
              <table className="tbl text-[13px]"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Company</th></tr></thead><tbody>{check.ok.slice(0, 4).map((r) => <tr key={r.phone}><td>{r.name}</td><td>{r.phone}</td><td>{r.email}</td><td>{r.company}</td></tr>)}</tbody></table>
              <div className="grid-auto"><label className="label">Add to lead list<input className="input" value={impTag} onChange={(e) => setImpTag(e.target.value)} /></label><label className="flex gap-2 items-center font-medium self-end"><input type="checkbox" className="check" checked={mkLead} onChange={(e) => setMkLead(e.target.checked)} />Also create leads</label></div>
              <button className="btn btn-primary" disabled={!check.ok.length} onClick={doImport}>Import {check.ok.length} contacts</button>
            </> : <p className="text-red-600 text-[13px] m-0">Match at least the name and phone columns.</p>}
          </>}
        </div>
      </div>
      <Card>
        <div className="flex flex-wrap gap-2.5 mb-3">
          <input data-ro-ok className="input !w-auto grow min-w-[200px]" type="search" placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contacts" />
          <select data-ro-ok className="input !w-auto" value={stt} onChange={(e) => setStt(e.target.value)} aria-label="Status"><option value="">All statuses</option>{['New', 'Contacted', 'Qualified', 'Booked', 'DND'].map((s) => <option key={s}>{s}</option>)}</select>
          <select data-ro-ok className="input !w-auto" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Lead list"><option value="">All lead lists</option>{allTags(st).map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <DataTable rows={list} cols={[
          { label: 'Name', render: (c) => <><b>{c.name}</b><br /><span className="small">{c.city}</span></> },
          { label: 'Mobile', render: (c) => c.phone, className: 'whitespace-nowrap' },
          { label: 'Email / company', render: (c) => <>{c.email || '–'}<br /><span className="small">{c.company}</span></> },
          { label: 'Lists', render: (c) => <div className="flex flex-wrap gap-1">{c.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div> },
          { label: 'Status', render: (c) => <Chip tone={c.status === 'DND' ? 'bad' : ['Booked', 'Qualified'].includes(c.status) ? 'ok' : ''}>{c.status}</Chip> },
          { label: 'Consent', render: (c) => (c.consent === false ? <Chip tone="warn">No</Chip> : <Chip tone="ok">Yes</Chip>) },
          { label: 'CRM', render: (c) => <Chip tone={c.crm === 'Synced' ? 'ok' : 'warn'}>{c.crm || 'Pending'}</Chip> },
          { label: 'Last contact', render: (c) => (c.last ? dt(c.last) : '–'), className: 'whitespace-nowrap' },
          { label: '', render: (c) => (c.status === 'DND' ? <span className="small">Do not call</span> : <button className="btn btn-sm" onClick={() => { setE({ dialContact: c.id }); go('dialer'); }}>Dial</button>) },
        ]} />
      </Card>
    </>
  );
}
