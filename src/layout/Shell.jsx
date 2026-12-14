import React, { useEffect, useRef, useState } from 'react';
import * as C from '../lib/core.js';
import * as A from '../lib/actions.js';
import { Icon, IconBtn, Logo, Wordmark, Av, Btn, TempPill, Html, cx } from '../components/ui.jsx';
import { VIEWS, TOP_ACTIONS } from '../views/index.jsx';
import * as Cloud from '../lib/cloud.js';

const { UI } = C;

/* ---------------- cloud save status ---------------- */
function SyncBadge() {
  const [st, setSt] = useState(Cloud.syncStatus());
  useEffect(() => Cloud.onSyncStatus(setSt), []);
  const [txt, cls, tip] = {
    loading: ['Loading…', 'text-muted bg-line', 'Loading your workspace'],
    pending: ['Saving…', 'text-muted bg-line', 'Changes will be saved in a moment'],
    saving: ['Saving…', 'text-muted bg-line', 'Saving to the cloud'],
    saved: ['Saved', 'text-ok bg-ok-soft', 'All changes are saved to the cloud'],
    idle: ['Saved', 'text-ok bg-ok-soft', 'All changes are saved to the cloud'],
    offline: ['Offline', 'text-warm bg-warm-soft', 'No internet — changes will be saved when you are back online'],
    error: ['Retrying…', 'text-warm bg-warm-soft', 'Some changes could not be saved yet — retrying'],
  }[st] || ['Saved', 'text-ok bg-ok-soft', ''];
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[11px] font-bold rounded-full px-2.5 py-[3px] whitespace-nowrap', cls)} title={tip} role="status" aria-live="polite">
      <i className={cx('w-1.5 h-1.5 rounded-full bg-current', (st === 'saving' || st === 'pending' || st === 'loading') && 'animate-pulse')} />
      <span className="hidden sm:inline">{txt}</span>
    </span>
  );
}

