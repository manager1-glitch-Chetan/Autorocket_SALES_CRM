import React from 'react';
import * as C from '../lib/core.js';
import { cx } from './ui.jsx';

/* Renders one landing-page block (shared by editor canvas, thumbnails and preview). */
export function LpBlock({ b, pg, onAction, onSubmit }) {
  const c = pg.theme.color, dk = C.shade(c, -42);
  const act = (a) => (e) => { e.preventDefault(); onAction && onAction(a); };
  switch (b.type) {
    case 'hero': { const lt = b.bg === 'light'; return (
      <section className="lp-hero" style={{ background: lt ? '#F5F8FF' : `linear-gradient(135deg,${c},${dk})`, color: lt ? '#14181F' : '#fff' }}>
        {b.img ? <img className="max-w-full max-h-[260px] rounded-2xl mb-3.5 object-cover mx-auto" src={b.img} alt="" /> : b.emoji ? <div className="text-[52px] leading-none">{b.emoji}</div> : null}
        {b.badge && <div className="lp-badge">{b.badge}</div>}
        <h1>{b.title}</h1><p>{b.sub}</p>
        <div className="lp-btns"><a href="#" className={cx('lp-btn', lt && 'solid')} onClick={act(b.action || 'form')}>{b.btn}</a>{b.btn2 && <a href="#" className="lp-btn wa" onClick={act('whatsapp')}>💬 {b.btn2}</a>}</div>
      </section>); }
    case 'features': return (<section><h2>{b.title}</h2><div className="lp-feat">{(b.items || []).map((x, i) => <div key={i}><span className="text-[26px]">{x.icon}</span><b className="block mt-1.5 mb-1">{x.title}</b><span className="text-sm text-[#556]">{x.text}</span></div>)}</div></section>);
    case 'offer': return (
      <section className="lp-offer"><h2>{b.title}</h2><div><span className="text-[42px] font-extrabold" style={{ color: 'var(--lpc)' }}>{b.price}</span>{b.old && <span className="line-through text-[#888] ml-2.5 text-xl">{b.old}</span>}</div>
        {b.note && <p className="mt-1.5 text-[#8A5A00] font-bold">{b.note}</p>}<ul className="lp-pts">{(b.points || []).map((x, i) => <li key={i} className="py-[3px]">{x}</li>)}</ul><a href="#" className="lp-btn solid" onClick={act('form')}>{b.btn}</a></section>);
    case 'form': { const f = b.fields || {}; return (
      <section className="lp-form" id={'lpf-' + pg.id}><h2>{b.title}</h2>{b.sub && <p className="text-center -mt-2 mb-4 text-[#556]">{b.sub}</p>}
        <form noValidate onSubmit={(e) => { e.preventDefault(); onSubmit && onSubmit(b, e.currentTarget); }}>
          {f.name !== false && <input name="name" placeholder="Your name" aria-label="Name" />}<input name="phone" placeholder="WhatsApp number" inputMode="tel" aria-label="WhatsApp number" />
          {f.city && <input name="city" placeholder="City" aria-label="City" />}{f.car && <input name="car" placeholder="Car model" aria-label="Car model" />}{f.message && <textarea name="message" placeholder="Message" rows={3} aria-label="Message" />}
          <button type="submit" className="lp-btn solid font-bold">{b.btn}</button><p className="text-xs text-[#7A8499] m-0 text-center">We reply on WhatsApp within minutes.</p>
        </form></section>); }
    case 'countdown': { const left = Math.max(0, (pg.created || Date.now()) + (+b.days || 7) * C.D - Date.now()); return (
      <section className="text-center"><h2>{b.title}</h2><div className="lp-cd"><div><b>{Math.floor(left / C.D)}</b>days</div><div><b>{Math.floor((left % C.D) / C.H)}</b>hours</div><div><b>{Math.floor((left % C.H) / C.M)}</b>mins</div></div></section>); }
    case 'testimonial': return (<section><h2>{b.title}</h2><div className="lp-tst">{(b.items || []).map((x, i) => <blockquote key={i}>“{x.quote}”<footer className="mt-2.5 font-bold text-sm">{x.name} <span className="font-normal text-[#7A8499]">{x.meta}</span></footer></blockquote>)}</div></section>);
    case 'faq': return (<section className="lp-faq"><h2>{b.title}</h2>{(b.items || []).map((x, i) => <details key={i}><summary>{x.q}</summary><p className="mt-2 text-[#556]">{x.a}</p></details>)}</section>);
    case 'cta': return (<section className="lp-cta"><h2 className="!text-white">{b.title}</h2><p className="opacity-80 -mt-1.5 mb-[18px]">{b.sub}</p><a href="#" className="lp-btn wa" onClick={act('whatsapp')}>💬 {b.btn}</a></section>);
    case 'image': return (<section className="text-center">{b.img ? <img src={b.img} alt={b.caption || ''} className="max-w-full rounded-[14px] mx-auto" /> : <div className="lp-ph">Upload an image in the right panel</div>}{b.caption && <p className="text-[#556] text-sm">{b.caption}</p>}</section>);
    case 'text': return (<section className="max-w-[680px] mx-auto"><h2 className="!text-left">{b.title}</h2><p className="whitespace-pre-wrap text-[#334]">{b.body}</p></section>);
    default: return null;
  }
}

export function LpPage({ pg, mobile, onAction, onSubmit, children }) {
  return (
    <div className={cx('lp', mobile && 'mobile')} style={{ '--lpc': pg.theme.color, '--lpf': `'${pg.theme.font}'` }}>
      {children || pg.blocks.map((b) => <LpBlock key={b.id} b={b} pg={pg} onAction={onAction} onSubmit={onSubmit} />)}
      <div className="text-center text-xs text-[#7A8499] p-[18px]">© {pg.business || (C.S && C.S.agent.business) || ''}{pg.city !== '' ? ' · ' + (pg.city || 'Raipur') : ''}</div>
    </div>
  );
}
