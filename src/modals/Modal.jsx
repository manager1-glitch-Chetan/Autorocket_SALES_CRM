import React, { useEffect, useRef } from 'react';
import * as C from '../lib/core.js';
import { Icon, cx } from '../components/ui.jsx';

/**
 * Dialog frame. Centered on desktop, bottom sheet on phones.
 * onOk returns false to keep the dialog open.
 */
export default function Modal({ title, children, ok, onOk, alt, onAlt, wide, footLeft, cancel = 'Cancel', noFoot, okDisabled, danger }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = el.querySelector('input:not([type=hidden]):not([readonly]),select,textarea'); if (f && window.innerWidth > 860) setTimeout(() => f.focus(), 30);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  const close = () => C.closeModal();
  const doOk = () => { const r = onOk ? onOk(ref.current) : undefined; if (r !== false) close(); };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center max-md:items-end p-4 max-md:p-0 bg-[rgba(10,18,40,.5)]" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        className={cx('bg-surface rounded-xl2 max-md:rounded-b-none max-md:rounded-t-[20px] w-full max-h-[90vh] max-md:max-h-[94vh] flex flex-col shadow-[0_20px_60px_rgba(0,0,0,.3)] max-md:animate-sheet safe-b', wide ? 'md:w-[min(1000px,100%)]' : 'md:w-[min(580px,100%)]')}>
        <div className="relative flex items-center gap-2.5 px-[18px] py-4 border-b border-line">
          <span className="md:hidden absolute top-1.5 left-1/2 -ml-5 w-10 h-1 rounded bg-line" />
          <h3 className="text-lg min-w-0 truncate">{title}</h3>
          <button type="button" className="icon-btn ml-auto !w-[30px] !h-[30px]" aria-label="Close" onClick={close}><Icon n="x" /></button>
        </div>
        <div className="modal-b px-[18px] pt-1 pb-[18px] overflow-y-auto">{children}</div>
        {!noFoot && (
          <div className="flex justify-end gap-2 px-[18px] py-3 border-t border-line flex-wrap">
            {footLeft && <div className="mr-auto flex gap-2">{footLeft}</div>}
            {alt && <button type="button" className="btn btn-danger" onClick={() => { const r = onAlt && onAlt(ref.current); if (r !== false) close(); }}>{alt}</button>}
            <button type="button" className="btn" onClick={close}>{ok ? cancel : 'Close'}</button>
            {ok && <button type="button" data-ok className={cx('btn btn-pri', danger && '!bg-danger !border-danger !shadow-none')} disabled={okDisabled} onClick={doOk}>{ok}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

/** Generic dialog used by core's modal(title, html, ok, cb) */
export function HtmlModal({ title, html, ok, cb, opts = {} }) {
  return (
    <Modal title={title} ok={ok} wide={opts.wide} onOk={(el) => (cb ? cb(el) : undefined)}>
      <div className="mt-3 text-sm [&_p]:my-2 [&_.chunk]:border-l-[3px] [&_.chunk]:border-brand [&_.chunk]:bg-surface2 [&_.chunk]:px-2.5 [&_.chunk]:py-2 [&_.chunk]:rounded-r-lg [&_.chunk]:text-[13px] [&_.chunk]:mb-2" dangerouslySetInnerHTML={{ __html: html }} />
    </Modal>
  );
}
