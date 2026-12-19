-- AutoRocket Voice AI: core schema for real calling (Ringg AI) and WhatsApp.
-- Every table is scoped to an organisation and protected by row-level security (RLS).
-- Call records and WhatsApp chats can only be written by the Edge Functions (service role),
-- so the browser can never create a fake call.


-- ---------- organisations and members ----------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now()
);

create table public.memberships (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','manager','executive','analyst','readonly')),
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index on public.memberships (user_id);

-- Helpers used by the policies. SECURITY DEFINER so they can read memberships without recursion.
create or replace function public.is_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships where org_id = p_org and user_id = auth.uid());
$$;

create or replace function public.has_role(p_org uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships where org_id = p_org and user_id = auth.uid() and role = any(p_roles));
$$;

-- Creates an organisation with the caller as its owner (used by sign-up).
create or replace function public.create_org(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_email text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select email into v_email from auth.users where id = auth.uid();
  insert into public.organizations(name) values (trim(p_name)) returning id into v_org;
  insert into public.memberships(org_id, user_id, role, email, full_name)
  values (v_org, auth.uid(), 'owner', v_email, coalesce((select raw_user_meta_data->>'full_name' from auth.users where id = auth.uid()), v_email));
  return v_org;
end $$;
revoke all on function public.create_org(text) from public, anon;
grant execute on function public.create_org(text) to authenticated;

-- ---------- CRM ----------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),   -- E.164, e.g. +919876543210
  email text,
  tags text[] not null default '{}',
  consent boolean not null default false,       -- has this person agreed to be called / messaged?
  consent_source text,                          -- where the consent came from (form, call, import…)
  consent_at timestamptz,
  dnd boolean not null default false,           -- do-not-disturb: never call or message
  created_at timestamptz not null default now(),
  unique (org_id, phone)
);

-- ---------- Ringg inventory (synced from Ringg by the ringg-sync function) ----------
create table public.ringg_agents (
  id text primary key,                          -- Ringg agent id
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  agent_type text,                              -- inbound | outbound | outbound_inbound | whatsapp
  versions jsonb not null default '[]',
  webhooks_registered_at timestamptz,
  synced_at timestamptz not null default now()
);
create index on public.ringg_agents (org_id);

create table public.ringg_numbers (
  id text primary key,                          -- Ringg from_number_id
  org_id uuid not null references public.organizations(id) on delete cascade,
  number text not null,
  agent_id text,
  is_inbound_enabled boolean,
  is_test_number boolean,
  provider text,
  display_name text,
  synced_at timestamptz not null default now()
);
create index on public.ringg_numbers (org_id);

-- ---------- calls (written only by Edge Functions) ----------
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  ringg_call_id text unique,
  contact_id uuid references public.contacts(id) on delete set null,
  agent_id text,
  agent_name text,
  direction text,                               -- outbound | inbound | webcall
  status text not null default 'registered',    -- registered, ongoing, retry, error, completed, failed, cancelled, forwarded
  sub_status text,
  callee_name text,
  from_number text,
  to_number text,
  duration_sec integer,
  cost numeric(12,4),
  transcript jsonb,                             -- [{bot:"…"},{user:"…"}]
  recording_url text,                           -- expires after ~1 day; refresh with ringg-call-details
  analysis jsonb,                               -- platform analysis (summary, classification, callback…)
  client_analysis jsonb,                        -- your custom analysis keys
  summary text,
  callback_requested boolean,
  last_event text,
  placed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.calls (org_id, created_at desc);

-- ---------- WhatsApp chats (written only by Edge Functions) ----------
create table public.wa_chats (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  ringg_chat_id text unique,
  message_id text,
  agent_id text,
  contact_id uuid references public.contacts(id) on delete set null,
  to_number text not null,
  template_name text,
  status text not null default 'sent',
  transcript jsonb,
  sent_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.wa_chats (org_id, created_at desc);

-- ---------- follow-ups created from call analysis ----------
create table public.callbacks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  call_id uuid references public.calls(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  requested_time text,                          -- as the caller said it / as Ringg extracted it
  status text not null default 'open' check (status in ('open','done','cancelled')),
  created_at timestamptz not null default now(),
  unique (call_id)
);

-- ---------- raw webhook log (service role only, used for dedupe and replay) ----------
create table public.webhook_events (
  id bigserial primary key,
  source text not null default 'ringg',
  event_type text not null,
  entity_id text not null,                      -- call_id or chat_id
  org_id uuid references public.organizations(id) on delete set null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text,
  unique (source, event_type, entity_id)
);

create table public.audit_log (
  id bigserial primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid,
  action text not null,
  details jsonb,
  at timestamptz not null default now()
);
create index on public.audit_log (org_id, at desc);

-- ---------- row-level security ----------
alter table public.organizations  enable row level security;
alter table public.memberships    enable row level security;
alter table public.contacts       enable row level security;
alter table public.ringg_agents   enable row level security;
alter table public.ringg_numbers  enable row level security;
alter table public.calls          enable row level security;
alter table public.wa_chats       enable row level security;
alter table public.callbacks      enable row level security;
alter table public.webhook_events enable row level security;   -- no policies: service role only
alter table public.audit_log      enable row level security;

create policy org_read on public.organizations for select to authenticated using (public.is_member(id));
create policy org_update on public.organizations for update to authenticated
  using (public.has_role(id, array['owner','admin'])) with check (public.has_role(id, array['owner','admin']));

create policy mem_read on public.memberships for select to authenticated using (public.is_member(org_id));
create policy mem_manage on public.memberships for all to authenticated
  using (public.has_role(org_id, array['owner','admin'])) with check (public.has_role(org_id, array['owner','admin']) and role <> 'owner');

create policy contacts_read on public.contacts for select to authenticated using (public.is_member(org_id));
create policy contacts_write on public.contacts for insert to authenticated
  with check (public.has_role(org_id, array['owner','admin','manager','executive']));
create policy contacts_update on public.contacts for update to authenticated
  using (public.has_role(org_id, array['owner','admin','manager','executive']))
  with check (public.has_role(org_id, array['owner','admin','manager','executive']));
create policy contacts_delete on public.contacts for delete to authenticated
  using (public.has_role(org_id, array['owner','admin','manager']));

create policy agents_read  on public.ringg_agents  for select to authenticated using (public.is_member(org_id));
create policy numbers_read on public.ringg_numbers for select to authenticated using (public.is_member(org_id));
create policy calls_read   on public.calls         for select to authenticated using (public.is_member(org_id));
create policy wa_read      on public.wa_chats      for select to authenticated using (public.is_member(org_id));
create policy audit_read   on public.audit_log     for select to authenticated using (public.has_role(org_id, array['owner','admin']));

create policy cb_read on public.callbacks for select to authenticated using (public.is_member(org_id));
create policy cb_update on public.callbacks for update to authenticated
  using (public.has_role(org_id, array['owner','admin','manager','executive']))
  with check (public.has_role(org_id, array['owner','admin','manager','executive']));

-- keep updated_at fresh
create or replace function public.touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger calls_touch before update on public.calls for each row execute function public.touch();
create trigger wa_touch before update on public.wa_chats for each row execute function public.touch();

-- live updates in the app
alter publication supabase_realtime add table public.calls, public.wa_chats, public.callbacks;
