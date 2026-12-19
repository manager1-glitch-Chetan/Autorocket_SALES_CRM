/* Small reusable UI pieces built with Tailwind classes from index.css. */

export const Chip = ({ tone = '', children, className = '' }) => (
  <span className={`chip ${tone ? 'chip-' + tone : ''} ${className}`}>{children}</span>
);

export const Kpi = ({ label, value, primary }) => (
  <div className={`kpi ${primary ? '!bg-brand !border-brand text-white' : ''}`}>
    <span className={`block text-[13px] ${primary ? 'text-blue-100' : 'text-mut'}`}>{label}</span>
    <b className="block text-[clamp(22px,2.4vw,30px)] font-extrabold leading-tight">{value}</b>
  </div>
);

export const KpiGrid = ({ items, cols = 'lg:grid-cols-6 sm:grid-cols-3', className = '' }) => (
  <div className={`grid grid-cols-2 ${cols} gap-3 mb-4 ${className}`}>
    {items.map(([l, v], i) => <Kpi key={l} label={l} value={v} primary={i === 0} />)}
  </div>
);

export const Bar = ({ value = 0, max = 100, color, h = 'h-2' }) => (
  <div className={`bar ${h}`}><i style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%`, ...(color ? { background: color } : {}) }} /></div>
);

export const HBar = ({ label, value, max, right, color }) => (
  <div className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_auto] gap-2.5 items-center mb-2.5 text-sm">
    <span className="truncate">{label}</span><Bar value={value} max={max} color={color} /><b className="text-right min-w-[36px]">{right ?? value}</b>
  </div>
);

export const Card = ({ title, right, children, className = '' }) => (
  <div className={`card ${className}`}>
    {(title || right) && <div className="row mb-3"><h2 className="text-[19px] grow">{title}</h2>{right}</div>}
    {children}
  </div>
);

export const Empty = ({ children }) => <p className="p-6 text-center text-mut border border-dashed border-line rounded-xl">{children}</p>;

export const Tabs = ({ tabs, value, onChange, className = '' }) => (
  <div role="tablist" className={`flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none] ${className}`}>
    {tabs.map(([k, l]) => (
      <button key={k} type="button" role="tab" aria-selected={value === k} data-ro-ok
        onClick={() => onChange(k)}
        className={`shrink-0 px-3 py-2.5 min-h-[44px] font-semibold border-b-[3px] ${value === k ? 'text-brand-text border-brand' : 'text-mut border-transparent'}`}>{l}</button>
    ))}
  </div>
);

export const Seg = ({ options, value, onChange }) => (
  <div className="seg">
    {options.map((o) => <button key={o} type="button" data-ro-ok aria-pressed={value === o} onClick={() => onChange(o)}>{o}</button>)}
  </div>
);

/**
 * Responsive table: a normal table from md up, stacked label/value cards on phones.
 * cols: [{ label, render(row), className }]
 */
export function DataTable({ cols, rows, rowKey = (r) => r.id, onRow, selected, empty = 'Nothing to show.' }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <>
      <div className="hidden md:block overflow-x-auto">
        <table className="tbl">
          <thead><tr>{cols.map((c, i) => <th key={i}>{c.label}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined}
                className={`${onRow ? 'cursor-pointer hover:bg-soft' : ''} ${selected === rowKey(r) ? '!bg-brand-soft' : ''}`}>
                {cols.map((c, i) => <td key={i} className={c.className || ''}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="md:hidden divide-y divide-line">
        {rows.map((r) => (
          <div key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined}
            className={`py-3 grid gap-1 ${selected === rowKey(r) ? 'bg-brand-soft -mx-2 px-2 rounded-lg' : ''}`}>
            {cols.map((c, i) => (
              <div key={i} className="grid grid-cols-[7em_minmax(0,1fr)] gap-2 text-[13px]">
                <span className="text-mut text-xs">{c.label}</span><div>{c.render(r)}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export const Li = ({ items }) => (items && items.length
  ? <ul className="list-disc pl-5 m-0">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
  : <span className="small">None</span>);

const ICONS = {
  dash: 'M3 3h6v8H3zM11 3h6v5h-6zM11 10h6v7h-6zM3 13h6v4H3z', bot: 'M6 6h8a3 3 0 013 3v4a3 3 0 01-3 3H6a3 3 0 01-3-3V9a3 3 0 013-3zM10 3v3M7.5 11h.01M12.5 11h.01',
  out: 'M4 16 16 4M8 4h8v8', inb: 'M16 4 4 16M12 16H4V8', rec: 'M10 3v14M6 6v8M14 6v8M2 9v2M18 9v2', lead: 'M10 3l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.2l5-.7z',
  cb: 'M10 4a6 6 0 106 6M10 7v3l2 2M14 2v4h4', cal: 'M3 5h14v12H3zM3 9h14M7 3v4M13 3v4', ppl: 'M7 9a3 3 0 100-6 3 3 0 000 6zM2 17c0-3 2.2-5 5-5s5 2 5 5M14 9a2.5 2.5 0 100-5M15 12c1.8.4 3 2 3 5',
  dial: 'M5 4h2l1.5 4-2 1.5a9 9 0 004 4L12 11.5l4 1.5v2a2 2 0 01-2 2A12 12 0 013 6a2 2 0 012-2z', team: 'M4 17V9M10 17V4M16 17v-6', wa: 'M10 3a7 7 0 00-6 10.5L3 17l3.6-1A7 7 0 1010 3z',
  voice: 'M8 3h4v8H8zM5 9a5 5 0 0010 0M10 14v3', crm: 'M4 7a6 6 0 0110-3l2 2M16 13a6 6 0 01-10 3l-2-2M16 3v3h-3M4 17v-3h3', code: 'M7 6l-4 4 4 4M13 6l4 4-4 4',
  live: 'M2 10h3l2-5 4 10 2-5h5', chart: 'M3 17V3M3 17h14M7 13V9M11 13V6M15 13v-3', book: 'M4 4h9a3 3 0 013 3v10H7a3 3 0 01-3-3zM4 14a3 3 0 013-3h9', q: 'M4 5h12M4 10h12M4 15h7',
  xfer: 'M4 7h10l-3-3M16 13H6l3 3', exec: 'M10 9a3 3 0 100-6 3 3 0 000 6zM4 17c0-3.3 2.7-5 6-5s6 1.7 6 5', flow: 'M4 3h5v4H4zM11 13h5v4h-5zM6.5 7v3h7v3', key: 'M12 8a4 4 0 11-1.2-2.8L17 11v3h-3v-2h-2',
  plug: 'M7 3v4M13 3v4M5 7h10v3a5 5 0 01-10 0zM10 15v3', bill: 'M5 3h10v14l-2-1-3 1-3-1-2 1zM8 7h4M8 10h4',
  gear: 'M10 7a3 3 0 100 6 3 3 0 000-6zM10 2v2M10 16v2M2 10h2M16 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4', shield: 'M10 2l6 3v5c0 4-3 6.5-6 8-3-1.5-6-4-6-8V5z',
};
export const Icon = ({ name, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
    <path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Logo = ({ dark = true }) => (
  <a href="#dashboard" className="flex items-center gap-2.5 no-underline" aria-label="AutoRocket home">
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="20" fill="#2563eb" />
      <g transform="rotate(40 20 20)">
        <path d="M20 6.5c4.2 3 6.3 8 6.3 13.2V26h-12.6v-6.3C13.7 14.5 15.8 9.5 20 6.5z" fill="#fff" />
        <circle cx="20" cy="16.5" r="2.7" fill="#2563eb" />
        <path d="M13.7 21.5 9.8 27h3.9zM26.3 21.5l3.9 5.5h-3.9z" fill="#fff" />
        <path d="M16.8 27.2h6.4L20 34z" fill="#ffd166" />
      </g>
    </svg>
    <div>
      <b className={`block text-[22px] font-extrabold leading-none tracking-tight ${dark ? 'text-[#6d9bff]' : 'text-brand'}`}>AutoRocket<sup className={`text-[10px] font-semibold ${dark ? 'text-[#c9d5f2]' : 'text-ink'}`}>™</sup></b>
      <span className={`text-xs ${dark ? 'text-[#8ea0c9]' : 'text-mut'}`}>Growth on Autopilot</span>
    </div>
  </a>
);

export const sentTone = (s) => (s === 'Positive' ? 'ok' : s === 'Negative' ? 'bad' : '');
