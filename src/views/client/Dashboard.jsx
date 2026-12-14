import React from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, Icon, Av, Card, Kpi, SrcBadge, St, Table, Empty, Seg, Timeline, cx } from '../../components/ui.jsx';
import { Bars, Lines, Donut, HBars, Legend } from '../../components/charts.jsx';
import { JourneyMini } from '../../components/journey.jsx';

const { UI } = C;

function SalesBar({ children }) { return <div className="flex items-center gap-2.5 flex-wrap bg-brand-soft text-brand-ink rounded-xl px-3.5 py-2.5 mb-3.5 text-[13.5px]">{children}</div>; }
export { SalesBar };

function Onboard() {
  const S = C.S; const t = C.curTenant(); if (!t || t.sample || S.obDone || C.salesMe()) return null; S.ob = S.ob || {};
  const steps = [['wa', 'Connect your WhatsApp number', 'settings'], ['prod', 'Add your products and prices', 'agent:products'], ['kb', 'Upload price list or brochure (PDF/Excel)', 'agent:knowledge'], ['test', 'Test your AI in Inbox', 'inbox'], ['page', 'Create your first landing page', 'pages'], ['team', 'Invite your team', 'settings']];
  const done = steps.filter((s) => S.ob[s[0]]).length;
  return (
    <div className="card mb-4" style={{ background: 'linear-gradient(120deg,var(--brand-soft),var(--surface) 65%)' }}>
      <div className="card-head"><div><h3>Welcome to {C.P.settings.brand}, {t.owner.split(' ')[0]} 👋</h3><span className="text-[13px] text-muted">{done} of {steps.length} done — finish setup to start getting leads</span></div>
        <Btn sm ghost className="ml-auto" onClick={() => { S.obDone = true; C.save(); C.render(); }}>Hide</Btn></div>
      <div className="flex h-1.5 rounded-full overflow-hidden mb-3"><div style={{ flex: done, background: 'var(--brand)' }} /><div style={{ flex: steps.length - done || 0.0001, background: 'var(--line)' }} /></div>
      {S.sampleCatalogue && <p className="text-[13px] mb-2.5 text-warm font-semibold">Products, price list and FAQs are samples — replace them with yours so AI answers correctly.</p>}
      <div className="grid gap-2 md:grid-cols-3">
        {steps.map(([k, l, g]) => (
          <button key={k} type="button" onClick={() => { S.ob[k] = true; C.save(); const [v, tab] = g.split(':'); if (tab) UI.agentTab = tab; A.nav(v); }}
            className={cx('flex gap-2.5 items-center px-3 py-2.5 border border-line rounded-xl bg-surface text-[13.5px] font-semibold text-left hover:border-brand', S.ob[k] && 'text-muted')}>
            <span className={cx('w-[22px] h-[22px] rounded-full border-2 grid place-items-center text-xs flex-none', S.ob[k] ? 'bg-ok border-ok text-white' : 'border-line')}>{S.ob[k] ? '✓' : ''}</span>{l}
          </button>
        ))}
      </div>
    </div>
  );
}

function LeadFlow() {
  const L = [...C.S.contacts].sort((a, b) => C.created(b) - C.created(a)).slice(0, 6);
  return (
    <Card className="mb-4" title="Lead flow" right={<><span className="text-muted text-[13px] hidden lg:inline">New lead → AI chat → interested → assigned → confirmation sent</span>{!C.salesMe() && <Btn sm pri icon="play" onClick={() => C.openModal('flowTest')}>Test the flow</Btn>}</>}>
      <Table wrapClass="!shadow-none" head={['Lead', 'Platform', 'Progress', 'Status', 'Sales person', 'Received', '']}>
        {L.map((c) => (
          <tr key={c.id}>
            <td><div className="flex items-center gap-2.5"><Av c={c} sm /><b className="text-[13px] whitespace-nowrap">{c.name}</b></div></td>
            <td><SrcBadge s={c.source} sm /></td>
            <td><JourneyMini c={c} /></td>
            <td className="text-[13px] whitespace-nowrap">{C.leadStatus(c)}</td>
            <td className="text-[13px]">{c.assignee || <span className="text-muted">—</span>}</td>
            <td className="text-[13px]">{C.listTime(C.created(c))}</td>
            <td><Btn sm onClick={() => C.openModal('journey', { id: c.id })}>Journey</Btn></td>
          </tr>
        ))}
        {!L.length && <tr><td colSpan={7} className="text-muted text-[13px]">No leads yet.</td></tr>}
      </Table>
    </Card>
  );
}

