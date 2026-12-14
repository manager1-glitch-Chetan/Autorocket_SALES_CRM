import React from 'react';
import * as A from '../lib/actions.js';
import { cx } from './ui.jsx';

export function Board({ children, colMin = 250 }) {
  return <div className="grid grid-flow-col gap-3 overflow-x-auto pb-2 items-start" style={{ gridAutoColumns: `minmax(${colMin}px,1fr)` }}>{children}</div>;
}
export function Col({ head, sub, onDrop, children }) {
  return (
    <div className="bg-surface2 border border-line rounded-xl2 p-2.5 min-h-[200px] data-[over]:border-brand data-[over]:bg-brand-soft" {...(onDrop ? A.dropProps(onDrop) : {})}>
      <div className="flex items-center gap-2 px-1 pt-0.5 pb-2.5 font-semibold">{head}</div>
      {sub && <div className="text-xs text-muted px-1 pb-2.5">{sub}</div>}
      {children}
    </div>
  );
}
export function KCard({ drag, children, className }) {
  return <div className={cx('bg-surface border border-line rounded-xl p-[11px] mb-[9px] hover:border-brand', drag && 'cursor-grab', className)} {...(drag ? A.dragProps(drag) : {})}>{children}</div>;
}
export const Sw = ({ c }) => <span className="w-[9px] h-[9px] rounded-[3px]" style={{ background: c }} />;
export const Cnt = ({ children }) => <span className="ml-auto text-xs text-muted font-semibold">{children}</span>;
