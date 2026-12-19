import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { isRO } from '../lib/logic.js';
import { LIVE, supabase, fn } from '../lib/supabase.js';
import { Card, Chip, DataTable, Empty, KpiGrid, Tabs } from '../components/ui.jsx';

/* Real calling and WhatsApp through Ringg AI. Everything on this page is read from Supabase:
   no sample data. Calls and chats are written only by the Edge Functions. */

const STATUS_TONE = { completed: 'ok', ongoing: 'br', registered: '', retry: 'warn', failed: 'bad', error: 'bad', cancelled: 'warn', forwarded: 'br', sent: 'br' };
const fmtDur = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
const fmtAt = (t) => (t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

/** Reads an organisation's rows and keeps them fresh with Supabase Realtime. */
function useOrgRows(table, orgId, { order = 'created_at', limit = 200 } = {}) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    if (!supabase || !orgId) return;
    const { data, error: e } = await supabase.from(table).select('*').eq('org_id', orgId).order(order, { ascending: false }).limit(limit);
    setLoading(false);
    if (e) return setError(e.message);
    setError(''); setRows(data || []);
  }, [table, orgId, order, limit]);
  useEffect(() => {
    reload();
    if (!supabase || !orgId || !['calls', 'wa_chats', 'callbacks'].includes(table)) return;
    const ch = supabase.channel(`${table}:${orgId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, filter: `org_id=eq.${orgId}` }, (p) => {
        setRows((rs) => {
          if (p.eventType === 'DELETE') return rs.filter((r) => r.id !== p.old.id);
          const i = rs.findIndex((r) => r.id === p.new.id);
          if (i < 0) return [p.new, ...rs];
          const next = rs.slice(); next[i] = p.new; return next;
        });
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [reload, table, orgId]);
  return { rows, loading, error, reload };
}

function NotConnected({ demo }) {
  return (
    <Card title="Connect Supabase and Ringg to make real calls">
      <p className="mb-3">
        {demo
          ? 'You are signed in to the demo. Real calls and WhatsApp messages need a real account, so sign out and sign in with your Supabase account.'
          : 'This copy of the app has no Supabase keys yet, so it runs in demo mode. No real calls or messages can be sent from demo mode.'}
      </p>
      <ol className="list-decimal pl-5 grid gap-1.5 text-sm">
        <li>Create a Supabase project and run <code>supabase db push</code> (creates the tables and security rules).</li>
        <li>Add the server secrets: <code>supabase secrets set RINGG_API_KEY=… RINGG_WEBHOOK_SECRET=…</code> (and the WhatsApp ones).</li>
        <li>Deploy the functions: <code>supabase functions deploy</code>.</li>
        <li>Put <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env</code> and restart the app.</li>
        <li>Sign up, then open this page and press <b>Sync from Ringg</b>.</li>
      </ol>
      <p className="note mt-3">The full steps are in <code>SETUP-SUPABASE-RINGG.md</code> in the project folder.</p>
    </Card>
  );
}

export default function Ringg() {
  const { st, toast } = useStore();
  const orgId = st.session?.orgId;
  const live = LIVE && st.session?.live && orgId;
  const [tab, setTab] = useState('calls');
  if (!live) return <NotConnected demo={LIVE || !!st.session} />;
  return (
    <>
      <Tabs className="mb-4" value={tab} onChange={setTab}
        tabs={[['calls', 'Calls'], ['place', 'Place a call'], ['wa', 'WhatsApp'], ['contacts', 'Contacts'], ['setup', 'Ringg setup']]} />
      {tab === 'calls' && <CallsTab orgId={orgId} toast={toast} />}
      {tab === 'place' && <PlaceTab orgId={orgId} toast={toast} ro={isRO(st)} onDone={() => setTab('calls')} />}
      {tab === 'wa' && <WaTab orgId={orgId} toast={toast} ro={isRO(st)} />}
      {tab === 'contacts' && <ContactsTab orgId={orgId} toast={toast} ro={isRO(st)} />}
      {tab === 'setup' && <SetupTab orgId={orgId} toast={toast} role={st.role} />}
    </>
  );
}

/* ---------- Calls: live list, transcript, recording, AI summary ---------- */
function CallsTab({ orgId, toast }) {
  const { rows, loading, error } = useOrgRows('calls', orgId);
  const cbs = useOrgRows('callbacks', orgId);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const call = rows.find((r) => r.id === sel);
  const done = rows.filter((r) => r.status === 'completed');
  const talk = done.reduce((s, r) => s + (r.duration_sec || 0), 0);
  const cost = rows.reduce((s, r) => s + (+r.cost || 0), 0);

  const refresh = async () => {
    setBusy(true);
    try { await fn('ringg-call-details', { org_id: orgId, call_id: call.id }); toast('Updated from Ringg.'); } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <KpiGrid cols="lg:grid-cols-5 sm:grid-cols-3" items={[
        ['Real calls', rows.length], ['Completed', done.length], ['In progress', rows.filter((r) => ['registered', 'ongoing', 'retry'].includes(r.status)).length],
        ['Talk time', fmtDur(talk)], ['Ringg cost', cost ? cost.toFixed(2) : '—'],
      ]} />
      <div className="grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-4 items-start">
        <Card title="Calls" right={<span className="text-xs text-mut">Updates live</span>}>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {loading ? <Empty>Loading…</Empty> : (
            <DataTable rows={rows} selected={sel} onRow={(r) => setSel(r.id)} empty="No real calls yet. Place one from “Place a call”."
              cols={[
                { label: 'Person', render: (r) => <><b>{r.callee_name || 'Unknown'}</b><div className="text-xs text-mut">{r.direction === 'inbound' ? r.from_number : r.to_number}</div></> },
                { label: 'Agent', render: (r) => r.agent_name || '—' },
                { label: 'Status', render: (r) => <Chip tone={STATUS_TONE[r.status]}>{r.status}{r.sub_status ? ` · ${r.sub_status}` : ''}</Chip> },
                { label: 'Length', render: (r) => fmtDur(r.duration_sec) },
                { label: 'When', render: (r) => fmtAt(r.created_at) },
              ]} />
          )}
        </Card>
        <Card title={call ? call.callee_name || 'Call' : 'Call details'} right={call && <button className="btn btn-sm" disabled={busy} data-ro-ok onClick={refresh}>{busy ? 'Updating…' : 'Refresh from Ringg'}</button>}>
          {!call ? <Empty>Pick a call to see its transcript, recording and AI summary.</Empty> : (
            <div className="grid gap-3">
              <div className="row text-sm"><Chip tone={STATUS_TONE[call.status]}>{call.status}</Chip><span>{call.direction}</span><span>{fmtDur(call.duration_sec)}</span><span className="text-mut">{fmtAt(call.created_at)}</span></div>
              {call.recording_url
                ? <audio controls src={call.recording_url} className="w-full" onError={() => toast('Recording link expired. Press “Refresh from Ringg”.')} />
                : <p className="note">The recording appears here after the call ends.</p>}
              {call.summary && <div><h3 className="font-bold mb-1">AI summary</h3><p className="text-sm">{call.summary}</p></div>}
              {call.analysis && (
                <div className="grid gap-1 text-sm">
                  {call.analysis.classification && <div><span className="text-mut">Outcome: </span>{String(call.analysis.classification)}</div>}
                  {Array.isArray(call.analysis.key_points) && call.analysis.key_points.length > 0 && <div><span className="text-mut">Key points: </span>{call.analysis.key_points.join(' · ')}</div>}
                  {Array.isArray(call.analysis.action_items) && call.analysis.action_items.length > 0 && <div><span className="text-mut">Action items: </span>{call.analysis.action_items.join(' · ')}</div>}
                  {call.callback_requested && <div><Chip tone="warn">Callback requested</Chip> {call.analysis.callback_requested_time || ''}</div>}
                </div>
              )}
              {call.client_analysis && <details><summary className="cursor-pointer font-semibold text-sm">Custom analysis</summary><pre className="text-xs whitespace-pre-wrap bg-soft rounded-lg p-2 mt-1">{JSON.stringify(call.client_analysis, null, 2)}</pre></details>}
              <div>
                <h3 className="font-bold mb-1">Transcript</h3>
                {Array.isArray(call.transcript) && call.transcript.length ? (
                  <div className="grid gap-1.5 max-h-[360px] overflow-y-auto">
                    {call.transcript.map((t, i) => {
                      const bot = 'bot' in t;
                      return <div key={i} className={`text-sm px-3 py-2 rounded-xl max-w-[90%] ${bot ? 'bg-brand-soft' : 'bg-soft justify-self-end'}`}><b className="text-xs block text-mut">{bot ? 'AI agent' : 'Caller'}</b>{bot ? t.bot : t.user}</div>;
                    })}
                  </div>
                ) : <p className="note">The transcript arrives when Ringg finishes processing the call.</p>}
              </div>
            </div>
          )}
        </Card>
      </div>
      <Card className="mt-4" title="Callbacks asked for on real calls">
        <DataTable rows={cbs.rows} empty="No callback requests yet."
          cols={[
            { label: 'Call', render: (r) => rows.find((c) => c.id === r.call_id)?.callee_name || '—' },
            { label: 'Asked for', render: (r) => r.requested_time || 'Not specified' },
            { label: 'Status', render: (r) => <Chip tone={r.status === 'open' ? 'warn' : 'ok'}>{r.status}</Chip> },
            { label: '', render: (r) => r.status === 'open' && <button className="btn btn-sm" onClick={async () => { const { error } = await supabase.from('callbacks').update({ status: 'done' }).eq('id', r.id); toast(error ? error.message : 'Marked done.'); }}>Mark done</button> },
          ]} />
      </Card>
    </>
  );
}

/* ---------- Place one real outbound call ---------- */
function PlaceTab({ orgId, toast, ro, onDone }) {
  const agents = useOrgRows('ringg_agents', orgId, { order: 'name' });
  const numbers = useOrgRows('ringg_numbers', orgId, { order: 'number' });
  const contacts = useOrgRows('contacts', orgId);
  const callers = agents.rows.filter((a) => a.agent_type !== 'whatsapp' && a.agent_type !== 'inbound');
  const [f, setF] = useState({ mode: 'contact', vars: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const contact = contacts.rows.find((c) => c.id === f.contact_id);

  const submit = async (e) => {
    e.preventDefault();
    let vars = {};
    if (f.vars.trim()) {
      try { vars = Object.fromEntries(f.vars.split('\n').filter((l) => l.includes('=')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })); }
      catch { return toast('Write variables as name=value, one per line.'); }
    }
    const body = { org_id: orgId, agent_id: f.agent_id || callers[0]?.id, from_number_id: f.from_number_id || undefined, custom_args_values: vars };
    if (f.mode === 'contact') body.contact_id = f.contact_id;
    else Object.assign(body, { name: f.name, mobile_number: f.phone, consent_confirmed: !!f.consent });
    setBusy(true);
    try {
      const r = await fn('ringg-call', body);
      toast(`Call sent to Ringg (${r.ringg?.status || 'registered'}). Watch it in Calls.`);
      onDone();
    } catch (x) { toast(x.message); } finally { setBusy(false); }
  };

  if (!agents.loading && !callers.length) return <Empty>No calling agents yet. Create an outbound agent in Ringg, then press “Sync from Ringg” in Ringg setup.</Empty>;
  return (
    <Card title="Place a real AI call">
      <form onSubmit={submit} className="grid gap-3 max-w-[640px]">
        <div className="grid-auto">
          <label className="label">AI agent
            <select className="input" value={f.agent_id || ''} onChange={set('agent_id')}>{callers.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.agent_type})</option>)}</select>
          </label>
          <label className="label">Caller number
            <select className="input" value={f.from_number_id || ''} onChange={set('from_number_id')}>
              <option value="">Agent's default number</option>
              {numbers.rows.filter((n) => !n.is_test_number).map((n) => <option key={n.id} value={n.id}>{n.display_name || n.number}</option>)}
            </select>
          </label>
        </div>
        <div className="row text-sm">
          <label className="row gap-1.5"><input type="radio" checked={f.mode === 'contact'} onChange={() => setF((x) => ({ ...x, mode: 'contact' }))} /> Saved contact</label>
          <label className="row gap-1.5"><input type="radio" checked={f.mode === 'number'} onChange={() => setF((x) => ({ ...x, mode: 'number' }))} /> Type a number</label>
        </div>
        {f.mode === 'contact' ? (
          <label className="label">Contact
            <select className="input" value={f.contact_id || ''} onChange={set('contact_id')} required>
              <option value="" disabled>Choose…</option>
              {contacts.rows.map((c) => <option key={c.id} value={c.id} disabled={c.dnd || !c.consent}>{c.name} · {c.phone}{c.dnd ? ' · DND' : !c.consent ? ' · no consent' : ''}</option>)}
            </select>
            {contact && <span className="text-xs text-mut font-normal">Consent: {contact.consent_source || 'recorded'}</span>}
          </label>
        ) : (
          <>
            <div className="grid-auto">
              <label className="label">Name<input className="input" value={f.name || ''} onChange={set('name')} required /></label>
              <label className="label">Mobile number<input className="input" inputMode="tel" placeholder="+91 98765 43210" value={f.phone || ''} onChange={set('phone')} required /></label>
            </div>
            <label className="row gap-2 text-sm"><input type="checkbox" checked={!!f.consent} onChange={set('consent')} required /> This person agreed to receive this call and is not on DND.</label>
          </>
        )}
        <label className="label">Agent variables (optional)
          <textarea className="input min-h-[80px]" placeholder={'company_name=AutoRocket\nloan_amount=50000'} value={f.vars} onChange={set('vars')} />
          <span className="text-xs text-mut font-normal">Must match the @{'{{'}variables{'}}'} in the agent's prompt. callee_name is filled in for you.</span>
        </label>
        <p className="note">Ringg places the call only between 9 am and 9 pm in your organisation's time zone, and retries once if there is no answer. Calls cost Ringg credits.</p>
        <button className="btn btn-primary" disabled={busy || ro}>{busy ? 'Placing call…' : 'Call now'}</button>
      </form>
    </Card>
  );
}

/* ---------- WhatsApp: send a template; the Ringg agent auto-replies ---------- */
function WaTab({ orgId, toast, ro }) {
  const chats = useOrgRows('wa_chats', orgId);
  const agents = useOrgRows('ringg_agents', orgId, { order: 'name' });
  const contacts = useOrgRows('contacts', orgId);
  const waAgents = agents.rows.filter((a) => a.agent_type === 'whatsapp');
  const [f, setF] = useState({ lang: 'en_US', params: '' });
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const chat = chats.rows.find((c) => c.id === sel);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { org_id: orgId, agent_id: f.agent_id || waAgents[0]?.id, template_name: f.tpl, language_code: f.lang,
        body_params: f.params.split('\n').map((s) => s.trim()).filter(Boolean), request_id: crypto.randomUUID() };
      if (f.contact_id) body.contact_id = f.contact_id; else Object.assign(body, { to_number: f.to, consent_confirmed: !!f.consent });
      await fn('ringg-whatsapp', body);
      toast('Template sent. When the customer replies, the AI agent answers automatically.');
    } catch (x) { toast(x.message); } finally { setBusy(false); }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <Card title="Start a WhatsApp conversation">
        {!agents.loading && !waAgents.length ? <Empty>No WhatsApp agent yet. Create one in Ringg, connect your WhatsApp number there, then sync.</Empty> : (
          <form onSubmit={send} className="grid gap-3">
            <label className="label">WhatsApp agent (auto-replies)
              <select className="input" value={f.agent_id || ''} onChange={set('agent_id')}>{waAgents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
            </label>
            <label className="label">Send to
              <select className="input" value={f.contact_id || ''} onChange={set('contact_id')}>
                <option value="">Type a number</option>
                {contacts.rows.map((c) => <option key={c.id} value={c.id} disabled={c.dnd || !c.consent}>{c.name} · {c.phone}{c.dnd ? ' · DND' : !c.consent ? ' · no opt-in' : ''}</option>)}
              </select>
            </label>
            {!f.contact_id && <>
              <label className="label">WhatsApp number<input className="input" inputMode="tel" placeholder="+91 98765 43210" value={f.to || ''} onChange={set('to')} required /></label>
              <label className="row gap-2 text-sm"><input type="checkbox" checked={!!f.consent} onChange={set('consent')} required /> This person opted in to WhatsApp messages from us.</label>
            </>}
            <div className="grid-auto">
              <label className="label">Approved template name<input className="input" placeholder="missed_call_follow_up" value={f.tpl || ''} onChange={set('tpl')} required /></label>
              <label className="label">Language code<input className="input" value={f.lang} onChange={set('lang')} /></label>
            </div>
            <label className="label">Template values, one per line ({'{{1}}'}, {'{{2}}'}…)<textarea className="input min-h-[70px]" value={f.params} onChange={set('params')} /></label>
            <p className="note">WhatsApp allows free-form replies only within 24 hours of the customer's last message, so the first message must be an approved template.</p>
            <button className="btn btn-primary" disabled={busy || ro}>{busy ? 'Sending…' : 'Send template'}</button>
          </form>
        )}
      </Card>
      <Card title="Conversations" right={<span className="text-xs text-mut">Transcript arrives when a chat ends</span>}>
        <DataTable rows={chats.rows} selected={sel} onRow={(r) => setSel(r.id)} empty="No WhatsApp conversations yet."
          cols={[
            { label: 'Number', render: (r) => r.to_number },
            { label: 'Template', render: (r) => r.template_name || 'Customer started' },
            { label: 'Status', render: (r) => <Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip> },
            { label: 'When', render: (r) => fmtAt(r.updated_at) },
          ]} />
        {chat && (
          <div className="grid gap-1.5 mt-3 max-h-[360px] overflow-y-auto">
            {Array.isArray(chat.transcript) && chat.transcript.length ? chat.transcript.map((t, i) => {
              const bot = 'bot' in t;
              return <div key={i} className={`text-sm px-3 py-2 rounded-xl max-w-[90%] ${bot ? 'bg-[#dcf8c6] justify-self-end' : 'bg-soft'}`}><b className="text-xs block text-mut">{bot ? 'AI agent' : 'Customer'}</b>{bot ? t.bot : t.user}</div>;
            }) : <p className="note">No transcript yet.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ---------- Contacts with consent and DND, stored in Supabase ---------- */
function ContactsTab({ orgId, toast, ro }) {
  const { rows, reload, error } = useOrgRows('contacts', orgId);
  const [f, setF] = useState({ consent_source: 'Website form' });
  const [q, setQ] = useState('');
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const shown = useMemo(() => rows.filter((r) => !q || (r.name + r.phone).toLowerCase().includes(q.toLowerCase())), [rows, q]);

  const add = async (e) => {
    e.preventDefault();
    const d = String(f.phone || '').replace(/\D/g, '');
    const phone = /^[6-9]\d{9}$/.test(d) ? '+91' + d : String(f.phone || '').trim().startsWith('+') ? '+' + d : d.length === 12 && d.startsWith('91') ? '+' + d : null;
    if (!phone) return toast('Enter the number with country code, e.g. +919876543210.');
    const { error: er } = await supabase.from('contacts').insert({
      org_id: orgId, name: f.name, phone, email: f.email || null, consent: !!f.consent,
      consent_source: f.consent ? f.consent_source : null, consent_at: f.consent ? new Date().toISOString() : null,
    });
    if (er) return toast(er.code === '23505' ? 'That number is already saved.' : er.message);
    setF({ consent_source: f.consent_source }); reload(); toast('Contact saved.');
  };
  const patch = async (id, p) => { const { error: er } = await supabase.from('contacts').update(p).eq('id', id); if (er) toast(er.message); reload(); };

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-4 items-start">
      <Card title="Add a contact">
        <form onSubmit={add} className="grid gap-3">
          <label className="label">Name<input className="input" value={f.name || ''} onChange={set('name')} required /></label>
          <label className="label">Mobile number<input className="input" inputMode="tel" placeholder="+91 98765 43210" value={f.phone || ''} onChange={set('phone')} required /></label>
          <label className="label">Email (optional)<input className="input" type="email" value={f.email || ''} onChange={set('email')} /></label>
          <label className="row gap-2 text-sm"><input type="checkbox" checked={!!f.consent} onChange={set('consent')} /> Agreed to calls and WhatsApp</label>
          {f.consent && <label className="label">Where the consent came from<input className="input" value={f.consent_source} onChange={set('consent_source')} /></label>}
          <button className="btn btn-primary" disabled={ro}>Save contact</button>
        </form>
      </Card>
      <Card title={`Contacts (${rows.length})`} right={<input className="input !min-h-[36px] max-w-[200px]" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} data-ro-ok />}>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <DataTable rows={shown} empty="No contacts yet."
          cols={[
            { label: 'Name', render: (r) => <><b>{r.name}</b><div className="text-xs text-mut">{r.phone}</div></> },
            { label: 'Consent', render: (r) => r.consent ? <Chip tone="ok">Yes</Chip> : <Chip>No</Chip> },
            { label: 'DND', render: (r) => r.dnd ? <Chip tone="bad">DND</Chip> : '—' },
            { label: '', render: (r) => !ro && (
              <div className="row gap-1.5">
                <button className="btn btn-sm" onClick={() => patch(r.id, r.consent ? { consent: false } : { consent: true, consent_source: 'Marked by team', consent_at: new Date().toISOString() })}>{r.consent ? 'Remove consent' : 'Record consent'}</button>
                <button className="btn btn-sm" onClick={() => patch(r.id, { dnd: !r.dnd })}>{r.dnd ? 'Remove DND' : 'Set DND'}</button>
              </div>
            ) },
          ]} />
      </Card>
    </div>
  );
}

/* ---------- Ringg setup: server status, sync, webhooks ---------- */
function SetupTab({ orgId, toast, role }) {
  const agents = useOrgRows('ringg_agents', orgId, { order: 'name' });
  const numbers = useOrgRows('ringg_numbers', orgId, { order: 'number' });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState('');
  const admin = ['owner', 'admin'].includes(role);

  useEffect(() => { fn('ringg-sync', { org_id: orgId, action: 'status' }).then(setStatus).catch((e) => setStatus({ error: e.message })); }, [orgId]);

  const run = async (key, body, ok) => {
    setBusy(key);
    try { const r = await fn('ringg-sync', { org_id: orgId, ...body }); toast(ok(r)); agents.reload(); numbers.reload(); }
    catch (e) { toast(e.message); } finally { setBusy(''); }
  };
  const Flag = ({ on, label }) => <div className="row text-sm"><Chip tone={on ? 'ok' : 'bad'}>{on ? 'Set' : 'Missing'}</Chip>{label}</div>;

  return (
    <div className="grid gap-4">
      <Card title="Server connection">
        {!status ? <p className="text-mut text-sm">Checking…</p> : status.error ? (
          <p className="text-red-600 text-sm">Could not reach the Edge Functions: {status.error}. Deploy them with <code>supabase functions deploy</code>.</p>
        ) : (
          <div className="grid gap-2">
            <Flag on={status.ringg_api_key} label="RINGG_API_KEY (needed for calls)" />
            <Flag on={status.webhook_secret} label="RINGG_WEBHOOK_SECRET (needed for status, transcripts and recordings)" />
            <Flag on={status.whatsapp} label="RINGG_WORKSPACE_ID and RINGG_WA_PHONE_NUMBER_ID (needed for WhatsApp)" />
            <div className="text-sm mt-1"><span className="text-mut">Webhook address: </span><code className="break-all">{status.webhook_url}</code></div>
            <p className="note">Secrets are set on the server with <code>supabase secrets set</code>. Their values are never sent to this page.</p>
          </div>
        )}
      </Card>
      <Card title="Agents from Ringg" right={admin && <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => run('sync', { action: 'sync' }, (r) => `Synced ${r.agents} agents and ${r.numbers} numbers.`)}>{busy === 'sync' ? 'Syncing…' : 'Sync from Ringg'}</button>}>
        <DataTable rows={agents.rows} empty="No agents yet. Press “Sync from Ringg”."
          cols={[
            { label: 'Agent', render: (r) => <b>{r.name}</b> },
            { label: 'Type', render: (r) => r.agent_type },
            { label: 'Webhooks', render: (r) => r.webhooks_registered_at ? <Chip tone="ok">Connected</Chip> : <Chip tone="warn">Not connected</Chip> },
            { label: '', render: (r) => admin && <button className="btn btn-sm" disabled={!!busy}
              onClick={() => { if (confirm(`Point “${r.name}” webhooks to AutoRocket? This replaces any webhooks already set on this agent in Ringg.`)) run(r.id, { action: 'subscribe', agent_id: r.id }, () => 'Webhooks connected.'); }}>
              {busy === r.id ? 'Connecting…' : 'Connect webhooks'}</button> },
          ]} />
        {!admin && <p className="note mt-2">Only owners and admins can sync and connect webhooks.</p>}
      </Card>
      <Card title="Phone numbers from Ringg">
        <DataTable rows={numbers.rows} empty="No numbers yet."
          cols={[
            { label: 'Number', render: (r) => r.display_name || r.number },
            { label: 'Provider', render: (r) => r.provider || '—' },
            { label: 'Inbound', render: (r) => r.is_inbound_enabled ? 'On' : 'Off' },
            { label: 'Answers with', render: (r) => agents.rows.find((a) => a.id === r.agent_id)?.name || '—' },
            { label: '', render: (r) => r.is_test_number && <Chip tone="warn">Test number</Chip> },
          ]} />
        <p className="note mt-2">Inbound calls: attach an inbound agent to a number in Ringg. Those calls also appear in Calls once the agent's webhooks are connected.</p>
      </Card>
    </div>
  );
}
