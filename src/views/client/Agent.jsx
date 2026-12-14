import React, { useEffect, useRef, useState } from 'react';
import * as C from '../../lib/core.js';
import { Btn, Icon, Av, TempPill, Toggle, Tabs, Table, Empty, cx } from '../../components/ui.jsx';
import { Phone, Bubble } from '../../components/wa.jsx';

const { UI } = C;
const setA = (k, v, rerender) => { C.S.agent[k] = v; C.save(); if (rerender) C.render(); };
const chk = 'flex gap-2 items-center text-sm px-[9px] py-[7px] border border-line rounded-lg cursor-pointer';
const tempOf = (m) => m.meta.temp || (m.meta.score >= C.S.scoring.hot ? 'hot' : m.meta.score >= C.S.scoring.warm ? 'warm' : 'cold');

export async function ingest(files) {
  for (const f of files) {
    const ext = (f.name.split('.').pop() || 'txt').toLowerCase(); let text = '';
    try {
      if (['txt', 'csv', 'md', 'json'].includes(ext)) text = await f.text();
      else if (['xlsx', 'xls'].includes(ext)) { const rows = await C.readRows(f); text = rows.map((r) => r.join(', ')).join('. '); }
    } catch (e) { text = ''; }
    const size = f.size > 1e6 ? (f.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1e3)) + ' KB';
    const chunks = text ? C.chunkText(text) : [`${f.name} was uploaded. Text extraction for .${ext} files runs on the server in the live product — paste the key facts below so ${C.S.agent.name} can use them now.`];
    C.S.docs.unshift({ id: C.uid('d'), name: f.name, type: ext, size, at: Date.now(), status: 'indexed', chunks });
    C.toast(`<b>${C.esc(f.name)}</b> indexed · ${chunks.length} chunks`);
  }
  C.S.ob = C.S.ob || {}; C.S.ob.kb = true; C.save(); C.render();
}

function TestChat() {
  const [v, setV] = useState(''); const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; });
  const A = C.S.agent; const send = (t) => { C.testSend(t); setV(''); };
  const lastD = UI.testMsgs.filter((m) => m.d).slice(-1)[0];
  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
      <div className="card">
        <div className="card-head"><h3>Chat with {A.name}</h3><Btn sm className="ml-auto" onClick={() => { UI.testMsgs = []; UI.testCtx = null; C.render(); }}>Clear</Btn></div>
        <div ref={ref} className="chat-bg rounded-xl p-3 h-[380px] overflow-y-auto flex flex-col gap-[5px] border border-line">
          {UI.testMsgs.map((m, i) => (
            <div key={i} className={cx('max-w-[85%] px-2.5 py-[7px] rounded-[10px] text-[14.5px] whitespace-pre-wrap shadow-[0_1px_1px_rgba(0,0,0,.08)]', m.dir === 'in' ? 'self-start bg-bin rounded-tl-[3px]' : 'self-end bg-bai rounded-tr-[3px]')}>
              {m.dir === 'ai' && <span className="block text-xs font-bold mb-0.5 text-brand-ink">{A.name} · AI</span>}{m.text}</div>
          ))}
          {!UI.testMsgs.length && <div className="text-muted text-[13px] m-auto text-center">Ask anything a customer would.<br />Nothing here touches real contacts.</div>}
        </div>
        <div className="flex gap-1.5 overflow-x-auto my-2.5 no-scrollbar">{['Creta insurance kitne ka hai?', 'Dashcam ki warranty?', 'Dashcam aur seat cover dono lena hai', 'haan', 'Kya aap bike insurance dete ho?'].map((q) => <button key={q} type="button" className="text-xs px-[9px] py-[3px] rounded-full bg-warm-soft text-warm font-semibold whitespace-nowrap border-0" onClick={() => send(q)}>{q}</button>)}</div>
        <div className="flex gap-2.5"><input className="input" placeholder="Type as a customer" aria-label="Test message" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(v); } }} /><Btn pri onClick={() => send(v)}>Send</Btn></div>
      </div>
      <div className="card">
        <div className="card-head"><h3>Decision</h3>{lastD && <span className="ml-auto"><TempPill c={{ temp: lastD.d._temp }} /> <b className="text-[13px]">{lastD.d.lead_score}</b></span>}</div>
        {lastD ? <pre className="bg-surface2 border border-line rounded-[10px] p-2.5 text-[12.5px] whitespace-pre-wrap overflow-x-auto max-h-[380px] m-0">{JSON.stringify({ reply: lastD.d.reply.slice(0, 60) + (lastD.d.reply.length > 60 ? '…' : ''), intent: lastD.d.intent, lead_temperature: lastD.d.lead_temperature, lead_stage: lastD.d.lead_stage, lead_score: lastD.d.lead_score, product: lastD.d.product, order_intent: lastD.d.order_intent, followup_required: lastD.d.followup_required, human_required: lastD.d.human_required, confidence: lastD.d.confidence, sources: lastD.d.sources }, null, 2)}</pre> : <div className="text-muted text-[13px]">AI decision appears here after the next customer message.</div>}
        {lastD && lastD.d.reason && <p className="text-[13px] text-muted mt-1.5">Why: {lastD.d.reason}</p>}
      </div>
    </div>
  );
}

