// POST /functions/v1/ringg-sync
// { org_id, action: "sync" }                    → copies Ringg agents and numbers into this organisation
// { org_id, action: "subscribe", agent_id }      → points the agent's webhooks at ringg-webhook
// { org_id, action: "status" }                   → which server secrets are set (never their values)
import { admin, audit, env, handler, HttpError, json, requireRole, ringg } from "../_shared/common.ts";

const CALL_EVENTS = ["call_started", "call_completed", "recording_completed", "all_processing_completed"];

Deno.serve(handler(async (req, b) => {
  const db = admin();

  if (b.action === "status") {
    await requireRole(req, db, b.org_id, ["owner", "admin", "manager", "executive", "analyst", "readonly"]);
    const has = (k: string) => !!Deno.env.get(k);
    return json({
      ringg_api_key: has("RINGG_API_KEY"), webhook_secret: has("RINGG_WEBHOOK_SECRET"),
      whatsapp: has("RINGG_WORKSPACE_ID") && has("RINGG_WA_PHONE_NUMBER_ID"),
      webhook_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/ringg-webhook`,
    });
  }

  const userId = await requireRole(req, db, b.org_id, ["owner", "admin"]);

  if (b.action === "sync") {
    const a = await ringg("/agent/all");
    const agents = (a?.data?.agents ?? []) as any[];
    const n = await ringg("/workspace/numbers");
    const numbers = (n?.workspace_numbers ?? n?.data?.workspace_numbers ?? []) as any[];

    // Never take over an agent or number that another organisation already owns.
    const { data: taken } = await db.from("ringg_agents").select("id").neq("org_id", b.org_id).in("id", agents.map((x) => x.id).concat(["-"]));
    const { data: takenN } = await db.from("ringg_numbers").select("id").neq("org_id", b.org_id).in("id", numbers.map((x) => x.id).concat(["-"]));
    const skip = new Set([...(taken ?? []), ...(takenN ?? [])].map((x: any) => x.id));

    const now = new Date().toISOString();
    const ar = agents.filter((x) => !skip.has(x.id)).map((x) => ({
      id: x.id, org_id: b.org_id, name: x.agent_display_name ?? "Agent", agent_type: x.agent_type ?? null,
      versions: x.versions ?? [], synced_at: now,
    }));
    const nr = numbers.filter((x) => !skip.has(x.id)).map((x) => ({
      id: x.id, org_id: b.org_id, number: x.number, agent_id: x.agent?.id ?? null, is_inbound_enabled: x.is_inbound_enabled ?? null,
      is_test_number: x.is_test_number ?? null, provider: x.provider ?? null, display_name: x.display_name ?? null, synced_at: now,
    }));
    if (ar.length) { const { error } = await db.from("ringg_agents").upsert(ar); if (error) throw new HttpError(500, error.message); }
    if (nr.length) { const { error } = await db.from("ringg_numbers").upsert(nr); if (error) throw new HttpError(500, error.message); }
    await audit(db, b.org_id, userId, "ringg.synced", { agents: ar.length, numbers: nr.length, skipped: skip.size });
    return json({ agents: ar.length, numbers: nr.length, skipped: skip.size });
  }

  if (b.action === "subscribe") {
    const { data: agent } = await db.from("ringg_agents").select("*").eq("org_id", b.org_id).eq("id", b.agent_id).maybeSingle();
    if (!agent) throw new HttpError(404, "Agent not found in this organisation.");
    const url = `${env("SUPABASE_URL")}/functions/v1/ringg-webhook`;
    // Note: Ringg replaces ALL existing subscriptions on this agent with this list.
    await ringg("/agent/v1", {
      method: "PATCH",
      body: JSON.stringify({
        operation: "edit_event_subscriptions",
        agent_id: agent.id,
        event_subscriptions: [{
          event_type: agent.agent_type === "whatsapp" ? ["chat_completed"] : CALL_EVENTS,
          callback_url: url,
          method_type: "POST",
          headers: { "X-Webhook-Secret": env("RINGG_WEBHOOK_SECRET") },
        }],
      }),
    });
    await db.from("ringg_agents").update({ webhooks_registered_at: new Date().toISOString() }).eq("id", agent.id);
    await audit(db, b.org_id, userId, "ringg.webhooks_registered", { agent: agent.name });
    return json({ ok: true, callback_url: url });
  }

  throw new HttpError(400, "Unknown action.");
}));
