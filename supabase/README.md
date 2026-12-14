# AutoRocket CRM — Supabase backend

This folder has the full database for the app: tables, security rules (RLS), triggers, realtime and file storage. There is no sample data: every workspace starts empty.

## Setup (10 minutes)

1. Create a free project on [supabase.com](https://supabase.com). The region closest to India is **Mumbai (ap-south-1)**.
2. Open **SQL Editor**, paste the whole of **`setup_all.sql`** and press **Run**. It contains every migration (1–7), in order.
   (Or run the files in `migrations/` one by one. With the Supabase CLI: `supabase link` → `supabase db push`.)
3. **Authentication → URL Configuration**: set **Site URL** to your live address (for example `https://autorocket-crm.vercel.app`) and add it under *Redirect URLs*, so confirmation and password-reset emails open your app.
4. **Project Settings → API**: copy the Project URL and the **anon public** key into `.env` (local) or the Vercel environment variables:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   Never put the **service_role** key in the frontend.
5. Open the app → **Create an account** → **Set up your business**.
   Everything you do in the app is saved to these tables from then on.

### How the app saves data
* `src/lib/cloud.js` loads the whole workspace at sign-in and writes every change back about a second later (only the records that changed).
  The badge in the top bar shows **Saving… / Saved / Offline**; failed saves are retried automatically.
* Each row keeps the app's own record in the `extra` column, and the normal columns are filled too — so RLS, reports and the SQL views work on real data.
* Rows created outside the app (a landing-page lead, an Edge Function, SQL) have no `extra` and are converted from their columns.
* Realtime: new messages, contacts, follow-ups, orders and team changes from other devices show up live.
* Team: people added in **Settings → Team** are saved as invited members. When they create an account with that email they are linked automatically; sales people see only the leads assigned to them.
* Public landing pages: a published page is live at `https://<your-site>/?p=<slug>` (also `/p/<slug>` on Vercel). Form fills create a contact and an Inbox message through `submit_page_lead`.

## Tables

| Area | Tables |
|---|---|
| Platform | `plans`, `workspaces` (one per business), `workspace_settings` (agent, scoring, routing, capture, business profile…), `profiles`, `workspace_members` (team + roles) |
| Leads & chat | `contacts`, `messages`, `contact_events` (timeline), `contact_sequences` |
| Follow-up | `followups`, `sequences`, `sequence_steps`, `schedules`, `wa_templates` |
| Sales | `products`, `orders`, `order_items` (number and totals set by trigger) |
| Marketing | `campaigns`, `campaign_recipients`, `landing_pages`, `social_accounts`, `social_posts`, `social_engagements`, `media_assets` |
| Automation | `automations`, `automation_runs` |
| AI knowledge | `kb_documents`, `kb_chunks` (full-text search; optional pgvector embeddings), `faqs` |
| Integrations | `integrations` (Website, Facebook, Instagram, WhatsApp, IndiaMART, JustDial, Google Sheet…), `import_reports` |
| Other | `calls` (for when AI calling comes back), `notifications`, `audit_logs`, `invoices`, `daily_stats` |

Report views: `v_inbox`, `v_orders` (AI vs team), `v_platform_report`, `v_team_performance`, `v_followups`.

## Security (RLS)

| Role | Can see | Can change |
|---|---|---|
| Owner / Admin | the whole workspace | everything, plus the team and deleting contacts |
| Manager | the whole workspace | settings, catalogue, templates, campaigns, automations, pages |
| Sales / Support | **only contacts assigned to them**, with their chats, follow-ups and orders | their own leads, messages, follow-ups and orders. A lead they add is assigned to them. |
| Not a member | nothing | nothing |
| Public (no login) | only `get_public_page(slug)` | only `submit_page_lead(...)` — a landing page form creates the lead and message |

## Triggers and RPCs

- **Sign-up:** creates a profile and links any pending invite with the same email.
- `create_workspace()` creates the workspace, its settings, the owner, social accounts and integration rows.
- `invite_member()` checks the plan's user limit.
- `assign_round_robin(contact)` assigns the lead to the next sales person, in turn, and writes it to the timeline.
- **New message:** updates the contact's `last_message_at`, `unread` and AI usage.
- **Stage, hot or assignee changes:** written to the timeline automatically.
- **Orders:** the `ORD-1001…` number, subtotal, discount, GST and total are calculated. A new order marks the contact Won.
- `dashboard_kpis(ws, from, to)` returns all the dashboard tiles in one call. It respects the sales-person filter.
- `search_knowledge(ws, query)` searches the knowledge base. `match_knowledge()` does vector search (migration 5).

## Files (Storage)

Buckets: `kb-docs` (private), `media` (public images for pages and posts), `attachments` (private).
Every path must start with the workspace id: `media/{workspace_id}/hero.jpg`. Only members of that workspace can upload or read.

## Not included yet (needs server code)

Sending real WhatsApp messages (Meta Cloud API), receiving webhooks, real AI replies (OpenAI or Claude API), sending due follow-ups on time, and payments.
These go in **Supabase Edge Functions**, using the service role key, and write to the same tables. Tokens and API keys go in Supabase Vault; `integrations.secret_id` and `social_accounts.token_secret_id` hold the reference.
