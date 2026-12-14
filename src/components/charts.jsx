import React from 'react';

export function Bars({ series, labels, colors, h = 180 }) {
  const W = 640, pb = 24, pt = 10, n = labels.length, max = Math.max(1, ...series.flat());
  const gw = W / n, bw = Math.min(18, (gw - 6) / series.length);
  return (
    <svg className="w-full h-auto block" viewBox={`0 0 ${W} ${h}`} role="img" aria-label="Bar chart">
      {[0, 1, 2, 3].map((i) => { const y = pt + ((h - pt - pb) * i) / 3; return <line key={i} x1="0" x2={W} y1={y} y2={y} stroke="var(--line)" />; })}
      {labels.map((l, i) => (
        <g key={i}>
          {series.map((s, j) => { const v = s[i], bh = ((h - pt - pb) * v) / max, x = i * gw + (gw - bw * series.length) / 2 + j * bw;
            return <rect key={j} x={x} y={h - pb - bh} width={Math.max(1, bw - 2)} height={bh} rx="3" fill={colors[j]}><title>{`${l}: ${v}`}</title></rect>; })}
          {(n <= 16 || i % Math.ceil(n / 12) === 0) && <text x={i * gw + gw / 2} y={h - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{l}</text>}
        </g>
      ))}
    </svg>
  );
}

export function Lines({ series, labels, h = 220 }) {
  const W = 640, pb = 24, pt = 12, pl = 36, n = labels.length, max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.1;
  const x = (i) => pl + ((W - pl - 8) * i) / Math.max(1, n - 1), y = (v) => pt + (h - pt - pb) * (1 - v / max);
  return (
    <svg className="w-full h-auto block" viewBox={`0 0 ${W} ${h}`} role="img" aria-label="Line chart">
      {[0, 1, 2, 3, 4].map((i) => { const v = (max * i) / 4, yy = y(v); return (
        <g key={i}><line x1={pl} x2={W} y1={yy} y2={yy} stroke="var(--line)" /><text x={pl - 6} y={yy + 4} textAnchor="end" fontSize="10.5" fill="var(--muted)">{v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)}</text></g>); })}
      {series.map((s, j) => { const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
        return (<g key={j}>{j === 0 && <polygon points={`${x(0)},${h - pb} ${pts} ${x(n - 1)},${h - pb}`} fill={s.color} opacity=".1" />}
          <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" /></g>); })}
      {labels.map((t, i) => (i % Math.ceil(n / 8) === 0 || i === n - 1) && <text key={i} x={x(i)} y={h - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{t}</text>)}
    </svg>
  );
}

export function Donut({ parts, center, sub }) {
  const tot = parts.reduce((a, p) => a + p[1], 0) || 1; let a0 = -Math.PI / 2; const R = 60, r = 40, cx = 75, cy = 75;
  const p = (a, rr) => `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
  const paths = parts.map(([l, v, c], i) => { const a1 = a0 + (2 * Math.PI * v) / tot; let el = null;
    if (v > 0) { const lg = a1 - a0 > Math.PI ? 1 : 0; el = <path key={i} d={`M${p(a0, R)} A${R},${R} 0 ${lg} 1 ${p(a1 - 0.0001, R)} L${p(a1 - 0.0001, r)} A${r},${r} 0 ${lg} 0 ${p(a0, r)}Z`} fill={c}><title>{`${l}: ${v}`}</title></path>; }
    a0 = a1; return el; });
  return (
    <div className="flex gap-[18px] items-center flex-wrap">
      <svg viewBox="0 0 150 150" className="w-[150px] h-[150px] flex-none" role="img" aria-label="Donut chart">
        {paths}
        <text x="75" y="73" textAnchor="middle" fontFamily="Outfit,Segoe UI,system-ui,sans-serif" fontSize="24" fontWeight="600" fill="var(--ink)">{center}</text>
        <text x="75" y="91" textAnchor="middle" fontSize="11" fill="var(--muted)">{sub}</text>
      </svg>
      <div className="grid gap-2 flex-1 min-w-[140px]">
        {parts.map(([l, v, c]) => (
          <div key={l} className="flex items-center gap-2.5 text-[13px]"><i className="w-2.5 h-2.5 rounded-[3px]" style={{ background: c }} />{l}
            <b className="ml-auto pl-3.5">{v}</b><span className="text-muted text-xs w-[38px] text-right">{Math.round((v / tot) * 100)}%</span></div>
        ))}
      </div>
    </div>
  );
}

export function HBars({ items, color, fmt }) {
  const max = Math.max(1, ...items.map((i) => i[1]));
  return items.map(([l, v]) => (
    <div key={l} className="grid items-center gap-2.5 text-[13px] mb-2" style={{ gridTemplateColumns: 'minmax(90px,150px) 1fr 56px' }}>
      <span title={l} className="truncate">{l}</span>
      <div className="h-[18px] rounded-[5px]" style={{ width: `${Math.max(2, (v / max) * 100)}%`, background: color }} />
      <b className="text-right">{fmt ? fmt(v) : v}</b>
    </div>
  ));
}

export function Spark({ vals, color }) {
  const W = 120, h = 28, max = Math.max(...vals), min = Math.min(...vals), r = max - min || 1;
  const pts = vals.map((v, i) => `${(i * W) / (vals.length - 1)},${h - 3 - ((v - min) / r) * (h - 6)}`).join(' ');
  return <svg className="block w-full h-7 mt-1.5" viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

export function Legend({ items }) {
  return <div className="flex gap-3.5 text-[13px] text-muted flex-wrap ml-auto">{items.map(([l, c]) => <span key={l}><i className="inline-block w-2.5 h-2.5 rounded-[3px] mr-[5px] -mb-px" style={{ background: c }} />{l}</span>)}</div>;
}
