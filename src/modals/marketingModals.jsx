import React, { useState } from 'react';
import * as Cloud from '../lib/cloud.js';
import * as C from '../lib/core.js';
import Modal from './Modal.jsx';
import { Btn, Seg, Toggle, PlatBadge, Timeline, cx } from '../components/ui.jsx';
import { LpPage } from '../components/LpBlock.jsx';
import { Creative } from '../views/client/Social.jsx';

const { UI } = C;

/* ---------- create / rebuild a page with the built-in writer ---------- */
export function AiPage({ template, pageId }) {
  const S = C.S; const exist = pageId && S.pages.find((p) => p.id === pageId);
  const T = { offer: ['Diwali offer', 20], launch: ['', 0], event: ['18–19 Oct', 0], ai: ['', 0] }[template || 'ai'] || ['', 0];
  const [f, setF] = useState({ pid: exist ? exist.pid : (S.products[0] || {}).id || '', brief: template === 'event' ? 'Free check-up camp at our showroom' : '', offer: T[0], discount: T[1], goal: 'form', lang: 'Hinglish', color: exist ? exist.theme.color : C.SW[0] });
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true);
    setTimeout(() => {
      const opt = { ...f, template: template && template !== 'blank' ? template : 'ai' }; const blocks = C.aiPageBlocks(opt); const p = S.products.find((x) => x.id === f.pid);
      if (exist) { exist.blocks = blocks; exist.pid = f.pid; exist.theme.color = f.color; C.toast('<b>Page rebuilt</b>'); }
      else { const name = (f.offer ? f.offer + ' · ' : '') + p.name; const id = C.uid('pg'); S.pages.unshift({ id, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40), status: 'draft', theme: { color: f.color, font: 'Outfit' }, pid: f.pid, created: Date.now(), stats: { views: 0, leads: 0, wa: 0 }, blocks }); UI.editPage = id; S.ob = S.ob || {}; S.ob.page = true; C.toast('<b>Page ready</b> — edit anything, then publish'); }
      UI.view = 'pageEditor'; UI.blk = null; C.save(); C.closeModal(); C.render();
    }, 2200);
    return false;
  };
  return (
    <Modal title={exist ? 'Rebuild page with AI' : 'Create a page with AI'} ok={exist ? 'Rebuild page' : 'Generate page'} okDisabled={busy} onOk={go}>
      {!busy ? (<>
        <label className="lbl">What are you promoting?</label><select className="input" value={f.pid} onChange={(e) => setF({ ...f, pid: e.target.value })}>{S.products.map((p) => <option key={p.id} value={p.id}>{p.name} — {C.money(p.price)}</option>)}</select>
        <label className="lbl">Describe the campaign <span className="text-muted text-xs">optional</span></label><textarea className="input" rows={2} placeholder="e.g. Diwali sale for car owners in Raipur, free installation" value={f.brief} onChange={(e) => setF({ ...f, brief: e.target.value })} />
        <div className="grid grid-cols-2 gap-x-3"><div><label className="lbl">Offer / badge</label><input className="input" placeholder="Diwali offer" value={f.offer} onChange={(e) => setF({ ...f, offer: e.target.value })} /></div><div><label className="lbl">Discount %</label><input className="input" type="number" min="0" max="70" value={f.discount} onChange={(e) => setF({ ...f, discount: +e.target.value || 0 })} /></div></div>
        <label className="lbl">Goal</label><Seg value={f.goal} onChange={(v) => setF({ ...f, goal: v })} options={[['form', 'Collect leads (form)'], ['whatsapp', 'Start WhatsApp chats']]} />
        <label className="lbl">Language</label><Seg value={f.lang} onChange={(v) => setF({ ...f, lang: v })} options={[['Hinglish', 'Hinglish'], ['English', 'English']]} />
        <label className="lbl">Colour</label><div className="flex flex-wrap gap-1.5">{C.SW.map((c) => <button key={c} type="button" className={cx('w-7 h-7 rounded-lg border-2', f.color === c ? 'border-ink' : 'border-transparent')} style={{ background: c }} aria-label={`Colour ${c}`} onClick={() => setF({ ...f, color: c })} />)}</div>
        <p className="hint">The built-in writer uses your product, price list and FAQs.</p>
      </>) : (
        <div className="mt-3.5"><Timeline items={['Reading your product, price list and FAQs', 'Writing headline and offer in your tone', 'Choosing layout and blocks', 'Adding lead form connected to Inbox', 'Preparing captions for social posts'].map((x) => ({ x, t: '' }))} /></div>
      )}
    </Modal>
  );
}

