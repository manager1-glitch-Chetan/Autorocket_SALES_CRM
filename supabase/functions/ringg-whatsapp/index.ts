// POST /functions/v1/ringg-whatsapp
// Starts a WhatsApp conversation with an approved template. After the customer replies,
// the Ringg WhatsApp agent answers automatically (auto-reply), and the transcript comes
// back through ringg-webhook as `chat_completed`.
// Body: { org_id, agent_id, to_number | contact_id, template_name, language_code?, body_params?: string[],
//         custom_args_values?, request_id }
import { admin, audit, env, handler, HttpError, json, requireRole, ringg, RINGG_WA_OUTBOUND, toE164 } from "../_shared/common.ts";

Deno.serve(handler(async (req, b) => {
  const db = admin();
  const userId = await requireRole(req, db, b.org_id, ["owner", "admin", "manager", "executive"]);

  const { data: agent } = await db.from("ringg_agents").select("id,name,agent_type").eq("org_id", b.org_id).eq("id", b.agent_id).maybeSingle();
  if (!agent || agent.agent_type !== "whatsapp") throw new HttpError(400, "Pick a WhatsApp agent from this organisation.");

  let phone = toE164(b.to_number);
  let contactId: string | null = null;
  if (b.contact_id) {
    const { data: c } = await db.from("contacts").select("*").eq("org_id", b.org_id).eq("id", b.contact_id).maybeSingle();
    if (!c) throw new HttpError(404, "Contact not found.");
    if (c.dnd) throw new HttpError(409, `${c.name} is on Do-Not-Disturb.`);
    if (!c.consent) throw new HttpError(409, `${c.name} has no recorded WhatsApp opt-in.`);
    phone = c.phone; contactId = c.id;
  } else if (b.consent_confirmed !== true) {
    throw new HttpError(400, "Confirm that this person opted in to WhatsApp messages.");
  }
  if (!phone) throw new HttpError(400, "Enter a valid number with country code.");
  const tpl = String(b.template_name ?? "").trim();
  if (!/^[a-z0-9_]{1,512}$/.test(tpl)) throw new HttpError(400, "Enter the exact name of an approved template (lowercase, digits, _).");

  const params: string[] = Array.isArray(b.body_params) ? b.body_params.map(String).slice(0, 20) : [];
  const template: Record<string, unknown> = { name: tpl, language: { code: b.language_code || "en_US" } };
  if (params.length) template.components = [{ type: "body", parameters: params.map((t) => ({ type: "text", text: t })) }];

  // Idempotency: the same request_id within 24 h will not send the template twice.
  const idem = String(b.request_id ?? crypto.randomUUID()).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 128);

  const r = await ringg("", {
    method: "POST",
    headers: { "X-Idempotency-Key": idem },
    body: JSON.stringify({
      to_number: phone.replace(/^\+/, ""),
      phone_number_id: env("RINGG_WA_PHONE_NUMBER_ID"),
      workspace_id: env("RINGG_WORKSPACE_ID"),
      agent_id: agent.id,
      template,
      custom_args_values: typeof b.custom_args_values === "object" && b.custom_args_values ? b.custom_args_values : {},
    }),
  }, RINGG_WA_OUTBOUND);

  const { data: row } = await db.from("wa_chats").upsert({
    org_id: b.org_id, ringg_chat_id: r?.chat_id ?? null, message_id: r?.message_id ?? null, agent_id: agent.id,
    contact_id: contactId, to_number: phone, template_name: tpl, status: r?.status ?? "sent", sent_by: userId,
  }, { onConflict: "ringg_chat_id" }).select().single();

  await audit(db, b.org_id, userId, "whatsapp.template_sent", { to: phone, template: tpl, chat_id: r?.chat_id });
  return json({ chat: row, ringg: r });
}));
