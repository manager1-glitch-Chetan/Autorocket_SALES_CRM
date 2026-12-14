-- AutoRocket CRM — complete database setup (paste into Supabase → SQL Editor → Run)
-- Migrations 1–7, no sample data.

-- ===================== migrations/20261211000001_schema.sql =====================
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

-- ===================== migrations/20261211000002_functions.sql =====================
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

-- ===================== migrations/20261211000003_rls.sql =====================
-- =====================================================================
--  AutoRocket CRM — Supabase schema (3/4): Row Level Security
--  Rules:
--   • Only members of a workspace can see its data.
--   • Sales / Support see only contacts assigned to them, and the chats,
--     follow-ups, orders and timeline of those contacts.
--   • Owner / Admin / Manager change settings, catalogue, templates,
--     sequences, campaigns, automations, pages and integrations.
--   • Only Owner / Admin delete contacts or manage the team.
-- =====================================================================

do $$ declare t text; begin
  foreach t in array array['plans','profiles','workspaces','workspace_settings','workspace_members','products','faqs','kb_documents','kb_chunks',
    'contacts','messages','contact_events','wa_templates','sequences','sequence_steps','contact_sequences','schedules','followups','orders','order_items',
    'campaigns','campaign_recipients','automations','automation_runs','landing_pages','social_accounts','social_posts','social_engagements','media_assets',
    'integrations','import_reports','calls','notifications','audit_logs','invoices','daily_stats']
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- plans: everyone signed in can read
create policy plans_read on public.plans for select to authenticated using (true);

-- profiles: yourself, and people you work with
create policy profiles_self on public.profiles for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from public.workspace_members a join public.workspace_members b on a.workspace_id = b.workspace_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- users cannot make themselves platform admins
create or replace function public.protect_profile() returns trigger language plpgsql as $$
begin
  if new.is_platform_admin is distinct from old.is_platform_admin and coalesce(auth.role(), '') not in ('service_role') and current_user not in ('postgres', 'supabase_admin') then
    new.is_platform_admin := old.is_platform_admin;
  end if;
  return new;
end $$;
create trigger trg_protect_profile before update on public.profiles for each row execute function public.protect_profile();

-- workspaces
create policy ws_read on public.workspaces for select to authenticated using (public.is_member(id));
create policy ws_update on public.workspaces for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
-- (insert happens through create_workspace(); plan/status changes through billing on the server)

create policy wss_read on public.workspace_settings for select to authenticated using (public.is_member(workspace_id));
create policy wss_write on public.workspace_settings for update to authenticated using (public.is_manager(workspace_id)) with check (public.is_manager(workspace_id));

-- team
create policy wm_read on public.workspace_members for select to authenticated using (public.is_member(workspace_id));
create policy wm_insert on public.workspace_members for insert to authenticated with check (public.is_admin(workspace_id) and role <> 'owner');
create policy wm_update on public.workspace_members for update to authenticated
  using (public.is_admin(workspace_id) or user_id = auth.uid())
  with check (public.is_admin(workspace_id) or (user_id = auth.uid() and role = public.my_role(workspace_id)));
create policy wm_delete on public.workspace_members for delete to authenticated using (public.is_admin(workspace_id) and role <> 'owner');

-- ---------------------------------------------------------------------
-- Generic "workspace data" policies: members read, managers write
-- ---------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['products','faqs','kb_documents','kb_chunks','wa_templates','sequences','schedules','campaigns','automations',
    'landing_pages','social_accounts','social_posts','integrations','media_assets','import_reports','daily_stats']
  loop
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (public.is_member(workspace_id))', t);
    execute format('create policy %1$s_ins on public.%1$s for insert to authenticated with check (public.is_manager(workspace_id))', t);
    execute format('create policy %1$s_upd on public.%1$s for update to authenticated using (public.is_manager(workspace_id)) with check (public.is_manager(workspace_id))', t);
    execute format('create policy %1$s_del on public.%1$s for delete to authenticated using (public.is_manager(workspace_id))', t);
  end loop;
end $$;

