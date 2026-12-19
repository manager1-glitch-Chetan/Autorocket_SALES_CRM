import { useEffect, useRef, useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { services } from '../lib/claude.js';
import { dt, fmtDur } from '../lib/core.js';
import { ANALYSE_PROMPT, C, agentName, byLabel, cname, done, langOf, outcome, repName, scopeCalls, toRes, TOOL_DEFS, ttsVoice } from '../lib/logic.js';
import { Chip, DataTable, Empty, Li, sentTone } from '../components/ui.jsx';
import ScoreBars from '../components/ScoreBars.jsx';

const Hl = ({ text, q }) => {
  if (!q || q.length < 2) return text;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts.map((p, i) => (p.toLowerCase() === q.toLowerCase() ? <mark key={i} className="bg-amber-100 rounded px-0.5">{p}</mark> : p));
};

function CallDetail({ c, q }) {
  const { st, up, get, toast } = useStore();
  const [playing, setPlaying] = useState(false); const [cur, setCur] = useState(-1); const [rate, setRate] = useState(1); const [busy, setBusy] = useState(false); const [copied, setCopied] = useState(false);
  const stopRef = useRef(false);
  useEffect(() => () => { try { services.tts?.stop(); } catch {} }, [c.id]);
  const r = c.res || {}; const ct = C(st, c.contactId); const cu = r.customer || {};
  const canDl = ['owner', 'admin', 'superadmin'].includes(st.role);
  const a = st.agents.find((x) => x.id === c.agentId);

  const play = async (from = 0) => {
    if (!services.tts) return toast('Playback needs a voice service (works inside claude.ai).');
    try { services.tts.stop(); } catch {}
    stopRef.current = false; setPlaying(true);
    const lines = c.transcript.slice(from).map((t, i) => ({ id: String(from + i), text: t.text, rate, language: langOf(t.text) === 'English' ? 'en' : 'hi',
      voice: t.who === 'agent' ? (c.by === 'ai' ? ttsVoice(st, a?.voice) : 'rounded') : c.by === 'ai' && ttsVoice(st, a?.voice) === 'glassy' ? 'airy' : 'glassy' }));
    const off = services.tts.onLine?.(({ id }) => setCur(+id));
    try { await services.tts.speak(lines); } catch {}
    if (typeof off === 'function') off(); setPlaying(false); setCur(-1);
  };
  const stop = () => { try { services.tts?.stop(); } catch {} setPlaying(false); setCur(-1); };
  const reanalyse = async () => {
    if (!services.sample) return toast('The AI report needs the AI backend (works inside claude.ai).');
    setBusy(true);
    try { const res = toRes(await services.sample.json(ANALYSE_PROMPT(a || get().agents[0], c.transcript, c.actions || [], c.by === 'human'), { modelTier: 'quick' })); up((d) => { d.calls.find((x) => x.id === c.id).res = res; audit(d, 'Re-ran AI report for ' + c.id); }); }
    catch { toast('Could not write the report. Try again.'); }
    setBusy(false);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(c.transcript.map((t) => `[${fmtDur(t.t || 0)}] ${t.who === 'agent' ? (c.by === 'ai' ? 'AI agent' : 'Executive') : 'Customer'}: ${t.text}`).join('\n')); setCopied(true); } catch { toast('Select the text to copy it.'); } };
  const bars = Array.from({ length: 48 }, (_, i) => 20 + Math.abs(Math.sin(i * 1.7 + c.dur)) * 80);
  const prog = cur < 0 ? 0 : Math.round(((cur + 1) / c.transcript.length) * 48);

  return (
    <div className="grid gap-3">
      <div className="row items-start"><div className="grow"><h2 className="text-[19px]">{cname(st, c.contactId)}</h2><span className="small">{ct?.phone} · {byLabel(st, c)} ({c.by === 'ai' ? 'AI agent' : 'human executive'}) · {dt(c.at)} · {c.dur ? fmtDur(c.dur) : 'not connected'} · call id {c.id}</span></div><Chip tone={done(c) ? 'ok' : 'bad'}>{outcome(c)}</Chip></div>
      {c.failed && <p className="note !text-red-700">{r.err || 'Call failed'}</p>}
      {!!c.transcript.length && <>
        <div className="flex items-center gap-3 bg-soft rounded-xl px-3 py-2.5">
          <button data-ro-ok className="btn w-11 h-11 !px-0 !rounded-full shrink-0" aria-label={playing ? 'Stop' : 'Play recording'} onClick={() => (playing ? stop() : play(0))}>{playing ? '■' : '▶'}</button>
          <div className="flex-1 flex items-center gap-[2px] h-9">{bars.map((h, i) => <i key={i} className={`flex-1 rounded-sm ${i < prog ? 'bg-brand' : 'bg-line'}`} style={{ height: h + '%' }} />)}</div>
          <select data-ro-ok className="input !w-auto !min-h-[34px] !py-0.5 !text-[13px]" value={rate} onChange={(e) => { setRate(+e.target.value); try { services.tts?.setRate?.(+e.target.value); } catch {} }} aria-label="Playback speed">{[0.75, 1, 1.25, 1.5].map((x) => <option key={x} value={x}>{x}×</option>)}</select>
        </div>
        <div className="row small -mt-1"><span className="grow">Recording: stored privately, played with a link that expires. Here playback reads the transcript in AI voices; tap a line to start from it.</span>
          <button className="btn btn-sm btn-ghost" disabled={!canDl} title={canDl ? '' : 'Your role cannot download recordings'} onClick={() => toast('Real recordings download through a signed link from your storage bucket once the backend is connected.')}>Download</button></div>
      </>}
      {r.summary && (
        <div className="border border-line rounded-xl p-3.5 grid gap-2.5 text-sm">
          <div className="row"><b className="grow">AI report</b>{r.sentiment && <Chip tone={sentTone(r.sentiment)}>{r.sentiment}</Chip>}{r.interest && <Chip>Interest: {r.interest}</Chip>}{r.result && <Chip tone="br">{r.result}</Chip>}</div>
          <p className="m-0">{r.summary}</p>
          {r.intent ? <div className="grid-auto"><div><b className="small">Primary intent</b><br />{r.intent}</div><div><b className="small">Next best action</b><br />{r.nextAction || '–'}</div></div> : r.nextAction && <p className="m-0"><b>Next step:</b> {r.nextAction}</p>}
          {(cu.name || cu.requirements) && <details open><summary className="cursor-pointer font-bold">Customer information</summary><div className="grid-auto mt-1.5">{[['Name', cu.name], ['Company', cu.company], ['Requirement', cu.requirements], ['Product interest', cu.product], ['Budget (only if said)', cu.budget], ['Timeline', cu.timeline]].map(([k, v]) => <div key={k}><span className="small">{k}</span><br />{v || '–'}</div>)}</div></details>}
          {r.objections ? <details><summary className="cursor-pointer font-bold">Conversation analysis</summary><div className="grid-auto mt-1.5">{[['Objections', r.objections], ['Questions asked', r.questions], ['Important statements', r.statements], ['Unresolved', r.unresolved]].map(([k, v]) => <div key={k}><b className="small">{k}</b><Li items={v} /></div>)}</div></details> : r.keyPoints?.length ? <Li items={r.keyPoints} /> : null}
          {r.lead && <div><b className="small">Lead qualification</b><div className="row mt-1"><b>{r.lead.score}/100</b><Chip tone={r.lead.category === 'Hot' ? 'bad' : r.lead.category === 'Warm' ? 'warn' : ''}>{r.lead.category}</Chip><span className="small grow">{(r.lead.reasons || []).join(' · ')}</span></div></div>}
          {r.followup && <div className="note"><b>Follow-up extracted:</b> {r.followup.date} at {r.followup.time} ({r.followup.tz || 'Asia/Kolkata'}) · {r.followup.reason}{r.followup.exec ? ' · ' + r.followup.exec : ''}</div>}
          <ScoreBars res={r} />
          <span className="small">AI-generated analysis. The transcript below is what was actually said.</span>
        </div>
      )}
      {c.transcript.length ? <>
        <div className="row"><h3 className="grow">Transcript</h3><button data-ro-ok className="btn btn-sm btn-ghost" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button><button className="btn btn-sm btn-ghost" disabled={busy} onClick={reanalyse}>{busy ? 'Writing…' : 'Re-run AI report'}</button></div>
        <div className="grid gap-2">
          {c.transcript.map((t, i) => (
            <div key={i} onClick={() => play(i)} className="grid grid-cols-[44px_minmax(0,1fr)] gap-2 text-[14.5px] cursor-pointer">
              <span className="text-xs text-mut pt-0.5">{fmtDur(t.t || 0)}</span>
              <p className={`m-0 px-1.5 py-0.5 rounded ${cur === i ? 'bg-brand-soft' : ''}`}>
                <b className={t.who === 'agent' ? 'text-brand-text' : 'text-amber-700'}>{t.who === 'agent' ? (c.by === 'ai' ? agentName(st, c.agentId) + ' (AI)' : repName(st, c.repId) + ' (human)') : cname(st, c.contactId).split(' ')[0]}:</b> <Hl text={t.text} q={q} /> <Chip className="!text-[10px]">{langOf(t.text)}</Chip>
              </p>
            </div>
          ))}
        </div>
      </> : <p className="note">No conversation on this call.</p>}
      {c.notes && <><h3>Executive notes</h3><p className="m-0">{c.notes}</p></>}
      {!!c.actions?.length && <><h3>Actions the AI took</h3>{c.actions.map((x, i) => <div key={i} className="border border-dashed border-line rounded-xl px-3 py-2 text-[13px] text-mut"><b className="text-brand-text">{TOOL_DEFS[x.tool]?.l || x.tool}</b> {JSON.stringify(x.output || '')}</div>)}</>}
    </div>
  );
}

