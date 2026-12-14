# AutoRocket · AI WhatsApp Sales CRM (React + Tailwind CSS)

This is the original single-file `Calling_Agent_Sales.html` app rebuilt as a **Vite + React 18 + Tailwind CSS 3** project.
It works on phones, tablets and desktops.

## Chalane ka tarika (how to run)

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # build ko locally dekhne ke liye
```

## Setup in 3 steps

1. **Database:** create a Supabase project and run `supabase/setup_all.sql` in the SQL Editor (details in `supabase/README.md`).
2. **Keys:** put the Project URL and the **anon public** key in `.env.production` (and `.env` for local runs). Never use the service_role key here.
3. **Deploy:** push to GitHub and import into Vercel (framework *Vite*, `vercel.json` included) — or run `npx vercel --prod` in this folder.
   Then set Supabase → Authentication → URL Configuration → **Site URL** to the live address.

Open the site → **Create an account** → confirm the email → **Set up your business**. The workspace starts empty — add products, contacts and team from the app.

## Folder structure

```
src/
  lib/core.js        business logic from the original: AI agent (intent, scoring, pre-sales),
                     sequences, scheduler, automations, lead auto-assign, integrations, workspace setup
  lib/store.js       hook that re-renders React whenever core calls render()
  lib/cloud.js       Supabase sign-in, load, save (debounced), realtime
  lib/actions.js     shared UI actions (navigation, chat send, drag & drop, theme…)
  components/        UI primitives (Btn, Card, Pill, Seg, Tabs, Table…), charts, WhatsApp bubble,
                     landing-page block renderer, journey tracker, kanban board
  layout/Shell.jsx   sidebar, top bar (search, notifications, account), mobile tab bar
  views/Auth.jsx     sign in, create account, forgot password, set up business
  views/PublicPage.jsx public landing page (?p=slug) that sends leads to the Inbox
  views/client/*     Dashboard, Inbox, Contacts, Contact 360, Leads, Follow-ups, Orders, Conversions,
                     Scheduler, Automations, Campaigns & templates, Landing pages, Page editor,
                     Social posts, AI Agent, Settings
  modals/*           every form/dialog (contact, order, follow-up, template, schedule, sequence,
                     campaign, workflow editor, lead-flow tester, integrations, sheet import, posts…)
```

Styling uses Tailwind utilities plus a few `@apply` component classes in `src/index.css`.
Colours are CSS variables, so light and dark mode work everywhere (moon icon in the top bar).

## Responsive behaviour

- **Desktop (≥ 1281px):** sidebar + 3-column inbox (chats · conversation · customer profile)
- **Tablet (861–1280px):** profile opens as a slide-over panel; boards scroll sideways
- **Mobile (< 861px):** sidebar becomes a drawer, bottom tab bar, inbox opens one chat at a time,
  tables turn into cards (Contacts, Follow-ups), dialogs open as bottom sheets

## Differences from the original

- **AI Calling** was switched off in the original (`CALLING_ON = false`), so it is off here too.
- The **Super-admin console** could not be opened in the original (admin login was disabled), so it is not included.
- The AI writing and image features relied on running inside Claude. Here they use the original's
  **built-in rule-based writer**: Create page with AI, Rewrite block, Ask AI (simple requests), captions.
  *Image Studio* is an image library where you upload pictures.
- Knowledge-base upload reads text from **.txt / .csv / .md / .json / .xlsx** files.
  For PDF and Word files the file is added with a note, because extracting their text needs a server.
- **No real WhatsApp / Meta / payment connection yet.** Replies, follow-ups and campaigns are recorded in the app and the database,
  but sending them on WhatsApp needs the WhatsApp Business API (for example through an Edge Function). Landing-page leads are real.
- There is no sample data and no demo login: every workspace starts empty.
