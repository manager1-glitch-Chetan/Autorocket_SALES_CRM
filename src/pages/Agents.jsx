import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { services, NOAI } from '../lib/claude.js';
import { agentReply } from '../lib/agent.js';
import { agentDefaults, dt, LANGS, pct, rid, TTSL, VOICES } from '../lib/core.js';
import { ctxInfo, TOOL_DEFS, ttsVoice } from '../lib/logic.js';
import { Chip, Tabs } from '../components/ui.jsx';
import TestConsole from '../components/TestConsole.jsx';

const CATS = ['Sales Agent', 'Lead Qualification Agent', 'Customer Support Agent', 'Appointment Booking Agent', 'Payment Reminder Agent', 'Order Confirmation Agent', 'Customer Feedback Agent', 'Recruitment Agent', 'Follow-up Agent', 'Custom Agent'];
const HANDOVER = ['Customer asks for a human', 'AI cannot answer', 'High-value lead', 'Complaint', 'Sensitive issue', 'Payment dispute'];
const ETABS = [['basic', 'Basics'], ['voice', 'Voice'], ['models', 'AI models'], ['convo', 'Conversation'], ['tools', 'Tools'], ['know', 'Knowledge'], ['versions', 'Versions'], ['tests', 'Test scenarios']];
const SNAP = (a) => { const { versions, ...rest } = a; return JSON.parse(JSON.stringify(rest)); };

