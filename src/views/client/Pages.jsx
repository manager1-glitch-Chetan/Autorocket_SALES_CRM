import React from 'react';
import * as Cloud from '../../lib/cloud.js';
import * as C from '../../lib/core.js';
import { Btn, IconBtn, St, PlatBadge, cx } from '../../components/ui.jsx';
import { LpBlock } from '../../components/LpBlock.jsx';
import { Lifecycle } from './Followups.jsx';

const { UI } = C;
export const editPage = (id) => { UI.editPage = id; UI.blk = null; UI.view = 'pageEditor'; C.render(); };
export function newBlankPage() {
  const S = C.S; const nid = C.uid('pg');
  S.pages.unshift({ id: nid, name: 'Untitled page', slug: 'page-' + nid.slice(-4), status: 'draft', theme: { color: '#2563EB', font: 'Outfit' }, pid: (S.products[0] || {}).id || '', created: Date.now(), stats: { views: 0, leads: 0, wa: 0 }, blocks: [] });
  S.ob = S.ob || {}; S.ob.page = true; C.save(); editPage(nid);
}
export const lpTemplate = (k) => (k === 'blank' ? newBlankPage() : C.openModal('aiPage', { template: k }));
export const copyLink = (pg) => { const url = Cloud.publicPageUrl(pg); try { navigator.clipboard.writeText(url).then(() => C.toast('Link copied'), () => C.toast(url)); } catch (e) { C.toast(url); } };

export default function Pages() {
  const S = C.S; const P = S.pages || []; const tot = (k) => P.reduce((a, p) => a + p.stats[k], 0);
  return (<>
    <Lifecycle items={[['Pages live', P.filter((p) => p.status === 'published').length], ['Visits', tot('views').toLocaleString('en-IN')], ['Leads from pages', tot('leads')], ['Conversion', ((tot('leads') / Math.max(1, tot('views'))) * 100).toFixed(1) + '%'], ['WhatsApp taps', tot('wa')]]} />
    <div className="card mb-4">
      <div className="card-head"><h3>Start a new page</h3><span className="text-muted text-[13px] ml-auto max-md:hidden">AI writes the copy from your products, prices and FAQs</span></div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
        {C.LPT.map((t) => <button key={t[0]} type="button" className={cx('text-left border rounded-xl p-3', t[0] === 'ai' ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-brand')} onClick={() => lpTemplate(t[0])}><b className="block text-sm">{t[2]} {t[1]}</b><span className="text-[13px] text-muted">{t[3]}</span></button>)}
      </div>
    </div>
    <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(300px,100%),1fr))' }}>
      {P.map((p) => { const posted = [...new Set((S.posts || []).filter((x) => x.pageId === p.id && x.status === 'published').map((x) => x.platform))]; return (
        <div key={p.id} className="border border-line rounded-xl2 bg-surface overflow-hidden flex flex-col shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
          <button type="button" className="block h-[190px] overflow-hidden relative bg-white border-0 border-b border-line p-0 text-left cursor-pointer" aria-label={`Edit ${p.name}`} onClick={() => editPage(p.id)}>
            <div className="lp w-[250%] scale-[.4] origin-top-left pointer-events-none" style={{ '--lpc': p.theme.color, '--lpf': `'${p.theme.font}'` }}>{p.blocks.slice(0, 2).map((b) => <LpBlock key={b.id} b={b} pg={p} />)}{!p.blocks.length && <div className="p-16 text-center text-[#7A8499]">Empty page</div>}</div>
          </button>
          <div className="p-3.5">
            <div className="flex gap-2 items-center"><b className="truncate">{p.name}</b><St s={p.status === 'published' ? 'done' : 'draft'} className="ml-auto">{p.status === 'published' ? 'Live' : 'Draft'}</St></div>
            <div className="text-xs text-muted truncate">{Cloud.publicPageLabel(p)}</div>
            <div className="flex gap-3.5 my-2.5 text-[13px]"><span><b>{p.stats.views.toLocaleString('en-IN')}</b> visits</span><span><b>{p.stats.leads}</b> leads</span><span><b>{((p.stats.leads / Math.max(1, p.stats.views)) * 100).toFixed(1)}%</b></span></div>
            <div className="flex gap-1 min-h-[22px]">{posted.length ? posted.map((k) => <PlatBadge key={k} k={k} />) : <span className="text-xs text-muted">Not posted yet</span>}</div>
            <div className="flex flex-wrap gap-1.5 mt-2.5 items-center">
              <Btn sm pri onClick={() => editPage(p.id)}>Edit</Btn><Btn sm onClick={() => C.openModal('lpPreview', { id: p.id })}>Preview</Btn><Btn sm icon="share" onClick={() => C.openModal('post', { page: p.id })}>Post</Btn>
              <span className="flex-1" /><IconBtn sm icon="copy" label="Copy link" onClick={() => copyLink(p)} />
              <IconBtn sm icon="trash" label="Delete page" onClick={() => C.openModal('confirm', { title: 'Delete page?', text: `“${p.name}” will go offline. Leads already captured stay in Contacts.`, ok: 'Delete page', run: () => { C.S.pages = C.S.pages.filter((x) => x.id !== p.id); C.save(); C.render(); C.toast('Page deleted'); } })} />
            </div>
          </div>
        </div>); })}
    </div>
  </>);
}
