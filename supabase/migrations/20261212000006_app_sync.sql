-- =====================================================================
--  AutoRocket CRM — (6) app sync support
--  • `extra` jsonb on synced tables keeps app-only fields, so every
--    record round-trips between the React app and the database unchanged.
--  • workspace_settings.app_state keeps small app state (notifications…).
--  • Writes made by the web app send the header  x-autorocket-client: web.
--    The app writes its own timeline / unread counts, so the triggers skip
--    those side effects for app writes (no duplicates). Writes from
--    anywhere else (landing-page RPC, Edge Functions, SQL) keep them.
-- =====================================================================

do $$ declare t text; begin
  foreach t in array array['contacts','messages','followups','orders','products','wa_templates','sequences','schedules','campaigns',
    'automations','automation_runs','landing_pages','social_posts','social_engagements','kb_documents','workspace_members','import_reports']
  loop execute format('alter table public.%I add column if not exists extra jsonb not null default ''{}''', t); end loop;
end $$;
alter table public.workspace_settings add column if not exists app_state jsonb not null default '{}';

create or replace function public.from_app() returns boolean
language sql stable as $$
  select coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-autorocket-client', '') = 'web'
$$;

create or replace function public.on_message_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.dir = 'note' then return new; end if;
  update public.contacts set
    last_message_at = greatest(coalesce(last_message_at, new.created_at), new.created_at),
    last_inbound_at = case when new.dir = 'in' then greatest(coalesce(last_inbound_at, new.created_at), new.created_at) else last_inbound_at end,
    unread          = case when new.dir = 'in' and not public.from_app() then unread + 1 else unread end,
    conv_status     = case when new.dir = 'in' and not public.from_app() then 'open'::conv_status else conv_status end
  where id = new.contact_id;
  if new.dir = 'ai' then
    update public.workspaces set usage = jsonb_set(usage, '{ai}', to_jsonb(coalesce((usage ->> 'ai')::int, 0) + 1)) where id = new.workspace_id;
  end if;
  return new;
end $$;

create or replace function public.on_contact_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.from_app() then return new; end if;
  if new.stage is distinct from old.stage then
    insert into public.contact_events (workspace_id, contact_id, text, actor_id)
    values (new.workspace_id, new.id, 'Stage: ' || old.stage || ' → ' || new.stage, public.my_member_id(new.workspace_id));
  end if;
  if new.temp is distinct from old.temp and new.temp = 'hot' then
    insert into public.contact_events (workspace_id, contact_id, text, is_warning) values (new.workspace_id, new.id, 'Lead turned hot · score ' || new.score, true);
  end if;
  if new.assignee_id is distinct from old.assignee_id and new.assigned_at is not distinct from old.assigned_at then
    insert into public.contact_events (workspace_id, contact_id, text, actor_id)
    select new.workspace_id, new.id, coalesce('Assigned to ' || m.name, 'Unassigned'), public.my_member_id(new.workspace_id)
    from (select 1) x left join public.workspace_members m on m.id = new.assignee_id;
  end if;
  return new;
end $$;

create or replace function public.on_contact_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.from_app() then
    insert into public.contact_events (workspace_id, contact_id, text) values (new.workspace_id, new.id, 'Lead received from ' || coalesce(new.source, 'unknown'));
  end if;
  update public.workspaces set usage = jsonb_set(usage, '{contacts}', to_jsonb((select count(*) from public.contacts where workspace_id = new.workspace_id))) where id = new.workspace_id;
  return new;
end $$;

create or replace function public.on_order_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.discount is distinct from old.discount or new.discount_type is distinct from old.discount_type
     or new.charge_inr is distinct from old.charge_inr or new.add_gst is distinct from old.add_gst then
    perform public.recalc_order(new.id);
  end if;
  if public.from_app() then return null; end if;
  if tg_op = 'INSERT' and new.contact_id is not null then
    update public.contacts set stage = 'won', score = greatest(score, 95) where id = new.contact_id and stage <> 'won';
    insert into public.contact_events (workspace_id, contact_id, text) values (new.workspace_id, new.contact_id, 'Order ' || new.number || ' created');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.contact_id is not null then
    insert into public.contact_events (workspace_id, contact_id, text) values (new.workspace_id, new.contact_id, new.number || ' → ' || new.status);
    if new.status = 'delivered' and new.pay_status = 'Pending' then update public.orders set pay_status = 'Paid' where id = new.id; end if;
  end if;
  return null;
end $$;

-- app sends the order number it shows (ORD-1025); keep the counter ahead of it
create or replace function public.order_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if new.number is null or new.number = '' then
    update public.workspaces set order_seq = order_seq + 1 where id = new.workspace_id returning order_seq - 1 into n;
    new.number := 'ORD-' || n;
  elsif new.number ~ '^ORD-\d+$' then
    update public.workspaces set order_seq = greatest(order_seq, substring(new.number from 5)::int + 1) where id = new.workspace_id;
  end if;
  if new.created_by is null then new.created_by := public.my_member_id(new.workspace_id); end if;
  return new;
end $$;

-- contact_events need a client key so the app can upsert its own entries idempotently
alter table public.contact_events add column if not exists client_key text;
alter table public.contact_events drop constraint if exists contact_events_client_key_uq;
alter table public.contact_events add constraint contact_events_client_key_uq unique (contact_id, client_key);

-- one call that returns everything the app needs at sign-in
create or replace function public.my_memberships()
returns table (member_id uuid, workspace_id uuid, role member_role, name text, business text)
language sql stable security definer set search_path = public as $$
  select m.id, m.workspace_id, m.role, m.name, w.business
  from public.workspace_members m join public.workspaces w on w.id = m.workspace_id
  where m.user_id = auth.uid() and m.status = 'active' and w.status <> 'cancelled'
  order by m.created_at
$$;
grant execute on function public.my_memberships() to authenticated;

-- default follow-up sequence: tolerant of non-uuid values; the app sets its own
create or replace function public.contact_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := public.my_member_id(new.workspace_id); v text;
begin
  if me is not null and not public.sees_all_contacts(new.workspace_id) then
    new.assignee_id := me; new.owner_id := me; new.assigned_at := coalesce(new.assigned_at, now());
  end if;
  if new.owner_id is null then new.owner_id := me; end if;
  if new.fu_sequence_id is null and not public.from_app() then
    select followup ->> 'defaultSeq' into v from public.workspace_settings where workspace_id = new.workspace_id;
    if v ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then new.fu_sequence_id := v::uuid; end if;
  end if;
  return new;
end $$;
