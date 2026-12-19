import { useState } from 'react';
import { useStore } from '../store.jsx';
import { DAY, dt, pct, todayKey } from '../lib/core.js';
import { callCost, inr, inr2 } from '../lib/logic.js';
import { csvOf, saveFile } from '../lib/files.js';
import { Card, Chip, DataTable, HBar, KpiGrid } from '../components/ui.jsx';

export default function Usage() {
  const { st, toast } = useStore();
  const [d, setD] = useState('14');
  const cs = st.calls.filter((c) => c.at >= Date.now() - +d * DAY);
  const sum = (k) => cs.reduce((a, c) => a + callCost(st, c)[k], 0);
  const prov = sum('prov'), price = sum('price'); const R = st.rates;
  const comp = [['Telephony', 'tel'], ['Speech-to-text', 'stt'], ['LLM', 'llm'], ['Text-to-speech', 'tts'], ['Recording storage', 'rec']].map(([l, k]) => [l, sum(k)]);
  const mx = Math.max(1, ...comp.map((x) => x[1]));
  const exportCsv = () => saveFile(`autorocket-cost-ledger-${todayKey()}.csv`, csvOf([['Call id', 'Date', 'Type', 'Minutes', 'Telephony', 'STT', 'LLM', 'TTS', 'Recording', 'Estimated provider cost', 'Provider reported', 'Price billed', 'Event id'],
    ...cs.filter((c) => c.dur).map((c) => { const x = callCost(st, c); return [c.id, new Date(c.at).toISOString(), c.by, (c.dur / 60).toFixed(2), x.tel.toFixed(2), x.stt.toFixed(2), x.llm.toFixed(2), x.tts.toFixed(2), x.rec.toFixed(2), x.prov.toFixed(2), c.act != null ? (x.prov * c.act).toFixed(2) : '', x.price.toFixed(2), c.evt || '']; })]), toast);
  return (
    <>
      <div className="flex flex-wrap gap-2.5 mb-3.5">
        <select data-ro-ok className="input !w-auto" value={d} onChange={(e) => setD(e.target.value)} aria-label="Period"><option value="7">Last 7 days</option><option value="14">Last 14 days</option></select>
        <button data-ro-ok className="btn" onClick={exportCsv}>Export cost ledger (CSV)</button>
      </div>
      <KpiGrid items={[['AI minutes', Math.round(cs.filter((c) => c.by === 'ai').reduce((a, c) => a + c.dur, 0) / 60)], ['Human minutes', Math.round(cs.filter((c) => c.by === 'human').reduce((a, c) => a + c.dur, 0) / 60)], ['Provider cost', inr(prov)], ['Billed price', inr(price)], ['Margin', inr(price - prov)], ['Reconciled with provider', pct(cs.filter((c) => c.act != null && c.dur).length, cs.filter((c) => c.dur).length) + '%']]} />
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Cost by component">{comp.map(([l, v]) => <HBar key={l} label={l} value={v} max={mx} right={inr(v)} />)}<p className="small mb-0">Provider cost is what AutoRocket pays; price adds the platform markup.</p></Card>
        <Card title="Rates in use">{[['Telephony', R.tel], ['Speech-to-text', R.stt], ['LLM', R.llm], ['Text-to-speech', R.tts], ['Recording', R.rec]].map(([l, v]) => <div key={l} className="flex justify-between py-1.5 border-b border-line text-sm"><span>{l} <span className="small">per minute</span></span><b>{inr2(v)}</b></div>)}<p className="small mb-0">Platform markup {R.markup}% · set by the Super Admin</p></Card>
      </div>
      <Card title="Cost ledger, one row per call" right={<span className="small">Each provider event is counted once by its event id, so a retried webhook never charges twice.</span>}>
        <DataTable rows={cs.filter((c) => c.dur).slice(0, 80)} cols={[
          { label: 'Call', render: (c) => c.id }, { label: 'When', render: (c) => dt(c.at), className: 'whitespace-nowrap' }, { label: 'Type', render: (c) => (c.by === 'ai' ? 'AI' : 'Human') },
          { label: 'Minutes', render: (c) => (c.dur / 60).toFixed(1) }, { label: 'Estimated cost', render: (c) => inr2(callCost(st, c).prov) },
          { label: 'Provider reported', render: (c) => (c.act != null ? inr2(callCost(st, c).prov * c.act) : <Chip tone="warn">Awaiting provider</Chip>) },
          { label: 'Price billed', render: (c) => inr2(callCost(st, c).price) }, { label: 'Event id', render: (c) => <code className="small">{c.evt}</code> },
        ]} />
      </Card>
    </>
  );
}
