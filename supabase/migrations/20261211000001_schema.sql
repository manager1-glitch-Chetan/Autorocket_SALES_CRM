-- =====================================================================
--  AutoRocket CRM — Supabase schema (1/4): tables, types, indexes
--  Multi-tenant: every business row belongs to a workspace.
--  Run the migrations in order (Supabase SQL Editor or `supabase db push`).
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type workspace_status   as enum ('trial', 'active', 'suspended', 'cancelled');
create type member_role        as enum ('owner', 'admin', 'manager', 'sales', 'support', 'claims');
create type member_status      as enum ('invited', 'active', 'disabled');
create type lead_stage         as enum ('new', 'interested', 'qualified', 'negotiation', 'won', 'lost');
create type lead_temp          as enum ('hot', 'warm', 'cold');
create type set_mode           as enum ('auto', 'manual');
create type reply_mode         as enum ('ai', 'hybrid', 'human');
create type conv_status        as enum ('open', 'resolved');
create type lead_priority      as enum ('High', 'Medium', 'Low');
create type chat_channel       as enum ('whatsapp', 'instagram', 'facebook', 'sms', 'email', 'web');
create type msg_dir            as enum ('in', 'out', 'ai', 'note');
create type msg_status         as enum ('queued', 'sending', 'sent', 'delivered', 'read', 'failed');
create type fu_type            as enum ('whatsapp', 'call', 'visit', 'payment', 'demo', 'task', 'email');
create type fu_status          as enum ('scheduled', 'todo', 'queued', 'sending', 'sent', 'delivered', 'read', 'calling', 'done', 'failed', 'cancelled');
create type order_status       as enum ('new', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled');
create type pay_status         as enum ('Pending', 'Partial', 'Paid', 'Refunded');
create type tpl_category       as enum ('Marketing', 'Utility', 'Authentication');
create type tpl_status         as enum ('draft', 'review', 'approved', 'rejected', 'paused');
create type schedule_repeat    as enum ('once', 'daily', 'weekly', 'monthly', 'event');
create type campaign_status    as enum ('draft', 'scheduled', 'running', 'completed', 'paused', 'failed');
create type automation_status  as enum ('draft', 'active', 'paused', 'error');
create type run_status         as enum ('success', 'failed', 'skipped');
create type page_status        as enum ('draft', 'published');
create type post_status        as enum ('scheduled', 'published', 'failed');
create type social_platform    as enum ('instagram', 'facebook', 'whatsapp', 'linkedin', 'google', 'youtube', 'web');
create type engage_type        as enum ('like', 'comment', 'dm', 'form', 'wa');
create type doc_status         as enum ('uploading', 'processing', 'indexed', 'failed');
create type invoice_status     as enum ('draft', 'due', 'paid', 'overdue', 'void');

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

-- last 10 digits of an Indian mobile number, used for duplicate checks
create or replace function public.phone_key(p text) returns text
language sql immutable as $$ select nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10), '') $$;

