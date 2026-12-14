import React, { useEffect, useState } from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, IconBtn, Seg, St, cx } from '../../components/ui.jsx';
import { LpBlock } from '../../components/LpBlock.jsx';

const { UI } = C;
const FIELD_OPTS = [['name', 'Name'], ['phone', 'WhatsApp number'], ['city', 'City'], ['car', 'Car model'], ['message', 'Message']];

function tool(t) { C.lpTool(t); C.render(); }
function addBlock(type, at) {
  const pg = C.curPage(); if (!pg) return; const b = C.newBlock(type, pg);
  const i = at !== undefined ? at : (() => { const j = pg.blocks.findIndex((x) => x.id === UI.blk); return j >= 0 ? j + 1 : pg.blocks.length; })();
  pg.blocks.splice(i, 0, b); UI.blk = b.id; C.save(); C.render();
  setTimeout(() => { const el = document.querySelector(`[data-bid="${b.id}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
}
function rewrite(pg, b) {
  const fresh = C.aiPageBlocks({ pid: pg.pid, lang: (b._v || 0) % 2 ? 'English' : 'Hinglish', discount: 10 + ((b._v || 0) % 3) * 5, offer: '', goal: 'form', template: 'ai' }).find((x) => x.type === b.type);
  if (!fresh) { C.toast('Nothing to rewrite for this block'); return; }
  const keep = { id: b.id, img: b.img, _v: (b._v || 0) + 1 }; Object.keys(b).forEach((k) => delete b[k]); Object.assign(b, fresh, keep); C.save(); C.render(); C.toast('Block rewritten');
}

/* one inspector field (local state so typing stays smooth) */
function Field({ b, f }) {
  const [k, l, kind, opts] = f; const ks = C.LISTKEYS[b.type];
  const toStr = () => (kind === 'lines' ? (b[k] || []).join('\n') : kind === 'list' ? (b[k] || []).map((x) => ks.map((kk) => x[kk]).join(' | ')).join('\n') : b[k] || '');
  const [v, setV] = useState(toStr);
  useEffect(() => setV(toStr()), [b.id, b._v]);
  const commit = (val) => {
    setV(val);
    if (kind === 'lines') b[k] = val.split('\n').map((x) => x.trim()).filter(Boolean);
    else if (kind === 'list') b[k] = val.split('\n').filter((x) => x.trim()).map((line) => { const p = line.split('|').map((x) => x.trim()); const o = {}; ks.forEach((kk, i) => (o[kk] = p[i] || '')); return o; });
    else b[k] = val;
    C.save(); C.render();
  };
  const id = 'bf-' + k;
  if (kind === 'fields') { const fl = b.fields || {}; return (<>
    <label className="lbl">{l}</label>
    <div className="grid grid-cols-2 gap-1.5">{FIELD_OPTS.map(([kk, t]) => <label key={kk} className="flex gap-2 items-center text-[13px] px-[9px] py-[7px] border border-line rounded-lg cursor-pointer"><input type="checkbox" className="accent-brand" disabled={kk === 'phone'} checked={kk === 'phone' || (fl[kk] !== false && (fl[kk] || kk === 'name'))} onChange={(e) => { b.fields = { ...fl, [kk]: e.target.checked }; C.save(); C.render(); }} />{t}</label>)}</div>
    <div className="hint">WhatsApp number is always asked — AI follows up there.</div></>); }
  if (kind === 'img') return (<>
    <label className="lbl">{l}</label>
    {b[k] && <><img src={b[k]} alt="" className="max-w-full rounded-lg mb-1.5" /><Btn sm onClick={() => { b[k] = ''; C.save(); C.render(); }}>Remove image</Btn></>}
    <input type="file" accept="image/*" className="input mt-1.5" aria-label="Upload image" onChange={(e) => C.readImg(e.target.files[0], (url) => { b[k] = url; C.save(); C.render(); })} />
  </>);
  return (<>
    <label className="lbl" htmlFor={id}>{l}</label>
    {kind === 'sel' ? <select className="input" id={id} value={b[k] || ''} onChange={(e) => commit(e.target.value)}>{opts.map(([ov, t]) => <option key={ov} value={ov}>{t}</option>)}</select>
      : kind === 'text' || kind === 'num' ? <input className="input" id={id} type={kind === 'num' ? 'number' : 'text'} min={kind === 'num' ? 1 : undefined} value={v} onChange={(e) => commit(e.target.value)} />
      : <textarea className={cx('input', kind === 'list' && '!text-[13px]')} id={id} rows={kind === 'area' ? 3 : kind === 'lines' ? 4 : 5} value={v} onChange={(e) => commit(e.target.value)} />}
  </>);
}

function PageSettings({ pg }) {
  const R = C.S.capture || {};
  const [name, setName] = useState(pg.slug);
  return (<>
    <h3 className="text-base">Page settings</h3><p className="text-xs text-muted mt-1">Click any block on the page to edit it.</p>
    <label className="lbl">Page link</label><div className="flex gap-1 items-center"><span className="text-xs text-muted">autorocket.site/</span><input className="input" value={name} onChange={(e) => { const s = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'); setName(s); pg.slug = s; C.save(); }} /></div>
    <label className="lbl">Brand colour</label>
    <div className="flex flex-wrap gap-1.5 items-center">{C.SW.map((c) => <button key={c} type="button" className={cx('w-7 h-7 rounded-lg border-2 shadow-[inset_0_0_0_1px_rgba(0,0,0,.1)]', pg.theme.color === c ? 'border-ink' : 'border-transparent')} style={{ background: c }} aria-label={`Colour ${c}`} onClick={() => { pg.theme.color = c; C.save(); C.render(); }} />)}
      <input type="color" value={pg.theme.color} aria-label="Custom colour" className="w-[34px] h-[30px] border-0 bg-transparent p-0" onChange={(e) => { pg.theme.color = e.target.value; C.save(); C.render(); }} /></div>
    <label className="lbl">Font</label><select className="input" value={pg.theme.font} onChange={(e) => { pg.theme.font = e.target.value; C.save(); C.render(); }}>{[['Outfit', 'Outfit — modern'], ['Hanken Grotesk', 'Hanken — clean'], ['Georgia', 'Georgia — classic']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    <label className="lbl">Product this page sells</label><select className="input" value={pg.pid} onChange={(e) => { pg.pid = e.target.value; C.save(); C.render(); }}>{C.S.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><div className="hint">AI uses this to answer leads from the page.</div>
    <div className="border border-line rounded-xl p-2.5 bg-surface2 mt-4"><b className="text-[13px]">When someone fills the form</b>
      <ul className="text-[13px] mt-1.5 pl-[18px] list-disc"><li>Lead lands in Inbox and Contacts</li><li>{C.S.agent.name} replies on WhatsApp right away</li><li>{R.followup === 'auto' ? 'Auto follow-up: ' + ((C.seqById(R.seq) || {}).name || '') : 'Manual follow-up form for your team'}</li></ul>
      <Btn sm className="mt-2" onClick={() => { UI.view = 'social'; UI.socTab = 'rules'; C.render(); }}>Change rules</Btn></div>
    <h4 className="text-sm mt-4 mb-1">Blocks on this page</h4>
    {pg.blocks.map((x, i) => <button key={x.id} type="button" className="flex w-full py-[7px] text-sm border-0 border-b border-line bg-transparent text-left hover:text-brand-ink" onClick={() => C.setUI({ blk: x.id })}>{i + 1}. {C.BLOCKNAME[x.type]}</button>)}
    {!pg.blocks.length && <p className="text-[13px] text-muted">None yet.</p>}
  </>);
}

function PageName({ pg }) {
  const [v, setV] = useState(pg.name);
  return <input className="input !max-w-[240px] font-semibold" aria-label="Page name" value={v} onChange={(e) => { setV(e.target.value); pg.name = e.target.value; C.save(); }} onBlur={() => C.render()} />;
}

export default function PageEditor() {
  const pg = C.curPage(); if (!pg) { UI.view = 'pages'; setTimeout(C.render, 0); return null; }
  const dev = UI.device || 'desktop'; const b = pg.blocks.find((x) => x.id === UI.blk);
  return (
    <div className="flex flex-col h-full min-h-0 max-lg:h-auto">
      <div className="flex gap-2 items-center px-3.5 py-2.5 bg-surface border-b border-line flex-wrap">
        <IconBtn sm icon="back" label="Back to pages" onClick={() => A.nav('pages')} />
        <PageName key={pg.id} pg={pg} />
        <St s={pg.status === 'published' ? 'done' : 'draft'}>{pg.status === 'published' ? 'Live' : 'Draft'}</St><span className="text-xs text-muted max-md:hidden">Saved automatically</span>
        <span className="flex-1" />
        <Seg value={dev} onChange={(v) => C.setUI({ device: v })} options={[['desktop', 'Desktop'], ['mobile', 'Mobile']]} />
        <Btn soft icon="spark" onClick={() => C.openModal('edAI')}>Ask AI</Btn>
        <Btn icon="spark" className="max-md:!hidden" onClick={() => C.openModal('aiPage', { pageId: pg.id })}>AI rebuild</Btn>
        <Btn icon="play" onClick={() => C.openModal('lpPreview', { id: pg.id })}>Preview</Btn>
        <Btn pri onClick={() => { const was = pg.status; pg.status = 'published'; C.save(); C.render(); C.openModal('published', { id: pg.id, was }); }}>{pg.status === 'published' ? 'Update' : 'Publish'}</Btn>
        <Btn icon="share" onClick={() => C.openModal('post', { page: pg.id })}><span className="max-md:hidden">Post to social</span></Btn>
      </div>
      <div className="grid flex-1 min-h-0 lg:grid-cols-[200px_1fr_320px]">
        <aside className="bg-surface overflow-y-auto p-3 lg:border-r border-line max-lg:flex max-lg:gap-2 max-lg:overflow-x-auto max-lg:border-b max-lg:p-2" aria-label="Blocks">
          <h4 className="text-xs text-muted mb-2 max-lg:hidden">Drag onto the page, or click to add</h4>
          {C.BLOCKS.map(([t, l, ic]) => (
            <button key={t} type="button" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', 'pal:' + t)} onClick={() => addBlock(t)}
              className="flex gap-2.5 items-center px-2.5 py-[9px] border border-line rounded-[10px] lg:mb-2 cursor-grab bg-surface text-[13.5px] font-semibold lg:w-full text-left text-ink2 hover:border-brand hover:bg-brand-soft max-lg:whitespace-nowrap max-lg:flex-none">
              <span aria-hidden="true">{ic}</span>{l}</button>
          ))}
        </aside>
        <div className="overflow-auto p-3 lg:p-[22px] min-h-[60vh] lg:min-h-0" style={{ background: 'var(--bg)', backgroundImage: 'radial-gradient(circle at 1px 1px, var(--line) 1px, transparent 0)', backgroundSize: '18px 18px' }}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const v = e.dataTransfer.getData('text/plain'); if (v.startsWith('pal:')) { e.preventDefault(); addBlock(v.slice(4), pg.blocks.length); } }}>
          <div className="mx-auto bg-white rounded-[14px] shadow-card overflow-hidden transition-[max-width] duration-300" style={{ maxWidth: dev === 'mobile' ? 390 : 940 }}>
            <div className={cx('lp', dev === 'mobile' && 'mobile')} style={{ '--lpc': pg.theme.color, '--lpf': `'${pg.theme.font}'` }}>
              {pg.blocks.map((x, i) => (
                <div key={x.id} data-bid={x.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', 'blk:' + i)}
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.dataset.over = '1'; }} onDragLeave={(e) => delete e.currentTarget.dataset.over}
                  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); delete e.currentTarget.dataset.over; const v = e.dataTransfer.getData('text/plain');
                    if (v.startsWith('pal:')) addBlock(v.slice(4), i); else if (v.startsWith('blk:')) { const from = +v.slice(4); const [m] = pg.blocks.splice(from, 1); pg.blocks.splice(from < i ? i - 1 : i, 0, m); C.save(); C.render(); } }}
                  onClick={(e) => { e.preventDefault(); C.setUI({ blk: x.id }); }}
                  className={cx('group relative cursor-pointer outline outline-2 -outline-offset-2 data-[over]:before:content-[""] data-[over]:before:absolute data-[over]:before:inset-x-0 data-[over]:before:-top-[3px] data-[over]:before:h-1.5 data-[over]:before:bg-flame data-[over]:before:rounded data-[over]:before:z-[3]', UI.blk === x.id ? 'outline-brand' : 'outline-transparent hover:outline-brand/45')}>
                  <span className={cx('absolute top-2 left-2 bg-brand text-white text-[11px] font-bold px-2 py-0.5 rounded-md z-[2] font-body', UI.blk === x.id ? 'block' : 'hidden group-hover:block')}>{C.BLOCKNAME[x.type]}</span>
                  <div className={cx('absolute top-2 right-2 gap-1 z-[2]', UI.blk === x.id ? 'flex' : 'hidden group-hover:flex')}>
                    {[['up', '↑', 'Move up'], ['down', '↓', 'Move down'], ['dup', '⧉', 'Duplicate'], ['del', '✕', 'Delete']].map(([t, s, l]) => <button key={t} type="button" title={l} aria-label={l} className="w-7 h-7 rounded-[7px] border-0 bg-[#14181F] text-white grid place-items-center text-[13px]" onClick={(e) => { e.stopPropagation(); UI.blk = x.id; tool(t); }}>{s}</button>)}
                  </div>
                  <LpBlock b={x} pg={pg} />
                </div>
              ))}
              {!pg.blocks.length && <div className="py-[60px] px-5 text-center text-[#7A8499] border-2 border-dashed border-[#D5DCEA] m-5 rounded-[14px] font-body">Drag a block here, click one on the left, or let AI build the whole page.</div>}
              <div className="text-center text-xs text-[#7A8499] p-[18px]">© {C.S.agent.business} · Raipur</div>
            </div>
          </div>
        </div>
        <aside className="bg-surface overflow-y-auto p-3.5 lg:border-l max-lg:border-t border-line">
          {b ? (<>
            <div className="flex items-center"><h3 className="text-base">{C.BLOCKNAME[b.type]}</h3><span className="flex-1" /><Btn sm ghost onClick={() => C.setUI({ blk: null })}>Done</Btn></div>
            {['hero', 'cta', 'offer', 'text', 'features'].includes(b.type) && <Btn sm icon="spark" className="mt-2" onClick={() => rewrite(pg, b)}>Rewrite with AI</Btn>}
            {C.SCHEMA[b.type].map((f) => <Field key={b.id + f[0]} b={b} f={f} />)}
            <div className="flex flex-wrap gap-1.5 mt-4"><Btn sm onClick={() => tool('up')}>↑ Up</Btn><Btn sm onClick={() => tool('down')}>↓ Down</Btn><Btn sm onClick={() => tool('dup')}>Duplicate</Btn><Btn sm danger onClick={() => tool('del')}>Delete</Btn></div>
          </>) : <PageSettings key={pg.id} pg={pg} />}
        </aside>
      </div>
    </div>
  );
}
