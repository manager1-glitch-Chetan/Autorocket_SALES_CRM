import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { services } from '../lib/claude.js';
import { fmtDur, LANGS, rid, VOICES } from '../lib/core.js';
import { Chip, Empty } from '../components/ui.jsx';

export default function Voices() {
  const { st, up, toast } = useStore();
  const clonable = st.providers.filter((p) => p.kind === 'ai' && p.caps.cloning !== 'no');
  const [f, setF] = useState({ name: '', lang: 'hinglish', prov: clonable.find((p) => p.caps.cloning === 'yes')?.id || clonable[0]?.id, ok: false });
  const [files, setFiles] = useState([]); const [msg, setMsg] = useState('Cloning runs on a voice provider through your backend. Here the samples are checked and queued.');
  const [playing, setPlaying] = useState('');
  const usedBy = (id) => st.agents.filter((a) => a.voice === id).map((a) => a.name).join(', ') || 'No agent yet';
  const total = files.reduce((a, x) => a + x.dur, 0);

  const preview = async (id) => {
    if (!services.tts) return toast('Voice preview needs a TTS service (works inside claude.ai).');
    setPlaying(id); try { await services.tts.speak('Namaste! Main AutoRocket ki AI assistant hoon. Aaj main aapki kaise madad kar sakti hoon?', { voice: id, language: 'hi' }); } catch {} setPlaying('');
  };
  const pick = async (list) => {
    const out = [];
    for (const file of list) {
      const dur = await new Promise((res) => { try { const u = URL.createObjectURL(file); const au = new Audio(); au.preload = 'metadata'; au.onloadedmetadata = () => { res(au.duration); URL.revokeObjectURL(u); }; au.onerror = () => res(0); au.src = u; } catch { res(0); } });
      out.push({ name: file.name, size: file.size, dur: isFinite(dur) ? dur : 0 });
    }
    setFiles(out);
  };
  const submit = (e) => {
    e.preventDefault();
    const p = st.providers.find((x) => x.id === f.prov);
    if (!p || p.caps.cloning !== 'yes') return setMsg('Pick a provider whose voice cloning is confirmed (✓) in the AI capability matrix.');
    if (!files.length) return setMsg('Add at least one voice sample.');
    if (!f.ok) return setMsg('Confirm you have the speaker’s written consent.');
    up((d) => { d.voices.unshift({ id: rid('vc'), name: f.name.trim() || 'New voice', lang: f.lang, prov: p.name, status: p.status === 'Not connected' ? 'Waiting for ' + p.name + ' connection' : 'Queued for training', len: total ? fmtDur(total).replace(':', 'm ') + 's' : files.length + ' files', base: 'rounded', made: Date.now() }); audit(d, 'Uploaded voice samples for ' + f.name + ' (consent confirmed)'); });
    setFiles([]); setF({ ...f, name: '', ok: false }); setMsg('Voice queued. Your backend sends the samples to the voice provider; status turns Ready when training finishes.');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div>
        <h2 className="text-[19px] mb-3">Ready-made voices</h2>
        <div className="grid gap-3.5 mb-6" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,240px),1fr))' }}>
          {VOICES.map((v) => (
            <div key={v.id} className="card grid gap-2 content-start">
              <div className="row"><div className="w-[46px] h-[46px] rounded-full bg-brand-soft text-brand-text font-extrabold grid place-items-center">{v.name[0]}</div><div className="grow"><b>{v.name}</b><br /><span className="small">{v.d}</span></div></div>
              <span className="small">Used by: {usedBy(v.id)}</span>
              <button className="btn" onClick={() => preview(v.id)}>{playing === v.id ? '■ Playing' : '▶ Preview'}</button>
            </div>
          ))}
        </div>
        <h2 className="text-[19px] mb-3">Your cloned voices</h2>
        <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,240px),1fr))' }}>
          {st.voices.length ? st.voices.map((v) => (
            <div key={v.id} className="card grid gap-2 content-start">
              <div className="row"><div className="w-[46px] h-[46px] rounded-full bg-brand text-white font-extrabold grid place-items-center">{v.name[0]}</div><div className="grow"><b>{v.name}</b><br /><span className="small">{LANGS[v.lang] || v.lang} · {v.len} of samples{v.prov ? ' · ' + v.prov : ''}</span></div></div>
              <Chip tone={v.status === 'Ready' ? 'ok' : 'warn'} className="justify-self-start">{v.status}</Chip>
              <label className="label">Use for agent<select className="input" value={st.agents.find((a) => a.voice === v.id)?.id || ''} onChange={(e) => up((d) => { d.agents.forEach((a) => { if (a.voice === v.id) a.voice = 'rounded'; }); const a = d.agents.find((x) => x.id === e.target.value); if (a) a.voice = v.id; })}><option value="">Choose an agent</option>{st.agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
              <span className="small">Preview plays once your voice provider is connected.</span>
              <button className="btn btn-danger" onClick={() => up((d) => { d.voices = d.voices.filter((x) => x.id !== v.id); d.agents.forEach((a) => { if (a.voice === v.id) a.voice = 'rounded'; }); })}>Delete</button>
            </div>
          )) : <Empty>No cloned voices yet.</Empty>}
        </div>
      </div>
      <form className="card grid gap-3 content-start self-start" onSubmit={submit}>
        <h2 className="text-[19px]">Clone a voice</h2>
        <label className="label">Voice name<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Ishaan, sales head" required /></label>
        <label className="label">Main language<select className="input" value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value })}>{Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="label">Cloning provider<select className="input" value={f.prov} onChange={(e) => setF({ ...f, prov: e.target.value })}>{clonable.map((p) => <option key={p.id} value={p.id}>{p.name}{p.caps.cloning === 'yes' ? '' : ' · cloning not confirmed'}{p.status === 'Not connected' ? ' · not connected' : ''}</option>)}</select></label>
        <div className="border-2 border-dashed border-line rounded-xl p-4 text-center grid gap-2 justify-items-center"><b>Upload voice samples</b><span className="small">1 to 5 minutes of clear speech, one speaker, no music. MP3 or WAV.</span><input type="file" accept="audio/*" multiple className="max-w-full" aria-label="Voice sample files" onChange={(e) => pick([...e.target.files])} /></div>
        {files.map((x) => <div key={x.name} className="flex justify-between gap-2.5 text-sm bg-soft px-2.5 py-1.5 rounded-lg"><span className="truncate">{x.name}</span><span className="small">{x.dur ? fmtDur(x.dur) : (x.size / 1048576).toFixed(1) + ' MB'}</span></div>)}
        {!!files.length && <span className="small">Total {fmtDur(total)}{total && total < 60 ? ' · add more: at least 1 minute gives a much better clone' : ''}</span>}
        <label className="flex gap-2.5 items-start font-medium"><input type="checkbox" className="check mt-0.5" checked={f.ok} onChange={(e) => setF({ ...f, ok: e.target.checked })} />I have this person's written consent to clone their voice and use it for calls.</label>
        <button className="btn btn-primary">Create voice</button>
        <p className="small m-0">{msg}</p>
      </form>
    </div>
  );
}
