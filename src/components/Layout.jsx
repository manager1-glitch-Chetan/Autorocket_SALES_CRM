import { supabase } from '../lib/supabase.js';
import { useEffect, useRef, useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { NAV, ROLES, TITLES, canSee, isRO, isExec, reps, scopeCb } from '../lib/logic.js';
import { Icon, Logo } from './ui.jsx';

/** Disables every control in <main> for read-only roles, except ones marked data-ro-ok. */
function useReadOnlyLock(ro, mainRef) {
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const lock = () => {
      if (!ro) return;
      main.querySelectorAll('input,select,textarea,button').forEach((el) => {
        if (el.disabled || el.hasAttribute('data-ro-ok') || el.type === 'search') return;
        el.disabled = true; el.dataset.rolock = '1';
      });
    };
    if (!ro) main.querySelectorAll('[data-rolock]').forEach((el) => { el.disabled = false; delete el.dataset.rolock; });
    lock();
    const mo = new MutationObserver(lock);
    mo.observe(main, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [ro, mainRef]);
}

export default function Layout({ page, children }) {
  const { st, up, reset, eph, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [armReset, setArmReset] = useState(false);
  const mainRef = useRef(null);
  useReadOnlyLock(isRO(st), mainRef);
  useEffect(() => { setOpen(false); }, [page]);
  useEffect(() => { const f = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  const badges = {
    wa: st.wa.chats.reduce((a, c) => a + (c.unread || 0), 0),
    cb: scopeCb(st, st.callbacks).filter((c) => c.status === 'Scheduled' && c.at < new Date().setHours(23, 59, 59, 999)).length,
    live: (eph.testCall ? 1 : 0) + (eph.liveSim.length || st.campaigns.filter((c) => c.status === 'Running').length * 2 + reps(st).filter((r) => r.status === 'Busy').length + 1),
  };
  const me = isExec(st) ? reps(st).find((x) => x.id === st.me)?.name : st.session?.name;

  const changeRole = (role) => {
    up((d) => { d.role = role; if (role === 'executive' && !['r2', 'r3', 'r4', 'r5'].includes(d.me)) d.me = 'r3'; audit(d, 'Switched view to ' + ROLES[role].n); });
    toast('Now viewing as ' + ROLES[role].n);
  };
  const onReset = () => {
    if (!armReset) { setArmReset(true); setTimeout(() => setArmReset(false), 3000); return; }
    setArmReset(false); reset(); toast('Sample data reset');
  };

  return (
    <div className="grid lg:grid-cols-[256px_minmax(0,1fr)] min-h-screen">
      <aside aria-label="Main menu"
        className={`bg-navy text-[#e8eefc] flex flex-col h-screen z-30 border-r border-navy-line
          fixed inset-y-0 w-[min(84vw,290px)] transition-[left] duration-200 shadow-2xl ${open ? 'left-0' : '-left-[min(86vw,296px)]'}
          lg:sticky lg:top-0 lg:left-0 lg:w-auto lg:shadow-none`}>
        <div className="px-[18px] pt-[18px] pb-3.5"><Logo /></div>
        <nav className="flex-1 overflow-y-auto px-2.5 pb-3.5">
          {NAV.map(([g, items]) => {
            const vis = items.filter((i) => canSee(st, i[0]));
            if (!vis.length) return null;
            return (
              <div key={g}>
                <p className="text-[11px] font-bold text-[#7f8db3] mt-3.5 mb-1 mx-2.5">{g}</p>
                {vis.map(([h, l, ic, b]) => (
                  <a key={h} href={'#' + h} aria-current={page === h ? 'page' : undefined}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[14.5px] font-semibold no-underline
                      ${page === h ? 'bg-navy-3 text-white' : 'text-[#c9d5f2] hover:bg-navy-2'}`}>
                    <Icon name={ic} />{l}
                    {b && badges[b] > 0 && <em className="ml-auto not-italic text-[11px] font-bold bg-brand text-white rounded-full px-1.5">{badges[b]}</em>}
                  </a>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="px-[18px] py-3.5 border-t border-navy-line text-[13px] text-[#9fb0d6] flex gap-2.5 items-center">
          <i className="w-[34px] h-[34px] rounded-full bg-brand text-white grid place-items-center not-italic font-bold shrink-0">{(me || '?').split(' ').map((w) => w[0]).join('').slice(0, 2)}</i>
          <div className="grow min-w-0"><b className="block text-white truncate">{me}</b>{ROLES[st.role]?.n}</div>
          <button className="btn btn-sm btn-ghost !text-[#c9d5f2] !border-[#2a3d6e] whitespace-nowrap shrink-0"
            onClick={() => { if (st.session?.live) supabase?.auth.signOut(); up((d) => { audit(d, 'Signed out'); d.session = null; }); }}>Sign out</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 bg-[rgba(5,12,30,.45)] z-[25] lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex flex-col min-w-0">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-[clamp(14px,3vw,28px)] py-3 bg-white border-b border-line sticky top-0 z-20">
          <button className="btn lg:hidden w-[42px] !px-0" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          <h1 className="text-[22px] sm:text-[clamp(22px,3vw,30px)] grow basis-[calc(100%-60px)] sm:basis-auto truncate">{TITLES[page]}</h1>
          {st.session?.live && page === 'ringg'
            ? <span className="hidden sm:inline text-xs font-bold bg-emerald-50 text-emerald-700 rounded-full px-2.5 py-1">Live data · {st.session.orgName}</span>
            : <span className="hidden sm:inline text-xs font-bold bg-amber-50 text-amber-700 rounded-full px-2.5 py-1">Sample data</span>}
          {!st.session?.live && (
          <label className="flex items-center gap-1.5 text-[13px] font-semibold text-mut grow sm:grow-0 whitespace-nowrap">View as
            <select data-ro-ok className="input !min-h-[36px] !py-1 !text-sm grow" value={st.role} onChange={(e) => changeRole(e.target.value)}>
              {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.n}</option>)}
            </select>
          </label>)}
          {page !== 'ringg' && <button data-ro-ok className="btn btn-ghost !min-h-[36px]" onClick={onReset}>{armReset ? 'Tap again to reset sample data' : 'Reset sample data'}</button>}
        </header>
        {(isRO(st) || isExec(st)) && (
          <p className="note !rounded-none text-center">
            {isRO(st) ? `You are viewing as ${ROLES[st.role].n}: you can look at everything shown, but not change it.`
              : `Viewing as ${me}, Calling Executive: only your assigned leads, follow-ups and calls are shown.`}
          </p>
        )}
        <main ref={mainRef} className="p-[clamp(14px,3vw,28px)]">{children}</main>
      </div>
    </div>
  );
}
