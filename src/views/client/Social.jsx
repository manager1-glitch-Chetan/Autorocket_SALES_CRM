import React, { useState } from 'react';
import * as C from '../../lib/core.js';
import * as A from '../../lib/actions.js';
import { Btn, IconBtn, St, Seg, Toggle, Tabs, Empty, PlatBadge, TempPill, Timeline, cx } from '../../components/ui.jsx';

const { UI } = C;

export function Creative({ cr }) {
  const st = cr.style || 'bold'; const c = cr.color || '#2563EB';
  const bg = st === 'dark' ? 'linear-gradient(160deg,#14181F,#2B3245)' : st === 'flame' ? 'linear-gradient(160deg,#FFD166,#F59E0B)' : `linear-gradient(150deg,${c},${C.shade(c, -42)})`;
  if (cr.img && cr.plain) return <div className="aspect-square rounded-xl" style={{ background: `#111 url('${cr.img}') center/cover` }} />;
  return (
    <div className="aspect-square rounded-xl flex flex-col justify-between p-[18px] relative overflow-hidden font-display" style={{ background: cr.img ? `linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.7)),#111 url('${cr.img}') center/cover` : bg, color: !cr.img && st === 'flame' ? '#3A2600' : '#fff' }}>
      {!cr.img && <span className="text-[44px] absolute right-3.5 top-3">{cr.emoji || '🚗'}</span>}
      <div className="text-xs opacity-90 font-body">{C.S.agent.business}</div>
      <div><div className="text-[22px] font-bold leading-[1.15] max-w-[85%]">{cr.headline}</div>{cr.price && <div className="inline-block font-extrabold px-2.5 py-1 rounded-lg text-base mt-2.5" style={st === 'flame' && !cr.img ? { background: '#14181F', color: '#FFD166' } : { background: '#FFD166', color: '#4A3300' }}>{cr.price}</div>}</div>
      <div className="text-xs opacity-90 font-body">{cr.sub || ''}</div>
    </div>
  );
}

function PostCard({ p }) {
  const pg = C.S.pages.find((x) => x.id === p.pageId);
  return (
    <div className="border border-line rounded-xl2 bg-surface flex flex-col overflow-hidden shadow-card">
      <div className="px-3 pt-3"><Creative cr={p.creative} /></div>
      <div className="px-3.5 py-3">
        <div className="flex gap-2 items-center"><PlatBadge k={p.platform} /><b className="text-[13px]">{C.PLAT[p.platform][0]}</b><St s={p.status === 'published' ? 'done' : 'scheduled'} className="ml-auto">{p.status === 'published' ? 'Live' : 'Scheduled'}</St></div>
        <div className="text-xs text-muted mt-1 mb-2">{pg ? pg.name : ''} · {p.status === 'scheduled' ? 'goes out ' + C.whenLabel(p.at) : C.whenLabel(p.at)}{p.boost && p.boost.on && <> · <b className="text-hot">Boosted ₹{p.boost.budget}/day</b></>}</div>
        <div className="text-[13px] clamp-2 mb-2 whitespace-pre-wrap">{p.caption}</div>
        <div className="flex gap-3 text-[13px] text-muted flex-wrap"><span>👁 {p.stats.reach.toLocaleString('en-IN')}</span><span>❤ {p.stats.likes}</span><span>💬 {p.stats.comments}</span><span className="text-ok font-bold">🎯 {p.stats.leads} leads</span></div>
        <div className="flex gap-1.5 mt-2.5 flex-wrap">
          {p.status === 'scheduled' && <Btn sm pri onClick={() => { p.status = 'published'; p.at = Date.now(); C.save(); C.render(); C.toast(`<b>${C.PLAT[p.platform][0]}</b> post published`); }}>Publish now</Btn>}
          {['instagram', 'facebook'].includes(p.platform) && p.status === 'published' && <Btn sm onClick={() => C.openModal('boost', { id: p.id })}>{p.boost && p.boost.on ? 'Edit boost' : 'Boost'}</Btn>}
          <Btn sm onClick={() => C.openModal('lpPreview', { id: p.pageId })}>Landing page</Btn>
        </div>
      </div>
    </div>
  );
}