/* ---------------- Sidebar ---------------- */
function Sidebar({ k }) {
  const list = C.navList();
  const live = C.S.agent.live; const ph = C.waPhone();
  const collapsed = UI.collapsed;
  const isOn = (v) => UI.view === v || (UI.view === 'contact' && v === 'contacts') || (UI.view === 'pageEditor' && v === 'pages');
  return (
    <>
      <aside className={cx('side-grad text-side-ink flex flex-col min-h-0 overflow-y-auto z-[45]',
        'fixed inset-y-0 left-0 w-64 transition-transform duration-200 pt-[env(safe-area-inset-top,0px)] md:static md:w-auto md:translate-x-0',
        UI.side ? 'translate-x-0 shadow-2xl' : '-translate-x-[105%]')}>
        <div className={cx('flex items-center gap-2.5', collapsed ? 'md:justify-center md:px-0 md:py-[18px] px-[18px] pt-[18px] pb-3' : 'px-[18px] pt-[18px] pb-3')}>
          <Logo />
          <div className={cx(collapsed && 'md:hidden')}><Wordmark light /><div className="text-[11.5px] text-[#8090B4] mt-[3px]">AI WhatsApp Sales CRM</div></div>
        </div>
        <nav className="px-2.5 py-1 flex flex-col gap-px" aria-label="Main">
          {list.map((n, i) => n[0] === 'g' ? (
            <button key={'g' + i} type="button" aria-expanded={!UI.gclosed.includes(n[1])}
              className={cx('flex items-center justify-between w-full px-2.5 pt-3.5 pb-1 text-[10.5px] font-bold tracking-[.08em] uppercase text-white/40 hover:text-white bg-transparent border-0', collapsed && 'md:hidden')}
              onClick={() => { UI.gclosed = UI.gclosed.includes(n[1]) ? UI.gclosed.filter((x) => x !== n[1]) : [...UI.gclosed, n[1]]; C.saveUIP(); C.render(); }}>
              {n[1]}<span className="text-[10px]">{UI.gclosed.includes(n[1]) ? '▸' : '▾'}</span>
            </button>
          ) : (
            <button key={n[0]} type="button" title={n[1]} aria-current={UI.view === n[0] ? 'page' : undefined} onClick={() => A.nav(n[0])}
              className={cx('flex items-center gap-[11px] px-2.5 py-2 rounded-[9px] text-sm font-semibold border-0 text-left transition-colors',
                collapsed && 'md:justify-center md:p-2.5',
                isOn(n[0]) ? 'text-white shadow-[inset_3px_0_0_#60A5FA]' : 'text-side-ink bg-transparent hover:bg-side-hover hover:text-white')}
              style={isOn(n[0]) ? { background: 'linear-gradient(90deg,rgba(59,130,246,.36),rgba(59,130,246,.06))' } : undefined}>
              <Icon n={n[2]} className="w-[18px] h-[18px] flex-none" />
              <span className={cx(collapsed && 'md:hidden')}>{n[1]}</span>
              {n[0] === 'inbox' && k.unread > 0 && <Count n={k.unread} hide={collapsed} />}
              {n[0] === 'followups' && k.dueFu > 0 && <Count n={k.dueFu} warn hide={collapsed} />}
              {n[0] === 'orders' && k.newO > 0 && <Count n={k.newO} hide={collapsed} />}
            </button>
          ))}
        </nav>
        <div className={cx('mt-auto p-3.5 border-t border-white/10 text-[13px]', collapsed && 'md:hidden')}>
          <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 flex gap-[9px] items-center text-[#DCE4F5]">
            <span className="dot-live" style={ph.startsWith('+') ? undefined : { background: 'var(--muted)', boxShadow: 'none' }} />
            <div className="min-w-0"><b className="block text-[13px] truncate">{C.S.agent.business}</b><span className="text-xs text-[#8A97B8]">{ph} · {live ? C.S.agent.name + ' is live' : 'AI paused'}</span></div>
          </div>
        </div>
      </aside>
      {UI.side && <div className="fixed inset-0 bg-black/35 z-[39] md:hidden" onClick={() => C.setUI({ side: false })} />}
    </>
  );
}
const Count = ({ n, warn, hide }) => <span className={cx('ml-auto text-[11px] rounded-full px-[7px] py-px font-bold', warn ? 'bg-flame text-[#4A3300]' : 'bg-brand text-white', hide && 'md:hidden')}>{n}</span>;

/* ---------------- Global search ---------------- */
function GlobalSearch() {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const box = useRef(null);
  useEffect(() => { const h = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const s = q.trim().toLowerCase(); const qd = s.replace(/\D/g, '');
  const cs = s ? C.S.contacts.filter((c) => c.name.toLowerCase().includes(s) || (qd.length > 2 && c.phone.replace(/\D/g, '').includes(qd)) || (c.interest || '').toLowerCase().includes(s)).slice(0, 6) : [];
  const os = s ? C.S.orders.filter((o) => o.id.toLowerCase().includes(s) || o.items.some((i) => i.n.toLowerCase().includes(s))).slice(0, 4) : [];
  const ts = s ? C.S.templates.filter((t) => t.name.includes(s)).slice(0, 3) : [];
  const pickFirst = () => { if (cs[0]) A.openContact(cs[0].id); else if (os[0]) C.openModal('orderForm', { oid: os[0].id }); setOpen(false); setQ(''); };
  const Row = ({ children, onClick }) => <button type="button" className="flex gap-2.5 items-center w-full p-2 rounded-lg border-0 bg-transparent text-left hover:bg-brand-soft" onClick={() => { onClick(); setOpen(false); setQ(''); }}>{children}</button>;
  return (
    <div ref={box} className="relative flex-1 max-w-[380px] ml-5 hidden md:block">
      <Icon n="search" className="absolute left-2.5 top-[9px] w-4 h-4 text-muted" />
      <input className="input !pl-[34px] !bg-surface2" placeholder="Search contacts, orders, templates" autoComplete="off" aria-label="Search everything" value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter') pickFirst(); if (e.key === 'Escape') { setQ(''); setOpen(false); } }} />
      {open && s && (
        <div className="absolute top-11 inset-x-0 bg-surface border border-line rounded-xl shadow-card z-30 max-h-[420px] overflow-y-auto p-1.5">
          {cs.length > 0 && <div className="text-[11px] font-bold text-muted px-2 pt-1.5 pb-0.5">Contacts</div>}
          {cs.map((c) => <Row key={c.id} onClick={() => A.openContact(c.id)}><Av c={c} sm /><span className="flex-1 min-w-0"><b className="block text-[13px]">{c.name}</b><span className="text-xs text-muted">{c.phone}{c.interest ? ' · ' + c.interest : ''}</span></span><TempPill c={c} /></Row>)}
          {os.length > 0 && <div className="text-[11px] font-bold text-muted px-2 pt-1.5 pb-0.5">Orders</div>}
          {os.map((o) => <Row key={o.id} onClick={() => C.openModal('orderForm', { oid: o.id })}><span className="w-8 h-8 rounded-[10px] grid place-items-center bg-ok-soft">🛒</span><span className="text-[13px]"><b>{o.id}</b> · {(C.byId(o.cid) || {}).name || ''} · {C.money(C.orderTotal(o))}</span></Row>)}
          {ts.length > 0 && <div className="text-[11px] font-bold text-muted px-2 pt-1.5 pb-0.5">Templates</div>}
          {ts.map((t) => <Row key={t.id} onClick={() => C.openModal('tpl', { id: t.id })}><span className="w-8 h-8 rounded-[10px] grid place-items-center bg-brand-soft">📝</span><span className="text-[13px]">{t.name}</span></Row>)}
          {!cs.length && !os.length && !ts.length && <div className="empty !p-4">No matches</div>}
        </div>
      )}
    </div>
  );
}

/* ---------------- Notifications + account ---------------- */
function Bell() {
  const unread = (C.S.notifs || []).filter((n) => n.t > (C.S.notifSeen || 0)).length; const ref = useRef(null);
  useEffect(() => { if (!UI.notifOpen) return; const h = (e) => { if (ref.current && !ref.current.contains(e.target)) C.setUI({ notifOpen: false }); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [UI.notifOpen]);
  return (
    <div className="relative" ref={ref}>
      <IconBtn icon="bell" label="Notifications" onClick={() => { UI.notifOpen = !UI.notifOpen; C.S.notifSeen = Date.now(); C.save(); C.render(); }} />
      {unread > 0 && <span className="absolute -top-[5px] -right-[5px] bg-hot text-white text-[10px] font-bold rounded-[10px] min-w-[17px] h-[17px] grid place-items-center px-1 pointer-events-none">{unread > 9 ? '9+' : unread}</span>}
      {UI.notifOpen && (
        <div className="absolute right-0 top-11 w-[340px] max-w-[90vw] bg-surface border border-line rounded-xl shadow-card z-30 max-h-[440px] overflow-y-auto" role="dialog" aria-label="Notifications">
          <div className="px-3.5 py-2.5 border-b border-line"><b>Notifications</b></div>
          {(C.S.notifs || []).slice(0, 25).map((n, i) => <div key={i} className="px-3.5 py-2.5 border-b border-line text-[13px]"><Html h={n.h} /><small className="block text-muted text-[11px]">{C.whenLabel(n.t)}</small></div>)}
          {!(C.S.notifs || []).length && <div className="empty">Nothing yet.</div>}
        </div>
      )}
    </div>
  );
}
function UserMenu() {
  const t = C.curTenant(); const me = C.salesMe(); const ref = useRef(null);
  useEffect(() => { if (!UI.umenu) return; const h = (e) => { if (ref.current && !ref.current.contains(e.target)) C.setUI({ umenu: false }); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [UI.umenu]);
  if (!t) return null;
  const name = me || t.owner; const u = me ? (C.S.team || []).find((x) => x.n === me) || {} : null; const sf = me ? (C.P.staff || []).find((x) => x.name === me) || {} : null;
  const p = C.planOf(t);
  const Item = ({ children, onClick }) => <button type="button" className="block w-full text-left px-3.5 py-[11px] text-sm border-0 border-t border-line bg-transparent hover:bg-surface2" onClick={onClick}>{children}</button>;
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="rounded-full grid border-0 bg-transparent p-0" aria-label="Account menu" onClick={() => C.setUI({ umenu: !UI.umenu })}><Av c={{ name }} sm /></button>
      {UI.umenu && (
        <div className="absolute right-0 top-11 w-[260px] bg-surface border border-line rounded-[14px] shadow-card z-[31] overflow-hidden" role="menu">
          <div className="px-3.5 py-3">
            <b className="block text-[13px]">{name}</b><span className="text-xs text-muted">{me ? sf.email || u.email || '' : t.email}</span>
            <div className="flex gap-1.5 mt-1.5 flex-wrap">
              {me ? (<><span className="pill">{u.r || 'Sales'}</span><span className="pill">{C.S.agent.business}</span></>) : (<><span className="pill !border-transparent text-white" style={{ background: p.color }}>{p.name}</span><span className={cx('st', t.status === 'trial' ? 'st-amber' : 'st-green')}>{t.status === 'trial' ? 'Trial' : 'Active'}</span></>)}
            </div>
          </div>
          {!me && <Item onClick={() => A.nav('settings')}>⚙️ Settings</Item>}
          <Item onClick={() => { C.setUI({ umenu: false }); C.openModal('install'); }}>📲 Install app</Item>
          <Item onClick={() => C.logout()}>⎋ Log out</Item>
        </div>
      )}
    </div>
  );
}

/* ---------------- Mobile tab bar ---------------- */
function TabBar({ k }) {
  if (UI.view === 'pageEditor' || (UI.view === 'inbox' && UI.mobileChat)) return null;
  const tabs = [['dashboard', 'Home', 'dash'], ['inbox', 'Inbox', 'inbox', k.unread], ['leads', 'Leads', 'target'], ['contacts', 'Contacts', 'users']].filter((t) => !C.salesMe() || C.SALES_NAV.includes(t[0]));
  if (C.salesMe()) tabs.push(['followups', 'Follow-ups', 'cal']);
  return (
    <nav className="md:hidden fixed inset-x-0 bottom-0 z-[36] bg-surface border-t border-line px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))] grid shadow-[0_-8px_24px_-12px_rgba(16,24,48,.2)]"
      style={{ gridTemplateColumns: `repeat(${tabs.length + 1},1fr)` }} aria-label="Main tabs">
      {tabs.map(([v, l, ic, b]) => (
        <button key={v} type="button" onClick={() => A.nav(v)} className={cx('relative flex flex-col items-center gap-0.5 text-[10.5px] font-bold py-1 border-0 bg-transparent', UI.view === v ? 'text-brand' : 'text-muted')}>
          <Icon n={ic} className="w-[22px] h-[22px]" /><span>{l}</span>
          {b > 0 && <i className="absolute top-0 left-[calc(50%+6px)] bg-hot text-white not-italic text-[10px] min-w-4 h-4 rounded-lg grid place-items-center px-1">{b}</i>}
        </button>
      ))}
      <button type="button" onClick={() => C.setUI({ side: true })} className="flex flex-col items-center gap-0.5 text-[10.5px] font-bold py-1 border-0 bg-transparent text-muted"><Icon n="menu" className="w-[22px] h-[22px]" /><span>More</span></button>
    </nav>
  );
}

/* ---------------- Shell ---------------- */
export default function Shell() {
  const k = C.withScope(() => C.counts());
  const [title] = C.TITLES[UI.view] || ['', ''];
  const t = C.curTenant(); const me = C.salesMe();
  let grp = 'Workspace'; for (const n of C.NAV) { if (n[0] === 'g') grp = n[1]; if (n[0] === UI.view || (UI.view === 'contact' && n[0] === 'contacts') || (UI.view === 'pageEditor' && n[0] === 'pages')) break; }
  const flush = UI.view === 'inbox' || UI.view === 'pageEditor';
  const View = VIEWS[UI.view] || VIEWS.dashboard;
  const actions = TOP_ACTIONS[UI.view];
  /* sales person: compute the view on their slice of data (same as the original render swap) */
  const body = C.withScope(() => View());
  const topActs = actions ? C.withScope(() => actions()) : null;
  return (
    <div className={cx('h-full md:grid', UI.collapsed ? 'md:grid-cols-[72px_1fr]' : 'md:grid-cols-[240px_1fr]')} data-role={me ? 'sales' : undefined}>
      <Sidebar k={k} />
      <main className="flex flex-col min-w-0 min-h-0 h-full">
        {t && t.status === 'trial' && !me && (
          <div className="flex gap-2.5 items-center flex-wrap px-3 md:px-[22px] py-2 text-[13.5px] bg-warm-soft text-ink">
            ⏳ Free trial — <b>{C.daysLeft(t)} day{C.daysLeft(t) === 1 ? '' : 's'}</b> left. Choose a plan to keep your leads and AI running.
            <Btn sm className="ml-auto" onClick={() => C.openModal('plans')}>See plans</Btn>
          </div>
        )}
        <header className="glass-top sticky top-0 z-20 flex items-center gap-2 md:gap-3 px-3 md:px-[22px] py-2 md:py-3 border-b border-line">
          <IconBtn icon="menu" label="Open menu" className="md:hidden" onClick={() => C.setUI({ side: true })} />
          <IconBtn icon="menu" label={UI.collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="hidden md:grid" onClick={() => { UI.collapsed = !UI.collapsed; C.saveUIP(); C.render(); }} />
          <div className="min-w-0">
            <nav className="hidden md:flex gap-1.5 items-center text-xs text-muted flex-wrap" aria-label="Breadcrumb"><span>{C.S.agent.business}</span><i className="not-italic opacity-50">/</i><span>{grp}</span><i className="not-italic opacity-50">/</i><b className="text-ink2 font-semibold">{title}</b></nav>
            <h1 className="text-lg md:text-[21px] truncate">{title}</h1>
          </div>
          <GlobalSearch />
          <div className="ml-auto flex gap-1.5 md:gap-2 items-center">
            <SyncBadge />
            {topActs}
            <Bell />
            <IconBtn icon="moon" label="Toggle dark mode" className="hidden md:grid" onClick={A.toggleTheme} />
            <UserMenu />
          </div>
        </header>
        <section id="view" className={cx('flex-1 min-h-0', flush ? 'overflow-hidden' : 'overflow-auto p-3.5 md:p-[22px] pb-[calc(88px+env(safe-area-inset-bottom,0px))] md:pb-[22px]', UI.view === 'pageEditor' && 'max-lg:overflow-auto')}>
          {body}
        </section>
      </main>
      <TabBar k={k} />
    </div>
  );
}