-- ---------------------------------------------------------------------
-- Platform: plans, workspaces (tenants), people
-- ---------------------------------------------------------------------
create table public.plans (
  id            text primary key,                 -- 'starter' | 'growth' | 'pro'
  name          text not null,
  price_inr     integer not null default 0,       -- per month
  max_users     integer not null default 2,
  max_contacts  integer not null default 1000,
  max_ai_replies integer not null default 2000,
  max_call_mins integer not null default 0,
  max_pages     integer not null default 2,
  modules       text[] not null default '{}',
  color         text not null default '#2563EB',
  sort          integer not null default 0,
  created_at    timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       citext,
  phone       text,
  avatar_url  text,
  is_platform_admin boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  business    text not null,
  owner_name  text not null default '',
  email       citext,
  phone       text,
  city        text default 'Raipur',
  industry    text,
  plan_id     text not null default 'starter' references public.plans (id),
  status      workspace_status not null default 'trial',
  trial_ends_at timestamptz default (now() + interval '14 days'),
  renews_at   timestamptz,
  is_sample   boolean not null default false,
  modules     jsonb not null default '{"ai":true,"campaigns":true,"marketing":true,"analytics":true}',
  usage       jsonb not null default '{"contacts":0,"ai":0,"mins":0,"pages":0,"users":1}',
  order_seq   integer not null default 1001,      -- next order number (ORD-1001 …)
  round_robin integer not null default 0,         -- lead auto-assign pointer
  notes       text default '',
  last_login_at timestamptz,
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- one row per workspace: the settings blobs the app edits as a whole
create table public.workspace_settings (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  biz          jsonb not null default '{}',   -- name, industry, address, city, gstin, website, email, hours[]
  agent        jsonb not null default '{}',   -- AI agent: name, live, role, sells, tone[], langs[], can{}, cannot{}, threshold, replyLen, blocked, behaviour, preset
  scoring      jsonb not null default '{"hot":70,"warm":40,"decay":3,"decayPts":10,"pts":{}}',
  routing      jsonb not null default '{"on":true,"greet":true,"when":"ready","minScore":50,"msg":""}',
  capture      jsonb not null default '{}',   -- social lead-capture rules
  followup     jsonb not null default '{"fuDefault":"auto","defaultSeq":null}',
  notif_prefs  jsonb not null default '{}',
  voice        jsonb not null default '{}',   -- AI calling (switched off in this build)
  dialer       jsonb not null default '{}',
  onboarding   jsonb not null default '{}',   -- checklist flags (wa, prod, kb, test, page, team)
  updated_at   timestamptz not null default now()
);

-- team members. user_id is null until an invited person signs up / gets a login
create table public.workspace_members (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid references auth.users (id) on delete set null,
  name         text not null,
  role         member_role not null default 'sales',
  status       member_status not null default 'invited',
  email        citext,
  phone        text,                          -- shared with customers on auto-assign
  gets_leads   boolean not null default false, -- included in round-robin
  is_online    boolean not null default false,
  invited_at   timestamptz not null default now(),
  joined_at    timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (workspace_id, user_id),
  unique (workspace_id, email)
);
create index on public.workspace_members (user_id);

-- ---------------------------------------------------------------------
-- Catalogue & knowledge
-- ---------------------------------------------------------------------
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  category     text not null default 'General',
  price_inr    numeric(12,2) not null default 0,
  unit         text default '',
  description  text default '',
  keywords     text[] not null default '{}',
  is_active    boolean not null default true,
  sort         integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.products (workspace_id);

create table public.faqs (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  question     text not null,
  answer       text not null,
  sort         integer not null default 0,
  created_at   timestamptz not null default now()
);
create index on public.faqs (workspace_id);

create table public.kb_documents (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  file_type    text not null default 'txt',
  size_bytes   bigint,
  storage_path text,                          -- kb-docs/{workspace_id}/…
  status       doc_status not null default 'indexed',
  error        text,
  uploaded_by  uuid references public.workspace_members (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index on public.kb_documents (workspace_id);

create table public.kb_chunks (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  document_id  uuid not null references public.kb_documents (id) on delete cascade,
  idx          integer not null,
  content      text not null,
  tsv          tsvector generated always as (to_tsvector('simple', content)) stored,
  created_at   timestamptz not null default now()
);
create index on public.kb_chunks (document_id, idx);
create index on public.kb_chunks using gin (tsv);
create index on public.kb_chunks (workspace_id);

-- ---------------------------------------------------------------------
-- Contacts / leads, conversation, timeline
-- ---------------------------------------------------------------------
create table public.contacts (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  name           text not null,
  phone          text,
  phone_key      text generated always as (public.phone_key(phone)) stored,
  email          citext,
  company        text,
  city           text,
  lang           text default 'Hinglish',
  channel        chat_channel not null default 'whatsapp',
  handle         text,                        -- Instagram / Facebook handle
  source         text not null default 'Manual', -- Website, Facebook Page, Instagram, IndiaMART, …
  interest       text,
  budget         text,
  value_inr      numeric(12,2) not null default 0,
  priority       lead_priority not null default 'Medium',
  tags           text[] not null default '{}',
  stage          lead_stage not null default 'new',
  score          smallint not null default 10 check (score between 0 and 100),
  temp           lead_temp not null default 'cold',
  temp_mode      set_mode not null default 'auto',
  reply_mode     reply_mode not null default 'ai',
  conv_status    conv_status not null default 'open',
  unread         integer not null default 0,
  dnd            boolean not null default false,
  -- follow-up automation
  fu_mode        set_mode not null default 'auto',
  fu_sequence_id uuid,                        -- fk added after sequences table
  -- people
  owner_id       uuid references public.workspace_members (id) on delete set null,
  assignee_id    uuid references public.workspace_members (id) on delete set null,
  assigned_at    timestamptz,                 -- set when auto-assigned to a sales person
  -- AI state
  summary        text default '',             -- AI memory
  notes          text default '',
  pending_order  jsonb,
  last_decision  jsonb,                       -- last AI JSON decision
  presales       jsonb not null default '{}', -- pre-sales step/ask/objection counters
  presales_converted_at timestamptz,
  last_message_at timestamptz,
  last_inbound_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index contacts_ws_phone_uq on public.contacts (workspace_id, phone_key) where phone_key is not null;
create index on public.contacts (workspace_id, last_message_at desc);
create index on public.contacts (workspace_id, stage);
create index on public.contacts (workspace_id, temp);
create index on public.contacts (workspace_id, source);
create index on public.contacts (assignee_id);
create index on public.contacts using gin (tags);
create index contacts_name_trgm on public.contacts using gin (name gin_trgm_ops);

create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id   uuid not null references public.contacts (id) on delete cascade,
  dir          msg_dir not null,
  body         text not null default '',
  status       msg_status,
  attachment   jsonb,                         -- {name,type,size,storage_path}
  meta         jsonb,                         -- AI: intent, score, temp, product, sources, conf; SCHEDULED source
  author_id    uuid references public.workspace_members (id) on delete set null, -- team reply / note
  external_id  text,                          -- WhatsApp / Meta message id
  created_at   timestamptz not null default now()
);
create index on public.messages (contact_id, created_at);
create index on public.messages (workspace_id, created_at desc);
create unique index messages_external_uq on public.messages (workspace_id, external_id) where external_id is not null;

create table public.contact_events (            -- timeline
  id           bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id   uuid not null references public.contacts (id) on delete cascade,
  text         text not null,
  is_warning   boolean not null default false,
  actor_id     uuid references public.workspace_members (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index on public.contact_events (contact_id, created_at desc);

-- ---------------------------------------------------------------------
-- WhatsApp templates, sequences, schedules, follow-ups
-- ---------------------------------------------------------------------
create table public.wa_templates (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null check (name ~ '^[a-z0-9_]{3,60}$'),
  category     tpl_category not null default 'Marketing',
  language     text not null default 'Hindi',
  status       tpl_status not null default 'draft',
  header       jsonb not null default '{"type":"none","text":""}',
  body         text not null,
  footer       text default '',
  buttons      jsonb not null default '[]',    -- [{type:'quick'|'url'|'phone', text, value}]
  var_map      jsonb not null default '{}',    -- {"1":"name","2":"interest","3":"custom:…"}
  stats        jsonb not null default '{"sent":0,"read":0,"replied":0}',
  meta_template_id text,
  rejected_reason text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (workspace_id, name)
);

create table public.sequences (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  trigger      text not null,                  -- lead_interested, lead_hot, renewal_due, lead_cold, order_delivered …
  is_active    boolean not null default true,
  runs         integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.sequences (workspace_id);

create table public.sequence_steps (
  id           uuid primary key default gen_random_uuid(),
  sequence_id  uuid not null references public.sequences (id) on delete cascade,
  position     integer not null,
  wait         integer not null default 1,
  unit         text not null default 'day' check (unit in ('min', 'hour', 'day')),
  at_time      time,                           -- for unit = day
  channel      text not null default 'whatsapp' check (channel in ('whatsapp', 'call')),
  template_name text,
  body         text default '',
  unique (sequence_id, position)
);

alter table public.contacts
  add constraint contacts_fu_sequence_fk foreign key (fu_sequence_id) references public.sequences (id) on delete set null;

create table public.contact_sequences (           -- which sequences a contact has started
  contact_id   uuid not null references public.contacts (id) on delete cascade,
  sequence_id  uuid not null references public.sequences (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  started_at   timestamptz not null default now(),
  primary key (contact_id, sequence_id)
);

create table public.schedules (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  template_name text not null,
  var_map      jsonb,
  audience     jsonb not null default '{"type":"all","value":""}', -- {type: all|temp|stage|tag|contacts|event, value, src[], ch[], assign}
  repeat       schedule_repeat not null default 'once',
  days         smallint[] not null default '{}', -- weekly: 0=Sun … 6=Sat
  at_time      time not null default '10:00',
  on_date      date,
  month_day    smallint check (month_day between 1 and 28),
  event        text,
  delay_days   integer not null default 0,
  is_active    boolean not null default true,
  sent_count   integer not null default 0,
  last_run_at  timestamptz,
  next_run_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.schedules (workspace_id);
create index on public.schedules (next_run_at) where is_active;

create table public.followups (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id   uuid not null references public.contacts (id) on delete cascade,
  due_at       timestamptz not null,
  type         fu_type not null default 'whatsapp',
  caller       text check (caller in ('ai', 'team')),
  body         text not null default '',
  template_name text,
  status       fu_status not null default 'scheduled',
  mode         set_mode not null default 'auto',
  priority     lead_priority not null default 'Medium',
  assignee_id  uuid references public.workspace_members (id) on delete set null,
  source       text not null default 'Manual',  -- 'Sequence: …', 'AI · pre-sales', 'Auto-assign', 'Manual form · Chetan'
  sequence_id  uuid references public.sequences (id) on delete set null,
  schedule_id  uuid references public.schedules (id) on delete set null,
  outcome      text,
  notes        text default '',
  error        text,
  attempts     integer not null default 0,
  sent_at      timestamptz,
  created_by   uuid references public.workspace_members (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.followups (workspace_id, due_at);
create index on public.followups (contact_id);
create index followups_due_idx on public.followups (due_at) where status in ('scheduled', 'todo');

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------
create table public.orders (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  number       text not null,                  -- ORD-1001 (set by trigger)
  contact_id   uuid references public.contacts (id) on delete set null,
  status       order_status not null default 'new',
  source       text not null default 'Manual', -- Manual | WhatsApp AI | AI call | Campaign: …
  created_by   uuid references public.workspace_members (id) on delete set null,
  pay_status   pay_status not null default 'Pending',
  pay_method   text default 'UPI',
  paid_inr     numeric(12,2) not null default 0,
  discount     numeric(12,2) not null default 0,
  discount_type text not null default '₹' check (discount_type in ('₹', '%')),
  charge_inr   numeric(12,2) not null default 0, -- delivery / installation
  add_gst      boolean not null default false,
  subtotal_inr numeric(12,2) not null default 0, -- maintained by trigger
  total_inr    numeric(12,2) not null default 0, -- maintained by trigger
  deliver_on   date,
  address      text default '',
  notes        text default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (workspace_id, number)
);
create index on public.orders (workspace_id, created_at desc);
create index on public.orders (contact_id);

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  name         text not null,
  qty          numeric(10,2) not null default 1 check (qty > 0),
  price_inr    numeric(12,2) not null default 0,
  position     integer not null default 0
);
create index on public.order_items (order_id);

-- ---------------------------------------------------------------------
-- Campaigns
-- ---------------------------------------------------------------------
create table public.campaigns (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  template_name text not null,
  audience     jsonb not null default '{"type":"all"}',
  status       campaign_status not null default 'scheduled',
  send_at      timestamptz,
  total        integer not null default 0,
  sent         integer not null default 0,
  delivered    integer not null default 0,
  read         integer not null default 0,
  replied      integer not null default 0,
  orders       integer not null default 0,
  created_by   uuid references public.workspace_members (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.campaigns (workspace_id, created_at desc);

create table public.campaign_recipients (
  campaign_id  uuid not null references public.campaigns (id) on delete cascade,
  contact_id   uuid not null references public.contacts (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  channel      chat_channel not null default 'whatsapp',
  status       msg_status not null default 'queued',
  external_id  text,
  error        text,
  updated_at   timestamptz not null default now(),
  primary key (campaign_id, contact_id)
);

-- ---------------------------------------------------------------------
-- Automations
-- ---------------------------------------------------------------------
create table public.automations (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  description  text default '',
  status       automation_status not null default 'draft',
  trigger      text not null,                  -- lead_created, lead_assigned, lead_hot, message_in, tag_added, order_status, …
  conditions   jsonb not null default '[]',    -- [{f, op, v}]
  actions      jsonb not null default '[]',    -- [{type, val}]
  frequency    text not null default 'realtime',
  runs         integer not null default 0,
  last_run_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.automations (workspace_id, trigger) where status = 'active';

create table public.automation_runs (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  automation_id uuid references public.automations (id) on delete set null,
  contact_id   uuid references public.contacts (id) on delete set null,
  target       text,
  status       run_status not null,
  steps        text[] not null default '{}',
  error        text,
  is_test      boolean not null default false,
  created_at   timestamptz not null default now()
);
create index on public.automation_runs (workspace_id, created_at desc);

-- ---------------------------------------------------------------------
-- Marketing: landing pages, social, media
-- ---------------------------------------------------------------------
create table public.landing_pages (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null,
  slug         text not null check (slug ~ '^[a-z0-9-]{1,80}$'),
  status       page_status not null default 'draft',
  theme        jsonb not null default '{"color":"#2563EB","font":"Outfit"}',
  product_id   uuid references public.products (id) on delete set null,
  blocks       jsonb not null default '[]',    -- [{id,type,…fields}] rendered by LpBlock
  views        integer not null default 0,
  leads        integer not null default 0,
  wa_taps      integer not null default 0,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (slug)                                 -- public URL: autorocket.site/{slug}
);
create index on public.landing_pages (workspace_id);

create table public.social_accounts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  platform     social_platform not null,
  label        text not null default 'Not connected', -- @handle / page name
  connected    boolean not null default false,
  external_id  text,
  token_secret_id uuid,                        -- id in supabase vault (never store raw tokens here)
  connected_at timestamptz,
  unique (workspace_id, platform)
);

create table public.social_posts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  page_id      uuid references public.landing_pages (id) on delete set null,
  platform     social_platform not null,
  caption      text not null default '',
  creative     jsonb not null default '{}',    -- headline, price, emoji, style, sub, color, img, plain
  status       post_status not null default 'scheduled',
  publish_at   timestamptz not null default now(),
  boost        jsonb not null default '{"on":false,"budget":500,"days":5}',
  stats        jsonb not null default '{"reach":0,"likes":0,"comments":0,"shares":0,"clicks":0,"leads":0}',
  external_id  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.social_posts (workspace_id, publish_at desc);

create table public.social_engagements (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  post_id      uuid references public.social_posts (id) on delete set null,
  page_id      uuid references public.landing_pages (id) on delete set null,
  platform     social_platform not null default 'web',
  type         engage_type not null,
  name         text not null default '',
  handle       text,
  body         text,
  like_count   integer not null default 1,
  status       text not null default 'new' check (status in ('new', 'lead', 'replied', 'hidden')),
  reply        text,
  contact_id   uuid references public.contacts (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index on public.social_engagements (workspace_id, created_at desc);

create table public.media_assets (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  storage_path text not null,                  -- media/{workspace_id}/…
  caption      text default '',
  mime_type    text,
  created_by   uuid references public.workspace_members (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index on public.media_assets (workspace_id);

-- ---------------------------------------------------------------------
-- Lead-source integrations & imports
-- ---------------------------------------------------------------------
create table public.integrations (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  kind         text not null,                  -- website, fbpage, instagram, whatsapp, gads, youtube, indiamart, linkedin, justdial, gsheet
  enabled      boolean not null default false,
  config       jsonb not null default '{}',    -- non-secret settings only
  secret_id    uuid,                           -- supabase vault id for API keys
  webhook_secret text default encode(gen_random_bytes(12), 'hex'),
  last_sync_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (workspace_id, kind)
);

create table public.import_reports (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  file_name    text not null,
  total        integer not null default 0,
  imported     integer not null default 0,
  duplicates   integer not null default 0,
  errors       integer not null default 0,
  format_error text,
  rows         jsonb not null default '[]',    -- [{row,name,phone,st,why}]
  created_by   uuid references public.workspace_members (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index on public.import_reports (workspace_id, created_at desc);

-- ---------------------------------------------------------------------
-- AI calls (feature is switched off in the app, kept for later)
-- ---------------------------------------------------------------------
create table public.calls (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  contact_id   uuid references public.contacts (id) on delete set null,
  direction    text not null default 'out' check (direction in ('in', 'out')),
  agent        text,
  started_at   timestamptz not null default now(),
  duration_sec integer not null default 0,
  outcome      text,
  purpose      text,
  transcript   jsonb not null default '[]',
  summary      text,
  sentiment    text,
  extracted    jsonb not null default '{}',
  next_step    jsonb,
  attempt      integer not null default 1,
  recording_path text
);
create index on public.calls (workspace_id, started_at desc);

-- ---------------------------------------------------------------------
-- Notifications, audit, billing, daily stats
-- ---------------------------------------------------------------------
create table public.notifications (
  id           bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  member_id    uuid references public.workspace_members (id) on delete cascade, -- null = whole team
  body_html    text not null,
  kind         text,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on public.notifications (workspace_id, created_at desc);

create table public.audit_logs (
  id           bigint generated always as identity primary key,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  actor_name   text,
  action       text not null,
  details      jsonb,
  created_at   timestamptz not null default now()
);
create index on public.audit_logs (workspace_id, created_at desc);

create table public.invoices (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  number       text not null unique,
  plan_id      text references public.plans (id),
  amount_inr   numeric(12,2) not null,
  gst_inr      numeric(12,2) not null default 0,
  status       invoice_status not null default 'due',
  period_start date,
  period_end   date,
  issued_at    timestamptz not null default now(),
  paid_at      timestamptz,
  payment_ref  text
);
create index on public.invoices (workspace_id, issued_at desc);

create table public.daily_stats (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  day          date not null,
  conversations integer not null default 0,
  leads        integer not null default 0,
  qualified    integer not null default 0,
  won          integer not null default 0,
  revenue_inr  numeric(14,2) not null default 0,
  primary key (workspace_id, day)
);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['profiles','workspaces','workspace_settings','workspace_members','products','contacts','wa_templates',
    'sequences','schedules','followups','orders','campaigns','automations','landing_pages','social_posts','integrations']
  loop execute format('create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t); end loop;
end $$;
