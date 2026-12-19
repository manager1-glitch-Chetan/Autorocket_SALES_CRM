import { useState } from 'react';
import { useStore } from '../store.jsx';
import { dt } from '../lib/core.js';
import { C, cname, repName, whoName } from '../lib/logic.js';
import { Chip, DataTable, Empty, Li } from '../components/ui.jsx';

export default function Transfers() {
  const { st, setE, go } = useStore();
  const [sel, setSel] = useState(st.transfers[0]?.id);
  const t = st.transfers.find((x) => x.id === sel);
  return (
    <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr] items-start">
      <div className="card !p-2.5">
        <DataTable rows={st.transfers} selected={sel} onRow={(x) => setSel(x.id)} empty="No transfers yet." cols={[
          { label: 'When', render: (x) => dt(x.at), className: 'whitespace-nowrap' },
          { label: 'Customer', render: (x) => <b>{cname(st, x.contactId)}</b> },
          { label: 'From', render: (x) => whoName(st, x.from) },
          { label: 'To', render: (x) => (x.to ? repName(st, x.to) : '–') },
          { label: 'Why', render: (x) => x.trigger },
          { label: 'Status', render: (x) => <Chip tone={x.status === 'Connected' ? 'ok' : 'warn'}>{x.status}</Chip> },
        ]} />
      </div>
      <div className="card xl:sticky xl:top-[84px]">
        {t ? <>
          <h2 className="text-[19px]">Handover context</h2>
          <p className="small mt-1 mb-3">What {t.to ? repName(st, t.to) : 'the executive'} saw before picking up · {dt(t.at)}</p>
          <div className="border border-line rounded-xl p-3.5 grid gap-2.5 text-sm">
            {[['Customer', `${cname(st, t.contactId)} ${C(st, t.contactId)?.phone || ''}`], ['Reason for transfer', t.ctx.reason || t.trigger], ['Conversation summary', t.ctx.summary || '–'], ['Customer intent', t.ctx.intent || '–']].map(([k, v]) => <div key={k}><b className="small">{k}</b><br />{v}</div>)}
            <div><b className="small">Important statements</b><Li items={t.ctx.statements} /></div>
            <div><b className="small">What the AI already did</b><Li items={t.ctx.actions} /></div>
          </div>
          <div className="row mt-3">
            {t.status !== 'Connected' && <button className="btn btn-primary" onClick={() => { setE({ cbPrefill: t.contactId }); go('callbacks'); }}>Schedule a callback</button>}
            {t.callId && <button className="btn" onClick={() => { setE({ selCall: t.callId }); go('calls'); }}>Open the call</button>}
          </div>
        </> : <Empty>No transfers yet.</Empty>}
      </div>
    </div>
  );
}