-- anyone on the team may upload media and run imports (sales people add leads too)
create policy media_assets_member_ins on public.media_assets for insert to authenticated with check (public.is_member(workspace_id));
create policy import_reports_member_ins on public.import_reports for insert to authenticated with check (public.is_member(workspace_id));

-- sequence steps follow their sequence
create policy seq_steps_read on public.sequence_steps for select to authenticated using (exists (select 1 from public.sequences s where s.id = sequence_id and public.is_member(s.workspace_id)));
create policy seq_steps_write on public.sequence_steps for all to authenticated
  using (exists (select 1 from public.sequences s where s.id = sequence_id and public.is_manager(s.workspace_id)))
  with check (exists (select 1 from public.sequences s where s.id = sequence_id and public.is_manager(s.workspace_id)));

-- ---------------------------------------------------------------------
-- Contacts & everything hanging off a contact
-- ---------------------------------------------------------------------
create policy contacts_read on public.contacts for select to authenticated using (
  public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or assignee_id = public.my_member_id(workspace_id)));
create policy contacts_insert on public.contacts for insert to authenticated with check (public.is_member(workspace_id));
create policy contacts_update on public.contacts for update to authenticated
  using (public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or assignee_id = public.my_member_id(workspace_id)))
  with check (public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or assignee_id = public.my_member_id(workspace_id)));
create policy contacts_delete on public.contacts for delete to authenticated using (public.is_admin(workspace_id));

do $$ declare t text; begin
  foreach t in array array['messages','contact_events','followups','contact_sequences','calls']
  loop
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (public.can_see_contact(contact_id))', t);
    execute format('create policy %1$s_ins on public.%1$s for insert to authenticated with check (public.can_see_contact(contact_id))', t);
    execute format('create policy %1$s_upd on public.%1$s for update to authenticated using (public.can_see_contact(contact_id)) with check (public.can_see_contact(contact_id))', t);
  end loop;
end $$;
create policy followups_del on public.followups for delete to authenticated using (public.can_see_contact(contact_id));
create policy messages_del on public.messages for delete to authenticated using (public.is_admin(workspace_id));

-- orders: visible with their contact (orders without a contact: managers only)
create policy orders_read on public.orders for select to authenticated using (
  public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or (contact_id is not null and public.can_see_contact(contact_id))));
create policy orders_ins on public.orders for insert to authenticated with check (
  public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or (contact_id is not null and public.can_see_contact(contact_id))));
create policy orders_upd on public.orders for update to authenticated
  using (public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or (contact_id is not null and public.can_see_contact(contact_id))))
  with check (public.is_member(workspace_id) and (public.sees_all_contacts(workspace_id) or (contact_id is not null and public.can_see_contact(contact_id))));
create policy orders_del on public.orders for delete to authenticated using (public.is_admin(workspace_id));

create policy order_items_all on public.order_items for all to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id))       -- orders RLS applies inside
  with check (exists (select 1 from public.orders o where o.id = order_id));

-- campaigns recipients / automation runs: managers
create policy camp_rcpt_read on public.campaign_recipients for select to authenticated using (public.is_manager(workspace_id));
create policy camp_rcpt_write on public.campaign_recipients for all to authenticated using (public.is_manager(workspace_id)) with check (public.is_manager(workspace_id));
create policy auto_runs_read on public.automation_runs for select to authenticated using (public.is_member(workspace_id));
create policy auto_runs_ins on public.automation_runs for insert to authenticated with check (public.is_member(workspace_id));

-- social engagements: whole team reads; members can turn a comment into a lead
create policy engage_read on public.social_engagements for select to authenticated using (public.is_member(workspace_id));
create policy engage_write on public.social_engagements for all to authenticated using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));

-- notifications: mine or whole-team ones
create policy notif_read on public.notifications for select to authenticated using (
  public.is_member(workspace_id) and (member_id is null or member_id = public.my_member_id(workspace_id)));
create policy notif_ins on public.notifications for insert to authenticated with check (public.is_member(workspace_id));
create policy notif_upd on public.notifications for update to authenticated using (
  public.is_member(workspace_id) and (member_id is null or member_id = public.my_member_id(workspace_id)));

