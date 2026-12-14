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
