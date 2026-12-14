/* Supabase client + typed helpers for the AutoRocket schema.
   Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in a .env file (see .env.example).
   When the two env vars are set, the app runs on Supabase (see cloud.js);
   both must be set for the app to start. */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true }, global: { headers: { 'x-autorocket-client': 'web' } } }) : null;
export const hasSupabase = () => !!supabase;

const ok = ({ data, error }) => { if (error) throw error; return data; };

/* ---------- auth & workspace ---------- */
export const signUp = (email, password, fullName) => supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } }).then(ok);
export const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password }).then(ok);
export const signOut = () => supabase.auth.signOut();
export const createWorkspace = (business, industry, city, phone) => supabase.rpc('create_workspace', { p_business: business, p_industry: industry, p_city: city, p_phone: phone }).then(ok);
export const myWorkspaces = () => supabase.from('workspace_members').select('id, role, name, workspace:workspaces(*)').eq('status', 'active').then(ok);
export const getSettings = (ws) => supabase.from('workspace_settings').select('*').eq('workspace_id', ws).single().then(ok);
export const saveSettings = (ws, patch) => supabase.from('workspace_settings').update(patch).eq('workspace_id', ws).then(ok);
export const inviteMember = (ws, name, email, role = 'sales', phone = null) => supabase.rpc('invite_member', { p_ws: ws, p_name: name, p_email: email, p_role: role, p_phone: phone }).then(ok);

/* ---------- contacts & inbox ---------- */
export const inbox = (ws) => supabase.from('v_inbox').select('*').eq('workspace_id', ws).order('last_message_at', { ascending: false, nullsFirst: false }).then(ok);
export const contactById = (id) => supabase.from('contacts').select('*, assignee:workspace_members!contacts_assignee_id_fkey(name, phone, email)').eq('id', id).single().then(ok);
export const addContact = (ws, c) => supabase.from('contacts').insert({ workspace_id: ws, ...c }).select().single().then(ok);
export const updateContact = (id, patch) => supabase.from('contacts').update(patch).eq('id', id).select().single().then(ok);
export const deleteContact = (id) => supabase.from('contacts').delete().eq('id', id).then(ok);
export const messages = (contactId) => supabase.from('messages').select('*').eq('contact_id', contactId).order('created_at').then(ok);
export const sendMessage = (ws, contactId, dir, body, meta = null) => supabase.from('messages').insert({ workspace_id: ws, contact_id: contactId, dir, body, meta }).select().single().then(ok);
export const timeline = (contactId) => supabase.from('contact_events').select('*').eq('contact_id', contactId).order('created_at', { ascending: false }).then(ok);
export const autoAssign = (contactId, reason) => supabase.rpc('assign_round_robin', { p_contact: contactId, p_reason: reason }).then(ok);

/* ---------- follow-ups & orders ---------- */
export const followups = (ws) => supabase.from('v_followups').select('*').eq('workspace_id', ws).order('due_at').then(ok);
export const addFollowup = (ws, f) => supabase.from('followups').insert({ workspace_id: ws, ...f }).select().single().then(ok);
export const orders = (ws) => supabase.from('v_orders').select('*, items:order_items(*)').eq('workspace_id', ws).order('created_at', { ascending: false }).then(ok);
export async function createOrder(ws, order, items) {
  const o = await supabase.from('orders').insert({ workspace_id: ws, ...order }).select().single().then(ok);
  if (items.length) await supabase.from('order_items').insert(items.map((it, i) => ({ order_id: o.id, position: i, ...it }))).then(ok);
  return supabase.from('orders').select('*, items:order_items(*)').eq('id', o.id).single().then(ok); // totals filled by trigger
}

/* ---------- dashboard ---------- */
export const kpis = (ws, from, to) => supabase.rpc('dashboard_kpis', { p_ws: ws, p_from: from, p_to: to }).then(ok);
export const platformReport = (ws) => supabase.from('v_platform_report').select('*').eq('workspace_id', ws).order('leads', { ascending: false }).then(ok);
export const teamPerformance = (ws) => supabase.from('v_team_performance').select('*').eq('workspace_id', ws).then(ok);

/* ---------- knowledge & files ---------- */
export const searchKnowledge = (ws, q, limit = 3) => supabase.rpc('search_knowledge', { p_ws: ws, p_query: q, p_limit: limit }).then(ok);
export const uploadFile = (bucket, ws, file, sub = '') => supabase.storage.from(bucket).upload(`${ws}/${sub}${Date.now()}-${file.name}`, file).then(ok);

/* ---------- public landing page (no login) ---------- */
export const publicPage = (slug) => supabase.rpc('get_public_page', { p_slug: slug }).then(ok);
export const submitPageLead = (slug, f) => supabase.rpc('submit_page_lead', { p_slug: slug, p_name: f.name, p_phone: f.phone, p_city: f.city || null, p_message: f.message || null, p_kind: f.kind || 'form' }).then(ok);

/* ---------- realtime: live inbox ---------- */
export function onWorkspaceChanges(ws, handlers) {
  const ch = supabase.channel('ws-' + ws);
  ['messages', 'contacts', 'followups', 'orders', 'notifications'].forEach((table) => {
    if (handlers[table]) ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `workspace_id=eq.${ws}` }, handlers[table]);
  });
  ch.subscribe();
  return () => supabase.removeChannel(ch);
}
