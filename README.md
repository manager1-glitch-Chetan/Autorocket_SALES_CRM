# AutoRocket Voice AI: React + Tailwind

The AutoRocket AI calling and CRM dashboard, rebuilt as a React 18 app with Tailwind CSS 3 and Vite.
Every screen from the HTML version is here as its own component, with the same sample data.

## Real calls and WhatsApp (Supabase + Ringg AI)

The app can now place real AI calls and send auto-reply WhatsApp messages through Ringg AI, with data in Supabase.
See **SETUP-SUPABASE-RINGG.md** for the steps. In short:

- `supabase/migrations/` — tables plus row-level security
- `supabase/functions/` — `ringg-call`, `ringg-whatsapp`, `ringg-sync`, `ringg-call-details`, `ringg-webhook`
- `src/lib/supabase.js` and `src/pages/Ringg.jsx` — login and the "Real calls & WhatsApp" page
- With no `.env`, the app stays in demo mode with sample data.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build locally
```

Node 18 or newer. The build in `dist/` is a static site: upload it to Vercel, Netlify, S3, or any web server.

## Folder structure

```
src/
  main.jsx               entry: StoreProvider + App
  App.jsx                hash router, page map, campaign dialer simulation
  store.jsx              app state (immer), localStorage persistence, toasts, routing, audit()
  index.css              Tailwind layers + small component classes (.btn, .card, .chip, .input …)
  guide.css              styles for the Developer guide page
  lib/
    core.js              sample data (seed), constants, date and format helpers
    logic.js             roles and permissions, navigation, lead scoring, knowledge-base search,
                         follow-up rules, agent tools, AI prompts
    agent.js             agentReply(): one turn of an AI agent with tools
    claude.js            optional AI services (Claude, voice, mic, downloads)
    files.js             CSV parsing, PDF/DOCX/XLSX text extraction, file downloads
  components/
    Layout.jsx           dark navy sidebar, top bar, role switcher, read-only lock
    Auth.jsx             login, sign-up, organisation setup
    TestConsole.jsx      live test call: typing or mic, spoken replies, latency, AI report
    ScoreBars.jsx        call score bars
    ui.jsx               Chip, Kpi, KpiGrid, Card, Bar, HBar, Tabs, Seg, DataTable (responsive), Icon, Logo
  pages/                 one file per screen (28 pages)
    Dashboard, Live, Analytics, Agents, KnowledgeBase, Voices, Campaigns, Queue, Inbound,
    Dialer, Transfers, Contacts, Leads, FollowUps, Appointments, Calls, Executives, Team,
    Workflows, Developers, Providers, CrmSync, WhatsApp, Billing, Usage, Settings, Admin, Guide
```

## How state works

- All data lives in one object (`st`) in `store.jsx`, saved to `localStorage` under `autorocket-react-v4`.
- Change it with `up(draft => { ... })` (immer), for example `up(d => { d.leads[0].stage = 'Won' })`.
- `useStore()` gives `{ st, up, get, eph, setE, toast, go, page }`. `eph` holds session-only things
  (test-call context, live-call simulation, selected call).
- "Reset data" in the top bar restores the sample data.

## AI features

Test calls, test scenarios, AI call reports, WhatsApp AI replies, "Suggest what to say" and voice preview
call `services.sample` / `services.tts` / `services.dict` from `src/lib/claude.js`.

- **Inside claude.ai** (as an artifact) these are provided by Claude automatically.
- **In your own deployment** they are `null`, and the app shows a note instead. To make them work,
  replace the functions in `claude.js` with calls to your backend, keeping the same shapes:
  - `sample(prompt, { tools, onText })` → `{ text }` (LLM with tool calling; run tools by calling each tool's `execute`)
  - `sample.json(prompt)` → parsed JSON
  - `tts.speak(textOrLines, { voice, language, rate })`, `tts.stop()`
  - `dict.start()`, `dict.stop()`, `onPartial`, `onFinal`, `onState`

Keep provider API keys on the server only. Never put them in this front-end code.

## What is simulated

Real phone calls, recordings, CRM sync, payments and voice cloning need the backend described in the
**Developer guide** page (Supabase schema, RLS, provider adapters, webhooks, workers). Until then
these screens run on clearly labelled sample data or test mode.

## Using Next.js instead

Pages are plain components with no router dependency. To move to Next.js App Router, create one route
per page that renders the component inside `Layout`, wrap the app in `StoreProvider` (mark it
`'use client'`), and replace `go()` / hash links with `next/link`.
