import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { chunkText, dt, rid } from '../lib/core.js';
import { kbSearch } from '../lib/logic.js';
import { extractText } from '../lib/files.js';
import { Card, Chip, DataTable, Empty } from '../components/ui.jsx';

function addDoc(d, kb, name, type, text) {
  const chunks = chunkText(text);
  const log = (lvl, msg) => { d.kblog.unshift({ at: Date.now(), doc: name, lvl, msg }); d.kblog.length = Math.min(d.kblog.length, 60); };
  const ex = kb.docs.find((x) => x.name === name);
  if (ex) { ex.ver++; ex.chunks = chunks; ex.status = chunks.length ? 'Ready' : 'Failed'; ex.at = Date.now(); ex.size = text.length; log(ex.status === 'Ready' ? 'ok' : 'bad', `v${ex.ver} processed: ${chunks.length} passages`); return; }
  kb.docs.push({ id: rid('d'), name, type, ver: 1, status: chunks.length ? 'Ready' : 'Failed', access: 'Agents', at: Date.now(), size: text.length, chunks, note: chunks.length ? '' : 'No text found: a scanned file needs OCR' });
  log(chunks.length ? 'ok' : 'bad', chunks.length ? `Processed: ${chunks.length} passages` : 'No text layer found. Upload a text PDF or turn on OCR in the backend.');
}

