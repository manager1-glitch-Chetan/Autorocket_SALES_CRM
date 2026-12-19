// POST /functions/v1/ringg-call
// Places ONE real outbound call through Ringg AI and records it in `calls`.
// Body: { org_id, agent_id, contact_id? , name?, mobile_number?, from_number_id?, custom_args_values?, consent_confirmed: true }
import { admin, audit, handler, HttpError, json, requireRole, ringg, toE164 } from "../_shared/common.ts";

Deno.serve(handler(async (req, b) => {
  const db = admin();
  const userId = await requireRole(req, db, b.org_id, ["owner", "admin", "manager", "executive"]);

  // 1. The agent must be one of this organisation's synced Ringg agents.
  const { data: agent } = await db.from("ringg_agents").select("id,name,agent_type").eq("org_id", b.org_id).eq("id", b.agent_id).maybeSingle();
  if (!agent) throw new HttpError(400, "Pick an agent from this organisation. Run “Sync from Ringg” if the list is empty.");
  if (agent.agent_type === "whatsapp" || agent.agent_type === "inbound") throw new HttpError(400, `“${agent.name}” is a ${agent.agent_type} agent and cannot place outbound calls.`);

  // 2. Who are we calling? A saved contact (consent and DND are checked) or a typed number.
  let name = String(b.name ?? "").trim();
  let phone = toE164(b.mobile_number);
  let contactId: string | null = null;
  if (b.contact_id) {
    const { data: c } = await db.from("contacts").select("*").eq("org_id", b.org_id).eq("id", b.contact_id).maybeSingle();
    if (!c) throw new HttpError(404, "Contact not found.");
    if (c.dnd) throw new HttpError(409, `${c.name} is on Do-Not-Disturb. The call was not placed.`);
    if (!c.consent) throw new HttpError(409, `${c.name} has no recorded consent. Record consent on the contact first.`);
    name = c.name; phone = c.phone; contactId = c.id;
  } else if (b.consent_confirmed !== true) {
    throw new HttpError(400, "Confirm that this person agreed to receive the call.");
  }
  if (!name) throw new HttpError(400, "Enter the person's name.");
  if (!phone) throw new HttpError(400, "Enter a valid mobile number with country code, e.g. +919876543210.");

  // 3. Optional caller number must belong to this organisation.
  if (b.from_number_id) {
    const { data: n } = await db.from("ringg_numbers").select("id").eq("org_id", b.org_id).eq("id", b.from_number_id).maybeSingle();
    if (!n) throw new HttpError(400, "That caller number is not in this organisation.");
  }

  const custom = typeof b.custom_args_values === "object" && b.custom_args_values ? b.custom_args_values : {};
  const { data: org } = await db.from("organizations").select("timezone").eq("id", b.org_id).single();

  // 4. Ask Ringg to place the call. Calls are kept inside 09:00–21:00 local time;
  //    Ringg holds the call until the window opens if it is outside it.
  const payload: Record<string, unknown> = {
    name,
    mobile_number: phone,
    agent_id: agent.id,
    custom_args_values: { callee_name: name, ...custom },
    call_config: {
      call_time: { call_start_time: "09:00", call_end_time: "21:00", timezone: org?.timezone ?? "Asia/Kolkata" },
      call_retry_config: { retry_count: 1, retry_busy: 30, retry_not_picked: 60, retry_failed: 30 },
    },
    call_category: "autorocket",
  };
  if (b.from_number_id) payload.from_number_id = b.from_number_id;

  const r = await ringg("/calling/outbound/individual", { method: "POST", body: JSON.stringify(payload) });
  const d = r?.data ?? {};
  if (!d.call_id) throw new HttpError(502, "Ringg did not return a call id.", r);

  // 5. Store what Ringg actually returned. Status updates arrive through ringg-webhook.
  const { data: row, error } = await db.from("calls").insert({
    org_id: b.org_id, ringg_call_id: d.call_id, contact_id: contactId, agent_id: agent.id, agent_name: agent.name,
    direction: d.call_direction ?? "outbound", status: d.call_status ?? "registered", callee_name: name,
    to_number: phone, placed_by: userId, last_event: "initiated",
  }).select().single();
  if (error) throw new HttpError(500, "Call was placed at Ringg but could not be saved: " + error.message, { ringg_call_id: d.call_id });

  await audit(db, b.org_id, userId, "call.placed", { ringg_call_id: d.call_id, to: phone, agent: agent.name });
  return json({ call: row, ringg: { message: r.message, status: d.call_status } });
}));