function EvRow({ ev }) {
  const S = C.S; const post = S.posts.find((p) => p.id === ev.postId); const pg = S.pages.find((p) => p.id === ev.pageId); const c = ev.cid && C.byId(ev.cid);
  const what = { like: `${ev.n > 1 ? `and ${ev.n - 1} other${ev.n > 2 ? 's' : ''} ` : ''}liked your post`, comment: `commented: “${ev.text}”`, dm: `sent a DM: “${ev.text}”`, form: 'filled the landing page form', wa: 'tapped WhatsApp and messaged you' }[ev.type];
  const makeLead = () => { C.captureLead({ ev, kind: 'comment', name: ev.name, handle: ev.handle, channel: ['instagram', 'facebook'].includes(ev.platform) ? ev.platform : 'whatsapp', source: C.SRCMAP[ev.platform] || 'Instagram', pageId: ev.pageId, text: `💬 Commented on your ${post ? C.PLAT[post.platform][0] : ''} post "${pg ? pg.name : ''}": ${ev.text}` }); if (post) post.stats.leads++; C.save(); C.render(); };
  return (
    <div className="flex gap-3 py-3 border-b border-line last:border-b-0 items-center flex-wrap sm:flex-nowrap">
      {ev.platform && C.PLAT[ev.platform] ? <PlatBadge k={ev.platform} /> : <span className="inline-grid place-items-center w-[22px] h-[22px] rounded-md bg-[#646B78] text-white text-[10.5px] flex-none">🌐</span>}
      <div className="flex-1 min-w-0">
        <div className="text-[13px]"><b>{ev.name}</b>{ev.handle && <span className="text-muted"> @{ev.handle}</span>} {what}</div>
        <div className="text-xs text-muted">{pg ? pg.name : ''}{post ? ' · ' + C.PLAT[post.platform][0] : ''} · {C.whenLabel(ev.t)}</div>
        {ev.reply && <div className="text-xs mt-1 text-brand-ink">↳ {S.agent.name} replied: {ev.reply}</div>}
      </div>
      <div className="flex gap-1.5 flex-none items-center">
        {ev.status === 'lead' && c ? <><TempPill c={c} /><Btn sm pri onClick={() => A.openChat(c.id)}>Open chat</Btn></> : ev.type === 'comment' && ev.status !== 'hidden' ? <Btn sm onClick={makeLead}>Make lead</Btn> : ev.type === 'like' ? <span className="text-xs text-muted">❤ {ev.n}</span> : null}
      </div>
    </div>
  );
}

function CapInput({ k, label }) {
  const [v, setV] = useState(C.S.capture[k] || '');
  return <><label className="lbl">{label}</label><input className="input" value={v} onChange={(e) => { setV(e.target.value); C.S.capture[k] = e.target.value; C.save(); }} /></>;
}
function Rules() {
  const S = C.S; const R = S.capture; const set = (k, v) => { R[k] = v; C.save(); C.render(); };
  const steps = ['Someone comments “Price?”, sends a DM or fills the page form', `${S.agent.name} replies publicly and in DM / WhatsApp with the price`, 'Contact is created with source, campaign tag and score', 'Chat appears in Inbox — AI keeps talking and scores Hot / Warm / Cold', R.followup === 'auto' ? `Auto follow-up starts: ${(C.seqById(R.seq) || {}).name || ''}` : 'Team gets a follow-up form to fill'];
  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
      <div className="card"><h3>From comment to customer</h3>
        <label className="flex items-center gap-2 text-[13px] mt-3.5 cursor-pointer"><Toggle checked={R.live} onChange={(v) => set('live', v)} label="Watch" />Watch new likes, comments, DMs and form fills</label>
        <label className="flex items-center gap-2 text-[13px] mt-2.5 cursor-pointer"><Toggle checked={R.autoDm} onChange={(v) => set('autoDm', v)} label="Auto reply" />{S.agent.name} replies to interested comments and DMs automatically</label>
        <label className="lbl">Make a lead from</label><Seg value={R.leadOn} onChange={(v) => set('leadOn', v)} options={[['intent', 'Interested comments only'], ['all', 'Every comment']]} />
        <CapInput k="keywords" label="Words that mean “interested”" /><div className="hint">Questions (ending with ?) also count.</div>
        <CapInput k="publicReply" label="Public reply on interested comments" /><CapInput k="lowReply" label="Reply on other comments" />
      </div>
      <div className="grid gap-4">
        <div className="card"><h3>Follow-up for these leads</h3>
          <div className="flex flex-wrap gap-2.5 mt-3"><Seg value={R.followup} onChange={(v) => set('followup', v)} options={[['auto', 'Auto'], ['manual', 'Manual']]} />
            {R.followup === 'auto' && <select className="input flex-1 min-w-[180px]" aria-label="Sequence" value={R.seq} onChange={(e) => set('seq', e.target.value)}>{S.sequences.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}</div></div>
        <div className="card"><h3>What happens</h3><div className="mt-3"><Timeline items={steps.map((x) => ({ x, t: '' }))} /></div></div>
      </div>
    </div>
  );
}

