import React from 'react';
import * as C from '../../lib/core.js';
import { Btn, St, Tabs } from '../../components/ui.jsx';
import { Bubble } from '../../components/wa.jsx';

const { UI } = C;

export function launchCamp(id) {
  const S = C.S; const c = S.campaigns.find((x) => x.id === id); const t = C.tplByName(c.tpl);
  if (t && t.status !== 'approved') { C.toast(`<b>${C.esc(t.name)}</b> is not approved yet — campaign waits for Meta.`); return; }
  if (c.aud && c.aud.assign) setTimeout(() => { C.audienceList(c.aud).forEach((ct) => { if (!ct.assignee) { ct.assignee = c.aud.assign; ct.spAt = ct.spAt || Date.now(); } }); C.save(); }, 0);
  c.status = 'running'; C.audienceList(c.aud).forEach((ct) => C.pushMsg(ct, 'out', C.fillTpl(t, t.map, ct), { intent: 'SCHEDULED', source: 'Campaign: ' + c.name })); C.render();
  let i = 0; const iv = setInterval(() => { i++; c.sent = Math.min(c.total, Math.round((c.total * i) / 8)); c.delivered = Math.round(c.sent * 0.96); c.read = Math.round(c.delivered * 0.8 * Math.min(1, i / 8)); c.replied = Math.round(c.read * 0.18 * Math.min(1, i / 8));
    if (i >= 8) { clearInterval(iv); c.status = 'completed'; c.at = Date.now(); C.toast(`<b>${C.esc(c.name)}</b> sent to ${c.total.toLocaleString('en-IN')} contacts`); } C.save(); C.render(); }, 450);
}

export default function Campaigns() {
  const S = C.S; const t = UI.campTab || 'campaigns'; const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  return (<>
    <Tabs value={t} onChange={(k) => C.setUI({ campTab: k })} tabs={[['campaigns', 'Campaigns', S.campaigns.length], ['templates', 'Templates', S.templates.length]]} />
    {t === 'campaigns' ? (
      <div className="grid gap-4">
        {S.campaigns.map((c) => (
          <div key={c.id} className="card">
            <div className="card-head">
              <div className="min-w-0 flex-1"><h3>{c.name}</h3><span className="text-[13px] text-muted">Template <b>{c.tpl}</b> · {C.audLabel(c.aud)} · {c.total.toLocaleString('en-IN')} contacts · {c.status === 'scheduled' ? 'Goes out ' + C.whenLabel(c.at) : c.status === 'running' ? 'Sending now' : 'Sent ' + C.dShort(c.at)}</span></div>
              <St s={c.status} className="ml-auto" />{c.status === 'scheduled' && <Btn sm pri onClick={() => launchCamp(c.id)}>Send now</Btn>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-line rounded-xl overflow-hidden">
              {[['Sent', c.sent, c.total], ['Delivered', c.delivered, c.sent], ['Read', c.read, c.delivered], ['Replied', c.replied, c.read], ['Orders', c.orders || 0, c.replied]].map(([l, v, b]) => (
                <div key={l} className="px-[18px] py-3.5 border-r border-b lg:border-b-0 border-line"><div className="text-[13px] text-muted">{l}</div><div className="font-display text-[22px] font-semibold">{v.toLocaleString('en-IN')}</div><div className="text-xs font-semibold text-ok">{pc(v, b)}%</div></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    ) : (<>
      <div className="flex flex-wrap items-center gap-2.5 mb-3.5"><span className="text-muted text-[13px]">Templates are needed to message customers outside the 24-hour window. New templates go to Meta for review.</span><span className="flex-1" /><Btn pri icon="plus" onClick={() => C.openModal('tpl', {})}>Create template</Btn></div>
      <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(290px,100%),1fr))' }}>
        {S.templates.map((tp) => (
          <div key={tp.id} className="border border-line rounded-xl2 bg-surface flex flex-col overflow-hidden shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
            <div className="chat-bg p-3.5 flex-1"><Bubble t={tp} /></div>
            <div className="px-3.5 py-3 border-t border-line">
              <div className="flex gap-2 items-center"><b className="truncate">{tp.name}</b><St s={tp.status} className="ml-auto">{tp.status === 'review' ? 'In review' : tp.status}</St></div>
              <div className="text-xs text-muted">{tp.cat} · {tp.lang} · {C.tplVars(tp.body).length} variables{tp.stats.sent ? ` · read ${Math.round((tp.stats.read / tp.stats.sent) * 100)}% · replies ${Math.round((tp.stats.replied / tp.stats.sent) * 100)}%` : ''}</div>
              <div className="flex gap-1.5 mt-2.5 flex-wrap">
                <Btn sm onClick={() => C.openModal('tpl', { id: tp.id })}>Edit</Btn><Btn sm icon="copy" onClick={() => C.openModal('tpl', { id: tp.id, dup: true })}>Copy</Btn>
                <Btn sm icon="clock" onClick={() => C.openModal('schedule', { tpl: tp.name })}>Schedule</Btn><span className="flex-1" />
                <Btn sm ghost danger icon="trash" aria-label="Delete template" onClick={() => { const used = S.schedules.filter((s) => s.tpl === tp.name).length + S.sequences.filter((s) => s.steps.some((st) => st.tpl === tp.name)).length;
                  C.openModal('confirm', { title: 'Delete template?', text: `“${tp.name}” will be removed.${used ? ` It is used in ${used} schedule${used > 1 ? 's' : ''} or sequence${used > 1 ? 's' : ''}, which will stop working.` : ''}`, ok: 'Delete template', run: () => { C.S.templates = C.S.templates.filter((x) => x.id !== tp.id); C.save(); C.render(); C.toast('Template deleted'); } }); }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>)}
  </>);
}
