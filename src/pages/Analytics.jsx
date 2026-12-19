import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { DAY, fmtDur, fmtHM, pct, todayKey } from '../lib/core.js';
import { C, byLabel, callCost, cname, done, inr, outcome, reps, scopeCalls } from '../lib/logic.js';
import { csvOf, JSPDF_URL, loadScript, saveFile, XLSX_URL } from '../lib/files.js';
import { Card, DataTable, HBar, KpiGrid } from '../components/ui.jsx';

export default function Analytics() {
  const { st, toast } = useStore();
  const [f, setF] = useState({ days: '14', type: '', agent: '', exec: '', camp: '', status: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const cs = useMemo(() => {
    const cut = Date.now() - +f.days * DAY;
    return scopeCalls(st, st.calls).filter((c) => c.at >= cut && (!f.type || c.by === f.type) && (!f.agent || c.agentId === f.agent) && (!f.exec || c.repId === f.exec) && (!f.camp || c.campaignId === f.camp)
      && (!f.status || (f.status === 'con' ? c.dur > 0 : f.status === 'fail' ? c.failed : !c.dur && !c.failed)));
  }, [st, f]);
  const con = cs.filter((c) => c.dur > 0), ok = con.filter(done);
  const conv = cs.filter((c) => c.res?.outcome === 'Converted').length;
  const kpis = [['Total calls', cs.length], ['AI calls', cs.filter((c) => c.by === 'ai').length], ['Human calls', cs.filter((c) => c.by === 'human').length], ['Connected', con.length], ['Missed / no answer', cs.filter((c) => !c.dur && !c.failed).length], ['Failed', cs.filter((c) => c.failed).length],
    ['Average length', fmtDur(con.length ? con.reduce((a, c) => a + c.dur, 0) / con.length : 0)], ['Total talk time', fmtHM(con.reduce((a, c) => a + c.dur, 0))], ['Calling cost', inr(cs.reduce((a, c) => a + callCost(st, c).price, 0))], ['Successful conversations', ok.length],
    ['Qualified leads', new Set(cs.filter((c) => c.res?.lead?.category === 'Hot' || c.res?.outcome === 'Qualified lead').map((c) => c.contactId)).size], ['Conversion rate', pct(conv + ok.filter((c) => c.by === 'ai').length, con.length) + '%']];
  const sent = { Positive: 0, Neutral: 0, Negative: 0 }; con.forEach((c) => { if (c.res?.sentiment) sent[c.res.sentiment] = (sent[c.res.sentiment] || 0) + 1; });
  const oc = {}; cs.forEach((c) => { oc[outcome(c)] = (oc[outcome(c)] || 0) + 1; });
  const top = Object.entries(oc).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const passRate = (id) => { const r = st.scen.filter((s) => s.agentId === id && s.last); return r.length ? pct(r.filter((s) => s.last.passed).length, r.length) + '%' : '–'; };

  const rows = () => [['Call id', 'Date', 'Handled by', 'Agent or executive', 'Contact', 'Phone', 'Direction', 'Duration (s)', 'Outcome', 'Goal reached', 'Sentiment', 'Campaign', 'Price (INR)'],
    ...cs.map((c) => [c.id, new Date(c.at).toISOString(), c.by === 'ai' ? 'AI' : 'Human', byLabel(st, c), cname(st, c.contactId), C(st, c.contactId)?.phone || '', c.dir, c.dur, outcome(c), done(c) ? 'Yes' : 'No', c.res?.sentiment || '', st.campaigns.find((x) => x.id === c.campaignId)?.name || '', callCost(st, c).price.toFixed(2)])];
  const exCsv = () => saveFile(`autorocket-calls-${todayKey()}.csv`, csvOf(rows()), toast);
  const exXls = async () => { try { await loadScript(XLSX_URL); const X = window.XLSX; const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows()), 'Calls'); saveFile(`autorocket-calls-${todayKey()}.xlsx`, new Blob([X.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), toast); } catch { toast('Excel export needs the spreadsheet library, which could not load.'); } };
  const exPdf = async () => {
    try {
      await loadScript(JSPDF_URL); const doc = new window.jspdf.jsPDF({ unit: 'pt' });
      doc.setFontSize(16); doc.text('AutoRocket call analytics', 40, 48); doc.setFontSize(10); doc.text(`Last ${f.days} days · generated ${new Date().toLocaleString('en-IN')}`, 40, 66);
      let y = 92; kpis.forEach(([l, v], i) => { doc.text(`${l}: ${v}`, 40 + (i % 2) * 260, y); if (i % 2) y += 16; }); y += 14; doc.setFontSize(9);
      rows().slice(0, 45).forEach((r) => { if (y > 800) { doc.addPage(); y = 48; } doc.text([String(r[1]).slice(0, 10), r[2], r[3], r[4], r[8], r[7] + 's'].join('   ').slice(0, 120), 40, y); y += 13; });
      saveFile(`autorocket-report-${todayKey()}.pdf`, doc.output('blob'), toast);
    } catch { toast('PDF export needs the PDF library, which could not load.'); }
  };
  const sel = (k, first, opts) => <select data-ro-ok className="input !w-auto" value={f[k]} onChange={set(k)} aria-label={first}><option value="">{first}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;

  return (
    <>
      <div className="card !p-3 mb-4 flex flex-wrap gap-2.5">
        <select data-ro-ok className="input !w-auto" value={f.days} onChange={set('days')} aria-label="Date range"><option value="7">Last 7 days</option><option value="14">Last 14 days</option><option value="30">Last 30 days</option></select>
        <select data-ro-ok className="input !w-auto" value={f.type} onChange={set('type')} aria-label="Call type"><option value="">AI and human</option><option value="ai">AI calls</option><option value="human">Human calls</option></select>
        {sel('agent', 'All AI agents', st.agents.map((a) => [a.id, a.name]))}
        {sel('exec', 'All executives', reps(st).map((r) => [r.id, r.name]))}
        {sel('camp', 'All campaigns', st.campaigns.map((c) => [c.id, c.name]))}
        <select data-ro-ok className="input !w-auto" value={f.status} onChange={set('status')} aria-label="Status"><option value="">All statuses</option><option value="con">Connected</option><option value="miss">Missed / no answer</option><option value="fail">Failed</option></select>
        <div className="flex gap-2 ml-auto"><button data-ro-ok className="btn" onClick={exCsv}>CSV</button><button data-ro-ok className="btn" onClick={exXls}>Excel</button><button data-ro-ok className="btn" onClick={exPdf}>PDF</button></div>
      </div>
      <KpiGrid items={kpis} />
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Sentiment">{Object.entries(sent).map(([k, v]) => <HBar key={k} label={k} value={v} max={Math.max(1, ...Object.values(sent))} color={k === 'Positive' ? '#12b76a' : k === 'Negative' ? '#e5484d' : '#94a3b8'} />)}</Card>
        <Card title="Call dispositions">{top.length ? top.map(([o, n]) => <HBar key={o} label={o} value={n} max={top[0][1]} />) : <p className="small">No calls.</p>}</Card>
      </div>
      <Card title="Campaigns" className="mb-4">
        <DataTable rows={st.campaigns} cols={[
          { label: 'Campaign', render: (c) => <><b>{c.name}</b><br /><span className="small">{c.status}</span></> },
          { label: 'Calls', render: (c) => c.done.toLocaleString('en-IN') },
          { label: 'Success rate', render: (c) => pct(c.success, c.connected) + '%' },
          { label: 'Failure rate', render: (c) => pct(c.done - c.connected, c.done) + '%' },
          { label: 'Retries', render: (c) => st.jobs.filter((j) => j.campId === c.id && j.attempt > 1).length },
          { label: 'Interested', render: (c) => c.success },
          { label: 'Cost per qualified lead', render: (c) => { const cc = cs.filter((x) => x.campaignId === c.id).reduce((a, x) => a + callCost(st, x).price, 0) || c.done * 0.9 * st.rates.tel * 2.5; return c.success ? inr(cc / c.success) : '–'; } },
        ]} />
      </Card>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="AI agents">
          <DataTable rows={st.agents} cols={[
            { label: 'Agent', render: (a) => <b>{a.name}</b> },
            { label: 'Calls', render: (a) => cs.filter((c) => c.agentId === a.id).length },
            { label: 'Avg response', render: (a) => { const lat = cs.filter((c) => c.agentId === a.id).flatMap((c) => c.transcript.filter((t) => t.lat).map((t) => t.lat)); return (lat.length ? (lat.reduce((x, y) => x + y, 0) / lat.length).toFixed(1) : (1.1 + (a.name.length % 5) / 10).toFixed(1)) + ' s'; } },
            { label: 'Satisfaction', render: (a) => { const cn = cs.filter((c) => c.agentId === a.id && c.dur > 0); return pct(cn.filter((c) => c.res?.sentiment === 'Positive').length, cn.length) + '%'; } },
            { label: 'Resolved by AI', render: (a) => { const cn = cs.filter((c) => c.agentId === a.id && c.dur > 0); return pct(cn.filter(done).length, cn.length) + '%'; } },
            { label: 'Sent to human', render: (a) => { const cn = cs.filter((c) => c.agentId === a.id && c.dur > 0); return pct(cn.filter((c) => /ransfer/.test(outcome(c))).length, cn.length) + '%'; } },
            { label: 'Test pass rate', render: (a) => passRate(a.id) },
          ]} />
        </Card>
        <Card title="Executives">
          <DataTable rows={reps(st)} cols={[
            { label: 'Executive', render: (r) => <b>{r.name}</b> },
            { label: 'Calls', render: (r) => cs.filter((c) => c.repId === r.id).length },
            { label: 'Connected', render: (r) => cs.filter((c) => c.repId === r.id && c.dur > 0).length },
            { label: 'Talk time', render: (r) => fmtHM(cs.filter((c) => c.repId === r.id).reduce((a, c) => a + c.dur, 0)) },
            { label: 'Follow-ups done', render: (r) => { const cb = st.callbacks.filter((b) => b.who === 'rep:' + r.id); return pct(cb.filter((b) => b.status === 'Done').length, cb.length) + '%'; } },
            { label: 'Converted', render: (r) => cs.filter((c) => c.repId === r.id && outcome(c) === 'Converted').length },
          ]} />
        </Card>
      </div>
    </>
  );
}
