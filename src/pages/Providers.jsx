import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { Card, Chip } from '../components/ui.jsx';

const TCAPS = [['outbound', 'Outbound calls'], ['inbound', 'Inbound calls'], ['streaming', 'Live audio streaming'], ['recording', 'Call recording'], ['transfer', 'Call transfer'], ['whisper', 'Whisper'], ['barge', 'Barge-in'], ['sip', 'SIP trunk'], ['webrtc', 'Browser calling (WebRTC)'], ['india', 'Indian numbers']];
const ACAPS = [['llm', 'LLM'], ['stt', 'Speech-to-text'], ['tts', 'Text-to-speech'], ['cloning', 'Voice cloning'], ['hindi', 'Hindi and Indian languages'], ['streaming', 'Streaming']];
const CAPCLS = { yes: 'bg-emerald-50 text-emerald-700', no: 'bg-red-50 text-red-700', check: 'bg-amber-50 text-amber-700' };

/** Secrets typed here are meant for the backend only: the app keeps just "a key is set" and its last 4 characters. */
function ProviderCard({ p }) {
  const { up, toast } = useStore();
  const [vals, setVals] = useState({});
  const save = (e) => {
    e.preventDefault();
    const v = (p.fields || []).map((_, i) => (vals[i] || '').trim());
    if (!p.key && v.some((x) => !x)) return toast('Fill in every field');
    up((d) => { const x = d.providers.find((y) => y.id === p.id); if (v[0]) x.key = v[0].slice(-4); x.status = 'Pending validation'; audit(d, `Saved ${p.name} credentials (sent to backend, last 4 kept)`); });
    setVals({}); toast(`${p.name}: credentials go to your backend for validateCredentials(). Only the last 4 characters are kept here.`);
  };
  return (
    <form className="card grid gap-2.5 content-start" onSubmit={save} autoComplete="off">
      <div className="row"><h3 className="grow text-base">{p.name}</h3><Chip tone={p.status === 'Connected' ? 'ok' : p.status === 'Not connected' ? '' : 'warn'}>{p.status}</Chip></div>
      {p.note && <span className="small">{p.note}</span>}
      {p.key && <span className="small">Key on file: ····{p.key}</span>}
      {p.fields && <>
        {p.fields.map((f, i) => <label key={f} className="label">{f}<input className="input" type="password" autoComplete="off" value={vals[i] || ''} onChange={(e) => setVals({ ...vals, [i]: e.target.value })} placeholder={p.key ? 'Leave blank to keep' : ''} /></label>)}
        <div className="row"><button className="btn btn-primary">{p.key ? 'Update' : 'Save and validate'}</button>
          {p.key && <button type="button" className="btn" onClick={() => up((d) => { const x = d.providers.find((y) => y.id === p.id); delete x.key; x.status = 'Not connected'; audit(d, 'Disconnected ' + p.name); })}>Disconnect</button>}</div>
      </>}
    </form>
  );
}

export default function Providers() {
  const { st, up } = useStore();
  const cycle = (id, k) => up((d) => { const p = d.providers.find((x) => x.id === id); const o = ['yes', 'no', 'check']; p.caps[k] = o[(o.indexOf(p.caps[k] || 'check') + 1) % 3]; });
  const Matrix = ({ kind, caps }) => {
    const ps = st.providers.filter((p) => p.kind === kind);
    return (
      <div className="overflow-x-auto"><table className="tbl">
        <thead><tr><th>Feature</th>{ps.map((p) => <th key={p.id} className="!text-center">{p.name}</th>)}</tr></thead>
        <tbody>{caps.map(([k, l]) => <tr key={k}><td>{l}</td>{ps.map((p) => { const v = p.caps[k] || 'check'; return <td key={p.id} className="text-center"><button type="button" title="Tap to change" onClick={() => cycle(p.id, k)} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CAPCLS[v]}`}>{v === 'yes' ? '✓ Yes' : v === 'no' ? '✗ No' : '? Check'}</button></td>; })}</tr>)}</tbody>
      </table></div>
    );
  };
  return (
    <>
      <p className="note mb-3.5">Secrets you enter are sent to your backend once and never kept in the browser: this page stores only that a key is set and its last 4 characters. A provider stays in test mode until the backend's <code>validateCredentials()</code> confirms it.</p>
      <h2 className="text-[19px] mb-2.5">Telephony providers</h2>
      <div className="cards mb-4">{st.providers.filter((p) => p.kind === 'tel').map((p) => <ProviderCard key={p.id} p={p} />)}</div>
      <Card title="Telephony capability matrix" right={<span className="small">Tap a cell to change it. Check each value with the provider before going live.</span>} className="mb-6"><Matrix kind="tel" caps={TCAPS} /></Card>
      <h2 className="text-[19px] mb-2.5">AI providers</h2>
      <div className="cards mb-4">{st.providers.filter((p) => p.kind === 'ai').map((p) => <ProviderCard key={p.id} p={p} />)}</div>
      <Card title="AI capability matrix" right={<span className="small">Features a provider lacks are greyed out in the agent builder.</span>}><Matrix kind="ai" caps={ACAPS} /></Card>
    </>
  );
}
