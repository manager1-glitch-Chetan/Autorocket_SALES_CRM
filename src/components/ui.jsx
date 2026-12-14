import React from 'react';
import * as C from '../lib/core.js';

/* ---------- utils ---------- */
export const cx = (...a) => a.filter(Boolean).join(' ');
const go = (fn) => (e) => { e && e.stopPropagation && e.stopPropagation(); fn(e); };
export { go };

/* ---------- Icon (same path set as the original) ---------- */
export function Icon({ n, className = '', style }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" className={className} style={style} dangerouslySetInnerHTML={{ __html: C.ico[n] || '' }} />
  );
}
export function Logo({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cx('flex-none', className)}>
      <rect width="64" height="64" rx="15" fill="#2563EB" />
      <path d="M32 11 L40.5 31 H23.5 Z" fill="#fff" />
      <path d="M23.5 31 H40.5 L39 44 H25 Z" fill="#9DB9F6" />
      <path d="M23.6 34 L16 46 L25 42 Z M40.4 34 L48 46 L39 42 Z" fill="#9DB9F6" opacity=".85" />
      <ellipse cx="32" cy="49.5" rx="4.6" ry="5.6" fill="#FFD166" />
    </svg>
  );
}
export function Wordmark({ light, className = 'text-[21px]' }) {
  return (
    <div className={cx('font-display font-extrabold tracking-[-.02em] leading-none', light ? 'text-white' : 'text-ink', className)}>
      <span className={light ? 'text-[#8FB4FF]' : 'text-brand'}>Auto</span>Rocket<sup className="text-[9px] font-bold align-top ml-px relative top-px">™</sup>
    </div>
  );
}

/* ---------- Buttons ---------- */
export function Btn({ pri, soft, ghost, sm, danger, wa, icon, children, className, ...p }) {
  return (
    <button type="button" className={cx('btn', pri && 'btn-pri', soft && 'btn-soft', ghost && 'btn-ghost', sm && 'btn-sm', danger && 'btn-danger', wa && 'btn-wa', className)} {...p}>
      {icon && <Icon n={icon} />}{children}
    </button>
  );
}
export function IconBtn({ icon, label, sm, className, children, ...p }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('icon-btn', sm && '!w-[30px] !h-[30px]', className)} {...p}>
      {icon ? <Icon n={icon} /> : children}
    </button>
  );
}

/* ---------- Avatar ---------- */
export function Av({ c, sm, lg, size, className }) {
  const name = (c && c.name) || '?';
  const s = size || (lg ? 64 : sm ? 30 : 38);
  return (
    <div aria-hidden="true" className={cx('rounded-full grid place-items-center font-bold flex-none text-white', className)}
      style={{ width: s, height: s, fontSize: s * 0.36, background: C.avColor(name) }}>{C.initials(name)}</div>
  );
}

