import React from 'react';
import * as C from '../lib/core.js';
import { cx } from './ui.jsx';

/* WhatsApp template / message bubble */
export function Bubble({ t, mode, c, text, className }) {
  let body;
  if (text !== undefined) body = text || <span className="text-muted">Message…</span>;
  else if (mode === 'sample') body = C.fillTpl(t, t.map, c || C.S.contacts[0]);
  else body = (t.body || '').split(/({{\d+}})/).map((p, i) => (/^{{\d+}}$/.test(p) ? <mark key={i} className="bg-warm-soft text-warm rounded-[3px] px-0.5">{p}</mark> : p));
  return (
    <div className={cx('bg-bin rounded-[10px] rounded-tl-[3px] max-w-[290px] shadow-[0_1px_1px_rgba(0,0,0,.08)] text-[13.5px] overflow-hidden', className)}>
      {t && t.header && t.header.type === 'text' && t.header.text && <div className="px-2.5 pt-2 font-bold">{t.header.text}</div>}
      {t && t.header && ['image', 'video', 'document'].includes(t.header.type) && <div className="h-[110px] grid place-items-center text-white text-xs font-semibold m-1 rounded-[7px]" style={{ background: 'linear-gradient(135deg,var(--brand-2),var(--brand))' }}>{t.header.type === 'image' ? '🖼 Image' : t.header.type === 'video' ? '▶ Video' : '📄 Document'}</div>}
      <div className="px-2.5 pt-1.5 pb-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{body || <span className="text-muted">Message body…</span>}</div>
      {t && t.footer && <div className="px-2.5 pb-1.5 text-xs text-muted">{t.footer}</div>}
      <div className="text-right text-[11px] text-muted px-2 pb-1">{C.hm(Date.now())}</div>
      {t && (t.buttons || []).map((b, i) => <div key={i} className="border-t border-line p-[7px] text-center text-[#1E88E5] font-semibold text-[13px]">{b.type === 'url' ? '↗ ' : b.type === 'phone' ? '📞 ' : '↩ '}{b.text || 'Button'}</div>)}
    </div>
  );
}

export function Phone({ children, minH = 420, title }) {
  return (
    <div className="bg-ink rounded-[28px] p-2.5 w-[300px] max-w-full mx-auto">
      <div className="chat-bg rounded-[20px] overflow-hidden" style={{ minHeight: minH }}>
        <div className="bg-[#075E54] text-white px-3 py-2.5 font-semibold text-sm flex gap-2 items-center"><i className="w-[26px] h-[26px] rounded-full bg-brand grid place-items-center not-italic text-[11px]">RA</i>{title || C.S.agent.business}</div>
        <div className="p-3">{children}</div>
      </div>
    </div>
  );
}

/* Template variable mapper — controlled: value = map object, onChange(newMap) */
export function MapEditor({ t, map, onChange }) {
  if (!t) return null; const vs = C.tplVars(t.body);
  if (!vs.length) return <p className="hint">This template has no variables.</p>;
  const m = map || t.map || {};
  return vs.map((n) => {
    const v = m[n] || 'name'; const isC = v.startsWith('custom:');
    return (
      <div key={n} className="flex gap-2.5 items-center mt-1.5">
        <span className="pill w-[52px] justify-center">{`{{${n}}}`}</span>
        <select className="input" value={isC ? 'custom' : v} onChange={(e) => onChange({ ...m, [n]: e.target.value === 'custom' ? 'custom:' : e.target.value })}>
          {C.FIELDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="custom">Fixed text…</option>
        </select>
        {isC && <input className="input max-w-[150px]" placeholder="Text" value={v.slice(7)} onChange={(e) => onChange({ ...m, [n]: 'custom:' + e.target.value })} />}
      </div>
    );
  });
}

export function TplOptions({ none }) {
  return (<>
    {none && <option value="">{none}</option>}
    {['Marketing', 'Utility', 'Authentication'].map((cat) => { const l = C.S.templates.filter((t) => t.cat === cat); return l.length ? (
      <optgroup key={cat} label={cat}>{l.map((t) => <option key={t.id} value={t.name}>{t.name}{t.status !== 'approved' ? ' (' + (t.status === 'review' ? 'in review' : t.status) + ')' : ''}</option>)}</optgroup>) : null; })}
  </>);
}
export const ContactOptions = () => C.S.contacts.map((c) => <option key={c.id} value={c.id}>{c.name} · {C.tempName(c.temp)}</option>);
