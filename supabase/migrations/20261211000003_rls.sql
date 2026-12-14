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