-- audit & invoices: owner/admin read; writes come from the server (service role)
create policy audit_read on public.audit_logs for select to authenticated using (public.is_admin(workspace_id));
create policy audit_ins on public.audit_logs for insert to authenticated with check (public.is_member(workspace_id) and actor_user_id = auth.uid());
create policy invoices_read on public.invoices for select to authenticated using (public.is_admin(workspace_id));

-- ---------------------------------------------------------------------
-- RPC grants (public page functions are callable without login)
-- ---------------------------------------------------------------------
revoke all on function public.get_public_page(text) from public;
revoke all on function public.submit_page_lead(text, text, text, text, text, text) from public;
grant execute on function public.get_public_page(text) to anon, authenticated;
grant execute on function public.submit_page_lead(text, text, text, text, text, text) to anon, authenticated;
revoke all on function public.create_workspace(text, text, text, text) from public, anon;
grant execute on function public.create_workspace(text, text, text, text) to authenticated;
revoke all on function public.invite_member(uuid, text, text, member_role, text, boolean) from public, anon;
grant execute on function public.invite_member(uuid, text, text, member_role, text, boolean) to authenticated;
revoke all on function public.assign_round_robin(uuid, text) from public, anon;
grant execute on function public.assign_round_robin(uuid, text) to authenticated, service_role;

-- ===================== migrations/20261211000004_realtime_storage.sql =====================
-- =====================================================================
--  AutoRocket CRM — Supabase schema (4/4): realtime, storage, views
-- =====================================================================

-- ---------------------------------------------------------------------
-- Realtime: live inbox, boards and notifications (RLS still applies)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table
  public.messages, public.contacts, public.followups, public.orders, public.notifications, public.social_engagements;

-- full old row on updates so the client can move cards between columns
alter table public.contacts replica identity full;
alter table public.orders replica identity full;

-- ---------------------------------------------------------------------
-- Storage buckets. Every file path starts with the workspace id:
--   kb-docs/{workspace_id}/price-list.pdf
--   media/{workspace_id}/hero.jpg
--   attachments/{workspace_id}/{contact_id}/invoice.pdf
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('kb-docs', 'kb-docs', false, 20971520, array['application/pdf','text/plain','text/csv','text/markdown','application/json',
     'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel',
     'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif']),
  ('attachments', 'attachments', false, 16777216, null)
on conflict (id) do nothing;