function KbCard({ kb }) {
  const { st, up, toast } = useStore();
  const [url, setUrl] = useState(''); const [q, setQ] = useState(''); const [ans, setAns] = useState(''); const [msg, setMsg] = useState('');
  const used = st.agents.filter((a) => (a.kbs || []).includes(kb.id));
  const K = (d) => d.kbs.find((k) => k.id === kb.id);
  const upload = async (files) => {
    for (const f of files) {
      setMsg('Processing ' + f.name + '…');
      if (f.size > 25 * 1048576) { up((d) => d.kblog.unshift({ at: Date.now(), doc: f.name, lvl: 'bad', msg: 'Larger than 25 MB: upload it through the backend' })); continue; }
      try { const text = await extractText(f); up((d) => addDoc(d, K(d), f.name, (f.name.split('.').pop() || '').toUpperCase(), text)); }
      catch (err) { up((d) => { K(d).docs.push({ id: rid('d'), name: f.name, type: (f.name.split('.').pop() || '').toUpperCase(), ver: 1, status: 'Failed', access: 'Agents', at: Date.now(), size: f.size, chunks: [], note: err.message }); d.kblog.unshift({ at: Date.now(), doc: f.name, lvl: 'bad', msg: err.message }); }); }
    }
    up((d) => audit(d, `Uploaded ${files.length} file(s) to ${kb.name}`)); setMsg(''); toast('Knowledge base updated');
  };
  return (
    <Card title={kb.name} right={<>{used.length ? used.map((a) => <Chip key={a.id} tone="br">{a.name}</Chip>) : <span className="small">No agent uses this yet</span>}
      <button className="btn btn-sm btn-ghost btn-danger" onClick={() => up((d) => { d.kbs = d.kbs.filter((k) => k.id !== kb.id); d.agents.forEach((a) => { a.kbs = (a.kbs || []).filter((x) => x !== kb.id); }); audit(d, 'Deleted knowledge base ' + kb.name); })}>Delete</button></>}>
      <div className="grid gap-3">
        <DataTable rows={kb.docs} empty="No sources yet." cols={[
          { label: 'Source', render: (d) => <><b className="break-all">{d.name}</b><br /><span className="small">{dt(d.at)}{d.note ? ' · ' + d.note : ''}</span></> },
          { label: 'Type', render: (d) => d.type }, { label: 'Version', render: (d) => 'v' + d.ver },
          { label: 'Status', render: (d) => <Chip tone={d.status === 'Ready' ? 'ok' : d.status === 'Failed' ? 'bad' : 'warn'}>{d.status}</Chip> },
          { label: 'Passages', render: (d) => d.chunks.length },
          { label: 'Who can use it', render: (d) => <select value={d.access} aria-label="Access" onChange={(e) => up((x) => { K(x).docs.find((y) => y.id === d.id).access = e.target.value; })}><option>Agents</option><option>Admins only</option></select> },
          { label: '', render: (d) => <button className="btn btn-sm btn-ghost" aria-label={'Remove ' + d.name} onClick={() => up((x) => { K(x).docs = K(x).docs.filter((y) => y.id !== d.id); })}>✕</button> },
        ]} />
        <div className="flex flex-wrap gap-2">
          <label className="btn btn-primary cursor-pointer">Upload files<input type="file" multiple hidden accept=".pdf,.docx,.txt,.md,.csv,.xlsx,.xls,.json" onChange={(e) => { upload([...e.target.files]); e.target.value = ''; }} /></label>
          <input className="input !w-auto grow min-w-[180px]" type="url" placeholder="https://… website page" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Website URL" />
          <button className="btn" onClick={() => { if (!/^https:\/\//.test(url)) return toast('Enter a full https:// address'); up((d) => { K(d).docs.push({ id: rid('d'), name: url, type: 'URL', ver: 1, status: 'Pending', access: 'Agents', at: Date.now(), size: 0, chunks: [], note: 'Website pages are fetched by the backend crawler' }); d.kblog.unshift({ at: Date.now(), doc: url, lvl: 'warn', msg: 'Queued for the backend crawler' }); }); setUrl(''); }}>Add URL</button>
        </div>
        <details><summary className="cursor-pointer font-bold text-sm">+ Add an FAQ entry</summary>
          <div className="grid gap-2 mt-2">
            <input className="input" placeholder="Question" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Question" />
            <textarea className="input" rows={2} placeholder="Answer" value={ans} onChange={(e) => setAns(e.target.value)} aria-label="Answer" />
            <button className="btn" onClick={() => { if (!q || !ans) return toast('Fill in both the question and the answer'); up((d) => { const k = K(d); const ex = k.docs.find((x) => x.name === 'FAQ entries'); addDoc(d, k, 'FAQ entries', 'FAQ', (ex ? ex.chunks.join('\n\n') + '\n\n' : '') + `Q: ${q}\nA: ${ans}`); }); setQ(''); setAns(''); toast('FAQ added'); }}>Add FAQ</button>
          </div>
        </details>
        {msg && <span className="small">{msg}</span>}
      </div>
    </Card>
  );
}

export default function KnowledgeBase() {
  const { st, up } = useStore();
  const [name, setName] = useState(''); const [kbq, setKbq] = useState(st.kbs[0]?.id || ''); const [q, setQ] = useState('');
  const hits = q.trim() ? kbSearch(st, [kbq], q, 3) : null;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="grid gap-4 content-start">{st.kbs.length ? st.kbs.map((k) => <KbCard key={k.id} kb={k} />) : <Empty>No knowledge bases yet.</Empty>}</div>
      <div className="grid gap-4 content-start">
        <form className="card grid gap-2.5" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; up((d) => { d.kbs.push({ id: rid('kb'), name: name.trim(), docs: [] }); audit(d, 'Created knowledge base ' + name); }); setName(''); }}>
          <h2 className="text-[19px]">New knowledge base</h2><label className="label">Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Product catalogue" required /></label><button className="btn btn-primary">Create</button>
        </form>
        <Card title="Try a search">
          <div className="grid gap-2.5">
            <select data-ro-ok className="input" value={kbq} onChange={(e) => setKbq(e.target.value)} aria-label="Knowledge base">{st.kbs.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>
            <input data-ro-ok className="input" type="search" placeholder="Ask what a caller might ask" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search question" />
            {!hits ? <span className="small">Results show the passages an agent would get for this question.</span>
              : hits.length ? hits.map((h) => <div key={h.doc + h.i} className="note"><b>{h.doc}</b> · match {h.score.toFixed(1)}<br />{h.text}</div>)
              : <p className="note">Nothing matched. The agent would say it does not have this information and offer a person.</p>}
          </div>
        </Card>
        <Card title="Processing log">
          {st.kblog.slice(0, 12).map((l, i) => (
            <div key={i} className="flex gap-3 items-center py-2.5 border-b border-line last:border-0">
              <Chip tone={l.lvl}>{l.lvl === 'ok' ? 'Done' : l.lvl === 'bad' ? 'Failed' : 'Waiting'}</Chip>
              <div className="min-w-0"><b className="block text-[13.5px] break-all">{l.doc}</b><span className="small">{l.msg} · {dt(l.at)}</span></div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