/* ---------- live preview (form + WhatsApp work) ---------- */
export function LpPreview({ id }) {
  const S = C.S; const pg = S.pages.find((x) => x.id === id);
  const [dev, setDev] = useState('desktop'); const [done, setDone] = useState(null);
  useState(() => { if (pg) { pg.stats.views++; C.save(); } });
  if (!pg) return null;
  const submit = (b, form) => {
    const fd = new FormData(form); const name = String(fd.get('name') || '').trim() || 'Website visitor', phone = String(fd.get('phone') || '').trim();
    if (phone.replace(/\D/g, '').length < 10) { C.toast('Enter a 10-digit WhatsApp number.'); return; }
    const ev = { id: C.uid('ev'), t: Date.now(), pageId: pg.id, platform: 'web', type: 'form', name, handle: '', status: 'new' }; S.engage.unshift(ev);
    C.captureLead({ ev, kind: 'form', name, phone, city: String(fd.get('city') || ''), channel: 'whatsapp', source: 'Landing page', pageId: pg.id, text: `📝 "${pg.name}" page par form bhara — details chahiye${fd.get('car') ? ' · car: ' + fd.get('car') : ''}${fd.get('message') ? ' · ' + fd.get('message') : ''}` });
    setDone(b.thanks || 'Thank you!');
  };
  const onAction = (a) => { if (a === 'form') { const el = document.getElementById('lpf-' + pg.id); if (el) el.scrollIntoView({ behavior: 'smooth' }); } else C.openModal('waVisitor', { id: pg.id }); };
  return (
    <Modal title={'Preview · ' + pg.name} wide>
      <div className="flex items-center gap-2 py-2.5 flex-wrap"><span className="text-xs text-muted">Form and buttons work — try them</span><span className="flex-1" /><Seg value={dev} onChange={setDev} options={[['desktop', 'Desktop'], ['mobile', 'Mobile']]} /></div>
      {done && <div className="text-center p-4 bg-ok-soft rounded-xl mb-3"><div className="text-[30px]">✅</div><b>{done}</b><p className="text-[13px] text-muted mt-1.5">Demo: open Inbox — the lead and {S.agent.name}'s reply are already there.</p></div>}
      <div className="bg-[#E6EAF2] p-2 md:p-4 -mx-[18px]">
        <div className="mx-auto rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,.14)]" style={{ maxWidth: dev === 'mobile' ? 390 : 980 }}>
          <div className="bg-[#F3F4F7] px-3 py-[7px] text-xs text-[#667] flex gap-1.5 items-center"><i className="w-[9px] h-[9px] rounded-full bg-[#E5484D]" /><i className="w-[9px] h-[9px] rounded-full bg-[#F5B33D]" /><i className="w-[9px] h-[9px] rounded-full bg-[#3ECF92]" /><span className="ml-2 truncate">🔒 {Cloud.publicPageLabel(pg)}</span></div>
          <LpPage pg={pg} mobile={dev === 'mobile'} onAction={onAction} onSubmit={submit} />
        </div>
      </div>
    </Modal>
  );
}

export function WaVisitor({ id }) {
  const pg = C.S.pages.find((x) => x.id === id);
  return (
    <Modal title="Visitor taps WhatsApp" ok="Send WhatsApp" onOk={(el) => {
      const n = el.querySelector('#wv-n').value.trim(), p = el.querySelector('#wv-p').value.trim(); if (!n || p.replace(/\D/g, '').length < 10) { C.toast('Enter a name and a 10-digit number.'); return false; }
      const ev = { id: C.uid('ev'), t: Date.now(), pageId: pg.id, platform: 'web', type: 'wa', name: n, handle: '', status: 'new' }; C.S.engage.unshift(ev);
      C.captureLead({ ev, kind: 'wa', name: n, phone: p, channel: 'whatsapp', source: 'Landing page', pageId: pg.id, text: el.querySelector('#wv-m').value }); }}>
      <p className="text-[13px] text-muted mt-3">On the live page this opens WhatsApp with a ready message. Fill in a test visitor to see what happens next.</p>
      <label className="lbl" htmlFor="wv-n">Name</label><input className="input" id="wv-n" defaultValue="Test Visitor" />
      <label className="lbl" htmlFor="wv-p">WhatsApp number</label><input className="input" id="wv-p" placeholder="+91 98xxx xxxxx" />
      <label className="lbl" htmlFor="wv-m">Message</label><input className="input" id="wv-m" defaultValue={`Hi! Maine aapka "${pg.name}" offer dekha. Price batayein.`} />
    </Modal>
  );
}

export function Published({ id, was }) {
  const pg = C.S.pages.find((x) => x.id === id);
  return (
    <Modal title={was === 'published' ? 'Page updated' : 'Page is live 🎉'} ok="Create social post" onOk={() => { setTimeout(() => C.openModal('post', { page: id }), 0); }}>
      <p className="mt-3 text-sm">Your page is live at <b className="break-all">{Cloud.publicPageLabel(pg)}</b>.{C.isCloud() && pg.status === 'published' && <> <a className="text-brand-ink font-bold" href={Cloud.publicPageUrl(pg)} target="_blank" rel="noreferrer">Open ↗</a></>} Every form fill and WhatsApp tap goes straight to Inbox.</p>
      <p className="text-[13px] text-muted">Next: share it on Instagram, Facebook and WhatsApp so people start finding it.</p>
    </Modal>
  );
}

const EX = ['Headline zyada urgent banao', 'Ek Hindi FAQ add karo — EMI ke baare me', 'Page chhota karo — sirf 5 blocks', 'Reviews section add karo', 'Poore page ko Diwali theme do'];
export function EdAI() {
  const [v, setV] = useState('');
  return (
    <Modal title="Ask AI to change this page" ok="Apply" onOk={() => {
      const pg = C.curPage(); const instr = v.trim(); if (!instr) { C.toast('Write what to change.'); return false; }
      const r = C.localEdit(pg, instr); if (r) { C.save(); C.render(); C.toast('Done: ' + r); } else { C.toast('Try a simpler request: urgent, FAQ, reviews, shorter, WhatsApp, Diwali.'); return false; } }}>
      <label className="lbl">What should change?</label><textarea className="input" rows={3} placeholder="e.g. Offer ko Navratri theme do aur form me car model bhi poochho" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="flex flex-wrap gap-1.5 mt-2">{EX.map((x) => <button key={x} type="button" className="text-xs px-[9px] py-[3px] rounded-full bg-warm-soft text-warm font-semibold border-0" onClick={() => setV(x)}>{x}</button>)}</div>
      <p className="hint">The built-in editor understands simple requests: urgent, FAQ, reviews, shorter, WhatsApp, Diwali.</p>
    </Modal>
  );
}

/* ---------- social post composer ---------- */
export function PostComposer({ page }) {
  const S = C.S; const pg0 = S.pages.find((x) => x.id === page) || S.pages[0];
  const [st, setSt] = useState(() => { if (!pg0) return null; const s = { img: (pg0.blocks.find((b) => b.type === 'hero') || {}).img || '', plain: false, pageId: pg0.id, plats: { instagram: true, facebook: true, whatsapp: true }, v: 0, style: 'bold', when: 'now', at: C.toLocalInput(C.sod(Date.now()) + C.D + 11 * C.H), boost: false, budget: 500, days: 5, tab: 'instagram', caps: {} };
    Object.keys(C.PLAT).forEach((k) => (s.caps[k] = C.aiCaption(pg0, k, 0))); return s; });
  if (!st) { setTimeout(() => { C.closeModal(); C.toast('Create a landing page first.'); }, 0); return null; }
  const set = (p) => setSt((o) => ({ ...o, ...p }));
  const P = S.pages.find((x) => x.id === st.pageId);
  const regen = (pageId, v) => { const pg = S.pages.find((x) => x.id === pageId); const caps = {}; Object.keys(C.PLAT).forEach((k) => (caps[k] = C.aiCaption(pg, k, v))); return caps; };
  const h = P.blocks.find((b) => b.type === 'hero') || {}; const o = P.blocks.find((b) => b.type === 'offer');
  const cr = { headline: h.title || P.name, price: o ? o.price : '', emoji: h.emoji || '🚗', style: st.style, sub: st.v % 2 ? 'Comment “PRICE” for details' : 'Link in bio · Raipur', color: P.theme.color, img: st.img || '', plain: !!st.plain };
  const sel = Object.keys(C.PLAT).filter((x) => st.plats[x] && S.accounts[x][1]); const tab = sel.includes(st.tab) ? st.tab : sel[0];
  const publish = () => {
    if (!sel.length) { C.toast('Pick at least one platform.'); return false; }
    const at = st.when === 'now' ? Date.now() : new Date(st.at).getTime(); if (st.when === 'later' && !(at > Date.now())) { C.toast('Pick a future time.'); return false; }
    if (P.status !== 'published') P.status = 'published';
    sel.forEach((k) => S.posts.unshift({ id: C.uid('po'), pageId: P.id, platform: k, caption: st.caps[k], creative: cr, status: st.when === 'now' ? 'published' : 'scheduled', at, boost: { on: st.boost && ['instagram', 'facebook'].includes(k), budget: +st.budget || 500, days: +st.days || 5 }, stats: { reach: 0, likes: 0, comments: 0, shares: 0, clicks: 0, leads: 0 } }));
    UI.view = 'social'; UI.socTab = 'posts'; C.save(); C.render();
    C.toast(st.when === 'now' ? `<b>Posted</b> to ${sel.map((k) => C.PLAT[k][0]).join(', ')} — AI is watching for comments and DMs` : `<b>Scheduled</b> for ${C.whenLabel(at)}`);
    if (st.when === 'now') setTimeout(() => C.socialTick('like'), 2500);
  };
  return (
    <Modal title="Create social post" ok="Publish" onOk={publish} wide>
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-5">
        <div>
          <label className="lbl">Landing page</label><select className="input" value={st.pageId} onChange={(e) => set({ pageId: e.target.value, caps: regen(e.target.value, st.v) })}>{S.pages.map((p) => <option key={p.id} value={p.id}>{p.name}{p.status !== 'published' ? ' (draft — will be published)' : ''}</option>)}</select>
          <label className="lbl">Post to</label>
          <div className="grid md:grid-cols-2 gap-1.5">{Object.keys(C.PLAT).map((k) => { const on = S.accounts[k][1]; return (
            <label key={k} className={cx('flex gap-2 items-center text-sm px-[9px] py-[7px] border border-line rounded-lg cursor-pointer', !on && 'opacity-55')}><input type="checkbox" className="accent-brand" disabled={!on} checked={!!st.plats[k] && on} onChange={(e) => set({ plats: { ...st.plats, [k]: e.target.checked } })} /><PlatBadge k={k} /> {C.PLAT[k][0]}{!on && <span className="text-xs text-muted">(connect)</span>}</label>); })}</div>
          <div className="flex flex-wrap items-center gap-2.5 mt-3"><Btn sm icon="spark" onClick={() => { const v = st.v + 1; set({ v, caps: regen(st.pageId, v) }); C.toast('New captions written'); }}>New captions with AI</Btn><span className="text-xs text-muted">Each platform gets its own length and hashtags</span></div>
          <label className="lbl">Design</label><Seg value={st.style} onChange={(v) => set({ style: v })} options={[['bold', 'Brand'], ['dark', 'Dark'], ['flame', 'Festive']]} />
          <label className="lbl">Image</label>
          <div className="flex flex-wrap gap-2.5 items-center"><label className="btn btn-sm btn-soft cursor-pointer">Upload image<input type="file" hidden accept="image/*" onChange={(e) => C.readImg(e.target.files[0], (url) => { set({ img: url }); S.media = S.media || []; S.media.unshift({ id: C.uid('img'), url, prompt: 'Uploaded image', at: Date.now() }); C.save(); })} /></label>
            {(S.media || []).slice(0, 4).map((m) => <button key={m.id} type="button" className="w-9 h-9 rounded-lg overflow-hidden border-2 border-line p-0" onClick={() => set({ img: m.url })}><img src={m.url} alt="" className="w-full h-full object-cover" /></button>)}
            {st.img && <Btn sm ghost danger onClick={() => set({ img: '', plain: false })}>Remove</Btn>}</div>
          {st.img && <label className="flex items-center gap-2 text-[13px] mt-2 cursor-pointer"><input type="checkbox" className="accent-brand" checked={st.plain} onChange={(e) => set({ plain: e.target.checked })} />Image only — no text on top</label>}
          <label className="lbl">When</label>
          <div className="flex flex-wrap gap-2.5"><Seg value={st.when} onChange={(v) => set({ when: v })} options={[['now', 'Post now'], ['later', 'Schedule']]} />{st.when === 'later' && <input className="input max-w-[220px]" type="datetime-local" aria-label="Post time" value={st.at} onChange={(e) => set({ at: e.target.value })} />}</div>
          <label className="flex items-center gap-2 text-[13px] mt-3.5 cursor-pointer"><Toggle checked={st.boost} onChange={(v) => set({ boost: v })} label="Boost" />Boost on Instagram & Facebook (paid)</label>
          {st.boost && <><div className="grid grid-cols-2 gap-x-3"><div><label className="lbl">Budget per day ₹</label><input className="input" type="number" min="100" value={st.budget} onChange={(e) => set({ budget: +e.target.value })} /></div><div><label className="lbl">Days</label><input className="input" type="number" min="1" max="30" value={st.days} onChange={(e) => set({ days: +e.target.value })} /></div></div>
            <div className="hint">Raipur + 25 km · age 24–55 · car owners. Estimated reach {Math.round(st.budget * st.days * 26).toLocaleString('en-IN')} · about {Math.round((st.budget * st.days) / 45)} leads.</div></>}
        </div>
        <div>
          {!tab ? <div className="empty">Pick a platform.</div> : (<>
            <Seg className="mb-2.5 !flex-wrap" value={tab} onChange={(v) => set({ tab: v })} options={sel.map((x) => [x, C.PLAT[x][0]])} />
            <div className="border border-line rounded-xl bg-surface overflow-hidden max-w-[380px] mx-auto">
              <div className="flex gap-2 items-center px-3 py-2.5 font-bold text-[13px]"><PlatBadge k={tab} /><span>{tab === 'instagram' ? String(S.agent.business || 'mybusiness').toLowerCase().replace(/[^a-z0-9]/g, '') : S.agent.business}</span><span className="text-xs text-muted ml-auto font-normal">{st.boost && ['instagram', 'facebook'].includes(tab) ? 'Sponsored' : tab === 'whatsapp' ? 'Status' : 'Just now'}</span></div>
              <div className="px-2.5"><Creative cr={cr} /></div>
              <div className="p-2.5"><textarea className="input !text-[13px]" rows={6} aria-label={`Caption for ${C.PLAT[tab][0]}`} value={st.caps[tab] || ''} onChange={(e) => set({ caps: { ...st.caps, [tab]: e.target.value } })} /></div>
            </div>
          </>)}
        </div>
      </div>
    </Modal>
  );
}

export function Boost({ id }) {
  const p = C.S.posts.find((x) => x.id === id); const b = p.boost || { on: false, budget: 500, days: 5 };
  return (
    <Modal title="Boost post" ok={b.on ? 'Update boost' : 'Start boost'} alt={b.on ? 'Stop boost' : null} onAlt={() => { p.boost.on = false; C.save(); C.render(); C.toast('Boost stopped'); }}
      onOk={(el) => { p.boost = { on: true, budget: +el.querySelector('#bo-b').value || 500, days: +el.querySelector('#bo-d').value || 5 }; C.save(); C.render(); C.toast(`<b>Boost on</b> · ₹${p.boost.budget}/day for ${p.boost.days} days`); }}>
      <p className="text-[13px] text-muted mt-3">Shown to people in Raipur + 25 km, age 24–55, interested in cars. Comments and DMs from the ad come into Inbox like any other lead.</p>
      <div className="grid grid-cols-2 gap-x-3"><div><label className="lbl" htmlFor="bo-b">Budget per day ₹</label><input className="input" type="number" min="100" id="bo-b" defaultValue={b.budget} /></div><div><label className="lbl" htmlFor="bo-d">Days</label><input className="input" type="number" min="1" max="30" id="bo-d" defaultValue={b.days} /></div></div>
    </Modal>
  );
}

/* Image library: upload images for pages and posts */
export function Studio() {
  const S = C.S; S.media = S.media || [];
  return (
    <Modal title="Image library">
      <p className="text-[13px] text-muted mt-3">Upload product photos or banners. They appear in the Media library and in the post composer.</p>
      <input type="file" accept="image/*" multiple className="input" onChange={(e) => { [...e.target.files].forEach((f) => C.readImg(f, (url) => { S.media.unshift({ id: C.uid('img'), url, prompt: f.name, at: Date.now() }); C.save(); C.render(); C.toast('Image added'); })); e.target.value = ''; }} />
      <div className="grid grid-cols-3 gap-2 mt-3">{S.media.slice(0, 9).map((m) => <img key={m.id} src={m.url} alt={m.prompt} className="w-full aspect-square object-cover rounded-lg border border-line" />)}</div>
    </Modal>
  );
}
