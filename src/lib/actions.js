/* UI actions shared by many screens (ported from the original click handlers). */
import * as C from './core.js';
const { UI } = C;
const S = () => C.S;

export function nav(v, f) {
  UI.view = v; UI.side = false; UI.profile = false; UI.umenu = false; UI.notifOpen = false;
  if (f) UI.filter = f;
  if (v === 'inbox') { const c = C.byId(UI.active); if (c) c.unread = 0; }
  C.render();
  requestAnimationFrame(() => { const el = document.getElementById('view'); if (el) el.scrollTop = 0; });
}
export function openChat(id) { UI.view = 'inbox'; UI.active = id; UI.mobileChat = true; UI.profile = false; const c = C.byId(id); if (c) c.unread = 0; C.save(); C.render(); }
export function openContact(id) { C.openContact(id); requestAnimationFrame(() => { const el = document.getElementById('view'); if (el) el.scrollTop = 0; }); }
export function toggleTheme() {
  const r = document.documentElement; const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem(C.KEY + '-theme', r.dataset.theme); } catch (e) {}
  C.render();
}
export function initTheme() {
  try { const th = localStorage.getItem(C.KEY + '-theme'); if (th) document.documentElement.dataset.theme = th; else if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark'; } catch (e) {}
}
export const isDark = () => document.documentElement.dataset.theme === 'dark';

/* ---------- inbox ---------- */
export function sendFromComposer(text) {
  const t = (text || '').trim(); if (!t) return false; const c = C.byId(UI.active); if (!c) return false;
  if (UI.noteMode && !UI.asCustomer) { c.msgs.push({ id: C.uid('m'), dir: 'note', text: t, t: Date.now(), by: C.meName() }); C.addTL(c, 'Internal note added'); C.save(); C.render(); return true; }
  if (UI.asCustomer) C.customerSays(c, t);
  else { C.pushMsg(c, 'out', t); if (c.mode === 'ai') { c.mode = 'hybrid'; C.toast('You replied — chat switched to <b>Hybrid</b> so AI won’t talk over you'); } C.save(); C.render(); }
  return true;
}
export function setReplyMode(m) { const c = C.byId(UI.active); c.mode = m; c.assigned = m === 'human' ? (C.salesMe() || C.ownerName()) : `${C.S.agent.name} (AI)`; C.addTL(c, 'Reply mode: ' + m); C.save(); C.render(); }
export function setTempMode(id, m) { const c = C.byId(id); c.tempMode = m; if (m === 'auto') { c.temp = C.computeTemp(c); C.toast(`AI now sets temperature for ${C.esc(c.name.split(' ')[0])} — <b>${C.tempName(c.temp)}</b>`); } C.addTL(c, 'Temperature: ' + (m === 'auto' ? 'AI auto' : 'manual')); C.save(); C.render(); }
export function setTemp(id, t) { const c = C.byId(id); const p = c.temp; c.temp = t; C.addTL(c, `Team: ${C.tempName(p)} → ${C.tempName(t)}`, t === 'hot'); C.save(); C.render(); }
export function setStage(id, v) { const c = C.byId(id); const prev = c.stage; c.stage = v; if (v === 'won') c.score = Math.max(c.score, 95); C.addTL(c, `Stage changed by team: ${C.stageName(prev)} → ${C.stageName(v)}`); if (v === 'interested' && prev === 'new') C.triggerSeq('lead_interested', c, {}); C.refreshTemps(); C.save(); C.render(); }
export function setFuMode(id, m) { C.setFuMode(C.byId(id), m); C.save(); C.render(); }
export function setFuSeq(id, v) { const c = C.byId(id); c.fuSeq = v; C.save(); C.render(); C.toast(`${C.esc(c.name.split(' ')[0])} → <b>${C.esc(C.seqById(v).name)}</b>`); }
export function startSeqFor(id) { const c = C.byId(id); const s = C.seqById(c.fuSeq); if (s) { C.startSeq(s, c, {}); C.save(); C.render(); C.toast(`<b>${C.esc(s.name)}</b> started for ${C.esc(c.name.split(' ')[0])}`); } }
export function assignChat(id, who) { const c = C.byId(id); c.assignee = who; C.addTL(c, who ? `Assigned to ${who}` : 'Unassigned'); C.save(); C.render(); C.toast(who ? `Assigned to <b>${C.esc(who)}</b>` : 'Conversation unassigned'); }
export function toggleResolve(id) { const c = C.byId(id); c.cstatus = c.cstatus === 'resolved' ? 'open' : 'resolved'; C.addTL(c, c.cstatus === 'resolved' ? `Conversation resolved by ${C.meName()}` : `Conversation reopened by ${C.meName()}`); C.save(); C.render(); C.toast(c.cstatus === 'resolved' ? 'Conversation resolved' : 'Conversation reopened'); }
export function sendAttachment(file) {
  const c = C.byId(UI.active); if (!c || !file) return;
  const put = (url) => { const m = C.pushMsg(c, 'out', '', {}); m.att = { name: file.name, type: file.type, size: file.size > 1e6 ? (file.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(file.size / 1e3)) + ' KB', url: url || '' }; C.save(); C.render(); C.toast('Attachment sent (simulated)'); };
  if (file.type.startsWith('image/')) C.readImg(file, put); else put('');
}

/* ---------- follow-ups ---------- */
export function fuSendNow(id) { const f = S().followups.find((x) => x.id === id); f.due = Date.now() - 1; C.processDue(); }
export function fuRetry(id) { const f = S().followups.find((x) => x.id === id); f.status = 'scheduled'; f.error = ''; f.due = Date.now() - 1; C.processDue(); }
export function fuCancel(id) { const f = S().followups.find((x) => x.id === id); f.status = 'cancelled'; C.save(); C.render(); C.toast('Follow-up cancelled'); }

/* ---------- orders ---------- */
export function setOrderStatus(id, v) {
  const o = S().orders.find((x) => x.id === id); o.status = v;
  if (v === 'delivered') { if (o.pay === 'Pending') o.pay = 'Paid'; const c = C.byId(o.cid); if (c) C.triggerSeq('order_delivered', c, {}); }
  C.save(); C.render(); C.toast(`${o.id} → <b>${v}</b>`);
  setTimeout(() => { const c = C.byId(o.cid); if (c) C.fireWF('order_status', { c, order: o, note: `${o.id} → ${o.status}` }); }, 0);
}

/* ---------- drag & drop for boards ---------- */
export const dragProps = (payload) => ({ draggable: true, onDragStart: (e) => { e.dataTransfer.setData('text/plain', payload); e.dataTransfer.effectAllowed = 'move'; } });
export function dropProps(onDrop) {
  return {
    onDragOver: (e) => { e.preventDefault(); e.currentTarget.dataset.over = '1'; },
    onDragLeave: (e) => { delete e.currentTarget.dataset.over; },
    onDrop: (e) => { e.preventDefault(); delete e.currentTarget.dataset.over; onDrop(e.dataTransfer.getData('text/plain')); },
  };
}
export function dropStage(stage, payload) { if (!payload.startsWith('c:')) return; const c = C.byId(payload.slice(2)); const prev = c.stage; c.stage = stage; C.addTL(c, `Moved to ${C.stageName(stage)}`); if (stage === 'interested' && prev === 'new') C.triggerSeq('lead_interested', c, {}); C.refreshTemps(); C.save(); C.render(); }
export function dropTemp(t, payload) { if (!payload.startsWith('c:')) return; const c = C.byId(payload.slice(2)); if (c.temp !== t) { C.addTL(c, `Team: ${C.tempName(c.temp)} → ${C.tempName(t)}`); c.temp = t; c.tempMode = 'manual'; C.toast(`${C.esc(c.name.split(' ')[0])} set to <b>${C.tempName(t)}</b> manually`); } C.save(); C.render(); }
export function dropOrder(status, payload) { if (!payload.startsWith('o:')) return; setOrderStatus(payload.slice(2), status); }

