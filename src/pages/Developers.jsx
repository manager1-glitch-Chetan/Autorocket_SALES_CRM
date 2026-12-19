import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { dt, rid } from '../lib/core.js';
import { Card, Chip, DataTable } from '../components/ui.jsx';

const WEV = ['call.started', 'call.completed', 'call.analysed', 'call.transferred', 'recording.ready', 'lead.created', 'lead.qualified', 'followup.scheduled', 'campaign.completed'];
const rndKey = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 57]).join(''); };

export default function Developers() {
  const { st, up, toast } = useStore();
  const [k, setK] = useState({ name: '', scope: 'Full access' }); const [shown, setShown] = useState(''); const [copied, setCopied] = useState(false);
  const [wh, setWh] = useState({ url: '', ev: ['call.completed', 'lead.qualified'] }); const [whMsg, setWhMsg] = useState('');
  const createKey = (e) => {
    e.preventDefault(); if (!k.name.trim()) return;
    const key = 'ar_live_' + rndKey(32);
    up((d) => { d.apikeys.unshift({ id: rid('k'), name: k.name.trim(), scope: k.scope, pre: key.slice(0, 12), at: Date.now(), last: null }); audit(d, 'Created API key ' + k.name); });
    setShown(key); setCopied(false); setK({ ...k, name: '' });
  };
  const addHook = (e) => {
    e.preventDefault();
    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(wh.url)) return setWhMsg('Use a full https:// address.');
    if (!wh.ev.length) return setWhMsg('Pick at least one event.');
    const sec = 'whsec_' + rndKey(24);
    up((d) => { d.webhooks.unshift({ id: rid('wh'), url: wh.url.trim(), events: wh.ev, status: 'Active', sec: 'whsec_····' + sec.slice(-4) }); audit(d, 'Added webhook ' + wh.url); });
    setWh({ url: '', ev: ['call.completed', 'lead.qualified'] }); setWhMsg('Added. Signing secret (shown once): ' + sec);
  };
  const hookAct = (w, kind) => up((d) => {
    const x = d.webhooks.find((y) => y.id === w.id);
    if (kind === 'test') { const fail = x.status === 'Retrying'; d.deliv.unshift({ id: rid('dl'), at: Date.now(), wh: x.id, ev: 'test.ping', code: fail ? 500 : 200, ms: fail ? 2400 : 120, att: 1, st: fail ? 'Failed, will retry' : 'Delivered' }); }
    if (kind === 'pause') x.status = x.status === 'Paused' ? 'Active' : 'Paused';
    if (kind === 'delete') { d.webhooks = d.webhooks.filter((y) => y.id !== w.id); audit(d, 'Deleted webhook ' + w.url); }
  });

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="API keys">
          <form className="flex flex-wrap gap-2 mb-3" onSubmit={createKey}>
            <input className="input !w-auto grow" placeholder="Key name, e.g. AutoRocket CRM" value={k.name} onChange={(e) => setK({ ...k, name: e.target.value })} required />
            <select className="input !w-auto" value={k.scope} onChange={(e) => setK({ ...k, scope: e.target.value })} aria-label="Scope">{['Full access', 'Read only', 'Calls only'].map((o) => <option key={o}>{o}</option>)}</select>
            <button className="btn btn-primary">Create key</button>
          </form>
          {shown && <div className="note mb-3"><b>Copy this key now. It won't be shown again.</b><div className="font-mono text-[13px] bg-white rounded-lg px-2.5 py-2 my-2 break-all">{shown}</div><button className="btn btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(shown); setCopied(true); } catch { toast('Select the key to copy it.'); } }}>{copied ? 'Copied' : 'Copy key'}</button></div>}
          {st.apikeys.map((x) => (
            <div key={x.id} className="flex gap-3 items-center py-2.5 border-b border-line last:border-0">
              <div className="grow"><b className="block">{x.name}</b><span className="small"><code>{x.pre}…</code> · {x.scope} · created {dt(x.at)} · last used {x.last ? dt(x.last) : 'never'}</span></div>
              <button className="btn btn-sm btn-danger" onClick={() => { up((d) => { d.apikeys = d.apikeys.filter((y) => y.id !== x.id); audit(d, 'Revoked API key ' + x.name); }); setShown(''); }}>Revoke</button>
            </div>
          ))}
        </Card>
        <Card title="Webhook endpoints">
          <form className="grid gap-2.5 mb-3" onSubmit={addHook}>
            <input className="input" type="url" placeholder="https://your-crm.com/hooks/autorocket" value={wh.url} onChange={(e) => setWh({ ...wh, url: e.target.value })} required aria-label="Endpoint URL" />
            <fieldset className="border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap gap-x-4"><legend className="font-bold text-sm px-1.5">Events</legend>
              {WEV.map((v) => <label key={v} className="flex items-center gap-2 font-medium min-h-[32px]"><input type="checkbox" className="check" checked={wh.ev.includes(v)} onChange={() => setWh({ ...wh, ev: wh.ev.includes(v) ? wh.ev.filter((x) => x !== v) : [...wh.ev, v] })} />{v}</label>)}
            </fieldset>
            <div className="row"><button className="btn btn-primary">Add endpoint</button><span className="small break-all">{whMsg}</span></div>
          </form>
          {st.webhooks.map((w) => (
            <div key={w.id} className="flex flex-wrap gap-3 items-center py-2.5 border-b border-line last:border-0">
              <div className="grow min-w-[200px]"><b className="block break-all">{w.url}</b><span className="small">{w.events.join(', ')} · secret {w.sec}</span></div>
              <Chip tone={w.status === 'Active' ? 'ok' : w.status === 'Paused' ? '' : 'warn'}>{w.status}</Chip>
              <div className="flex gap-1.5"><button className="btn btn-sm" onClick={() => { hookAct(w, 'test'); toast('Test event sent (simulated in this preview)'); }}>Send test</button><button className="btn btn-sm" onClick={() => hookAct(w, 'pause')}>{w.status === 'Paused' ? 'Resume' : 'Pause'}</button><button className="btn btn-sm btn-danger" onClick={() => hookAct(w, 'delete')}>Delete</button></div>
            </div>
          ))}
        </Card>
      </div>
      <Card title="Recent deliveries" right={<span className="small">Signed with HMAC-SHA256 · retried with back-off up to 6 times</span>}>
        <DataTable rows={st.deliv.slice(0, 25)} cols={[
          { label: 'When', render: (d) => dt(d.at), className: 'whitespace-nowrap' },
          { label: 'Endpoint', render: (d) => <span className="small break-all">{st.webhooks.find((x) => x.id === d.wh)?.url || 'deleted'}</span> },
          { label: 'Event', render: (d) => <code>{d.ev}</code> }, { label: 'Response', render: (d) => <Chip tone={d.code < 300 ? 'ok' : 'bad'}>{d.code}</Chip> },
          { label: 'Time', render: (d) => d.ms + ' ms' }, { label: 'Attempt', render: (d) => d.att + '/6' }, { label: 'Status', render: (d) => d.st },
          { label: '', render: (d) => d.code >= 300 && <button className="btn btn-sm" onClick={() => up((s) => { const x = s.deliv.find((y) => y.id === d.id); x.att = Math.min(6, x.att + 1); const w = s.webhooks.find((y) => y.id === x.wh); if (w && w.status !== 'Retrying') { x.code = 200; x.st = 'Delivered on retry'; x.ms = 140; } else x.st = x.att >= 6 ? 'Gave up after 6 tries' : 'Failed, will retry'; })}>Retry</button> },
        ]} />
      </Card>
    </>
  );
}
