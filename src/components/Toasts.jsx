import React from 'react';
import * as C from '../lib/core.js';

export default function Toasts() {
  const list = C.getToasts();
  return (
    <div className="fixed z-[60] flex flex-col gap-2 right-[18px] bottom-[calc(18px+env(safe-area-inset-bottom,0px))] max-md:left-3 max-md:right-3 max-md:bottom-[calc(84px+env(safe-area-inset-bottom,0px))]" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="bg-ink text-bg px-3.5 py-2.5 rounded-[10px] text-sm shadow-card md:max-w-[340px] animate-tin [&_b]:text-flame" dangerouslySetInnerHTML={{ __html: t.h }} />
      ))}
    </div>
  );
}
