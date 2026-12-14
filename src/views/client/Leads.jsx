import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Av, TempPill, StagePill, SrcBadge, St, Seg, Score, Table } from '../../components/ui.jsx';
import { Board, Col, KCard, Sw, Cnt } from '../../components/board.jsx';
import { SalesBar } from './Dashboard.jsx';

const { UI } = C;
const nxt = (c) => C.S.followups.filter((f) => f.cid === c.id && ['scheduled', 'todo'].includes(f.status)).sort((x, y) => x.due - y.due)[0];
const idle = (c) => { const li = c.msgs.some((m) => m.dir === 'in') ? C.lastIn(c) : 0; return li ? 'Last reply ' + C.agoS(li) : 'No reply yet'; };

function LeadCard({ c, v }) {
  const fu = nxt(c);
  return (
    <KCard drag={'c:' + c.id}>
      <div className="flex items-center gap-2 mb-1.5"><Av c={c} sm /><div className="min-w-0"><button type="button" className="link text-sm truncate block max-w-full" onClick={() => A.openContact(c.id)}>{c.name}</button><div className="text-xs text-muted truncate">{c.interest || 'No product yet'}</div></div></div>
      <div className="flex flex-wrap gap-1.5 mt-2 items-center"><SrcBadge s={c.source} sm /><span className="text-xs text-muted">👤 {c.assignee || 'AI handling'}</span></div>
      <Score className="my-2" v={c.score} color={`var(--${c.temp})`} />
      <div className="flex flex-wrap gap-1.5">{v === 'temp' ? <StagePill s={c.stage} /> : <TempPill c={c} />}<St s={c.fuMode === 'auto' ? 'active' : 'todo'}>{c.fuMode === 'auto' ? 'Auto' : 'Manual'}</St></div>
      <div className="text-xs text-muted mt-1.5">{idle(c)} · {fu ? `${C.TYPEIC[fu.type]} ${C.whenLabel(fu.due)}` : 'No follow-up'}</div>
      <div className="flex mt-2"><Btn sm ghost onClick={() => A.openChat(c.id)}>Chat</Btn><span className="flex-1" />{c.fuMode === 'manual' && <Btn sm onClick={() => C.openModal('fuForm', { cid: c.id })}>Form</Btn>}</div>
    </KCard>
  );
}

export default function Leads() {
  const S = C.S; C.refreshTemps(true); const v = UI.leadView || 'temp'; const src = UI.lsrc || ''; const pass = (c) => !src || c.source === src; const me = C.salesMe();
  const srcs = C.sources(S.contacts).sort();
  const head = (
    <>
      {me && <SalesBar>🎯 <span>You have <b>{S.contacts.filter((c) => !['won', 'lost'].includes(c.stage)).length}</b> open leads to follow up. You can also add new leads yourself.</span><Btn sm pri icon="plus" className="ml-auto" onClick={() => C.openModal('contactForm', { lead: true })}>New lead</Btn></SalesBar>}
      <div className="flex flex-wrap items-center gap-2.5 mb-3.5">
        <Seg value={v} onChange={(x) => C.setUI({ leadView: x })} options={[['temp', 'By temperature'], ['stage', 'By stage'], ['table', 'List'], ['source', 'By platform']]} />
        <select className="input !w-auto" aria-label="Platform filter" value={src} onChange={(e) => C.setUI({ lsrc: e.target.value })}><option value="">All platforms</option>{srcs.map((s) => <option key={s} value={s}>{s} ({S.contacts.filter((c) => c.source === s).length})</option>)}</select>
        <span className="text-muted text-[13px] max-md:hidden">AI sets temperature from each chat. Drag a card to override it.</span>
      </div>
    </>
  );
  if (v === 'table') {
    const list = S.contacts.filter((c) => !['won', 'lost'].includes(c.stage) && pass(c)).sort((x, y) => y.score - x.score);
    return (<>{head}
      <Table head={['Customer', 'Platform', 'Temperature', 'Product', 'Score', 'Sales person', 'Follow-up', 'Next action', '']}>
        {list.map((c) => { const fu = nxt(c); return (
          <tr key={c.id}>
            <td><div className="flex items-center gap-2.5"><Av c={c} sm /><div><b className="whitespace-nowrap">{c.name}</b><div className="text-xs text-muted">{c.phone}</div><StagePill s={c.stage} /></div></div></td>
            <td><SrcBadge s={c.source} /><div className="text-xs text-muted mt-[3px]">{C.dShort(C.created(c))}</div></td>
            <td><TempPill c={c} mode /><div className="text-xs text-muted mt-[3px] whitespace-nowrap">{idle(c)}</div></td>
            <td className="text-[13px]">{c.interest || '—'}</td><td><b>{c.score}</b></td>
            <td className="text-[13px]">{c.assignee || <span className="text-muted">AI handling</span>}</td>
            <td><St s={c.fuMode === 'auto' ? 'active' : 'todo'}>{c.fuMode === 'auto' ? 'Auto' : 'Manual'}</St></td>
            <td className="text-[13px] whitespace-nowrap">{c.mode === 'human' ? 'Team reply' : fu ? C.TYPEIC[fu.type] + ' ' + C.whenLabel(fu.due) : c.temp === 'hot' ? 'Close order' : 'Nurture'}</td>
            <td><Btn sm onClick={() => A.openChat(c.id)}>Chat</Btn></td>
          </tr>); })}
        {!list.length && <tr><td colSpan={9} className="text-muted text-[13px]">No leads.</td></tr>}
      </Table>
      <p className="hint">Score reflects buying interest. Temperature also drops when a customer hasn’t replied for a few days, so a high score can still be Cold.</p></>);
  }
  if (v === 'source') {
    const open = S.contacts.filter((c) => c.stage !== 'lost' && pass(c)); const ss = C.sources(open).sort((x, y) => open.filter((c) => c.source === y).length - open.filter((c) => c.source === x).length);
    return (<>{head}<Board colMin={260}>{ss.map((s) => { const list = open.filter((c) => c.source === s).sort((x, y) => y.score - x.score); return (
      <Col key={s} head={<><SrcBadge s={s} /><Cnt>{list.length}</Cnt></>}>{list.map((c) => <LeadCard key={c.id} c={c} v={v} />)}</Col>); })}</Board></>);
  }
  if (v === 'temp') {
    const open = S.contacts.filter((c) => !['won', 'lost'].includes(c.stage) && pass(c));
    return (<>{head}<Board colMin={270}>{C.TEMPS.map(([t, l, col]) => { const list = open.filter((c) => c.temp === t).sort((x, y) => y.score - x.score); return (
      <Col key={t} onDrop={(p) => A.dropTemp(t, p)} head={<><Sw c={col} />{l}<Cnt>{list.length}</Cnt></>}
        sub={t === 'hot' ? 'Score ' + S.scoring.hot + '+ · ready to buy' : t === 'warm' ? 'Score ' + S.scoring.warm + '–' + (S.scoring.hot - 1) + ' · considering' : 'Below ' + S.scoring.warm + ' or gone quiet'}>
        {list.map((c) => <LeadCard key={c.id} c={c} v={v} />)}</Col>); })}</Board></>);
  }
  return (<>{head}<Board>{C.STAGES.map(([k, l, col]) => { const list = S.contacts.filter((c) => c.stage === k && pass(c)).sort((x, y) => y.score - x.score); return (
    <Col key={k} onDrop={(p) => A.dropStage(k, p)} head={<><Sw c={col} />{l}<Cnt>{list.length}</Cnt></>}>{list.map((c) => <LeadCard key={c.id} c={c} v={v} />)}</Col>); })}</Board></>);
}