/* ---------- Pills & badges ---------- */
const STAGE_CLS = { new: 'st-blue', interested: 'bg-cold-soft text-cold', qualified: 'st-violet', negotiation: 'st-amber', won: 'st-green', lost: '' };
export function StagePill({ s }) {
  return <span className={cx('pill', STAGE_CLS[s] && '!border-transparent', STAGE_CLS[s], s === 'lost' && 'text-muted')}>{C.stageName(s)}</span>;
}
const TEMP_CLS = { hot: 'bg-hot-soft text-hot', warm: 'bg-warm-soft text-warm', cold: 'bg-cold-soft text-cold' };
export function TempPill({ c, mode }) {
  return (
    <span className={cx('inline-flex items-center gap-[5px] text-xs font-bold pl-[7px] pr-[9px] py-0.5 rounded-full whitespace-nowrap', TEMP_CLS[c.temp])}
      title={c.tempMode === 'auto' ? 'Set by AI from the chat' : 'Set manually'}>
      <i className="w-2 h-2 rounded-full bg-current" />{C.tempName(c.temp)}
      {mode && <span className="text-[10px] font-bold opacity-75 ml-0.5">{c.tempMode === 'auto' ? 'AI' : 'MANUAL'}</span>}
    </span>
  );
}
export const TDot = ({ t, className }) => <span className={cx('w-[9px] h-[9px] rounded-full flex-none', className)} style={{ background: `var(--${t})` }} title={C.tempName(t)} />;
const ST_MAP = {
  scheduled: 'st-blue', active: 'st-blue', todo: 'st-amber', queued: 'st-violet', sending: 'st-violet', running: 'st-violet', review: 'st-violet',
  sent: 'st-green', delivered: 'st-green', read: 'st-green', done: 'st-green', approved: 'st-green', completed: 'st-green', success: 'st-green', live: 'st-green', published: 'st-green',
  failed: 'st-red', rejected: 'st-red', error: 'st-red', overdue: 'st-red', cancelled: 'st-grey', paused: 'st-grey', draft: 'st-grey', skipped: 'st-grey', calling: 'st-hot',
};
export function St({ s, children, className }) { return <span className={cx('st', ST_MAP[s] || 'st-grey', className)}>{children || s}</span>; }
export function SrcBadge({ s, sm }) {
  const m = C.SRCM[s] || ['🔗', '#64748B'];
  return (
    <span title={`Lead source: ${s || 'Unknown'}`} className={cx('inline-flex items-center gap-1 font-semibold rounded-full whitespace-nowrap flex-none text-ink2', sm ? 'text-[10.5px] leading-4 px-1.5' : 'text-[11.5px] leading-[18px] px-2')}
      style={{ background: `color-mix(in srgb, ${m[1]} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${m[1]} 30%, transparent)` }}>
      {m[0]} {s || 'Unknown'}
    </span>
  );
}
export function OriginPill({ o, sm }) {
  const g = C.orderOrigin(o);
  const cls = g.ai ? 'bg-violet-soft text-violet' : 'bg-warm-soft text-warm';
  if (sm) return <span title={g.how} className={cx('inline-flex items-center gap-1 text-[11px] font-bold px-[7px] py-px rounded-full whitespace-nowrap', cls)}>{g.ai ? '🤖 AI' : '👤 ' + g.who.split(' ')[0]}</span>;
  return (<><span className={cx('inline-flex items-center gap-1 text-xs font-bold px-[9px] py-0.5 rounded-full whitespace-nowrap', cls)}>{g.ai ? '🤖 AI' : '👤 ' + g.who}</span><div className="text-xs text-muted mt-[3px]">{g.how}</div></>);
}
export function PrioPill({ p }) {
  return <span className="inline-flex items-center gap-1.5 text-[13px]"><i className="w-2 h-2 rounded-full" style={{ background: C.PRIO[p] || 'var(--muted)' }} />{p || '—'}</span>;
}
export function PlatBadge({ k, lg }) {
  const p = C.PLAT[k] || C.CHN[k] || ['', '?', '#64748B'];
  return <span className={cx('inline-grid place-items-center text-white font-extrabold flex-none', lg ? 'w-9 h-9 rounded-[10px] text-[13px]' : 'w-[22px] h-[22px] rounded-md text-[10.5px]')} style={{ background: p[2] }} title={p[0]}>{p[1]}</span>;
}

/* ---------- Score bar ---------- */
export function Score({ v, color = 'var(--brand)', className }) {
  return (
    <div className={cx('flex items-center gap-2 min-w-[110px]', className)}>
      <div className="flex-1 h-1.5 rounded-md bg-surface2 border border-line overflow-hidden"><i className="block h-full" style={{ width: `${Math.max(0, Math.min(100, v))}%`, background: color }} /></div>
      <b className="text-[13px]">{v}</b>
    </div>
  );
}

