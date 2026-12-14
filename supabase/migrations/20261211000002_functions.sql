-- =====================================================================
--  AutoRocket CRM — Supabase schema (2/4): functions & triggers
-- =====================================================================

-- ---------------------------------------------------------------------
-- Access helpers (security definer so RLS policies can call them cheaply)
-- ---------------------------------------------------------------------
create or replace function public.my_member_id(ws uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.workspace_members
  where workspace_id = ws and user_id = auth.uid() and status = 'active' limit 1
$$;

create or replace function public.my_role(ws uuid) returns member_role
language sql stable security definer set search_path = public as $$
  select role from public.workspace_members
  where workspace_id = ws and user_id = auth.uid() and status = 'active' limit 1
$$;

create or replace function public.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members
    where workspace_id = ws and user_id = auth.uid() and status = 'active')
$$;

-- owner / admin / manager can change settings, campaigns, automations
create or replace function public.is_manager(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role(ws) in ('owner', 'admin', 'manager'), false)
$$;

create or replace function public.is_admin(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role(ws) in ('owner', 'admin'), false)
$$;

-- sales & support see only contacts assigned to them (same as the app's "My leads")
create or replace function public.sees_all_contacts(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role(ws) in ('owner', 'admin', 'manager', 'claims'), false)
$$;

create or replace function public.can_see_contact(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.contacts c
    where c.id = cid
      and public.is_member(c.workspace_id)
      and (public.sees_all_contacts(c.workspace_id) or c.assignee_id = public.my_member_id(c.workspace_id))
  )
$$;

-- ---------------------------------------------------------------------
-- Sign-up: create profile, and link any pending team invites by email
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)), new.email, new.phone)
  on conflict (id) do nothing;

  update public.workspace_members
     set user_id = new.id, status = 'active', joined_at = now()
   where user_id is null and email = new.email and status = 'invited';
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- RPC: create a workspace for the signed-in user (they become Owner)
--   select public.create_workspace('Raipur Auto Care', 'Automobile', 'Raipur', '+91 98765 00012');
-- ---------------------------------------------------------------------
create or replace function public.create_workspace(p_business text, p_industry text default null, p_city text default 'Raipur', p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare ws uuid; prof public.profiles;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into prof from public.profiles where id = auth.uid();
  insert into public.workspaces (business, owner_name, email, phone, city, industry, created_by)
  values (p_business, coalesce(prof.full_name, ''), prof.email, p_phone, p_city, p_industry, auth.uid())
  returning id into ws;

  insert into public.workspace_settings (workspace_id, biz, agent) values (ws,
    jsonb_build_object('name', p_business, 'industry', p_industry, 'city', p_city, 'email', prof.email, 'hours', jsonb_build_array('10:00', '20:00')),
    jsonb_build_object('name', 'Riya', 'live', true, 'business', p_business, 'role', 'Sales assistant', 'tone', jsonb_build_array('Friendly', 'Persuasive'),
      'langs', jsonb_build_array('Hindi', 'English'), 'threshold', 55, 'replyLen', 'short', 'preset', 'sales',
      'can', '{"answer":true,"recommend":true,"interest":true,"orders":true,"followups":true}'::jsonb,
      'cannot', '{"prices":true,"discounts":true,"payment":true,"complaints":true}'::jsonb));

  insert into public.workspace_members (workspace_id, user_id, name, role, status, email, phone, gets_leads, joined_at)
  values (ws, auth.uid(), coalesce(nullif(prof.full_name, ''), 'Owner'), 'owner', 'active', prof.email, p_phone, false, now());

  insert into public.social_accounts (workspace_id, platform)
  select ws, p from unnest(array['instagram','facebook','whatsapp','linkedin','google','youtube']::social_platform[]) p;

  insert into public.integrations (workspace_id, kind)
  select ws, k from unnest(array['website','fbpage','instagram','whatsapp','gads','youtube','indiamart','linkedin','justdial','gsheet']) k;

  insert into public.audit_logs (workspace_id, actor_user_id, actor_name, action) values (ws, auth.uid(), prof.full_name, 'Workspace created');
  return ws;
end $$;

-- ---------------------------------------------------------------------
-- RPC: invite a team member (owner/admin). They get access when they sign up with this email.
-- ---------------------------------------------------------------------
create or replace function public.invite_member(p_ws uuid, p_name text, p_email text, p_role member_role default 'sales', p_phone text default null, p_gets_leads boolean default true)
returns uuid language plpgsql security definer set search_path = public as $$
declare mid uuid; existing uuid; lim integer; cnt integer;
begin
  if not public.is_admin(p_ws) then raise exception 'Only the owner or an admin can invite'; end if;
  if p_role = 'owner' then raise exception 'There can be only one owner'; end if;
  select p.max_users into lim from public.workspaces w join public.plans p on p.id = w.plan_id where w.id = p_ws;
  select count(*) into cnt from public.workspace_members where workspace_id = p_ws and status <> 'disabled';
  if cnt >= lim then raise exception 'Your plan allows % users. Upgrade to add more.', lim; end if;
  select id into existing from auth.users where email = p_email;
  insert into public.workspace_members (workspace_id, user_id, name, role, status, email, phone, gets_leads, joined_at)
  values (p_ws, existing, p_name, p_role, case when existing is null then 'invited' else 'active' end, p_email, p_phone, p_gets_leads, case when existing is null then null else now() end)
  returning id into mid;
  return mid;
end $$;

-- ---------------------------------------------------------------------
-- RPC: auto-assign a contact to the next sales person (round robin)
--   returns the member id (or null if routing is off / already assigned)
-- ---------------------------------------------------------------------
create or replace function public.assign_round_robin(p_contact uuid, p_reason text default 'interested')
returns uuid language plpgsql security definer set search_path = public as $$
declare c public.contacts; ws public.workspaces; pick uuid; n integer;
begin
  select * into c from public.contacts where id = p_contact for update;
  if c.id is null or c.assigned_at is not null then return c.assignee_id; end if;
  if not public.is_member(c.workspace_id) and auth.role() <> 'service_role' then raise exception 'No access'; end if;
  select * into ws from public.workspaces where id = c.workspace_id for update;
  select count(*) into n from public.workspace_members where workspace_id = ws.id and gets_leads and status <> 'disabled';
  if n = 0 then
    select id into pick from public.workspace_members where workspace_id = ws.id and role = 'owner' limit 1;
  else
    select id into pick from public.workspace_members where workspace_id = ws.id and gets_leads and status <> 'disabled'
      order by created_at, id offset (ws.round_robin % n) limit 1;
    update public.workspaces set round_robin = round_robin + 1 where id = ws.id;
  end if;
  update public.contacts set assignee_id = pick, owner_id = coalesce(owner_id, pick), assigned_at = now() where id = c.id;
  insert into public.contact_events (workspace_id, contact_id, text, is_warning)
  select c.workspace_id, c.id, 'Interested — assigned to ' || m.name || ' (' || p_reason || ')', true from public.workspace_members m where m.id = pick;
  return pick;
end $$;

-- ---------------------------------------------------------------------
-- Messages keep the contact's inbox fields up to date
-- ---------------------------------------------------------------------
create or replace function public.on_message_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.dir = 'note' then return new; end if;
  update public.contacts set
    last_message_at = new.created_at,
    last_inbound_at = case when new.dir = 'in' then new.created_at else last_inbound_at end,
    unread          = case when new.dir = 'in' then unread + 1 else unread end,
    conv_status     = case when new.dir = 'in' then 'open'::conv_status else conv_status end
  where id = new.contact_id;
  if new.dir = 'ai' then
    update public.workspaces set usage = jsonb_set(usage, '{ai}', to_jsonb(coalesce((usage ->> 'ai')::int, 0) + 1)) where id = new.workspace_id;
  end if;
  return new;
end $$;
create trigger trg_message_insert after insert on public.messages for each row execute function public.on_message_insert();

-- stage / temperature / assignee changes go to the timeline automatically
create or replace function public.on_contact_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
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
create trigger trg_contact_change after update on public.contacts for each row execute function public.on_contact_change();

-- new contact: count it in usage, start a timeline
create or replace function public.on_contact_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.contact_events (workspace_id, contact_id, text) values (new.workspace_id, new.id, 'Lead received from ' || coalesce(new.source, 'unknown'));
  update public.workspaces set usage = jsonb_set(usage, '{contacts}', to_jsonb((select count(*) from public.contacts where workspace_id = new.workspace_id))) where id = new.workspace_id;
  return new;
end $$;
create trigger trg_contact_insert after insert on public.contacts for each row execute function public.on_contact_insert();

-- sales person adding a lead: it is theirs
create or replace function public.contact_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := public.my_member_id(new.workspace_id);
begin
  if me is not null and not public.sees_all_contacts(new.workspace_id) then
    new.assignee_id := me; new.owner_id := me; new.assigned_at := coalesce(new.assigned_at, now());
  end if;
  if new.owner_id is null then new.owner_id := me; end if;
  if new.fu_sequence_id is null then
    select nullif(followup ->> 'defaultSeq', '')::uuid into new.fu_sequence_id from public.workspace_settings where workspace_id = new.workspace_id;
  end if;
  return new;
end $$;
create trigger trg_contact_defaults before insert on public.contacts for each row execute function public.contact_defaults();

-- ---------------------------------------------------------------------
-- Orders: number + totals
-- ---------------------------------------------------------------------
create or replace function public.order_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if new.number is null or new.number = '' then
    update public.workspaces set order_seq = order_seq + 1 where id = new.workspace_id returning order_seq - 1 into n;
    new.number := 'ORD-' || n;
  end if;
  if new.created_by is null then new.created_by := public.my_member_id(new.workspace_id); end if;
  return new;
end $$;
create trigger trg_order_number before insert on public.orders for each row execute function public.order_number();

create or replace function public.recalc_order(oid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders; sub numeric; disc numeric; after numeric; gst numeric;
begin
  select * into o from public.orders where id = oid; if o.id is null then return; end if;
  select coalesce(sum(qty * price_inr), 0) into sub from public.order_items where order_id = oid;
  disc  := case when o.discount_type = '%' then round(sub * o.discount / 100) else least(o.discount, sub) end;
  after := sub - disc + o.charge_inr;
  gst   := case when o.add_gst then round(after * 0.18) else 0 end;
  update public.orders set subtotal_inr = sub, total_inr = after + gst where id = oid
    and (subtotal_inr is distinct from sub or total_inr is distinct from after + gst);
end $$;

create or replace function public.on_order_items_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.recalc_order(coalesce(new.order_id, old.order_id)); return null; end $$;
create trigger trg_order_items_change after insert or update or delete on public.order_items for each row execute function public.on_order_items_change();

create or replace function public.on_order_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.discount is distinct from old.discount or new.discount_type is distinct from old.discount_type
     or new.charge_inr is distinct from old.charge_inr or new.add_gst is distinct from old.add_gst then
    perform public.recalc_order(new.id);
  end if;
  if tg_op = 'INSERT' and new.contact_id is not null then
    update public.contacts set stage = 'won', score = greatest(score, 95) where id = new.contact_id and stage <> 'won';
    insert into public.contact_events (workspace_id, contact_id, text) values (new.workspace_id, new.contact_id, 'Order ' || new.number || ' created');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.contact_id is not null then
    insert into public.contact_events (workspace_id, contact_id, text) values (new.workspace_id, new.contact_id, new.number || ' → ' || new.status);
    if new.status = 'delivered' and new.pay_status = 'Pending' then update public.orders set pay_status = 'Paid' where id = new.id; end if;
  end if;
  return null;
end $$;
create trigger trg_order_change after insert or update on public.orders for each row execute function public.on_order_change();

-- ---------------------------------------------------------------------
-- Knowledge search (full text; pgvector version is in migration 5, optional)
-- ---------------------------------------------------------------------
create or replace function public.search_knowledge(p_ws uuid, p_query text, p_limit integer default 3)
returns table (document text, content text, rank real)
language sql stable security definer set search_path = public as $$
  select d.name, k.content, ts_rank(k.tsv, websearch_to_tsquery('simple', p_query)) as rank
  from public.kb_chunks k join public.kb_documents d on d.id = k.document_id
  where k.workspace_id = p_ws and public.is_member(p_ws)
    and k.tsv @@ websearch_to_tsquery('simple', p_query)
  order by rank desc limit p_limit
$$;

-- ---------------------------------------------------------------------
-- Public landing page: read a published page and capture a lead (no login)
-- ---------------------------------------------------------------------
create or replace function public.get_public_page(p_slug text)
returns table (id uuid, name text, theme jsonb, blocks jsonb, business text)
language plpgsql security definer set search_path = public as $$
begin
  update public.landing_pages set views = views + 1 where slug = p_slug and status = 'published';
  return query select p.id, p.name, p.theme, p.blocks, w.business
    from public.landing_pages p join public.workspaces w on w.id = p.workspace_id
    where p.slug = p_slug and p.status = 'published' and w.status in ('trial', 'active');
end $$;

create or replace function public.submit_page_lead(p_slug text, p_name text, p_phone text, p_city text default null, p_message text default null, p_kind text default 'form')
returns uuid language plpgsql security definer set search_path = public as $$
declare pg public.landing_pages; cid uuid;
begin
  if public.phone_key(p_phone) is null or length(public.phone_key(p_phone)) < 10 then raise exception 'Enter a 10-digit WhatsApp number'; end if;
  select * into pg from public.landing_pages where slug = p_slug and status = 'published';
  if pg.id is null then raise exception 'Page not found'; end if;
  select id into cid from public.contacts where workspace_id = pg.workspace_id and phone_key = public.phone_key(p_phone);
  if cid is null then
    insert into public.contacts (workspace_id, name, phone, city, source, interest, tags)
    values (pg.workspace_id, coalesce(nullif(trim(p_name), ''), 'Website visitor'), p_phone, coalesce(p_city, 'Raipur'), 'Landing page',
      (select name from public.products where id = pg.product_id), array[pg.name])
    returning id into cid;
  end if;
  insert into public.messages (workspace_id, contact_id, dir, body)
  values (pg.workspace_id, cid, 'in', case when p_kind = 'wa' then coalesce(p_message, 'Hi! Price batayein.')
    else '📝 "' || pg.name || '" page par form bhara' || coalesce(' · ' || nullif(p_message, ''), '') end);
  insert into public.social_engagements (workspace_id, page_id, platform, type, name, status, contact_id)
  values (pg.workspace_id, pg.id, 'web', case when p_kind = 'wa' then 'wa'::engage_type else 'form'::engage_type end, coalesce(p_name, ''), 'lead', cid);
  update public.landing_pages set leads = leads + 1, wa_taps = wa_taps + (p_kind = 'wa')::int where id = pg.id;
  return cid;
end $$;

-- ---------------------------------------------------------------------
-- Dashboard: one call for the KPI tiles
-- ---------------------------------------------------------------------
create or replace function public.dashboard_kpis(p_ws uuid, p_from timestamptz default now() - interval '30 days', p_to timestamptz default now())
returns jsonb language sql stable security definer set search_path = public as $$
  with vis as (
    select c.* from public.contacts c
    where c.workspace_id = p_ws and public.is_member(p_ws)
      and (public.sees_all_contacts(p_ws) or c.assignee_id = public.my_member_id(p_ws))
  ),
  l as (select * from vis where created_at between p_from and p_to),
  o as (select o.* from public.orders o join vis on vis.id = o.contact_id where o.status <> 'cancelled' and o.created_at between p_from and p_to)
  select jsonb_build_object(
    'leads',        (select count(*) from l),
    'platforms',    (select count(distinct source) from l),
    'interested',   (select count(*) from l where score >= 50 or stage in ('qualified', 'negotiation', 'won') or temp = 'hot'),
    'assigned',     (select count(*) from l where assignee_id is not null),
    'converted',    (select count(*) from l where stage = 'won' or exists (select 1 from o where o.contact_id = l.id)),
    'orders',       (select count(*) from o),
    'revenue',      (select coalesce(sum(total_inr), 0) from o),
    'unread',       (select coalesce(sum(unread), 0) from vis),
    'followups_due',(select count(*) from public.followups f join vis on vis.id = f.contact_id where f.status in ('scheduled', 'todo') and f.due_at < date_trunc('day', now()) + interval '1 day'),
    'overdue',      (select count(*) from public.followups f join vis on vis.id = f.contact_id where f.status in ('scheduled', 'todo') and f.due_at < now())
  )
$$;
