/* =====================================================================
   AutoRocket ⇄ Supabase sync
   ---------------------------------------------------------------------
   • The app keeps working on its in-memory state S (same logic as the
     offline demo). This module loads S from the database at sign-in and
     writes every change back (debounced diff, per record).
   • Each row keeps the app's own record in extra.app, so nothing is lost;
     the real columns are filled too, so SQL reports, RLS and the public
     landing-page RPCs work on real data.
   • Rows written by something else (landing-page lead, SQL, Edge
     Functions) have no extra.app and are converted from their columns.
   • Realtime: changes from other devices / team members patch S live.
   ===================================================================== */
import { supabase } from './supabase.js';
import * as C from './core.js';

export const cloudOn = () => !!supabase;

/* ---------- small helpers ---------- */
const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
const ms = (ts) => (ts ? new Date(ts).getTime() : 0);
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : 0; };
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const isUuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const clone = (o) => JSON.parse(JSON.stringify(o));

/* deterministic uuid for an app id (uuid v5 style, SHA-1) — same input, same row */
const ID = new Map();
async function dbId(kind, appId) {
  if (!appId) return null;
  if (isUuid(appId)) return appId;
  const k = kind + ':' + appId, hit = ID.get(k); if (hit) return hit;
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(CTX.ws + ':' + k));
  const h = [...new Uint8Array(buf)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
  const u = `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
  ID.set(k, u); return u;
}
const ok = ({ data, error }) => { if (error) throw error; return data; };

/* ---------- context ---------- */
const CTX = { ws: null, me: null, role: null, members: [], snap: new Map(), timer: null, busy: false, again: false, chan: null, fails: 0, status: 'idle', listeners: new Set() };
export const syncStatus = () => CTX.status;
export const onSyncStatus = (fn) => { CTX.listeners.add(fn); return () => CTX.listeners.delete(fn); };
const setStatus = (s) => { if (CTX.status === s) return; CTX.status = s; CTX.listeners.forEach((f) => f(s)); };
const isMgr = () => ['owner', 'admin', 'manager'].includes(CTX.role);
const isAdm = () => ['owner', 'admin'].includes(CTX.role);

/* team member ↔ name */
function memberIdByName(name) {
  if (!name) return null;
  const base = String(name).split(' (')[0].trim(); if (!base) return null;
  const m = CTX.members.find((x) => x.name === base) || CTX.members.find((x) => x.name.split(' ')[0] === base);
  if (m) return m.id;
  const t = (C.S && C.S.team || []).find((u) => u.n === base || u.n.split(' ')[0] === base);
  if (t && t.r === 'Owner') { const o = CTX.members.find((x) => x.role === 'owner'); return o ? o.id : null; }
  if (t && t.email) { const e = CTX.members.find((x) => x.email && x.email.toLowerCase() === t.email.toLowerCase()); return e ? e.id : null; }
  return null;
}
const memberName = (id) => { const m = CTX.members.find((x) => x.id === id); return m ? m.name : ''; };

/* =====================================================================
   1. app record → table row
   ===================================================================== */
const STAGES = ['new', 'interested', 'qualified', 'negotiation', 'won', 'lost'];
const CHANNELS = ['whatsapp', 'instagram', 'facebook', 'sms', 'email', 'web'];
const PLATFORMS = ['instagram', 'facebook', 'whatsapp', 'linkedin', 'google', 'youtube', 'web'];
const PRIOS = ['High', 'Medium', 'Low'];
const strip = (o, keys) => { const r = { ...o }; keys.forEach((k) => delete r[k]); return r; };

const TABLES = [
  /* name in S, table, kind for ids, who may write, row(), children */
  { key: 'products', table: 'products', kind: 'p', mgr: true,
    row: async (p, i) => ({ name: p.name || 'Product', category: p.cat || 'General', price_inr: num(p.price), unit: p.unit || null, description: p.desc || null, keywords: p.kw || [], sort: i }) },
  { key: 'docs', table: 'kb_documents', kind: 'd', mgr: true,
    row: async (d) => ({ name: d.name || 'Document', file_type: d.type || 'txt', status: oneOf(d.status, ['uploading', 'processing', 'indexed', 'failed'], 'indexed'), created_at: iso(d.at) || undefined }) },
  { key: 'templates', table: 'wa_templates', kind: 't', mgr: true,
    row: async (t) => ({ name: tplName(t.name, t.id), category: oneOf(t.cat, ['Marketing', 'Utility', 'Authentication'], 'Marketing'), language: t.lang || 'Hindi',
      status: oneOf(t.status, ['draft', 'review', 'approved', 'rejected', 'paused'], 'draft'), header: t.header || { type: 'none', text: '' }, body: t.body || ' ', footer: t.footer || null,
      buttons: t.buttons || [], var_map: t.map || {}, stats: t.stats || { sent: 0, read: 0, replied: 0 }, created_at: iso(t.created) || undefined }) },
  { key: 'sequences', table: 'sequences', kind: 's', mgr: true,
    row: async (s) => ({ name: s.name || 'Sequence', trigger: s.trigger || 'manual', is_active: !!s.active, runs: s.runs || 0 }) },
  { key: 'contacts', table: 'contacts', kind: 'c', mgr: false, omit: ['msgs'],
    row: async (c) => ({ name: c.name || 'Unknown', phone: c.phone || null, email: c.email || null, company: c.company || null, city: c.city || null, lang: c.lang || 'Hinglish',
      channel: oneOf(c.channel, CHANNELS, 'whatsapp'), handle: c.handle || null, source: c.source || 'Manual', interest: c.interest || null, budget: c.budget || null,
      value_inr: num(c.value), priority: oneOf(c.priority, PRIOS, 'Medium'), tags: c.tags || [], stage: oneOf(c.stage, STAGES, 'new'), score: Math.max(0, Math.min(100, Math.round(c.score || 0))),
      temp: oneOf(c.temp, ['hot', 'warm', 'cold'], 'cold'), temp_mode: oneOf(c.tempMode, ['auto', 'manual'], 'auto'), reply_mode: oneOf(c.mode, ['ai', 'hybrid', 'human'], 'ai'),
      conv_status: oneOf(c.cstatus, ['open', 'resolved'], 'open'), unread: c.unread || 0, dnd: !!c.dnd, fu_mode: oneOf(c.fuMode, ['auto', 'manual'], 'auto'),
      fu_sequence_id: c.fuSeq && (C.S.sequences || []).some((s) => s.id === c.fuSeq) ? await dbId('s', c.fuSeq) : null,
      owner_id: memberIdByName(c.owner), assignee_id: memberIdByName(c.assignee), assigned_at: iso(c.spAt),
      summary: c.summary || '', notes: c.notes || '', pending_order: c.pendingOrder || null, last_decision: c.lastDecision || null, presales: c.ps || {},
      presales_converted_at: iso(c.psConverted), last_message_at: iso(lastT(c.msgs)), last_inbound_at: iso(lastT((c.msgs || []).filter((m) => m.dir === 'in'))),
      created_at: iso(firstT(c)) || undefined }),
    safe: (r) => ({ ...r, phone: null, email: null }) },
  { key: 'followups', table: 'followups', kind: 'f', mgr: false, need: (f) => contactKnown(f.cid),
    row: async (f) => ({ contact_id: await dbId('c', f.cid), due_at: iso(f.due) || iso(Date.now()), type: oneOf(f.type, ['whatsapp', 'call', 'visit', 'payment', 'demo', 'task', 'email'], 'task'),
      caller: oneOf(f.caller, ['ai', 'team'], null), body: f.text || '', template_name: f.tpl || null,
      status: oneOf(f.status, ['scheduled', 'todo', 'queued', 'sending', 'sent', 'delivered', 'read', 'calling', 'done', 'failed', 'cancelled'], 'scheduled'),
      mode: oneOf(f.mode, ['auto', 'manual'], 'auto'), priority: oneOf(f.priority, PRIOS, 'Medium'), assignee_id: memberIdByName(f.assignee), source: f.source || 'Manual',
      outcome: f.outcome || null, notes: f.notes || '' }) },
  { key: 'orders', table: 'orders', kind: 'o', mgr: false,
    row: async (o) => ({ number: o.id, contact_id: contactKnown(o.cid) ? await dbId('c', o.cid) : null,
      status: oneOf(o.status, ['new', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'], 'new'), source: o.source || 'Manual',
      pay_status: oneOf(o.pay, ['Pending', 'Partial', 'Paid', 'Refunded'], 'Pending'), pay_method: o.method || null, paid_inr: num(o.paid), discount: num(o.disc),
      discount_type: o.discType === '%' ? '%' : '₹', charge_inr: num(o.charge), add_gst: !!o.gst, deliver_on: /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : null,
      address: o.address || '', notes: o.notes || '', created_at: iso(o.created) || undefined }) },
  { key: 'schedules', table: 'schedules', kind: 'sc', mgr: true,
    row: async (s) => ({ name: s.name || 'Schedule', template_name: s.tpl || '-', var_map: s.map || null, audience: s.aud || { type: 'all', value: '' },
      repeat: oneOf(s.repeat, ['once', 'daily', 'weekly', 'monthly', 'event'], 'once'), days: (s.days || []).filter((d) => d >= 0 && d <= 6), at_time: /^\d{1,2}:\d{2}$/.test(s.time || '') ? s.time : '10:00',
      on_date: /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') ? s.date : null, month_day: Math.min(28, Math.max(1, s.mday || 1)), event: s.event || null, delay_days: s.delay || 0,
      is_active: !!s.active, sent_count: s.sentCount || 0, last_run_at: iso(s.lastRun) }) },
  { key: 'campaigns', table: 'campaigns', kind: 'cp', mgr: true,
    row: async (c) => ({ name: c.name || 'Campaign', template_name: c.tpl || '-', audience: c.aud || { type: 'all' },
      status: oneOf(c.status, ['draft', 'scheduled', 'running', 'completed', 'paused', 'failed'], 'scheduled'), send_at: iso(c.at),
      total: c.total || 0, sent: c.sent || 0, delivered: c.delivered || 0, read: c.read || 0, replied: c.replied || 0, orders: c.orders || 0 }) },
  { key: 'automations', table: 'automations', kind: 'w', mgr: true,
    row: async (a) => ({ name: a.name || 'Automation', description: a.desc || '', status: oneOf(a.status, ['draft', 'active', 'paused', 'error'], 'draft'), trigger: a.trigger || 'manual',
      conditions: a.conds || [], actions: a.acts || [], frequency: a.freq || 'realtime', runs: a.runs || 0, last_run_at: iso(a.lastRun), created_at: iso(a.created) || undefined }) },
  { key: 'autoRuns', table: 'automation_runs', kind: 'r', mgr: true, cap: 200,
    row: async (r) => ({ automation_id: (C.S.automations || []).some((a) => a.id === r.wid) ? await dbId('w', r.wid) : null, target: r.target || null,
      status: oneOf(r.status, ['success', 'failed', 'skipped'], 'success'), steps: (r.steps || []).map(String), error: r.error || null, is_test: !!r.test, created_at: iso(r.t) || undefined }) },
  { key: 'pages', table: 'landing_pages', kind: 'pg', mgr: true,
    row: async (p) => ({ name: p.name || 'Page', slug: pageSlug(p), status: p.status === 'published' ? 'published' : 'draft', theme: p.theme || {},
      product_id: p.pid && (C.S.products || []).some((x) => x.id === p.pid) ? await dbId('p', p.pid) : null, blocks: p.blocks || [],
      views: (p.stats || {}).views || 0, leads: (p.stats || {}).leads || 0, wa_taps: (p.stats || {}).wa || 0, created_at: iso(p.created) || undefined }) },
  { key: 'posts', table: 'social_posts', kind: 'po', mgr: true,
    row: async (p) => ({ page_id: p.pageId && (C.S.pages || []).some((x) => x.id === p.pageId) ? await dbId('pg', p.pageId) : null, platform: oneOf(p.platform, PLATFORMS, 'web'),
      caption: p.caption || '', creative: p.creative || {}, status: oneOf(p.status, ['scheduled', 'published', 'failed'], 'scheduled'), publish_at: iso(p.at) || iso(Date.now()),
      boost: p.boost || {}, stats: p.stats || {} }) },
  { key: 'engage', table: 'social_engagements', kind: 'ev', mgr: true, cap: 300,
    row: async (e) => ({ post_id: e.postId && (C.S.posts || []).some((x) => x.id === e.postId) ? await dbId('po', e.postId) : null,
      page_id: e.pageId && (C.S.pages || []).some((x) => x.id === e.pageId) ? await dbId('pg', e.pageId) : null, platform: oneOf(e.platform, PLATFORMS, 'web'),
      type: oneOf(e.type, ['like', 'comment', 'dm', 'form', 'wa'], 'comment'), name: e.name || '', handle: e.handle || null, body: e.text || null, like_count: e.n || 1,
      status: oneOf(e.status, ['new', 'lead', 'replied', 'hidden'], 'new'), reply: e.reply || null, contact_id: contactKnown(e.cid) ? await dbId('c', e.cid) : null, created_at: iso(e.t) || undefined }) },
];
const SYNCED = new Set(TABLES.map((t) => t.key));
const contactKnown = (cid) => !!cid && (C.S.contacts || []).some((c) => c.id === cid);
const lastT = (list) => (list && list.length ? Math.max(...list.map((m) => m.t || 0)) : 0);
const firstT = (c) => { const ts = [...(c.timeline || []).map((e) => e.t), ...(c.msgs || []).map((m) => m.t)].filter(Boolean); return ts.length ? Math.min(...ts) : 0; };
const tplName = (n, id) => { let s = String(n || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60); if (s.length < 3) s = ('tpl_' + String(id || 'x').replace(/[^a-z0-9]/gi, '')).toLowerCase().slice(0, 60); return s; };
const pageSlug = (p) => { const base = String(p.slug || p.name || 'page').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'page'; return base + '-' + CTX.ws.slice(0, 6); };

/* =====================================================================
   2. table row → app record (rows created outside the app)
   ===================================================================== */
function contactFromRow(r, msgs, events) {
  return { id: r.id, name: r.name, phone: r.phone || '', email: r.email || '', company: r.company || '', city: r.city || '', lang: r.lang || 'Hinglish', channel: r.channel,
    handle: r.handle || '', source: r.source || 'Manual', interest: r.interest || '', budget: r.budget || '', value: +r.value_inr || 0, priority: r.priority, tags: r.tags || [],
    stage: r.stage, score: r.score, temp: r.temp, tempMode: r.temp_mode, mode: r.reply_mode, cstatus: r.conv_status, unread: r.unread, dnd: r.dnd, fuMode: r.fu_mode,
    fuSeq: r.fu_sequence_id ? appIdOf('sequences', r.fu_sequence_id) : '', seqStarted: [], owner: memberName(r.owner_id), assignee: memberName(r.assignee_id),
    assigned: memberName(r.assignee_id) || 'Riya (AI)', spAt: ms(r.assigned_at) || undefined, summary: r.summary || '', notes: r.notes || '', pendingOrder: r.pending_order || null,
    lastDecision: r.last_decision || null, ps: r.presales || undefined, psConverted: ms(r.presales_converted_at) || undefined,
    timeline: (events || []).map((e) => ({ t: ms(e.created_at), x: e.text, ...(e.is_warning ? { w: 1 } : {}) })).sort((a, b) => b.t - a.t),
    msgs: msgs || [] };
}
const msgFromRow = (r) => (r.extra && r.extra.app ? r.extra.app : { id: r.id, dir: r.dir, text: r.body, t: ms(r.created_at), status: r.status || '', meta: r.meta || null, ...(r.attachment ? { att: r.attachment } : {}) });
const FROM_ROW = {
  products: (r) => ({ id: r.id, name: r.name, price: +r.price_inr, cat: r.category, unit: r.unit || '', kw: r.keywords || [], desc: r.description || '' }),
  followups: (r) => ({ id: r.id, cid: appIdOf('contacts', r.contact_id), due: ms(r.due_at), text: r.body, status: r.status, source: r.source, mode: r.mode, type: r.type, caller: r.caller || undefined,
    priority: r.priority, assignee: memberName(r.assignee_id), notes: r.notes || '', tpl: r.template_name || '', outcome: r.outcome || '' }),
  orders: (r) => ({ id: r.number, cid: appIdOf('contacts', r.contact_id), items: (r.order_items || []).sort((a, b) => a.position - b.position).map((i) => ({ pid: i.product_id ? appIdOf('products', i.product_id) : '', n: i.name, q: +i.qty, p: +i.price_inr })),
    status: r.status, source: r.source, created: ms(r.created_at), pay: r.pay_status, method: r.pay_method || '', paid: +r.paid_inr, disc: +r.discount, discType: r.discount_type, charge: +r.charge_inr,
    gst: r.add_gst, date: r.deliver_on || '', address: r.address || '', notes: r.notes || '' }),
  engage: (r) => ({ id: r.id, t: ms(r.created_at), postId: r.post_id ? appIdOf('posts', r.post_id) : '', pageId: r.page_id ? appIdOf('pages', r.page_id) : '', platform: r.platform, type: r.type,
    status: r.status, name: r.name, handle: r.handle || '', text: r.body || '', n: r.like_count, reply: r.reply || '', cid: r.contact_id ? appIdOf('contacts', r.contact_id) : '' }),
};
/* db uuid → app id (filled while loading) */
const REV = new Map();
const appIdOf = (key, uuid) => REV.get(key + ':' + uuid) || uuid;

/* =====================================================================
   3. load the whole workspace into S
   ===================================================================== */
async function selectAll(table, ws, cols = '*', order = 'created_at') {
  const out = []; const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase.from(table).select(cols).eq('workspace_id', ws).order(order, { ascending: true }).range(from, from + page - 1);
    if (error) throw error; out.push(...data); if (data.length < page) break;
  }
  return out;
}

export async function loadWorkspace(ws) {
  CTX.ws = ws;
  const [settings, members] = await Promise.all([
    supabase.from('workspace_settings').select('*').eq('workspace_id', ws).single().then(ok),
    supabase.from('workspace_members').select('id,name,email,role,status,phone,gets_leads,is_online,user_id,extra').eq('workspace_id', ws).then(ok),
  ]);
  CTX.members = members;
  const rows = {};
  await Promise.all(TABLES.map(async (t) => {
    const cols = t.key === 'orders' ? '*, order_items(*)' : '*';
    rows[t.key] = await selectAll(t.table, ws, cols);
  }));
  const [msgRows, evRows] = await Promise.all([selectAll('messages', ws), selectAll('contact_events', ws)]);
  if (!settings.app_state || !settings.app_state.v) return { empty: true, rows, msgRows };

  /* app ids first (references between collections) */
  for (const t of TABLES) for (const r of rows[t.key]) REV.set(t.key + ':' + r.id, (r.extra && r.extra.app && r.extra.app.id) || (t.key === 'orders' ? r.number : r.id));
  for (const t of TABLES) for (const r of rows[t.key]) { const a = REV.get(t.key + ':' + r.id); if (a !== r.id) ID.set(t.kind + ':' + a, r.id); }

  const S = clone(settings.app_state);
  const msgsBy = new Map(), evBy = new Map();
  for (const m of msgRows) { if (!msgsBy.has(m.contact_id)) msgsBy.set(m.contact_id, []); msgsBy.get(m.contact_id).push(msgFromRow(m)); }
  for (const e of evRows) { if (!evBy.has(e.contact_id)) evBy.set(e.contact_id, []); evBy.get(e.contact_id).push(e); }
  for (const t of TABLES) {
    let list = rows[t.key].map((r) => {
      if (t.key === 'contacts') {
        const msgs = (msgsBy.get(r.id) || []).sort((a, b) => a.t - b.t);
        if (r.extra && r.extra.app) {
          const c = { ...r.extra.app, msgs };
          /* a server-side change (e.g. unread from a landing-page lead) wins for these columns */
          c.unread = Math.max(c.unread || 0, r.unread || 0);
          return c;
        }
        return contactFromRow(r, msgs, evBy.get(r.id));
      }
      if (r.extra && r.extra.app && t.key === 'pages') { const a = r.extra.app, st = a.stats || {}; /* visits and leads counted by the public page */
        return { ...a, stats: { ...st, views: Math.max(st.views || 0, r.views || 0), leads: Math.max(st.leads || 0, r.leads || 0), wa: Math.max(st.wa || 0, r.wa_taps || 0) } }; }
      if (r.extra && r.extra.app) return r.extra.app;
      return FROM_ROW[t.key] ? FROM_ROW[t.key](r) : null;
    }).filter(Boolean);
    if (t.key === 'contacts' || t.key === 'orders' || t.key === 'autoRuns' || t.key === 'engage' || t.key === 'campaigns' || t.key === 'posts') {
      const k = { contacts: null, orders: 'created', autoRuns: 't', engage: 't', campaigns: 'at', posts: 'at' }[t.key];
      if (k) list.sort((a, b) => (b[k] || 0) - (a[k] || 0));
    }
    const ord = S._order && S._order[t.key];
    if (ord) { const pos = new Map(ord.map((id, i) => [id, i])); list.sort((a, b) => (pos.has(a.id) ? pos.get(a.id) : -1) - (pos.has(b.id) ? pos.get(b.id) : -1)); }
    S[t.key] = list;
  }
  /* contacts: keep the app's order (most recent chat first) */
  S.contacts.sort((a, b) => lastT(b.msgs) - lastT(a.msgs));
  delete S._order;
  /* team comes from the members table, so invites/sign-ups show up */
  S.team = teamFromMembers(S.team || []);
  return { S, settings, members };
}

function teamFromMembers(prev) {
  const out = [];
  for (const m of CTX.members) {
    if (m.status === 'disabled') continue;
    const p = prev.find((u) => (u.email && m.email && u.email.toLowerCase() === m.email.toLowerCase()) || u.n === m.name) || {};
    out.push({ ...p, n: m.name, r: m.role === 'owner' ? 'Owner' : m.role[0].toUpperCase() + m.role.slice(1), on: m.is_online || p.on || m.role === 'owner',
      phone: m.phone || p.phone || '', email: m.email || p.email || '', leads: !!m.gets_leads, _mid: m.id, _joined: !!m.user_id });
  }
  return out;
}

/* =====================================================================
   4. write changes back (debounced diff)
   ===================================================================== */
const keyOf = (coll, id) => coll + '|' + id;
const ORDERED = ['products', 'docs', 'templates', 'sequences', 'schedules', 'campaigns', 'automations', 'pages', 'posts', 'followups', 'orders'];
const appState = (S) => { const o = {}; for (const k in S) if (!SYNCED.has(k) && k !== 'team') o[k] = S[k];
  o._order = Object.fromEntries(ORDERED.map((k) => [k, (S[k] || []).map((r) => r && r.id)])); return o; };

/* remember what the database already has, so the first save sends nothing */
export function primeSnapshot(S) {
  CTX.snap = new Map();
  for (const t of TABLES) for (const r of (S[t.key] || [])) CTX.snap.set(keyOf(t.key, r.id), recJson(t, r));
  for (const c of S.contacts || []) for (const m of c.msgs || []) CTX.snap.set(keyOf('msg', c.id + '/' + m.id), JSON.stringify(m));
  CTX.snap.set('state', JSON.stringify(appState(S)));
  CTX.snap.set('team', JSON.stringify(teamJson(S.team)));
}
const recJson = (t, r) => JSON.stringify(t.omit ? strip(r, t.omit) : r);
const teamJson = (team) => (team || []).map((u) => ({ n: u.n, r: u.r, phone: u.phone || '', email: u.email || '', leads: !!u.leads }));

export function scheduleSync(delay = 900) {
  if (!CTX.ws) return;
  setStatus('pending');
  clearTimeout(CTX.timer); CTX.timer = setTimeout(runSync, delay);
}
async function runSync() {
  if (!CTX.ws || !C.S) return;
  if (CTX.busy) { CTX.again = true; return; }
  CTX.busy = true; setStatus('saving');
  let failed = 0;
  try {
    const S = C.S, ws = CTX.ws, next = new Map();
    /* -- settings / app state -- */
    const seqIds = new Map(); for (const q of S.sequences || []) seqIds.set(q.id, await dbId('s', q.id));
    const seqRef = (id) => seqIds.get(id) || null;
    const st = JSON.stringify(appState(S));
    if (st !== CTX.snap.get('state') && isMgr()) {
      const a = appState(S);
      const { error } = await supabase.from('workspace_settings').update({ app_state: a, biz: S.biz || {}, agent: S.agent || {}, scoring: S.scoring || {}, routing: strip(S.routing || {}, ['rr']),
        capture: { ...(S.capture || {}), seq: seqRef(S.capture && S.capture.seq) }, followup: { ...(S.settings || {}), defaultSeq: seqRef(S.settings && S.settings.defaultSeq) }, notif_prefs: S.notifPrefs || {}, voice: S.voice || {}, dialer: (S.dialer || {}).settings || {}, updated_at: new Date().toISOString() }).eq('workspace_id', ws);
      if (error) { failed++; console.warn('settings', error.message); } else CTX.snap.set('state', st);
      if (!error && S.biz && S.biz.name) supabase.from('workspaces').update({ business: S.biz.name, industry: S.biz.industry || null, city: S.biz.city || null }).eq('id', ws).then(() => {});
    }
    /* -- team -- */
    const tj = JSON.stringify(teamJson(S.team));
    if (tj !== CTX.snap.get('team') && isAdm()) { failed += await syncTeam(S.team); if (!failed) CTX.snap.set('team', tj); }

    /* -- collections, parents before children -- */
    const dels = [];
    for (const t of TABLES) {
      if (t.mgr && !isMgr()) { for (const r of S[t.key] || []) next.set(keyOf(t.key, r.id), CTX.snap.get(keyOf(t.key, r.id))); continue; }
      let list = S[t.key] || []; if (t.cap) list = list.slice(0, t.cap);
      const up = [], upRecs = [];
      for (let i = 0; i < list.length; i++) {
        const r = list[i]; if (!r || !r.id) continue; if (t.need && !t.need(r)) continue;
        const k = keyOf(t.key, r.id), j = recJson(t, r); next.set(k, j);
        if (CTX.snap.get(k) === j) continue;
        const row = await t.row(r, i);
        up.push({ id: await dbId(t.kind, r.id), workspace_id: ws, ...row, extra: { app: t.omit ? strip(r, t.omit) : r } }); upRecs.push([k, j, r]);
      }
      if (up.length) failed += await upsert(t, up, upRecs);
      for (const k of CTX.snap.keys()) if (k.startsWith(t.key + '|') && !next.has(k)) dels.push([t, k.slice(t.key.length + 1)]);
    }
    /* -- messages + timeline -- */
    failed += await syncMessages(S, next);
    /* -- deletions, children first -- */
    for (const [t, appId] of dels.reverse()) {
      const { error } = await supabase.from(t.table).delete().eq('id', await dbId(t.kind, appId));
      if (error) { failed++; console.warn('delete', t.table, error.message); } else CTX.snap.delete(keyOf(t.key, appId));
    }
    for (const k of [...CTX.snap.keys()]) if (k.startsWith('msg|') && !next.has(k)) CTX.snap.delete(k);
  } catch (e) { failed++; console.warn('sync', e); }
  CTX.busy = false; CTX.fails = failed ? CTX.fails + 1 : 0;
  setStatus(failed ? (navigator.onLine === false ? 'offline' : 'error') : 'saved');
  if (CTX.again) { CTX.again = false; scheduleSync(300); }
  else if (failed) scheduleSync(Math.min(60000, 4000 * CTX.fails)); /* retry with back-off */
}

async function upsert(t, rows, recs) {
  const { error } = await supabase.from(t.table).upsert(rows, { onConflict: 'id' });
  if (!error) { recs.forEach(([k, j]) => CTX.snap.set(k, j)); if (t.key === 'orders') await syncOrderItems(recs.map((x) => x[2])); return 0; }
  /* one bad row should not block the rest: retry one by one */
  let failed = 0;
  for (let i = 0; i < rows.length; i++) {
    let { error: e } = await supabase.from(t.table).upsert(rows[i], { onConflict: 'id' });
    if (e && t.safe) ({ error: e } = await supabase.from(t.table).upsert(t.safe(rows[i]), { onConflict: 'id' }));
    if (e) { /* rows this user may not write (RLS) are not retried */
      if (e.code === '42501' || /row-level security/i.test(e.message)) CTX.snap.set(recs[i][0], recs[i][1]);
      else { failed++; console.warn(t.table, e.message, rows[i]); }
    } else { CTX.snap.set(recs[i][0], recs[i][1]); if (t.key === 'orders') await syncOrderItems([recs[i][2]]); }
  }
  return failed;
}

async function syncOrderItems(orders) {
  for (const o of orders) {
    const oid = await dbId('o', o.id);
    await supabase.from('order_items').delete().eq('order_id', oid);
    const items = await Promise.all((o.items || []).map(async (it, i) => ({ order_id: oid, product_id: it.pid && (C.S.products || []).some((p) => p.id === it.pid) ? await dbId('p', it.pid) : null,
      name: it.n || 'Item', qty: Math.max(0.01, +it.q || 1), price_inr: num(it.p), position: i })));
    if (items.length) await supabase.from('order_items').insert(items);
  }
}

async function syncMessages(S, next) {
  const ws = CTX.ws, up = [], recs = [], evs = [];
  for (const c of S.contacts || []) {
    const cid = await dbId('c', c.id);
    if (!CTX.snap.has(keyOf('contacts', c.id))) continue; /* contact not stored (yet) */
    for (const m of c.msgs || []) {
      if (!m || !m.id) continue;
      const k = keyOf('msg', c.id + '/' + m.id), j = JSON.stringify(m); next.set(k, j);
      if (CTX.snap.get(k) === j) continue;
      up.push({ id: await dbId('m', c.id + '/' + m.id), workspace_id: ws, contact_id: cid, dir: oneOf(m.dir, ['in', 'out', 'ai', 'note'], 'note'), body: m.text || '',
        status: oneOf(m.status, ['queued', 'sending', 'sent', 'delivered', 'read', 'failed'], null), meta: m.meta || null, attachment: m.att ? strip(m.att, ['url', 'data']) : null,
        created_at: iso(m.t) || iso(Date.now()), extra: { app: m.att ? { ...m, att: strip(m.att, ['data']) } : m } });
      recs.push([k, j]);
    }
    /* timeline → contact_events (for SQL reports); idempotent by client_key */
    for (const e of (c.timeline || []).slice(0, 30)) {
      const ck = e.t + ':' + (e.x || '').slice(0, 40); const k = keyOf('ev', c.id + '/' + ck);
      if (CTX.snap.has(k)) continue; CTX.snap.set(k, 1);
      evs.push({ workspace_id: ws, contact_id: cid, text: e.x || '', is_warning: !!e.w, created_at: iso(e.t) || iso(Date.now()), client_key: ck });
    }
  }
  let failed = 0;
  for (let i = 0; i < up.length; i += 500) {
    const part = up.slice(i, i + 500), pr = recs.slice(i, i + 500);
    const { error } = await supabase.from('messages').upsert(part, { onConflict: 'id' });
    if (error) { failed++; console.warn('messages', error.message); } else pr.forEach(([k, j]) => CTX.snap.set(k, j));
  }
  for (let i = 0; i < evs.length; i += 500) await supabase.from('contact_events').upsert(evs.slice(i, i + 500), { onConflict: 'contact_id,client_key', ignoreDuplicates: true });
  return failed;
}

const ROLE = (r) => oneOf(String(r || 'sales').toLowerCase(), ['admin', 'manager', 'sales', 'support', 'claims'], 'sales');
async function syncTeam(team) {
  let failed = 0; const seen = new Set();
  for (const u of team || []) {
    if (u.r === 'Owner') { const o = CTX.members.find((m) => m.role === 'owner'); if (o) { seen.add(o.id); await supabase.from('workspace_members').update({ phone: u.phone || null, gets_leads: !!u.leads }).eq('id', o.id); } continue; }
    const m = CTX.members.find((x) => (u._mid && x.id === u._mid) || (u.email && x.email && x.email.toLowerCase() === u.email.toLowerCase()) || x.name === u.n);
    if (m) {
      seen.add(m.id);
      const { error } = await supabase.from('workspace_members').update({ name: u.n, role: ROLE(u.r), phone: u.phone || null, email: u.email || null, gets_leads: !!u.leads }).eq('id', m.id);
      if (error) { failed++; console.warn('member', error.message); } else Object.assign(m, { name: u.n, role: ROLE(u.r), email: u.email || null });
    } else {
      const { data, error } = await supabase.from('workspace_members').insert({ workspace_id: CTX.ws, name: u.n, role: ROLE(u.r), status: 'invited', email: u.email || null, phone: u.phone || null, gets_leads: !!u.leads }).select('id,name,email,role,status,phone,gets_leads,is_online,user_id').single();
      if (error) { failed++; console.warn('invite', error.message); } else { CTX.members.push(data); seen.add(data.id); u._mid = data.id; }
    }
  }
  for (const m of CTX.members.filter((x) => x.role !== 'owner' && !seen.has(x.id))) {
    const { error } = await supabase.from('workspace_members').delete().eq('id', m.id);
    if (!error) CTX.members = CTX.members.filter((x) => x.id !== m.id);
  }
  return failed;
}

/* =====================================================================
   5. realtime — other devices / team members
   ===================================================================== */
function startRealtime() {
  stopRealtime();
  const ws = CTX.ws;
  const patch = () => { C.save && C.render && (C.render()); };
  CTX.chan = supabase.channel('ws-' + ws)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'contacts', filter: `workspace_id=eq.${ws}` }, (p) => {
      if (!C.S) return;
      if (p.eventType === 'DELETE') { const id = appIdOf('contacts', p.old.id); const i = C.S.contacts.findIndex((c) => c.id === id); if (i >= 0) { C.S.contacts.splice(i, 1); CTX.snap.delete(keyOf('contacts', id)); patch(); } return; }
      const r = p.new, app = r.extra && r.extra.app;
      const id = app ? app.id : appIdOf('contacts', r.id); REV.set('contacts:' + r.id, id);
      const j = app ? JSON.stringify(app) : null; if (j && CTX.snap.get(keyOf('contacts', id)) === j) return; /* our own write */
      const cur = C.S.contacts.find((c) => c.id === id);
      const next = app ? { ...app, msgs: cur ? cur.msgs : [] } : contactFromRow(r, cur ? cur.msgs : [], []);
      if (!app && cur) next.timeline = cur.timeline;
      if (cur) Object.assign(cur, next); else C.S.contacts.unshift(next);
      CTX.snap.set(keyOf('contacts', id), recJson(TABLES.find((t) => t.key === 'contacts'), next)); patch();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `workspace_id=eq.${ws}` }, (p) => {
      if (!C.S) return;
      const r = p.new, cid = appIdOf('contacts', r.contact_id), c = C.S.contacts.find((x) => x.id === cid); if (!c) return;
      const m = msgFromRow(r); if (c.msgs.some((x) => x.id === m.id)) return;
      c.msgs.push(m); c.msgs.sort((a, b) => a.t - b.t); CTX.snap.set(keyOf('msg', c.id + '/' + m.id), JSON.stringify(m));
      if (m.dir === 'in' && !(C.UI && C.UI.active === c.id)) c.unread = (c.unread || 0) + 1;
      patch();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'followups', filter: `workspace_id=eq.${ws}` }, (p) => remotePatch('followups', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `workspace_id=eq.${ws}` }, (p) => remotePatch('orders', p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'workspace_members', filter: `workspace_id=eq.${ws}` }, async () => {
      CTX.members = await supabase.from('workspace_members').select('id,name,email,role,status,phone,gets_leads,is_online,user_id').eq('workspace_id', ws).then(ok).catch(() => CTX.members);
      if (C.S) { C.S.team = teamFromMembers(C.S.team || []); CTX.snap.set('team', JSON.stringify(teamJson(C.S.team))); patch(); }
    })
    .subscribe();
}
function remotePatch(key, p) {
  if (!C.S) return;
  const list = C.S[key];
  if (p.eventType === 'DELETE') { const id = appIdOf(key, p.old.id); const i = list.findIndex((x) => x.id === id); if (i >= 0) { list.splice(i, 1); CTX.snap.delete(keyOf(key, id)); C.render(); } return; }
  const r = p.new, app = r.extra && r.extra.app; if (!app && !FROM_ROW[key]) return;
  const rec = app || FROM_ROW[key]({ ...r, order_items: [] }); REV.set(key + ':' + r.id, rec.id);
  const j = JSON.stringify(rec); if (CTX.snap.get(keyOf(key, rec.id)) === j) return;
  const cur = list.find((x) => x.id === rec.id);
  if (cur) Object.assign(cur, rec); else list.unshift(rec);
  CTX.snap.set(keyOf(key, rec.id), j); C.render();
}
function stopRealtime() { if (CTX.chan) { supabase.removeChannel(CTX.chan); CTX.chan = null; } }

/* =====================================================================
   6. sign-in flow
   ===================================================================== */
export async function memberships() {
  const { data, error } = await supabase.rpc('my_memberships');
  if (error) throw error; return data || [];
}

/* open a workspace: load from DB, or (first time) build it in the app and push it */
export async function openWorkspace(m) {
  setStatus('loading');
  ID.clear(); REV.clear(); CTX.snap = new Map();
  CTX.ws = m.workspace_id; CTX.me = m.member_id; CTX.role = m.role;
  const { data: w } = await supabase.from('workspaces').select('*').eq('id', m.workspace_id).single();
  const res = await loadWorkspace(m.workspace_id);
  const base = { wsId: m.workspace_id, business: (w && w.business) || m.business, owner: w && w.owner_name, email: w && w.email, phone: w && w.phone, city: w && w.city,
    industry: w && w.industry, plan: w && w.plan_id, status: w && w.status, expires: w && w.trial_ends_at ? ms(w.trial_ends_at) : 0,
    staff: ['sales', 'support', 'claims'].includes(m.role) ? m.name : undefined };
  C.setCloudHooks({ save: () => scheduleSync(), logout: () => { stopRealtime(); CTX.ws = null; supabase.auth.signOut(); } });
  if (res.empty) {
    if (!isMgr()) throw new Error('This workspace is not set up yet. Ask the owner to sign in once first.');
    /* first sign-in: a clean workspace is built in the app, then pushed */
    C.openCloud({ ...base, owner: m.name, data: null, fresh: true, sample: false });
    CTX.snap = new Map(); /* nothing stored yet → full push */
    await runSync();
  } else {
    C.openCloud({ ...base, data: res.S });
    primeSnapshot(C.S);
    /* refresh the team list (invites, sign-ups) without re-sending it */
  }
  startRealtime();
  setStatus('saved');
}

export async function bootCloud() {
  const { data } = await supabase.auth.getSession();
  if (!data || !data.session) return false;
  const list = await memberships();
  if (!list.length) return 'no-workspace';
  await openWorkspace(pickWorkspace(list));
  return true;
}
export const pickWorkspace = (list) => { let id = null; try { id = localStorage.getItem('ar-cloud-ws'); } catch (e) {} return list.find((m) => m.workspace_id === id) || list[0]; };
export const rememberWorkspace = (id) => { try { localStorage.setItem('ar-cloud-ws', id); } catch (e) {} };

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const list = await memberships();
  if (!list.length) return 'no-workspace';
  const m = pickWorkspace(list); rememberWorkspace(m.workspace_id);
  await openWorkspace(m); return true;
}
export async function signUp(name, email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
  if (!data.session) return 'confirm'; /* email confirmation is on */
  const list = await memberships();
  if (list.length) { const m = pickWorkspace(list); await openWorkspace(m); return true; }
  return 'no-workspace';
}
export async function createWorkspace({ business, industry, city, phone }) {
  const { data: ws, error } = await supabase.rpc('create_workspace', { p_business: business, p_industry: industry || null, p_city: city || null, p_phone: phone || null });
  if (error) throw error;
  rememberWorkspace(ws);
  const list = await memberships(); const m = list.find((x) => x.workspace_id === ws);
  await openWorkspace(m); return true;
}
export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) throw error;
}
/* public link of a landing page */
export function publicPageUrl(pg) {
  if (!C.isCloud() || !CTX.ws) return 'https://autorocket.site/' + pg.slug;
  return location.origin + location.pathname.replace(/[^/]*$/, '') + '?p=' + pageSlug(pg);
}
export const publicPageLabel = (pg) => publicPageUrl(pg).replace(/^https?:\/\//, '');
export async function signOutCloud() { stopRealtime(); CTX.ws = null; await supabase.auth.signOut(); }
export const flushSync = () => { clearTimeout(CTX.timer); return runSync(); };
if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => { if (CTX.status === 'pending') runSync(); });
