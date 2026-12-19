// Shared helpers for the AutoRocket Edge Functions.
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

export const RINGG_BASE = "https://prod-api.ringg.ai/ca/api/v0";
export const RINGG_WA_OUTBOUND = "https://prod-api.ringg.ai/cp/meta/whatsapp/outbound";

const ALLOWED_ORIGIN = Deno.env.get("APP_ORIGIN") ?? "*"; // set to your app's URL in production

export const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

export class HttpError extends Error {
  constructor(public status: number, message: string, public detail?: unknown) { super(message); }
}

/** Service-role client: bypasses RLS. Only ever used inside Edge Functions. */
export const admin = (): SupabaseClient =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

export function env(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new HttpError(503, `${name} is not set. Add it with: supabase secrets set ${name}=...`);
  return v;
}

/**
 * Checks the caller's Supabase session and that they hold one of `roles` in `orgId`.
 * Returns the user id.
 */
export async function requireRole(req: Request, db: SupabaseClient, orgId: string, roles: string[]) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Sign in first.");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Your session has expired. Sign in again.");
  if (!orgId) throw new HttpError(400, "org_id is required.");
  const { data: m } = await db.from("memberships").select("role").eq("org_id", orgId).eq("user_id", data.user.id).maybeSingle();
  if (!m) throw new HttpError(403, "You are not a member of this organisation.");
  if (!roles.includes(m.role)) throw new HttpError(403, `Your role (${m.role}) cannot do this.`);
  return data.user.id as string;
}

/** Calls the Ringg API with the workspace key, which never leaves the server. */
export async function ringg(path: string, init: RequestInit = {}, url?: string) {
  const res = await fetch(url ?? RINGG_BASE + path, {
    ...init,
    headers: { "X-API-KEY": env("RINGG_API_KEY"), "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const text = await res.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { message: text.slice(0, 500) }; }
  if (!res.ok) {
    const hint: Record<number, string> = {
      400: "Ringg rejected the request",
      401: "Ringg API key is missing or wrong",
      402: "Ringg balance or credit limit is too low",
      404: "Not found in this Ringg workspace",
      409: "Conflict at Ringg",
      422: "Ringg could not validate the request",
    };
    throw new HttpError(res.status === 401 ? 502 : res.status, `${hint[res.status] ?? "Ringg error"}: ${body?.message ?? res.statusText}`, body);
  }
  return body;
}

/** E.164 check: + followed by 8–15 digits. Indian 10-digit mobiles get +91. */
export function toE164(raw: string): string | null {
  const d = String(raw ?? "").replace(/[^\d+]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(d)) return d;
  const n = d.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(n)) return "+91" + n;
  if (/^0[6-9]\d{9}$/.test(n)) return "+91" + n.slice(1);
  if (/^91[6-9]\d{9}$/.test(n)) return "+" + n;
  return null;
}

export async function audit(db: SupabaseClient, orgId: string, userId: string | null, action: string, details?: unknown) {
  await db.from("audit_log").insert({ org_id: orgId, user_id: userId, action, details: details ?? null });
}

/** Wraps a handler with CORS, JSON parsing and error responses. */
export function handler(fn: (req: Request, body: any) => Promise<Response>) {
  return async (req: Request) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return json({ error: "Use POST." }, 405);
    try {
      const body = await req.json().catch(() => { throw new HttpError(400, "Body must be JSON."); });
      return await fn(req, body);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, detail: e.detail ?? null }, e.status);
      console.error(e);
      return json({ error: "Unexpected server error." }, 500);
    }
  };
}