export default function Dashboard() {
  const S = C.S; C.refreshTemps(true); if (!UI.drange) UI.drange = 'all';
  const [a, b] = C.rangeDays(); const r = UI.drange || '30d'; const now = Date.now(); const inR = (t) => t >= a && t <= b;
  const t0 = C.curTenant(); const md = (m) => !(t0 && t0.modules && t0.modules[m] === false); const me = C.salesMe();
  const L = S.contacts.filter((c) => inR(C.created(c))); const O = C.okO().filter((o) => inR(o.created || 0)); const rev = O.reduce((x, o) => x + C.orderTotal(o), 0);
  const conv = L.filter(C.isConv), intd = L.filter(C.isInt), asg = L.filter((c) => c.assignee);
  const msgs = S.contacts.flatMap((c) => c.msgs.filter((m) => inR(m.t)).map((m) => ({ m, c })));
  const unread = S.contacts.reduce((x, c) => x + c.unread, 0); const due = S.followups.filter((f) => ['scheduled', 'todo'].includes(f.status) && f.due < C.sod(now) + C.D); const over = due.filter((f) => f.due < now).sort((x, y) => x.due - y.due);
  /* buckets */
  let keys = [], labels = [], bk;
  if (r === 'today') { for (let h = 0; h < 24; h++) { keys.push(h); labels.push(h % 3 ? '' : h + ':00'); } bk = (t) => new Date(t).getHours(); }
  else { const days = Math.round((C.sod(b) - C.sod(a)) / C.D) + 1; const step = days > 45 ? 7 : 1; for (let d = C.sod(a); d <= b; d += step * C.D) { keys.push(d); labels.push(step > 1 ? C.dShort(d) : new Date(d).getDate() + ''); } bk = (t) => { const s = C.sod(t); let k = keys[0]; for (const x of keys) if (x <= s) k = x; return k; }; }
  const series = (arr, tf) => { const m = new Map(keys.map((k) => [k, 0])); arr.forEach((x) => { const t = tf(x); if (inR(t)) { const k = bk(t); if (m.has(k)) m.set(k, m.get(k) + 1); } }); return keys.map((k) => m.get(k)); };
  const sLeads = series(L, C.created), sOrders = series(O, (o) => o.created);
  const sIn = series(msgs.filter((x) => x.m.dir === 'in'), (x) => x.m.t), sAI = series(msgs.filter((x) => x.m.dir === 'ai'), (x) => x.m.t), sTeam = series(msgs.filter((x) => x.m.dir === 'out'), (x) => x.m.t);
  const rows = C.sources(L).map((s) => { const cs = L.filter((c) => c.source === s); const os = O.filter((o) => { const c = C.byId(o.cid); return c && c.source === s; }); return { s, leads: cs.length, int: cs.filter(C.isInt).length, asg: cs.filter((c) => c.assignee).length, conv: cs.filter(C.isConv).length, ord: os.length, rev: os.reduce((x, o) => x + C.orderTotal(o), 0) }; }).sort((x, y) => y.leads - x.leads);
  const maxL = Math.max(1, ...rows.map((x) => x.leads));
  const chatted = L.filter((c) => c.msgs.some((m) => m.dir === 'in'));
  const fun = [['Leads received', L.length, 'var(--brand)'], ['Replied to AI', chatted.length, 'var(--cold)'], ['Interested', intd.length, 'var(--violet)'], ['Assigned to sales', asg.length, 'var(--warm)'], ['Converted', conv.length, 'var(--ok)']];
  const open = S.contacts.filter((c) => !['won', 'lost'].includes(c.stage)); const tp = C.TEMPS.map(([k, l, col]) => [l, open.filter((c) => c.temp === k).length, col]);
  const pipe = C.STAGES.map(([s, l, col]) => { const cs = S.contacts.filter((c) => c.stage === s); return [l, cs.length, cs.reduce((x, c) => x + (+c.value || 0), 0), col, s]; }); const pmax = Math.max(1, ...pipe.map((p) => p[1]));
  const ic = {}; msgs.forEach(({ m }) => { if (m.dir === 'ai' && m.meta && m.meta.intent && C.INTENT[m.meta.intent]) ic[m.meta.intent] = (ic[m.meta.intent] || 0) + 1; }); const intents = Object.entries(ic).sort((x, y) => y[1] - x[1]).map(([k, v]) => [C.INTENT[k], v]);
  const pr = {}; O.forEach((o) => (o.items || []).forEach((it) => { pr[it.n] = (pr[it.n] || 0) + (it.q || 1) * (it.p || 0); })); const prods = Object.entries(pr).sort((x, y) => y[1] - x[1]).slice(0, 7);
  const aiN = msgs.filter((x) => x.m.dir === 'ai').length, tmN = msgs.filter((x) => x.m.dir === 'out').length; const hand = S.contacts.reduce((x, c) => x + c.timeline.filter((e) => inR(e.t) && /Handed to team/.test(e.x)).length, 0);
  const team = S.team.filter((u) => !me || u.n === me).map((u) => { const cs = S.contacts.filter((c) => c.assignee === u.n); const os = C.okO().filter((o) => { const c = C.byId(o.cid); return c && c.assignee === u.n && inR(o.created || 0); }); return { u, asg: cs.length, int: cs.filter(C.isInt).length, conv: cs.filter(C.isConv).length, open: cs.filter((c) => c.cstatus !== 'resolved').length, ord: os.length, rev: os.reduce((x, o) => x + C.orderTotal(o), 0) }; }).sort((x, y) => y.rev - x.rev || y.asg - x.asg);
  const recent = [...S.contacts].filter((c) => C.lastMsg(c)).sort((x, y) => C.lastMsg(y).t - C.lastMsg(x).t).slice(0, 6);
  const acts = S.contacts.flatMap((c) => c.timeline.map((e) => ({ c, e }))).sort((x, y) => y.e.t - x.e.t).slice(0, 8);
  const camps = (S.campaigns || []).slice(0, 5);
  const rl = r === 'today' ? 'today' : r === '7d' ? 'the last 7 days' : r === '90d' ? 'the last 90 days' : r === 'all' ? 'all time' : r === 'custom' ? 'the selected period' : 'the last 30 days';
  const empty = <Empty className="!py-[18px] !px-0">No data for this period.</Empty>;
  const upcoming = S.followups.filter((f) => ['scheduled', 'todo'].includes(f.status)).sort((x, y) => x.due - y.due).slice(0, 6);

  return (
    <>
      {me && <SalesBar>👤 <span><b>{me}</b> — you’re seeing only the leads assigned to you, with their chats, follow-ups and orders.</span></SalesBar>}
      <Onboard />
      <div className="flex justify-between items-center gap-3.5 flex-wrap mb-3.5">
        <div><h2 className="text-[22px]">{C.greet()}, {C.meName().split(' ')[0]}</h2><p className="text-muted text-[13px] mt-0.5">Showing {rl} · all figures from your live data.</p></div>
        <div className="flex gap-2 flex-wrap items-center max-w-full">
          <Seg label="Date range" value={r} onChange={(v) => C.setUI({ drange: v })} options={[['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['all', 'All'], ['custom', 'Custom']]} />
          {r === 'custom' && (<>
            <input className="input !w-auto" type="date" aria-label="From date" value={UI.dfrom || C.dayKey(now - 13 * C.D)} onChange={(e) => C.setUI({ dfrom: e.target.value, dto: UI.dto || C.dayKey(now) })} />
            <input className="input !w-auto" type="date" aria-label="To date" value={UI.dto || C.dayKey(now)} onChange={(e) => C.setUI({ dto: e.target.value, dfrom: UI.dfrom || C.dayKey(now - 13 * C.D) })} />
          </>)}
        </div>
      </div>
      <div className="flex gap-2 flex-wrap mb-3.5">
        {[['target', 'New lead', () => C.openModal('contactForm', { lead: true })], ['users', 'New contact', () => C.openModal('contactForm', {})],
          ...(md('campaigns') && !me ? [['mega', 'New campaign', () => C.openModal('camp')], ['zap', 'Create automation', () => C.openModal('wfEditor', {})]] : []),
          ['trophy', 'Conversions', () => A.nav('conversions')]].map(([i, l, f]) => (
          <button key={l} type="button" onClick={f} className="flex gap-2 items-center bg-surface border border-line rounded-[10px] px-3.5 py-[9px] text-sm font-semibold text-ink2 hover:border-brand hover:text-brand-ink">
            <span className="grid text-brand"><Icon n={i} className="w-[17px] h-[17px]" /></span>{l}
          </button>
        ))}
      </div>
      {over.length > 0 && (
        <div className="flex gap-2.5 items-center flex-wrap bg-danger-soft border border-danger/25 text-ink rounded-[10px] px-3.5 py-2.5 text-sm mb-3.5">
          ⏰ <b>{over.length} overdue follow-up{over.length > 1 ? 's' : ''}</b> — oldest: {(C.byId(over[0].cid) || {}).name || ''} ({C.fmtDT(over[0].due)})
          <Btn sm className="ml-auto" onClick={() => A.nav('followups')}>Review</Btn>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3 mb-4">
        <Kpi l="New leads" v={L.length} sub={`from ${C.sources(L).length} platforms`} ic="🧲" col="var(--cold)" />
        <Kpi l="Interested" v={intd.length} sub={`${C.pct(intd.length, L.length)}% of leads`} ic="🎯" col="var(--violet)" />
        <Kpi l="Assigned to sales" v={asg.length} sub={`${L.length - asg.length} still with AI`} ic="👤" col="var(--warm)" />
        <Kpi l="Converted" v={conv.length} sub={`${C.pct(conv.length, L.length)}% conversion`} ic="🏆" col="var(--ok)" />
        <Kpi l="Orders" v={O.length} sub={O.length ? `avg ${C.money(rev / O.length)}` : '—'} ic="🛒" col="var(--brand)" />
        <Kpi l="Revenue" v={rev >= 1e5 ? '₹' + (rev / 1e5).toFixed(2) + 'L' : C.money(rev)} sub="from orders" ic="₹" col="var(--ok)" />
        <Kpi l="Unread" v={unread} sub={unread ? 'awaiting reply' : 'all caught up'} ic="✉️" col="var(--violet)" tone={unread ? 'warn' : ''} />
        <Kpi l="Follow-ups due" v={due.length} sub={over.length ? `${over.length} overdue` : 'none overdue'} ic="📅" col="var(--hot)" tone={over.length ? 'bad' : ''} />
      </div>

      <LeadFlow />

      <div className="grid lg:grid-cols-2 gap-4 mb-4 items-start">
        <Card title="Leads & orders" right={<Legend items={[['Leads', 'var(--cold)'], ['Orders', 'var(--ok)']]} />}>{L.length || O.length ? <Bars series={[sLeads, sOrders]} labels={labels} colors={['var(--cold)', 'var(--ok)']} h={190} /> : empty}</Card>
        <Card title="Messages" right={<Legend items={[['Customer', 'var(--brand)'], ['AI replies', 'var(--violet)'], ['Team', 'var(--warm)']]} />}>{msgs.length ? <Lines series={[{ values: sIn, color: 'var(--brand)' }, { values: sAI, color: 'var(--violet)' }, { values: sTeam, color: 'var(--warm)' }]} labels={labels} h={190} /> : empty}</Card>
      </div>

      <Card className="mb-4" title="Platform-wise report" right={<><span className="text-muted text-[13px] hidden md:inline">Where leads came from and how they converted</span><Btn sm onClick={() => A.nav('conversions')}>Converted leads</Btn></>}>
        <Table wrapClass="!shadow-none" head={['Platform', 'Leads', 'Interested', 'Assigned', 'Converted', 'Orders', 'Revenue', 'Conversion']}
          foot={rows.length ? <tfoot><tr className="font-bold"><td className="px-3 py-2.5">Total</td><td className="px-3">{L.length}</td><td className="px-3">{intd.length}</td><td className="px-3">{asg.length}</td><td className="px-3 text-ok">{conv.length}</td><td className="px-3">{O.length}</td><td className="px-3">{C.money(rev)}</td><td className="px-3">{C.pct(conv.length, L.length)}%</td></tr></tfoot> : null}>
          {rows.map((x) => (
            <tr key={x.s}>
              <td><SrcBadge s={x.s} /><div className="h-1 mt-1.5 max-w-[150px] bg-surface2 rounded overflow-hidden"><div className="h-full" style={{ width: `${(x.leads / maxL) * 100}%`, background: (C.SRCM[x.s] || [0, 'var(--brand)'])[1] }} /></div></td>
              <td><b>{x.leads}</b></td><td>{x.int}</td><td>{x.asg}</td><td><b className="text-ok">{x.conv}</b></td><td>{x.ord}</td><td>{C.money(x.rev)}</td><td><b className="text-[13px]">{C.pct(x.conv, x.leads)}%</b></td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={8} className="text-muted text-[13px]">No leads in this period.</td></tr>}
        </Table>
        <p className="hint mb-0">Orders and revenue count orders placed in this period, credited to the platform the customer originally came from.</p>
      </Card>

      <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-4 mb-4 items-start">
        <Card title="Lead funnel">{L.length ? fun.map(([l, v, col]) => (
          <div key={l} className="grid gap-2.5 items-center py-1.5 text-[13px]" style={{ gridTemplateColumns: '120px 1fr 48px 48px' }}>
            <span>{l}</span><div className="bg-surface2 rounded-md"><div className="h-3 rounded-md" style={{ width: `${Math.max(2, (v / Math.max(1, L.length)) * 100)}%`, background: col }} /></div>
            <b className="text-right">{v}</b><span className="text-xs text-muted text-right">{C.pct(v, L.length)}%</span>
          </div>)) : empty}</Card>
        <Card title="Lead temperature" right={<span className="text-muted text-[13px]">Open leads, right now</span>}>{open.length ? <Donut parts={tp} center={open.length} sub="open leads" /> : empty}</Card>
        <Card title="Lead pipeline" right={<Btn sm onClick={() => A.nav('leads')}>Board</Btn>}>
          {pipe.map(([l, n, v, col, s]) => (
            <button key={s} type="button" className="flex gap-2.5 items-center w-full py-[7px] border-0 bg-transparent text-left group" onClick={() => { UI.leadView = 'stage'; A.nav('leads'); }}>
              <span className="text-[13px] w-[84px] group-hover:text-brand">{l}</span><span className="flex-1 h-2.5 bg-surface2 rounded-md overflow-hidden"><i className="block h-full rounded-md" style={{ width: `${Math.max(3, (n / pmax) * 100)}%`, background: col }} /></span>
              <b className="text-[13px] w-[22px] text-right">{n}</b><span className="text-xs text-muted w-[76px] text-right">{C.money(v)}</span>
            </button>
          ))}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-4 mb-4 items-start">
        <Card title="What customers ask about" right={<span className="text-muted text-[13px]">Detected by AI</span>}>{intents.length ? <HBars items={intents} color="var(--brand)" /> : empty}</Card>
        <Card title="Revenue by product">{prods.length ? <HBars items={prods} color="var(--ok)" fmt={(v) => (v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + 'L' : v >= 1e3 ? '₹' + Math.round(v / 1e3) + 'k' : C.money(v))} /> : empty}</Card>
        <Card title="AI vs team">
          <dl className="grid gap-x-2.5 gap-y-1.5 text-[13px] m-0" style={{ gridTemplateColumns: '110px 1fr' }}>
            <dt className="text-muted">AI replies</dt><dd className="m-0"><b>{aiN}</b> <span className="text-xs text-muted">{C.pct(aiN, aiN + tmN)}% of replies</span></dd>
            <dt className="text-muted">Team replies</dt><dd className="m-0"><b>{tmN}</b></dd>
            <dt className="text-muted">Handovers</dt><dd className="m-0"><b>{hand}</b> chats sent to team</dd>
            <dt className="text-muted">Orders by AI</dt><dd className="m-0"><b>{O.filter((o) => C.orderOrigin(o).ai).length}</b> of {O.length}</dd>
            <dt className="text-muted">Orders by team</dt><dd className="m-0"><b>{O.filter((o) => !C.orderOrigin(o).ai).length}</b> of {O.length}</dd>
            <dt className="text-muted">AI status</dt><dd className="m-0">{S.agent.live ? <St s="done">Live</St> : <St s="draft">Off</St>} {S.agent.name}</dd>
          </dl>
        </Card>
      </div>

      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-4 mb-4 items-start">
        <Card title="Sales team performance" right={!me && <Btn sm onClick={() => C.setUI({ view: 'settings', sset: 'routing' })}>Auto-assign</Btn>}>
          <Table wrapClass="!shadow-none" head={['Member', 'Assigned', 'Interested', 'Converted', 'Open chats', 'Orders', 'Revenue']}>
            {team.map((x) => (
              <tr key={x.u.n}><td><div className="flex items-center gap-2.5"><Av c={{ name: x.u.n }} sm /><div><b className="text-[13px] whitespace-nowrap">{x.u.n}</b><span className="text-xs text-muted block">{x.u.r}</span></div></div></td>
                <td>{x.asg}</td><td>{x.int}</td><td><b className="text-ok">{x.conv}</b> <span className="text-xs text-muted">{C.pct(x.conv, x.asg)}%</span></td><td>{x.open}</td><td>{x.ord}</td><td><b>{C.money(x.rev)}</b></td></tr>
            ))}
          </Table>
        </Card>
        {!me && (
          <Card title="Campaigns" right={<Btn sm onClick={() => A.nav('campaigns')}>All</Btn>}>
            {camps.length ? (
              <Table wrapClass="!shadow-none" head={['Campaign', 'Sent', 'Read', 'Replied', 'Status']}>
                {camps.map((c) => (
                  <tr key={c.id}><td><b className="text-[13px]">{c.name}</b><div className="text-xs text-muted">{C.audLabel(c.aud)}</div></td><td>{(c.sent || 0).toLocaleString('en-IN')}</td>
                    <td>{(c.read || 0).toLocaleString('en-IN')} <span className="text-xs text-muted">{C.pct(c.read, c.sent)}%</span></td><td>{(c.replied || 0).toLocaleString('en-IN')}</td><td><St s={c.status} /></td></tr>
                ))}
              </Table>
            ) : <Empty>No campaigns yet.</Empty>}
          </Card>
        )}
      </div>

      <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
        <Card title="Recent conversations" right={<Btn sm onClick={() => A.nav('inbox')}>Inbox</Btn>}>
          {recent.map((c) => { const m = C.lastMsg(c); return (
            <button key={c.id} type="button" className="flex gap-2.5 items-center w-full py-[9px] border-0 border-b border-line last:border-b-0 bg-transparent text-left" onClick={() => A.openChat(c.id)}>
              <Av c={c} sm />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5"><b className="text-[13px] truncate">{c.name}</b><SrcBadge s={c.source} sm />{c.unread > 0 && <span className="bg-ok text-white text-[11px] font-bold rounded-full min-w-[19px] h-[19px] grid place-items-center px-[5px]">{c.unread}</span>}<span className="text-xs text-muted ml-auto flex-none">{C.listTime(m.t)}</span></div>
                <div className="text-xs text-muted truncate">{m.dir === 'in' ? '' : '↩ '}{m.text || '📎 Attachment'}</div>
              </div>
            </button>); })}
        </Card>
        <Card title="Upcoming follow-ups" right={<Btn sm onClick={() => A.nav('followups')}>All</Btn>}>
          {upcoming.map((f) => { const c = C.byId(f.cid); if (!c) return null; return (
            <div key={f.id} className="flex items-center gap-2.5 py-[9px] border-b border-line last:border-b-0">
              <span className="w-[9px] h-[9px] rounded-full flex-none" style={{ background: f.due < now ? 'var(--danger)' : 'var(--brand)' }} />
              <div className="flex-1 min-w-0"><b className="text-[13px]">{c.name}</b><div className="text-xs text-muted truncate">{C.fuLabel(f)} · {f.text}</div></div>
              <span className={cx('text-xs whitespace-nowrap', f.due < now && 'text-danger font-bold')}>{f.due < now ? 'Overdue · ' : ''}{C.fmtDT(f.due)}</span>
            </div>); })}
          {!upcoming.length && <Empty>Nothing scheduled.</Empty>}
        </Card>
        <Card title="Recent activity"><Timeline items={acts.map(({ c, e }) => ({ w: e.w, t: C.fmtDT(e.t), x: <><b>{c.name}</b> — {e.x}</> }))} /></Card>
      </div>
    </>
  );
}
