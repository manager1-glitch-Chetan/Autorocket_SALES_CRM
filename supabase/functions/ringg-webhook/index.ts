// POST /functions/v1/ringg-webhook   (deploy with --no-verify-jwt: Ringg has no Supabase session)
// Receives Ringg call and WhatsApp events. Every request must carry the X-Webhook-Secret header
// that ringg-sync registered. Events are stored first, de-duplicated on (event_type, call_id|chat_id),
// then applied to `calls`, `wa_chats` and `callbacks`.
import { admin, json } from "../_shared/common.ts";

function sameSecret(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

const pick = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null));

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const secret = Deno.env.get("RINGG_WEBHOOK_SECRET");
  if (!secret) return json({ error: "Webhook secret not configured." }, 503);
  if (!sameSecret(req.headers.get("x-webhook-secret") ?? "", secret)) return json({ error: "Unauthorised." }, 401);

  let e: any;
  try { e = await req.json(); } catch { return json({ error: "Body must be JSON." }, 400); }
  const type = String(e?.event_type ?? "");
  const entity = String(e?.call_id ?? e?.chat_id ?? "");
  if (!type || !entity) return json({ error: "event_type and call_id/chat_id are required." }, 400);

  const db = admin();

  // Work out the organisation: from our own call/chat row first, else from the agent.
  let orgId: string | null = null;
  if (e.call_id) orgId = (await db.from("calls").select("org_id").eq("ringg_call_id", e.call_id).maybeSingle()).data?.org_id ?? null;
  if (!orgId && e.chat_id) orgId = (await db.from("wa_chats").select("org_id").eq("ringg_chat_id", e.chat_id).maybeSingle()).data?.org_id ?? null;
  if (!orgId && e.agent_id) orgId = (await db.from("ringg_agents").select("org_id").eq("id", e.agent_id).maybeSingle()).data?.org_id ?? null;

  // Store first. A duplicate delivery hits the unique key and is acknowledged without re-processing.
  const ins = await db.from("webhook_events").insert({ event_type: type, entity_id: entity, org_id: orgId, payload: e }).select("id").maybeSingle();
  if (ins.error) {
    if (ins.error.code === "23505") return json({ ok: true, duplicate: true });
    console.error(ins.error); return json({ error: "Could not store event." }, 500); // Ringg retries
  }
  if (!orgId) {
    await db.from("webhook_events").update({ error: "No organisation owns this agent. Run Sync from Ringg." }).eq("id", ins.data!.id);
    return json({ ok: true, stored: true }); // keep it for replay after sync
  }

  try {
    if (type === "chat_completed") {
      // WhatsApp: the agent already auto-replied; store the conversation.
      const toE164 = (s: string) => (s ? (s.startsWith("+") ? s : "+" + s) : s);
      await db.from("wa_chats").upsert(pick({
        org_id: orgId, ringg_chat_id: e.chat_id, agent_id: e.agent_id, to_number: toE164(e.from_number),
        status: e.status ?? "completed", transcript: Array.isArray(e.transcript) ? e.transcript : undefined,
      }), { onConflict: "ringg_chat_id" });
    } else {
      const a = e.analysis_data ?? e.platform_analysis ?? null;
      const row = pick({
        org_id: orgId, ringg_call_id: e.call_id, agent_id: e.agent_id, agent_name: e.agent_name,
        direction: e.call_type, status: e.status, sub_status: e.sub_status,
        from_number: e.from_number, to_number: e.to_number,
        callee_name: e.custom_args_values?.callee_name,
        duration_sec: e.call_duration != null ? Math.round(Number(e.call_duration)) : undefined,
        cost: e.call_cost != null ? Number(e.call_cost) : undefined,
        transcript: Array.isArray(e.transcript) ? e.transcript : undefined,
        recording_url: e.recording_url,
        analysis: a ?? undefined,
        client_analysis: e.client_analysis ?? (type === "client_analysis_completed" ? e.analysis_data : undefined),
        summary: a?.summary,
        callback_requested: typeof a?.callback_requested === "boolean" ? a.callback_requested : undefined,
        last_event: type,
      });
      if (type === "client_analysis_completed") { delete row.analysis; delete row.summary; delete row.callback_requested; }
      // Inbound calls have no row yet: upsert creates it.
      const { data: call, error } = await db.from("calls").upsert(row, { onConflict: "ringg_call_id" }).select("id,contact_id").single();
      if (error) throw error;

      if (type !== "client_analysis_completed" && a?.callback_requested === true) {
        await db.from("callbacks").upsert({
          org_id: orgId, call_id: call.id, contact_id: call.contact_id, requested_time: a.callback_requested_time ?? null,
        }, { onConflict: "call_id", ignoreDuplicates: true });
      }
    }
    await db.from("webhook_events").update({ processed_at: new Date().toISOString() }).eq("id", ins.data!.id);
  } catch (err) {
    console.error(err);
    await db.from("webhook_events").update({ error: String((err as Error)?.message ?? err).slice(0, 500) }).eq("id", ins.data!.id);
  }
  return json({ ok: true });
});