export default function Agents() {
  const { st, up, get, toast, eph } = useStore();
  const [tab, setTab] = useState(eph.ctxVal !== 'in' ? 'tests' : 'basic');
  const [undo, setUndo] = useState([]);
  const [vnote, setVnote] = useState('');
  const [sc, setSc] = useState({ name: '', per: '', exp: '' });
  const [running, setRunning] = useState({});
  const a = st.agents.find((x) => x.id === st.cur) || st.agents[0];

  const setF = (k, v) => {
    setUndo((u) => (u.length && u.at(-1).ts > Date.now() - 1500 ? u : [...u, { ts: Date.now(), a: JSON.parse(JSON.stringify(a)) }]));
    up((d) => { d.agents.find((x) => x.id === a.id)[k] = v; });
  };
  const toggleIn = (k, v) => setF(k, (a[k] || []).includes(v) ? a[k].filter((x) => x !== v) : [...(a[k] || []), v]);
  const inp = (k, props = {}) => <input className="input" value={a[k] ?? ''} onChange={(e) => setF(k, props.type === 'number' ? +e.target.value : e.target.value)} {...props} />;
  const sel = (k, opts) => <select className="input" value={a[k] ?? ''} onChange={(e) => setF(k, e.target.value)}>{opts.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>;
  const chk = (k, label) => <label className="flex items-center gap-2 font-medium min-h-[32px]"><input type="checkbox" className="check" checked={!!a[k]} onChange={(e) => setF(k, e.target.checked)} />{label}</label>;
  const rng = (k, label, min, max, step) => (
    <label className="label">{label}<div className="grid grid-cols-[minmax(0,1fr)_48px] gap-2.5 items-center"><input type="range" className="accent-brand" min={min} max={max} step={step} value={a[k]} onChange={(e) => setF(k, +e.target.value)} /><output className="font-bold text-right text-sm">{a[k]}</output></div></label>
  );
  const provOpts = (cap) => st.providers.filter((p) => p.kind === 'ai' && p.caps[cap] && p.caps[cap] !== 'no').map((p) => [p.id, `${p.name}${p.id === 'preview' || p.status === 'Connected' ? '' : ' · ' + p.status.toLowerCase()}${p.caps[cap] === 'check' ? ' · unverified' : ''}`]);
  const voiceOpts = [...VOICES.map((v) => [v.id, v.name]), ...st.voices.map((v) => [v.id, `${v.name} (cloned${v.status === 'Ready' ? '' : ', not ready'})`])];
  const pub = (a.versions || []).find((v) => v.status === 'Published');

  const newAgent = () => { const n = { id: rid('a-'), name: 'New agent', role: '', lang: 'en', voice: 'rounded', greet: 'Hello, how can I help you today?', prompt: '', kb: '', tools: ['schedule_callback', 'transfer_to_human', 'end_call'] }; Object.assign(n, agentDefaults(n)); up((d) => { d.agents.push(n); d.cur = n.id; audit(d, 'Created agent'); }); setTab('basic'); };
  const dup = () => up((d) => { const n = { ...JSON.parse(JSON.stringify(a)), id: rid('a-'), versions: [], status: 'Draft', name: a.name + ' copy' }; d.agents.push(n); d.cur = n.id; });
  const del = () => { if (st.agents.length < 2) return; const i = st.agents.findIndex((x) => x.id === a.id); setUndo((u) => [...u, { ts: 0, deleted: a, i }]); up((d) => { d.agents.splice(i, 1); d.cur = d.agents[0].id; audit(d, 'Deleted agent ' + a.name); }); toast('Agent deleted. Press Undo to bring it back.'); };
  const doUndo = () => { const u = undo.at(-1); if (!u) return; setUndo(undo.slice(0, -1)); up((d) => { if (u.deleted) { d.agents.splice(u.i, 0, u.deleted); d.cur = u.deleted.id; } else { const i = d.agents.findIndex((x) => x.id === u.a.id); if (i > -1) d.agents[i] = u.a; d.cur = u.a.id; } }); };
  const preview = async () => {
    if (!services.tts) return toast('Voice preview needs a TTS service (works inside claude.ai).');
    const p = st.providers.find((x) => x.id === a.ttsProv); if (p && p.id !== 'preview') toast(`Previewing with the built-in voice. ${p.name} voices play once the backend is connected.`);
    try { await services.tts.speak(a.greet || 'Hello! How can I help you today?', { voice: ttsVoice(st, a.voice), language: TTSL[a.lang] || 'en', rate: a.speed || 1 }); } catch {}
  };
  const saveVersion = () => up((d) => { const ag = d.agents.find((x) => x.id === a.id); const v = Math.max(0, ...ag.versions.map((x) => x.v)) + 1; ag.versions.push({ v, at: Date.now(), status: 'Draft', note: vnote.trim() || 'Saved from the builder', by: d.session?.name || '', snap: SNAP(a) }); audit(d, `Saved ${a.name} v${v}`); setVnote(''); toast('Saved as v' + v + ' (draft)'); });
  const verAct = (kind, n) => {
    if (kind === 'approve' && !['owner', 'admin', 'superadmin', 'manager'].includes(st.role)) return toast('Only a manager or admin can approve a version');
    up((d) => {
      const ag = d.agents.find((x) => x.id === a.id); const v = ag.versions.find((x) => x.v === n);
      if (kind === 'approve') { v.status = 'Approved'; audit(d, `Approved ${a.name} v${n}`); }
      if (kind === 'publish') { ag.versions.forEach((x) => { if (x.status === 'Published') x.status = 'Archived'; }); v.status = 'Published'; ag.status = 'Active'; audit(d, `Published ${a.name} v${n}`); }
      if (kind === 'restore') { const keep = JSON.parse(JSON.stringify(ag.versions)); Object.assign(ag, JSON.parse(JSON.stringify(v.snap)), { versions: keep }); }
    });
    if (kind === 'publish') toast(`${a.name} v${n} is now live`); if (kind === 'restore') toast('Restored v' + n + ' into the draft');
  };

  const scen = st.scen.filter((s) => s.agentId === a.id);
  const runs = scen.filter((s) => s.last);
  const runScenario = async (s) => {
    if (!services.sample) return toast(NOAI);
    const ag = get().agents.find((x) => x.id === s.agentId); if (!ag) return;
    setRunning((r) => ({ ...r, [s.id]: true }));
    const tr = [{ who: 'agent', text: ag.greet }]; const lats = [];
    try {
      for (let i = 0; i < 6; i++) {
        const cl = await services.sample(`You are role-playing a phone CALLER to test an AI phone agent. Your persona and goal: ${s.persona}\nStay in character. Reply with one short spoken line (at most 2 sentences). If your goal is done or the agent has said goodbye, reply exactly: [HANGUP]\n\nCall so far:\n${tr.map((t) => (t.who === 'agent' ? 'Agent' : 'You') + ': ' + t.text).join('\n')}\n\nYour next line:`, { modelTier: 'quick', cache: false });
        const ct = (cl.text || '').trim(); if (!ct || /\[HANGUP\]/i.test(ct)) break;
        tr.push({ who: 'caller', text: ct });
        const r = await agentReply({ get, up, agent: ag, trans: tr, cx: { ...ctxInfo(get(), 'in'), text: ctxInfo(get(), 'in').text + ' (This is an automated test call.)' }, sim: true });
        lats.push(r.first); tr.push({ who: 'agent', text: r.text }); if (r.ended) break;
      }
      const ev = await services.sample.json(`An AI phone agent was tested with a simulated caller. Expected result: "${s.expect}".\nTranscript:\n${tr.map((t) => (t.who === 'agent' ? 'Agent' : 'Caller') + ': ' + t.text).join('\n')}\nReturn JSON {"passed": boolean, "reason": one short sentence explaining why}`, { modelTier: 'quick' });
      up((d) => { const x = d.scen.find((y) => y.id === s.id); if (x) x.last = { passed: !!ev.passed, reason: ev.reason || '', turns: tr.length, lat: lats.length ? (lats.reduce((p, q) => p + q, 0) / lats.length).toFixed(1) : '–', at: Date.now(), tr }; audit(d, `Ran test "${s.name}": ${ev.passed ? 'passed' : 'failed'}`); });
    } catch (e) { toast('Test run stopped: ' + (e?.code === 'rate_limited' ? 'too many requests, try again shortly' : 'the AI did not answer')); }
    setRunning((r) => ({ ...r, [s.id]: false }));
  };
  const addScenario = () => { if (!sc.name || !sc.per || !sc.exp) return toast('Fill in the name, caller persona and expected result'); up((d) => { d.scen.push({ id: rid('s'), agentId: a.id, name: sc.name, persona: sc.per, expect: sc.exp }); }); setSc({ name: '', per: '', exp: '' }); };
  const prov = (k) => st.providers.find((x) => x.id === a[k]);

  return (
    <div className="grid gap-4 items-start grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] 2xl:grid-cols-[220px_minmax(0,1fr)_400px]">
      <div className="flex md:grid gap-2 overflow-x-auto pb-1">
        {st.agents.map((x) => (
          <button key={x.id} className={`btn !justify-start text-left !grid shrink-0 min-w-[160px] md:min-w-0 ${x.id === a.id ? '!border-brand !bg-brand-soft text-brand-text' : ''}`} onClick={() => up((d) => { d.cur = x.id; })} aria-pressed={x.id === a.id}>
            <span><i className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: x.color }} />{x.name || 'Untitled'}</span>
            <small className="font-medium text-xs text-mut">{x.category} · {x.status}</small>
          </button>
        ))}
      </div>

      <form className="card grid gap-3.5" onSubmit={(e) => e.preventDefault()} autoComplete="off">
        <div className="row"><h2 className="text-[19px] grow">{a.name || 'Agent builder'}</h2><Chip tone={pub ? 'ok' : 'warn'}>{pub ? 'Live: v' + pub.v : 'Not published'}</Chip></div>
        <Tabs tabs={ETABS} value={tab} onChange={setTab} className="-mx-4 sm:-mx-5 px-4 sm:px-5" />

        {tab === 'basic' && <div className="grid gap-3.5">
          <div className="grid-auto"><label className="label">Agent name{inp('name')}</label><label className="label">Category{sel('category', CATS)}</label></div>
          <label className="label">Description{inp('desc', { placeholder: 'One line about what this agent does' })}</label>
          <label className="label">Purpose (goal of every call){inp('purpose', { placeholder: 'e.g. Book a doctor appointment' })}</label>
          <div className="grid-auto"><label className="label">Language{sel('lang', Object.entries(LANGS))}</label><label className="label">Status{sel('status', ['Draft', 'Active', 'Paused'])}</label>
            <label className="label">Avatar colour{sel('color', [['#2563eb', 'Blue'], ['#12b76a', 'Green'], ['#f59e0b', 'Amber'], ['#e5484d', 'Red'], ['#7c3aed', 'Violet'], ['#0891b2', 'Teal']])}</label></div>
          <label className="label">Role shown to callers{inp('role')}</label>
          <label className="label">Agent instructions (prompt)<textarea className="input min-h-[160px]" value={a.prompt} onChange={(e) => setF('prompt', e.target.value)} /></label>
          <p className="note">Prompt tips: say who the agent is, the one goal of the call, what it must never do, and when to hand over to a person.</p>
        </div>}

        {tab === 'voice' && <div className="grid gap-3.5">
          <div className="grid-auto"><label className="label">Voice provider{sel('ttsProv', provOpts('tts'))}</label><label className="label">Voice{sel('voice', voiceOpts)}</label></div>
          <div className="grid-auto"><label className="label">Gender{sel('gender', ['Female', 'Male', 'Neutral'])}</label><label className="label">Accent{sel('accent', ['Indian English', 'Neutral Hindi', 'Hinglish', 'Tamil English', 'Bengali English', 'US English', 'UK English'])}</label><label className="label">Response style{sel('style', ['Conversational', 'Formal', 'Energetic', 'Empathetic', 'Concise'])}</label></div>
          {rng('speed', 'Speaking speed', 0.7, 1.5, 0.05)}{rng('pitch', 'Pitch', -6, 6, 1)}{rng('stability', 'Stability', 0, 1, 0.05)}{rng('natural', 'Naturalness', 0, 1, 0.05)}
          <div className="row"><button type="button" className="btn" onClick={preview}>▶ Preview voice</button><span className="small">Preview here uses speed only. Pitch, stability and naturalness go to the voice provider on real calls, if it supports them.</span></div>
        </div>}

        {tab === 'models' && <div className="grid gap-3.5">
          <p className="note">Providers and models come from Integrations → Telephony & AI providers, so nothing is fixed in the calling engine. Test calls on this page run on the built-in AI.</p>
          {[['llm', 'LLM'], ['stt', 'Speech-to-text'], ['tts', 'Text-to-speech']].map(([k, l]) => (
            <div key={k} className="grid-auto"><label className="label">{l} provider{sel(k + 'Prov', provOpts(k))}</label><label className="label">{l} model{inp(k + 'Model', { placeholder: 'Model id from the provider' })}</label></div>
          ))}
          <div className="grid gap-1 small">{[['llmProv', 'LLM'], ['sttProv', 'Speech-to-text'], ['ttsProv', 'Text-to-speech']].map(([k, l]) => { const p = prov(k); return p && <div key={k}>{l}: {p.name} <Chip tone={p.id === 'preview' || p.status === 'Connected' ? 'ok' : 'warn'}>{p.id === 'preview' ? 'Built in' : p.key ? `Your key ····${p.key} · ${p.status}` : 'Bring your own key: not added'}</Chip></div>; })}</div>
        </div>}

        {tab === 'convo' && <div className="grid gap-3.5">
          <label className="label">Greeting message{inp('greet')}</label>
          <div className="grid-auto"><label className="label">Tone{sel('tone', ['Warm and polite', 'Professional', 'Friendly and casual', 'Calm and reassuring', 'Upbeat sales'])}</label>
            <label className="label">Max call length (min){inp('maxDur', { type: 'number', min: 1, max: 60 })}</label><label className="label">Silence timeout (s){inp('silence', { type: 'number', min: 3, max: 60 })}</label><label className="label">Response delay (ms){inp('delay', { type: 'number', min: 0, max: 2000, step: 50 })}</label></div>
          <fieldset className="border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap gap-x-4"><legend className="font-bold text-sm px-1.5">Turn-taking</legend>{chk('interrupt', 'Stop talking when interrupted')}{chk('barge', 'Allow barge-in')}{chk('langSwitch', 'Switch language with the caller')}{chk('memory', 'Remember past calls with this contact')}</fieldset>
          <label className="label">Fallback reply (when the answer isn't known){inp('fallback')}</label>
          <fieldset className="border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap gap-x-4"><legend className="font-bold text-sm px-1.5">Hand over to a human when</legend>{HANDOVER.map((h) => <label key={h} className="flex items-center gap-2 font-medium min-h-[32px]"><input type="checkbox" className="check" checked={(a.handover || []).includes(h)} onChange={() => toggleIn('handover', h)} />{h}</label>)}</fieldset>
          <label className="label">End the call when<textarea className="input" rows={3} value={a.endConds} onChange={(e) => setF('endConds', e.target.value)} /></label>
        </div>}

        {tab === 'tools' && <div className="grid gap-3.5">
          <fieldset className="border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap gap-x-4"><legend className="font-bold text-sm px-1.5">Tools the agent can use</legend>{Object.entries(TOOL_DEFS).map(([k, t]) => <label key={k} className="flex items-center gap-2 font-medium min-h-[32px]"><input type="checkbox" className="check" checked={(a.tools || []).includes(k)} onChange={() => toggleIn('tools', k)} />{t.l}</label>)}</fieldset>
          <p className="note">Tools update this app's leads, follow-ups, appointments and transfers. Slots, orders and reference numbers are sample data until your backend connects real systems.</p>
        </div>}

        {tab === 'know' && <div className="grid gap-3.5">
          <fieldset className="border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap gap-x-4"><legend className="font-bold text-sm px-1.5">Knowledge bases this agent searches</legend>{st.kbs.length ? st.kbs.map((k) => <label key={k.id} className="flex items-center gap-2 font-medium min-h-[32px]"><input type="checkbox" className="check" checked={(a.kbs || []).includes(k.id)} onChange={() => toggleIn('kbs', k.id)} />{k.name} <span className="small">({k.docs.filter((d) => d.status === 'Ready').length} ready)</span></label>) : <span className="small">No knowledge bases yet.</span>}</fieldset>
          <label className="label">Quick facts (always given to the agent)<textarea className="input" rows={4} value={a.kb} onChange={(e) => setF('kb', e.target.value)} /></label>
          <p className="note">On each turn the agent gets only the few passages that match what the caller said. If the answer isn't there, it says so and offers a person. <a href="#kb" className="text-brand-text font-semibold">Manage knowledge bases</a></p>
        </div>}

        {tab === 'versions' && <div className="grid gap-2">
          <div className="flex gap-2"><input className="input" placeholder="What changed?" value={vnote} onChange={(e) => setVnote(e.target.value)} /><button type="button" className="btn btn-primary shrink-0" onClick={saveVersion}>Save as new version</button></div>
          {pub && JSON.stringify(pub.snap) !== JSON.stringify(SNAP(a)) && <p className="note">The draft has changes that are not live yet. Save a version, have it approved, then publish.</p>}
          {[...(a.versions || [])].sort((x, y) => y.v - x.v).map((v) => (
            <div key={v.v} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-center py-2.5 border-b border-line">
              <b>v{v.v}</b>
              <div><Chip tone={v.status === 'Published' ? 'ok' : v.status === 'Approved' ? 'br' : v.status === 'Archived' ? '' : 'warn'}>{v.status}</Chip> <span className="small">{dt(v.at)} · {v.by}</span></div>
              <div className="flex gap-1.5 row-span-2">
                {v.status === 'Draft' && <button type="button" className="btn btn-sm" onClick={() => verAct('approve', v.v)}>Approve</button>}
                {v.status === 'Approved' && <button type="button" className="btn btn-sm btn-primary" onClick={() => verAct('publish', v.v)}>Publish</button>}
                <button type="button" className="btn btn-sm" onClick={() => verAct('restore', v.v)}>Restore</button>
              </div>
              <span className="small col-start-2">{v.note}</span>
            </div>
          ))}
          <p className="note">Only an approved version can be published. Live calls always use the published version; edits stay in the draft until you publish.</p>
        </div>}

        {tab === 'tests' && <div className="grid gap-2.5">
          <div className="row"><b className="grow">Test scenarios</b><Chip tone="br">{runs.length ? `Pass rate ${pct(runs.filter((s) => s.last.passed).length, runs.length)}% of ${runs.length}` : 'Not run yet'}</Chip><button type="button" className="btn btn-primary" onClick={async () => { for (const s of scen) await runScenario(s); }}>Run all</button></div>
          {scen.map((s) => (
            <div key={s.id} className="border border-line rounded-xl p-3 grid gap-1.5">
              <div className="row"><b className="grow">{s.name}</b>{s.last && !running[s.id] && <Chip tone={s.last.passed ? 'ok' : 'bad'}>{s.last.passed ? 'Passed' : 'Failed'}</Chip>}
                <button type="button" className="btn btn-sm" disabled={running[s.id]} onClick={() => runScenario(s)}>{running[s.id] ? 'Running…' : 'Run'}</button>
                <button type="button" className="btn btn-sm btn-ghost" aria-label="Delete scenario" onClick={() => up((d) => { d.scen = d.scen.filter((x) => x.id !== s.id); })}>✕</button></div>
              <span className="small">Caller: {s.persona}</span><span className="small"><b>Expected:</b> {s.expect}</span>
              {s.last && <>
                <span className="small">{s.last.reason} · {s.last.turns} turns · average reply {s.last.lat} s · {dt(s.last.at)}</span>
                <details><summary className="small cursor-pointer">Transcript</summary><div className="bg-soft rounded-lg p-2 grid gap-1 max-h-[220px] overflow-y-auto text-sm">{s.last.tr.map((t, i) => <p key={i} className="m-0"><b className={t.who === 'agent' ? 'text-brand-text' : 'text-amber-700'}>{t.who === 'agent' ? a.name : 'Caller'}:</b> {t.text}</p>)}</div></details>
              </>}
            </div>
          ))}
          {!scen.length && <p className="small">No scenarios yet. Add one below.</p>}
          <details className="card !p-3"><summary className="cursor-pointer font-bold">+ Add scenario</summary>
            <div className="grid gap-2.5 mt-2.5">
              <label className="label">Scenario name<input className="input" value={sc.name} onChange={(e) => setSc({ ...sc, name: e.target.value })} placeholder="e.g. Busy caller wants a callback" /></label>
              <label className="label">Caller persona and what they want<textarea className="input" rows={3} value={sc.per} onChange={(e) => setSc({ ...sc, per: e.target.value })} placeholder="You are a busy salaried professional in Pune..." /></label>
              <label className="label">Expected result<input className="input" value={sc.exp} onChange={(e) => setSc({ ...sc, exp: e.target.value })} placeholder="e.g. Callback scheduled for the time the caller gives" /></label>
              <button type="button" className="btn" onClick={addScenario}>Add scenario</button>
            </div>
          </details>
          <p className="note">Each run has the AI play the caller against your agent for up to 6 turns, then checks the result against what you expected.</p>
        </div>}

        <div className="row"><button type="button" className="btn" onClick={newAgent}>New agent</button><button type="button" className="btn" onClick={dup}>Duplicate</button><button type="button" className="btn btn-danger" onClick={del}>Delete</button><button type="button" className="btn" onClick={doUndo}>Undo</button></div>
      </form>

      <div className="md:col-span-2 2xl:col-span-1"><TestConsole agent={a} /></div>
    </div>
  );
}
