import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { hhmm } from '../lib/core.js';
import { cname } from '../lib/logic.js';
import { Card, Chip, DataTable, KpiGrid } from '../components/ui.jsx';

const TONE = { Queued: '', Dialing: 'br', 'Retry wait': 'warn', Failed: 'bad', Done: 'ok', Skipped: '' };

export default function Queue() {
  const { st, up, toast } = useStore();
  const [f, setF] = useState('');
  const J = st.jobs;
  const conc = st.campaigns.filter((c) => c.status === 'Running').reduce((a, c) => a + (c.conc || 5), 0);
  const retryAll = () => { const n = up((d) => { let n = 0; d.jobs.forEach((j) => { if (j.status === 'Failed') { j.status = 'Queued'; j.attempt = 1; j.err = ''; j.next = Date.now() + n++ * 30000; } }); audit(d, `Re-queued ${n} failed calls`); return n; }); toast(n + ' calls queued again'); };
  return (
    <>
      <p className="note mb-3.5">Calls waiting to go out from running campaigns. The dialer never goes past each provider's limit on calls at once, retries only after the campaign's retry gap, and skips anyone already called today in another campaign. Simulated while this page is open.</p>
      <KpiGrid cols="sm:grid-cols-5" items={[['Queued', J.filter((j) => j.status === 'Queued').length], ['Dialing now', `${J.filter((j) => j.status === 'Dialing').length} / ${conc}`], ['Waiting to retry', J.filter((j) => j.status === 'Retry wait').length], ['Failed', J.filter((j) => j.status === 'Failed').length], ['Skipped (DND, duplicate)', J.filter((j) => j.status === 'Skipped').length]]} />
      <Card>
        <div className="flex flex-wrap gap-2.5 mb-3">
          <select data-ro-ok className="input !w-auto" value={f} onChange={(e) => setF(e.target.value)} aria-label="Status"><option value="">All jobs</option>{Object.keys(TONE).map((s) => <option key={s}>{s}</option>)}</select>
          <button className="btn" onClick={retryAll}>Retry all failed</button>
        </div>
        <DataTable rows={J.filter((j) => !f || j.status === f).slice(0, 120)} cols={[
          { label: 'Job', render: (j) => j.id }, { label: 'Contact', render: (j) => <b>{cname(st, j.contactId)}</b> },
          { label: 'Campaign', render: (j) => st.campaigns.find((x) => x.id === j.campId)?.name },
          { label: 'Status', render: (j) => <Chip tone={TONE[j.status]}>{j.status}</Chip> },
          { label: 'Attempt', render: (j) => `${j.attempt} / ${st.campaigns.find((x) => x.id === j.campId)?.ret || 3}` },
          { label: 'Next try', render: (j) => (j.next && ['Queued', 'Retry wait'].includes(j.status) ? hhmm(j.next) : '–') },
          { label: 'Note', render: (j) => <span className="small">{j.err}</span> },
          { label: '', render: (j) => ['Queued', 'Retry wait'].includes(j.status) ? <button className="btn btn-sm" onClick={() => up((d) => { const x = d.jobs.find((y) => y.id === j.id); x.status = 'Skipped'; x.err = 'Cancelled by ' + (d.session?.name || 'user'); })}>Cancel</button>
            : j.status === 'Failed' ? <button className="btn btn-sm" onClick={() => up((d) => { const x = d.jobs.find((y) => y.id === j.id); Object.assign(x, { status: 'Queued', attempt: 1, err: '', next: Date.now() + 30000 }); })}>Retry</button> : null },
        ]} />
      </Card>
    </>
  );
}