function KbSearch() {
  const [q, setQ] = useState(UI.kbq || '');
  return (<>
    <div className="flex gap-2.5"><input className="input" placeholder="e.g. warranty on dashcam" aria-label="Search knowledge" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') C.setUI({ kbq: q }); }} /><Btn pri onClick={() => C.setUI({ kbq: q })}>Search</Btn></div>
    <div className="mt-3">{UI.kbq && (C.retrieve(UI.kbq, 3).map((h, i) => <div key={i} className="border-l-[3px] border-brand bg-surface2 px-2.5 py-2 rounded-r-lg text-[13px] mb-2"><b className="text-[13px]">{h.doc} · match {Math.round(h.score * 100)}%</b><br />{h.text}</div>)
      .concat(C.retrieve(UI.kbq, 3).length ? [] : [<Empty key="e">No match. AI would say it will confirm with the team.</Empty>]))}</div>
  </>);
}
function AddText() {
  const [v, setV] = useState('');
  const add = () => { const t = v.trim(); if (!t) return; C.S.docs.unshift({ id: C.uid('d'), name: 'Note — ' + t.slice(0, 28) + (t.length > 28 ? '…' : ''), type: 'txt', size: '1 KB', at: Date.now(), status: 'indexed', chunks: C.chunkText(t) }); setV(''); C.save(); C.render(); C.toast('<b>Added</b> to knowledge base'); };
  return <div className="flex gap-2.5 mt-3"><input className="input" placeholder="Or paste text, e.g. 'Free car wash with every ceramic coating'" aria-label="Paste text" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /><Btn onClick={add}>Add</Btn></div>;
}
function Drop() {
  const [over, setOver] = useState(false); const inp = useRef(null);
  return (
    <div tabIndex={0} role="button" aria-label="Upload files" onClick={() => inp.current.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.current.click(); } }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); ingest([...e.dataTransfer.files]); }}
      className={cx('border-2 border-dashed rounded-xl2 p-[26px] text-center cursor-pointer', over ? 'border-brand bg-brand-soft' : 'border-line bg-surface2 hover:border-brand hover:bg-brand-soft')}>
      <Icon n="upload" className="w-7 h-7 text-brand mx-auto" />
      <p className="mt-2 mb-0.5 font-semibold">Drop PDF, Excel, CSV, Word or text files</p><p className="text-[13px] text-muted">or click to choose · text is extracted, chunked and indexed</p>
      <input ref={inp} type="file" multiple hidden accept=".pdf,.txt,.csv,.md,.json,.xlsx,.xls,.docx" onChange={(e) => { ingest([...e.target.files]); e.target.value = ''; }} />
    </div>
  );
}
const Range = ({ label, id, min, max, value, suf = '', onChange }) => (
  <div className="grid gap-2.5 items-center text-sm grid-cols-[110px_1fr_52px] md:grid-cols-[120px_1fr_52px]"><label htmlFor={id}>{label}</label><input type="range" id={id} min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="accent-brand w-full" /><b>{value}{suf}</b></div>
);