/* ---------- Form controls ---------- */
export function Toggle({ checked, onChange, label, id, flame }) {
  return (
    <label className="relative inline-block w-[38px] h-[22px] flex-none cursor-pointer" title={label}>
      <input id={id} type="checkbox" className="peer sr-only" checked={!!checked} onChange={(e) => onChange && onChange(e.target.checked)} aria-label={label} />
      <span className={'absolute inset-0 rounded-full bg-line transition ' + (flame ? 'peer-checked:bg-flame' : 'peer-checked:bg-brand') + ' peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand'} />
      <span className="absolute w-4 h-4 left-[3px] top-[3px] rounded-full bg-white transition peer-checked:translate-x-4" />
    </label>
  );
}
export function Seg({ value, options, onChange, className, label }) {
  return (
    <div className={cx('seg max-w-full overflow-x-auto no-scrollbar', className)} role="group" aria-label={label}>
      {options.map(([v, l, extra]) => (
        <button key={String(v)} type="button" className={cx(String(value) === String(v) && 'on', extra)} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}
export function Tabs({ value, tabs, onChange }) {
  return (
    <div className="tabs no-scrollbar" role="tablist">
      {tabs.map(([k, l, n]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} className={cx(value === k && 'on')} onClick={() => onChange(k)}>
          {l}{n !== undefined && n !== null && <span className="text-[11px] bg-surface2 border border-line rounded-full px-[7px] ml-[5px] text-muted">{n}</span>}
        </button>
      ))}
    </div>
  );
}
export function Field({ label, htmlFor, children, hint, className }) {
  return (
    <div className={className}>
      {label && <label className="lbl" htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}
export function Select({ value, onChange, options, className, ...p }) {
  return (
    <select className={cx('input', className)} value={value} onChange={(e) => onChange(e.target.value)} {...p}>
      {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
    </select>
  );
}
export function SearchInput({ value, onChange, placeholder, className, inputRef, ...p }) {
  return (
    <div className={cx('relative', className)}>
      <Icon n="search" className="absolute left-2.5 top-[9px] w-4 h-4 text-muted pointer-events-none" />
      <input ref={inputRef} className="input !pl-[34px]" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} {...p} />
    </div>
  );
}

/* ---------- Layout blocks ---------- */
export function Card({ title, right, children, className, bodyClass, ...p }) {
  return (
    <div className={cx('card', className)} {...p}>
      {(title || right) && <div className="card-head">{title && <h3>{title}</h3>}{right && <div className="ml-auto flex items-center gap-2 flex-wrap">{right}</div>}</div>}
      <div className={bodyClass}>{children}</div>
    </div>
  );
}
export function Empty({ children, className }) { return <div className={cx('empty', className)}>{children}</div>; }
export function Table({ head, children, className, wrapClass, foot }) {
  return (
    <div className={cx('tbl-wrap', wrapClass)}>
      <table className={cx('tbl', className)}>
        {head && <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>}
        <tbody>{children}</tbody>
        {foot}
      </table>
    </div>
  );
}
export function Kpi({ l, v, sub, ic, col, tone }) {
  return (
    <div className="bg-surface border border-line rounded-xl p-3.5 shadow-card min-w-0">
      <div className="flex gap-2 items-center">
        <span className="w-7 h-7 rounded-lg grid place-items-center text-sm font-extrabold flex-none" style={{ color: col, background: `color-mix(in srgb, ${col} 12%, transparent)` }}>{ic}</span>
        <span className="text-[12.5px] text-muted font-semibold leading-tight">{l}</span>
      </div>
      <div className="font-display text-[21px] md:text-2xl font-bold mt-2 tracking-[-.02em] whitespace-nowrap overflow-hidden text-ellipsis">{v}</div>
      <div className={cx('text-xs', tone === 'warn' ? 'text-warm font-semibold' : tone === 'bad' ? 'text-danger font-semibold' : 'text-muted')}>{sub}</div>
    </div>
  );
}
export function Stat({ l, v, sub }) {
  return (
    <div className="bg-surface border border-line rounded-xl2 p-4 shadow-card min-w-0">
      <div className="text-[13px] text-muted">{l}</div>
      <div className="font-display text-[22px] font-semibold leading-tight mt-1">{v}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </div>
  );
}
export function Who({ c, sub, sm = true, children }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <Av c={c} sm={sm} />
      <div className="min-w-0"><b className="block font-semibold text-sm truncate">{c.name}</b>{sub && <div className="text-xs text-muted truncate">{sub}</div>}{children}</div>
    </div>
  );
}
export function Html({ h, className, as: T = 'span' }) { return <T className={className} dangerouslySetInnerHTML={{ __html: h }} />; }
export function DemoNote({ children }) { return <div className="bg-warm-soft text-ink2 border border-warm/25 rounded-[10px] px-3 py-2 text-[13px] mb-3.5">{children}</div>; }
export function Spinner({ sm }) { return <span className={cx('inline-block rounded-full border-brand-soft border-t-brand animate-spin', sm ? 'w-3.5 h-3.5 border-2' : 'w-[38px] h-[38px] border-4')} />; }

/* ---------- Timeline ---------- */
export function Timeline({ items, empty = 'No events yet.' }) {
  if (!items.length) return <div className="text-muted text-[13px]">{empty}</div>;
  return (
    <div className="relative pl-[18px]">
      <span className="absolute left-[5px] top-1 bottom-1 w-0.5 bg-line" />
      {items.map((e, i) => (
        <div key={i} className="relative text-[13px] mb-2.5">
          <span className="absolute -left-[17px] top-[5px] w-2.5 h-2.5 rounded-full bg-surface border-2" style={{ borderColor: e.w ? 'var(--hot)' : 'var(--brand)' }} />
          {e.x}<small className="block text-muted text-xs">{e.t}</small>
        </div>
      ))}
    </div>
  );
}