export default function Calls() {
  const { st, eph, setE } = useStore();
  const [q, setQ] = useState(''); const [fb, setFb] = useState(''); const [fo, setFo] = useState(''); const [fd, setFd] = useState('');
  const all = scopeCalls(st, st.calls);
  const list = all.filter((c) => (!fb || c.by === fb) && (!fo || String(+done(c)) === fo) && (!fd || c.dir === fd) && (!q || [cname(st, c.contactId), C(st, c.contactId)?.phone, byLabel(st, c), outcome(c), c.res?.summary, c.notes, ...c.transcript.map((t) => t.text)].join(' ').toLowerCase().includes(q.toLowerCase())));
  const selId = list.some((c) => c.id === eph.selCall) ? eph.selCall : list[0]?.id;
  const sel = st.calls.find((c) => c.id === selId);
  const detailRef = useRef(null);

  return (
    <>
      <div className="flex flex-wrap gap-2.5 mb-3.5">
        <input data-ro-ok className="input !w-auto grow min-w-[200px]" type="search" placeholder="Search name, number or words said" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search calls" />
        <select data-ro-ok className="input !w-auto" value={fb} onChange={(e) => setFb(e.target.value)} aria-label="Handled by"><option value="">AI and team</option><option value="ai">AI agents</option><option value="human">Human reps</option></select>
        <select data-ro-ok className="input !w-auto" value={fo} onChange={(e) => setFo(e.target.value)} aria-label="Result"><option value="">All results</option><option value="1">Goal reached</option><option value="0">Goal not reached</option></select>
        <select data-ro-ok className="input !w-auto" value={fd} onChange={(e) => setFd(e.target.value)} aria-label="Direction"><option value="">In and out</option><option value="in">Inbound</option><option value="out">Outbound</option></select>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr] items-start">
        <div className="card !p-2.5">
          <DataTable rows={list.slice(0, 200)} selected={selId} empty="No calls match these filters." onRow={(c) => { setE({ selCall: c.id }); if (innerWidth < 1280) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth' }), 30); }} cols={[
            { label: 'Contact', render: (c) => <><b>{cname(st, c.contactId)}</b><br /><span className="small">{c.dir === 'in' ? 'Inbound' : 'Outbound'}{c.live ? ' · test call' : ''}{c.campaignId ? ' · ' + (st.campaigns.find((x) => x.id === c.campaignId)?.name || '') : ''}</span></> },
            { label: 'Handled by', render: (c) => <>{byLabel(st, c)} <Chip tone={c.by === 'ai' ? 'br' : ''}>{c.by === 'ai' ? 'AI' : 'Human'}</Chip></> },
            { label: 'Result', render: (c) => <Chip tone={done(c) ? 'ok' : 'bad'}>{outcome(c)}</Chip> },
            { label: 'Length', render: (c) => (c.dur ? fmtDur(c.dur) : '–'), className: 'whitespace-nowrap' },
            { label: 'When', render: (c) => dt(c.at), className: 'whitespace-nowrap' },
          ]} />
          <p className="small m-2">{list.length} of {all.length} calls</p>
        </div>
        <div ref={detailRef} className="card xl:sticky xl:top-[84px] xl:max-h-[calc(100vh-100px)] xl:overflow-y-auto">
          {sel ? <CallDetail key={sel.id} c={sel} q={q.trim()} /> : <Empty>No calls match these filters.</Empty>}
        </div>
      </div>
    </>
  );
}
