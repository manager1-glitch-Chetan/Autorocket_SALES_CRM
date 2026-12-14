import React from 'react';
import * as C from '../lib/core.js';
import { cx } from './ui.jsx';

const t2 = (t) => (t ? `${C.dShort(t)}, ${C.hm(t)}` : '');

export function Journey({ c }) {
  const { st, cur, stopped } = C.journey(c);
  return (
    <ol className="list-none m-0 p-0">
      {st.map((s, i) => {
        const cls = s.ok ? 'done' : stopped && i >= 3 ? (i === 3 ? 'stop' : 'skip') : i === cur ? 'now' : '';
        const last = i === st.length - 1;
        return (
          <li key={i} className="relative grid gap-2.5 pb-3.5" style={{ gridTemplateColumns: '26px 1fr auto' }}>
            {!last && <span className={cx('absolute left-3 top-6 bottom-0.5 w-0.5', s.ok ? 'bg-ok' : 'bg-line')} />}
            <span className={cx('w-[26px] h-[26px] rounded-full grid place-items-center text-xs font-bold border-2 z-[1]',
              cls === 'done' ? 'bg-ok border-ok text-white' : cls === 'now' ? 'border-brand text-brand bg-surface animate-pulse' : cls === 'stop' ? 'bg-surface2 border-muted text-muted' : 'border-line bg-surface text-muted',
              cls === 'skip' && 'border-dashed')}>{s.ok ? '✓' : i + 1}</span>
            <div><b className="text-[13.5px] block">{s.l}</b><div className="text-xs text-muted mt-0.5">{s.d}</div></div>
            <span className="text-[11.5px] text-muted whitespace-nowrap pt-1">{s.ok && s.t ? t2(s.t) : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function JourneyMini({ c }) {
  const { st, cur, stopped } = C.journey(c);
  return (
    <span className="flex gap-1 items-center" title={`${st.filter((s) => s.ok).length} of ${st.length} steps`}>
      {st.map((s, i) => <i key={i} className={cx('w-[18px] h-1.5 rounded-[3px]', s.ok ? 'bg-ok' : !stopped && i === cur ? 'bg-brand' : 'bg-line')} />)}
    </span>
  );
}