export default function Social() {
  const S = C.S; const t = UI.socTab || 'posts'; const posts = S.posts || []; const pub = posts.filter((p) => p.status === 'published'); const sum = (k) => pub.reduce((a, p) => a + p.stats[k], 0);
  const spend = pub.reduce((a, p) => a + (p.boost && p.boost.on ? p.boost.budget * Math.max(1, Math.min(p.boost.days, Math.ceil((Date.now() - p.at) / C.D))) : 0), 0);
  let body = null;
  if (t === 'posts') body = posts.length ? <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(270px,100%),1fr))' }}>{posts.map((p) => <PostCard key={p.id} p={p} />)}</div> : <Empty>No posts yet.</Empty>;
  if (t === 'calendar') { const wk = UI.socWk || 0; const d0 = C.sod(Date.now()) - new Date().getDay() * C.D + wk * 7 * C.D; const days = Array.from({ length: 7 }, (_, i) => d0 + i * C.D);
    body = (<>
      <div className="flex flex-wrap items-center gap-2.5 mb-3"><IconBtn sm icon="back" label="Previous week" onClick={() => C.setUI({ socWk: wk - 1 })} /><b>{C.dShort(days[0])} – {C.dShort(days[6])}</b><IconBtn sm icon="fwd" label="Next week" onClick={() => C.setUI({ socWk: wk + 1 })} /><span className="flex-1" /><span className="text-xs text-muted">Best times for your audience: 11 AM and 7–8 PM</span></div>
      <div className="grid gap-2 overflow-x-auto" style={{ gridTemplateColumns: 'repeat(7,minmax(120px,1fr))' }}>
        {days.map((d) => { const ps = posts.filter((p) => C.sod(p.at) === d); return (
          <div key={d} className={cx('bg-surface border rounded-[14px] p-2.5 min-h-[180px] flex flex-col gap-1.5', C.sod(Date.now()) === d ? 'border-brand shadow-[0_0_0_3px_var(--brand-soft)]' : 'border-line')}>
            <div className="text-xs text-muted font-bold">{C.DOW[new Date(d).getDay()]}<b className="font-display text-lg text-ink ml-1">{new Date(d).getDate()}</b></div>
            {ps.map((p) => <div key={p.id} className="flex gap-1.5 items-center text-xs bg-surface2 rounded-lg px-1.5 py-[5px]"><PlatBadge k={p.platform} /><span className="truncate">{C.hm(p.at)} · {((S.pages.find((x) => x.id === p.pageId) || {}).name || '').slice(0, 22)}</span></div>)}
            <button type="button" className="mt-auto text-xs text-brand-ink font-bold p-1 bg-transparent border-0 text-left" onClick={() => C.openModal('post', {})}>+ Post</button>
          </div>); })}
      </div></>); }
  if (t === 'activity') { const f = UI.socF || 'all'; const list = (S.engage || []).filter((e) => f === 'all' || (f === 'lead' ? e.status === 'lead' : e.type === f));
    body = (<>
      <div className="border border-line rounded-xl p-2.5 bg-surface2 mb-3"><span className="text-[13px]">❤ Likes are counted and shown here. Instagram and Facebook only let a business message people who <b>comment</b> or <b>DM</b> — so {S.agent.name} replies to those, turns them into leads in Inbox and starts the follow-up.</span></div>
      <div className="flex gap-1.5 overflow-x-auto mb-2.5 no-scrollbar">{[['all', 'All'], ['lead', 'Became leads'], ['comment', 'Comments'], ['dm', 'DMs'], ['form', 'Form fills'], ['wa', 'WhatsApp taps'], ['like', 'Likes']].map(([k, l]) => <button key={k} type="button" className={cx('chip', f === k && 'on')} onClick={() => C.setUI({ socF: k })}>{l}</button>)}</div>
      <div className="card !py-1 !px-4">{list.slice(0, 60).map((ev) => <EvRow key={ev.id} ev={ev} />)}{!list.length && <Empty>Nothing yet. Likes, comments and form fills will show here.</Empty>}</div></>); }
  if (t === 'media') { S.media = S.media || [];
    body = (<>
      <div className="flex flex-wrap items-center gap-2.5 mb-3"><span className="text-[13px] text-muted">Images you uploaded or created. Use them in landing pages and posts.</span><span className="flex-1" /><Btn pri icon="spark" onClick={() => C.openModal('studio', {})}>Add image</Btn></div>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))' }}>
        {S.media.map((m) => (
          <figure key={m.id} className="m-0 relative rounded-[14px] overflow-hidden border border-line bg-surface">
            <img src={m.url} alt={m.prompt || 'Image'} className="w-full aspect-square object-cover block" /><figcaption className="text-xs px-2.5 py-2 text-muted truncate">{m.prompt || 'Image'}</figcaption>
            <IconBtn sm icon="trash" label="Delete image" className="absolute top-2 right-2" onClick={() => { S.media = S.media.filter((x) => x.id !== m.id); C.save(); C.render(); }} />
          </figure>))}
        {!S.media.length && <Empty className="col-span-full">No images yet. Click “Add image” to upload one.</Empty>}
      </div></>); }
  if (t === 'rules') body = <Rules />;
  if (t === 'accounts') body = (
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(230px,100%),1fr))' }}>
      {Object.keys(C.PLAT).map((k) => { const a = S.accounts[k]; return (
        <div key={k} className="card !p-3.5"><div className="flex items-center gap-2"><PlatBadge k={k} /><b className="text-[13px]">{C.PLAT[k][0]}</b><St s={a[1] ? 'done' : 'draft'} className="ml-auto">{a[1] ? 'Connected' : 'Off'}</St></div>
          <p className="text-[13px] text-muted my-2">{a[0]}</p>
          <Btn sm onClick={() => { a[1] = !a[1]; if (a[1] && a[0] === 'Not connected') a[0] = k === 'linkedin' ? (S.agent.business || 'My Business') : '@' + String(S.agent.business || 'mybusiness').toLowerCase().replace(/[^a-z0-9]/g, ''); C.save(); C.render(); C.toast(`${C.PLAT[k][0]} ${a[1] ? 'connected' : 'disconnected'}`); }}>{a[1] ? 'Disconnect' : 'Connect'}</Btn></div>); })}
    </div>);
  return (<>
    <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface border border-line rounded-xl2 overflow-hidden mb-4 shadow-card">
      {[['Reach', sum('reach').toLocaleString('en-IN'), ''], ['Likes', sum('likes').toLocaleString('en-IN'), ''], ['Comments & DMs', sum('comments').toLocaleString('en-IN'), ''], ['Leads captured', sum('leads'), spend ? `₹${Math.round(spend / Math.max(1, sum('leads')))} per lead from ads` : 'organic']].map(([l, v, d]) => (
        <div key={l} className="px-[18px] py-4 border-r border-b lg:border-b-0 border-line"><div className="text-[13px] text-muted">{l}</div><div className="font-display text-[28px] font-semibold leading-tight mt-1 tracking-[-.02em]">{v}</div>{d && <div className="text-xs font-semibold text-ok">{d}</div>}</div>))}
    </div>
    <Tabs value={t} onChange={(k) => C.setUI({ socTab: k })} tabs={[['posts', 'Posts'], ['calendar', 'Calendar'], ['activity', 'Activity & leads', (S.engage || []).filter((e) => e.status === 'lead').length + ' leads'], ['media', 'Media library'], ['rules', 'Lead capture rules'], ['accounts', 'Accounts']]} />
    {body}
  </>);
}
