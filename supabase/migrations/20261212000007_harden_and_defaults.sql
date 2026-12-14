-- =====================================================================
--  AutoRocket CRM — (7) plans, defaults for an own deployment, grants
-- =====================================================================
insert into public.plans (id, name, price_inr, max_users, max_contacts, max_ai_replies, max_call_mins, max_pages, modules, color, sort) values
  ('starter', 'Starter', 1999, 2, 1000, 2000, 100, 2, array['ai','campaigns']::text[], '#0E8FB0', 0),
  ('growth', 'Growth', 4999, 5, 10000, 10000, 500, 10, array['ai','campaigns','calls','marketing','analytics']::text[], '#2563EB', 1),
  ('pro', 'Pro', 9999, 15, 50000, 50000, 2000, 50, array['ai','campaigns','calls','marketing','analytics']::text[], '#6E52D6', 2)
on conflict (id) do nothing;

-- own deployment: new workspaces get every module, no trial countdown
alter table public.workspaces alter column plan_id set default 'pro';
alter table public.workspaces alter column status set default 'active';
alter table public.workspaces alter column trial_ends_at set default null;

-- team changes show up live
do $$ begin alter publication supabase_realtime add table public.workspace_members; exception when duplicate_object then null; end $$;

alter function public.set_updated_at() set search_path = public;
alter function public.phone_key(text) set search_path = public;

-- not callable without login (only the two public landing-page RPCs are)
revoke execute on function public.can_see_contact(uuid), public.contact_defaults(), public.dashboard_kpis(uuid, timestamptz, timestamptz),
  public.is_admin(uuid), public.is_manager(uuid), public.is_member(uuid), public.my_member_id(uuid), public.my_role(uuid),
  public.sees_all_contacts(uuid), public.search_knowledge(uuid, text, integer),
  public.on_contact_change(), public.on_contact_insert(), public.on_message_insert(), public.on_order_change(),
  public.on_order_items_change(), public.order_number(), public.my_memberships()
  from public, anon;
revoke execute on function public.contact_defaults(), public.on_contact_change(), public.on_contact_insert(), public.on_message_insert(),
  public.on_order_change(), public.on_order_items_change(), public.order_number(), public.handle_new_user(), public.recalc_order(uuid) from authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;