const In = ({ k, l }) => <div><label className="lbl" htmlFor={'a-' + k}>{l}</label><input className="input" id={'a-' + k} defaultValue={C.S.agent[k]} onChange={(e) => setA(k, e.target.value)} onBlur={() => C.render()} /></div>;

export default function Agent() {
  const S = C.S; const A = S.agent; const t = UI.agentTab || 'overview';
  const aiM = S.contacts.flatMap((c) => c.msgs.filter((m) => m.dir === 'ai' && m.meta).map((m) => ({ c, m }))).sort((a, b) => b.m.t - a.m.t);
  const avgConf = aiM.length ? Math.round((aiM.reduce((a, x) => a + (x.m.meta.conf || 0.85), 0) / aiM.length) * 100) : 88;
  const gaps = S.contacts.flatMap((c) => c.msgs.map((m, i) => ({ c, m, next: c.msgs[i + 1] }))).filter((x) => x.m.dir === 'in' && x.next && x.next.dir === 'ai' && x.next.meta && (x.next.meta.conf || 1) < 0.6);
  let body = null;
  if (t === 'overview') body = (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <div className="card"><div className="card-head"><h3>Recent AI decisions</h3><span className="text-muted text-[13px] ml-auto">Live from all chats</span></div>
        {aiM.slice(0, 7).map(({ c, m }) => (
          <div key={m.id} className="flex gap-2.5 py-2.5 border-b border-line last:border-b-0 items-start"><Av c={c} sm />
            <div className="flex-1 min-w-0"><div className="flex gap-1.5 flex-wrap items-center"><b className="text-[13px]">{c.name}</b><span className="pill !text-[11px]">{m.meta.intent}</span><TempPill c={{ temp: tempOf(m) }} /><span className="text-xs text-muted ml-auto">{C.listTime(m.t)}</span></div>
              <div className="text-[13px] text-muted truncate">{m.text}</div></div></div>
        ))}</div>
      <div className="grid gap-4">
        <div className="card"><div className="card-head"><h3>Knowledge gaps</h3><span className="text-muted text-[13px] ml-auto">Questions {A.name} could not answer well</span></div>
          {gaps.slice(0, 5).map((g, i) => (
            <div key={i} className="flex items-center gap-2.5 py-[9px] border-b border-line last:border-b-0"><div className="flex-1 min-w-0"><b className="text-[13px]">“{g.m.text}”</b><div className="text-xs text-muted">{g.c.name} · confidence {Math.round((g.next.meta.conf || 0) * 100)}%</div></div>
              <Btn sm icon="plus" onClick={() => C.openModal('faq', { q: g.m.text })}>Add answer</Btn></div>
          ))}
          {!gaps.length && <Empty>No gaps. Every question was answered from your knowledge.</Empty>}</div>
        <div className="card"><h3>What {A.name} knows</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 mt-3">{[['Files', S.docs.length], ['Chunks', S.docs.reduce((a, d) => a + d.chunks.length, 0)], ['Products', S.products.length], ['FAQs', S.faqs.length], ['Templates', S.templates.length], ['Sequences', S.sequences.length]].map(([l, v]) => (
            <div key={l} className="border border-line rounded-xl px-3 py-2.5"><div className="text-xs text-muted font-semibold">{l}</div><div className="font-display text-xl font-semibold">{v}</div></div>))}</div></div>
      </div>
    </div>);
  if (t === 'profile') body = (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
      <div className="card"><h3>Identity</h3>
        <div className="grid md:grid-cols-2 gap-x-3"><In k="name" l="AI name" /><In k="business" l="Business name" /></div>
        <In k="role" l="Role" /><In k="sells" l="What do you sell?" /><In k="customers" l="Who are your customers?" />
        <label className="lbl">Personality</label>
        <div className="grid md:grid-cols-2 gap-1.5">{['Friendly', 'Professional', 'Funny', 'Formal', 'Empathetic', 'Persuasive'].map((x) => <label key={x} className={chk}><input type="checkbox" className="accent-brand" checked={A.tone.includes(x)} onChange={(e) => setA('tone', e.target.checked ? [...new Set([...A.tone, x])] : A.tone.filter((y) => y !== x), true)} />{x}</label>)}</div>
        <label className="lbl">Languages</label>
        <div className="grid md:grid-cols-2 gap-1.5">{['Hindi', 'English', 'Chhattisgarhi', 'Marathi'].map((x) => <label key={x} className={chk}><input type="checkbox" className="accent-brand" checked={A.langs.includes(x)} onChange={(e) => setA('langs', e.target.checked ? [...new Set([...A.langs, x])] : A.langs.filter((y) => y !== x), true)} />{x}</label>)}</div>
        <label className="lbl">Reply length</label>
        <select className="input" value={A.replyLen} onChange={(e) => setA('replyLen', e.target.value, true)}>{[['short', 'Short, WhatsApp style'], ['medium', 'Medium'], ['detailed', 'Detailed when needed']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <div className="grid gap-4">
        <div className="card"><h3>Sales style</h3><div className="grid gap-2 mt-3">{C.PRESETS.map(([k, l, d]) => (
          <button key={k} type="button" className={cx('text-left border rounded-xl p-3', A.preset === k ? 'border-brand bg-brand-soft' : 'border-line bg-surface')} onClick={() => { A.preset = k; A.replyLen = k === 'support' ? 'detailed' : 'short'; C.save(); C.render(); }}><b className="block text-sm">{l}</b><span className="text-[13px] text-muted">{d}</span></button>))}</div></div>
        <div className="card"><h3>How {A.name} introduces itself</h3><div className="mt-3"><Phone minH={0} title={A.business}><Bubble text={`Namaste! Main ${A.name} hoon, ${A.business} se. ${A.sells} — bataiye kis cheez me madad karun?`} /></Phone></div></div>
      </div>
    </div>);
  if (t === 'behaviour') body = (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
      <div className="card"><div className="card-head"><h3>Behaviour instructions</h3><span className="text-muted text-[13px] ml-auto">Plain language</span></div><textarea className="input" rows={14} defaultValue={A.behaviour} onChange={(e) => setA('behaviour', e.target.value)} /></div>
      <div className="card"><h3>How each reply is built</h3><p className="text-[13px] text-muted">{A.name} never reads the whole PDF. Each reply uses these layers:</p>
        <ol className="mt-3 grid gap-2">{['System rules + guardrails', 'Business behaviour (left)', 'Customer profile, temperature & memory', 'Last 10 messages', 'Top matching knowledge chunks', 'Current message', '→ JSON: reply, intent, temperature, score, order, follow-up, handover'].map((x, i) => <li key={i} className="flex gap-2.5 items-center text-[13px]"><span className="w-5 h-5 rounded-full bg-brand-soft text-brand-ink grid place-items-center text-[11px] font-bold flex-none">{i + 1}</span>{x}</li>)}</ol></div>
    </div>);
  if (t === 'knowledge') body = (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
      <div className="card"><Drop /><AddText />
        <div className="mt-2">{S.docs.map((d) => (
          <div key={d.id} className="flex gap-3 items-center py-3 border-b border-line last:border-b-0">
            <div className="w-10 h-[46px] rounded-[7px] grid place-items-center text-[11px] font-extrabold text-white flex-none" style={{ background: d.type === 'pdf' ? '#D23F3F' : ['xlsx', 'csv'].includes(d.type) ? '#16A06A' : d.type === 'docx' ? '#2563EB' : '#646B78' }}>{d.type.toUpperCase()}</div>
            <div className="flex-1 min-w-0"><b className="text-[13px] block truncate">{d.name}</b><div className="text-xs text-muted">{d.size} · {d.chunks.length} chunks · added {C.relDay(d.at)}</div>
              <div className="flex gap-1.5 flex-wrap text-xs mt-1.5">{['Extracted', 'Chunked', 'Embedded', 'Searchable'].map((x) => <span key={x} className="px-2 py-0.5 rounded-[5px] bg-ok-soft text-ok font-semibold">{x}</span>)}</div></div>
            <div className="flex gap-1 flex-col sm:flex-row"><Btn sm onClick={() => C.openModal('html', { title: d.name, html: d.chunks.map((c, i) => `<div class="chunk"><b>Chunk ${i + 1}</b><br>${C.esc(c)}</div>`).join('') || '<p>No chunks.</p>' })}>Chunks</Btn>
              <Btn sm ghost danger icon="trash" aria-label="Remove file" onClick={() => { S.docs = S.docs.filter((x) => x.id !== d.id); C.save(); C.render(); C.toast('File removed'); }} /></div>
          </div>))}</div></div>
      <div className="card"><h3>Try a search</h3><p className="text-[13px] text-muted mb-2">See which chunks {A.name} would read for a question.</p><KbSearch /></div>
    </div>);
  if (t === 'products') body = (
    <div className="card"><div className="card-head"><h3>Products and prices</h3><Btn sm pri icon="plus" className="ml-auto" onClick={() => C.openModal('product', {})}>Add product</Btn></div>
      <Table wrapClass="!border-0 !shadow-none" head={['Product', 'Category', 'Price', 'AI listens for', '']}>
        {S.products.map((p) => <tr key={p.id}><td className="min-w-[220px]"><b>{p.name}</b><br /><span className="text-[13px] text-muted">{p.desc}</span></td><td>{p.cat}</td><td className="whitespace-nowrap"><b>{C.money(p.price)}</b><br /><span className="text-xs text-muted">{p.unit}</span></td><td className="text-[13px] min-w-[160px]">{p.kw.join(', ')}</td><td><Btn sm onClick={() => C.openModal('product', { id: p.id })}>Edit</Btn></td></tr>)}
      </Table></div>);
  if (t === 'faqs') body = (
    <div className="card"><div className="card-head"><h3>Frequently asked questions</h3><Btn sm pri icon="plus" className="ml-auto" onClick={() => C.openModal('faq', {})}>Add FAQ</Btn></div>
      {S.faqs.map((f, i) => <div key={i} className="flex items-center gap-2.5 py-[9px] border-b border-line last:border-b-0"><div className="flex-1"><b>{f.q}</b><div className="text-[13px] text-muted">{f.a}</div></div><Btn sm ghost danger icon="trash" aria-label="Delete FAQ" onClick={() => { S.faqs.splice(i, 1); C.save(); C.render(); }} /></div>)}</div>);
  if (t === 'scoring') { const sc = S.scoring; const setSc = (k, v) => { sc[k] = v; if (sc.warm >= sc.hot) sc.warm = sc.hot - 5; C.save(); C.render(); };
    body = (
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
        <div className="card"><h3>Hot, warm and cold</h3><p className="text-[13px] text-muted">Every customer message adds or removes points. Temperature comes from the score, minus points when the customer goes quiet.</p>
          <div className="flex h-[34px] rounded-[10px] overflow-hidden text-xs font-bold mt-1.5">
            <div className="grid place-items-center bg-cold-soft text-cold" style={{ flex: sc.warm }}>Cold 0–{sc.warm - 1}</div><div className="grid place-items-center bg-warm-soft text-warm" style={{ flex: sc.hot - sc.warm }}>Warm {sc.warm}–{sc.hot - 1}</div><div className="grid place-items-center bg-hot-soft text-hot" style={{ flex: 100 - sc.hot }}>Hot {sc.hot}+</div></div>
          <div className="grid gap-2.5 mt-4">
            <Range label="Hot from" id="sc-hot" min={50} max={95} value={sc.hot} onChange={(v) => setSc('hot', v)} />
            <Range label="Warm from" id="sc-warm" min={10} max={70} value={sc.warm} onChange={(v) => setSc('warm', v)} />
            <Range label="Cool down every" id="sc-decay" min={1} max={10} value={sc.decay} suf="d" onChange={(v) => setSc('decay', v)} />
            <Range label="by points" id="sc-dp" min={0} max={40} value={sc.decayPts} onChange={(v) => setSc('decayPts', v)} />
          </div>
          <Btn pri className="mt-3.5" onClick={() => { C.refreshTemps(false); C.save(); C.render(); C.toast('All leads re-scored'); }}>Re-score all leads</Btn></div>
        <div className="card"><h3>Points per message type</h3>
          <Table wrapClass="!border-0 !shadow-none mt-2">{Object.entries(sc.pts).map(([k, v]) => <tr key={k}><td className="text-[13px]"><b>{k.replace(/_/g, ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase())}</b></td><td className="w-[110px]"><input className="input !py-1 !px-2" type="number" defaultValue={v} aria-label={`Points for ${k}`} onChange={(e) => { sc.pts[k] = +e.target.value || 0; C.save(); }} /></td></tr>)}</Table></div>
      </div>); }
  if (t === 'guard') body = (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <div className="grid gap-4">
        <div className="card"><h3>{A.name} can</h3><div className="grid md:grid-cols-2 gap-1.5 mt-2.5">{[['answer', 'Answer questions'], ['recommend', 'Recommend products'], ['interest', 'Score leads hot / warm / cold'], ['orders', 'Create order requests'], ['followups', 'Schedule follow-ups']].map(([k, l]) => <label key={k} className={chk}><input type="checkbox" className="accent-brand" checked={!!A.can[k]} onChange={(e) => { A.can[k] = e.target.checked; C.save(); C.render(); }} />{l}</label>)}</div></div>
        <div className="card"><h3>{A.name} cannot</h3><div className="grid md:grid-cols-2 gap-1.5 mt-2.5">{[['prices', 'Change prices'], ['discounts', 'Promise discounts'], ['payment', 'Confirm payments'], ['complaints', 'Handle complaints alone']].map(([k, l]) => <label key={k} className={chk}><input type="checkbox" className="accent-brand" checked={!!A.cannot[k]} onChange={(e) => { A.cannot[k] = e.target.checked; C.save(); C.render(); }} />{l}</label>)}</div></div>
      </div>
      <div className="grid gap-4">
        <div className="card"><h3>Hand over to team when confidence is below</h3><div className="grid grid-cols-[1fr_52px] gap-2.5 items-center mt-3"><input type="range" min="20" max="90" value={A.threshold} aria-label="Confidence threshold" className="accent-brand" onChange={(e) => setA('threshold', +e.target.value, true)} /><b>{A.threshold}%</b></div></div>
        <div className="card"><h3>Never say</h3><p className="text-[13px] text-muted">Comma separated words or promises the AI must avoid.</p><textarea className="input" rows={3} defaultValue={A.blocked} onChange={(e) => setA('blocked', e.target.value)} /></div>
      </div>
    </div>);
  if (t === 'test') body = <TestChat />;
  return (
    <>
      <div className="flex gap-[18px] items-center flex-wrap text-white rounded-xl2 px-[22px] py-5 mb-[18px]" style={{ background: 'linear-gradient(120deg,var(--brand) 0%,var(--brand-ink) 100%)' }}>
        <div className="w-16 h-16 rounded-[18px] bg-white/20 grid place-items-center font-display text-[28px] font-bold flex-none">{A.name[0] || 'R'}</div>
        <div><h2 className="text-2xl">{A.name}</h2><div className="text-[13px] opacity-90">{A.role} · {A.business} · {A.langs.join(' + ')}</div>
          <label className="flex items-center gap-2 text-[13px] mt-2 cursor-pointer"><Toggle flame checked={A.live} label="AI live" onChange={(v) => { A.live = v; C.save(); C.render(); C.toast(v ? `<b>${C.esc(A.name)}</b> is replying again` : 'AI paused — your team replies to all chats'); }} />{A.live ? 'Replying on WhatsApp' : 'Paused — team replies only'}</label></div>
        <div className="flex gap-6 lg:ml-auto flex-wrap">{[[(9845 + aiM.length).toLocaleString('en-IN'), 'Replies'], ['82%', 'Resolved alone'], [avgConf + '%', 'Avg confidence'], [S.contacts.filter((c) => c.mode === 'human').length, 'With team now']].map(([b, l]) => <div key={l}><b className="block font-display text-[22px]">{b}</b><span className="text-xs opacity-85">{l}</span></div>)}</div>
      </div>
      <Tabs value={t} onChange={(k) => C.setUI({ agentTab: k })} tabs={[['overview', 'Overview'], ['profile', 'Personality'], ['behaviour', 'Behaviour'], ['knowledge', 'Knowledge base'], ['products', 'Products'], ['faqs', 'FAQs'], ['scoring', 'Lead scoring'], ['guard', 'Guardrails'], ['test', 'Test AI']]} />
      {body}
    </>
  );
}