create or replace function public.storage_ws(path text) returns uuid
language sql immutable as $$
  select case when split_part(path, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(path, '/', 1)::uuid end
$$;

create policy "members read workspace files" on storage.objects for select to authenticated
  using (bucket_id in ('kb-docs', 'media', 'attachments') and public.is_member(public.storage_ws(name)));
create policy "members upload workspace files" on storage.objects for insert to authenticated
  with check (bucket_id in ('kb-docs', 'media', 'attachments') and public.is_member(public.storage_ws(name)));
create policy "managers replace workspace files" on storage.objects for update to authenticated
  using (bucket_id in ('kb-docs', 'media', 'attachments') and public.is_manager(public.storage_ws(name)));
create policy "managers delete workspace files" on storage.objects for delete to authenticated
  using (bucket_id in ('kb-docs', 'media', 'attachments') and public.is_manager(public.storage_ws(name)));

-- ---------------------------------------------------------------------
-- Views the screens read directly (security_invoker → RLS of the caller)
-- ---------------------------------------------------------------------

-- Inbox list: contact + last message
create or replace view public.v_inbox with (security_invoker = true) as
select c.*, m.dir as last_dir, m.body as last_body, m.created_at as last_at,
       a.name as assignee_name
from public.contacts c
left join lateral (select dir, body, created_at from public.messages x where x.contact_id = c.id and x.dir <> 'note' order by created_at desc limit 1) m on true
left join public.workspace_members a on a.id = c.assignee_id;

-- Orders with customer, platform and who created it (AI vs team)
create or replace view public.v_orders with (security_invoker = true) as
select o.*, c.name as customer_name, c.phone as customer_phone, c.source as platform,
       ca.name as sales_person,
       (o.source in ('WhatsApp AI', 'AI call') or o.source ilike 'campaign%') as by_ai,
       coalesce(cb.name, ca.name, 'Team') as created_by_name
from public.orders o
left join public.contacts c on c.id = o.contact_id
left join public.workspace_members ca on ca.id = c.assignee_id
left join public.workspace_members cb on cb.id = o.created_by;

-- Platform-wise report (Dashboard table)
create or replace view public.v_platform_report with (security_invoker = true) as
select c.workspace_id, c.source as platform,
       count(*) as leads,
       count(*) filter (where c.score >= 50 or c.stage in ('qualified', 'negotiation', 'won') or c.temp = 'hot') as interested,
       count(*) filter (where c.assignee_id is not null) as assigned,
       count(*) filter (where c.stage = 'won' or exists (select 1 from public.orders o where o.contact_id = c.id and o.status <> 'cancelled')) as converted,
       coalesce((select count(*) from public.orders o join public.contacts c2 on c2.id = o.contact_id where c2.workspace_id = c.workspace_id and c2.source = c.source and o.status <> 'cancelled'), 0) as orders,
       coalesce((select sum(o.total_inr) from public.orders o join public.contacts c2 on c2.id = o.contact_id where c2.workspace_id = c.workspace_id and c2.source = c.source and o.status <> 'cancelled'), 0) as revenue_inr
from public.contacts c
group by c.workspace_id, c.source;

-- Sales team performance
create or replace view public.v_team_performance with (security_invoker = true) as
select m.workspace_id, m.id as member_id, m.name, m.role,
       count(c.id) as assigned,
       count(c.id) filter (where c.score >= 50 or c.stage in ('qualified', 'negotiation', 'won') or c.temp = 'hot') as interested,
       count(c.id) filter (where c.stage = 'won') as converted,
       count(c.id) filter (where c.conv_status = 'open') as open_chats,
       coalesce(sum(o.n), 0) as orders,
       coalesce(sum(o.rev), 0) as revenue_inr
from public.workspace_members m
left join public.contacts c on c.assignee_id = m.id
left join lateral (select count(*) as n, sum(total_inr) as rev from public.orders o where o.contact_id = c.id and o.status <> 'cancelled') o on true
group by m.workspace_id, m.id, m.name, m.role;

-- Follow-ups with customer name (Follow-ups page, calendar)
create or replace view public.v_followups with (security_invoker = true) as
select f.*, c.name as customer_name, c.temp as customer_temp, a.name as assignee_name,
       (f.status in ('scheduled', 'todo') and f.due_at < now()) as is_overdue
from public.followups f
join public.contacts c on c.id = f.contact_id
left join public.workspace_members a on a.id = f.assignee_id;

-- ===================== migrations/20261211000005_ai_vector_search.sql =====================
-- =====================================================================
--  AutoRocket CRM — optional: semantic search for the AI knowledge base
--  Needs the pgvector extension (enabled on every Supabase project).
--  Fill kb_chunks.embedding from an Edge Function (e.g. OpenAI
--  text-embedding-3-small = 1536 dimensions) when a document is indexed.
-- =====================================================================

create extension if not exists vector;

alter table public.kb_chunks add column if not exists embedding vector(1536);
create index if not exists kb_chunks_embedding_idx on public.kb_chunks using hnsw (embedding vector_cosine_ops);

create or replace function public.match_knowledge(p_ws uuid, p_embedding vector(1536), p_limit integer default 4, p_min_similarity float default 0.55)
returns table (document text, content text, similarity float)
language sql stable security definer set search_path = public as $$
  select d.name, k.content, 1 - (k.embedding <=> p_embedding) as similarity
  from public.kb_chunks k join public.kb_documents d on d.id = k.document_id
  where k.workspace_id = p_ws and k.embedding is not null
    and (public.is_member(p_ws) or auth.role() = 'service_role')
    and 1 - (k.embedding <=> p_embedding) >= p_min_similarity
  order by k.embedding <=> p_embedding
  limit p_limit
$$;

-- ===================== migrations/20261212000006_app_sync.sql =====================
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

-- ===================== migrations/20261212000007_harden_and_defaults.sql =====================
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
