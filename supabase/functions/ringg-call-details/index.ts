// POST /functions/v1/ringg-call-details  { org_id, call_id }   (call_id = our calls.id)
// Fetches the latest details from Ringg: a fresh recording link (they expire), transcript and analysis.
import { admin, handler, HttpError, json, requireRole, ringg } from "../_shared/common.ts";

Deno.serve(handler(async (req, b) => {
  const db = admin();
  await requireRole(req, db, b.org_id, ["owner", "admin", "manager", "executive", "analyst", "readonly"]);
  const { data: call } = await db.from("calls").select("id,ringg_call_id").eq("org_id", b.org_id).eq("id", b.call_id).maybeSingle();
  if (!call?.ringg_call_id) throw new HttpError(404, "Call not found.");

  const r = await ringg(`/calling/call-details?id=${encodeURIComponent(call.ringg_call_id)}&send_analysis=true`);
  const d = r?.data ?? {};
  let transcript = null;
  try { transcript = typeof d.transcription_url === "string" ? JSON.parse(d.transcription_url) : d.transcription_url ?? null; } catch { /* keep null */ }

  const patch: Record<string, unknown> = {};
  if (d.call_status) patch.status = d.call_status;
  if (d.call_sub_status) patch.sub_status = d.call_sub_status;
  if (d.recording_url) patch.recording_url = d.recording_url;
  if (Array.isArray(transcript)) patch.transcript = transcript;
  if (d.platform_analysis) { patch.analysis = d.platform_analysis; patch.summary = d.platform_analysis.summary ?? null; }
  if (d.client_analysis) patch.client_analysis = d.client_analysis;
  const { data: row } = await db.from("calls").update(patch).eq("id", call.id).select().single();
  return json({ call: row });
}));
