/* Supabase client. Only the public URL and anon key live in the browser (VITE_ variables).
   The Ringg API key and webhook secret stay in Supabase Edge Function secrets. */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** true when the app is connected to a real Supabase project. Otherwise the app runs in demo mode. */
export const LIVE = !!(url && anon);
export const supabase = LIVE ? createClient(url, anon, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

/** Calls one of our Edge Functions with the signed-in user's token. Throws with the server's message. */
export async function fn(name, body) {
  if (!supabase) throw new Error('Supabase is not connected. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.');
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let msg = error.message;
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch { /* keep default */ }
    throw new Error(msg);
  }
  return data;
}

/** Loads the signed-in user's first organisation and role. */
export async function loadMembership() {
  const { data: u } = await supabase.auth.getUser();
  if (!u?.user) return null;
  const { data } = await supabase.from('memberships').select('org_id, role, full_name, email, organizations(name)').eq('user_id', u.user.id).order('created_at').limit(1);
  const m = data?.[0];
  return { user: u.user, orgId: m?.org_id || null, role: m?.role || null, orgName: m?.organizations?.name || null, name: m?.full_name || u.user.user_metadata?.full_name || u.user.email };
}
