import { useEffect } from 'react';
import { useStore } from './store.jsx';
import { NAV, TITLES, canSee } from './lib/logic.js';
import Layout from './components/Layout.jsx';
import Auth from './components/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Live from './pages/Live.jsx';
import Analytics from './pages/Analytics.jsx';
import Agents from './pages/Agents.jsx';
import KnowledgeBase from './pages/KnowledgeBase.jsx';
import Voices from './pages/Voices.jsx';
import Campaigns from './pages/Campaigns.jsx';
import Queue from './pages/Queue.jsx';
import Inbound from './pages/Inbound.jsx';
import Dialer from './pages/Dialer.jsx';
import Transfers from './pages/Transfers.jsx';
import Contacts from './pages/Contacts.jsx';
import Leads from './pages/Leads.jsx';
import FollowUps from './pages/FollowUps.jsx';
import Appointments from './pages/Appointments.jsx';
import Calls from './pages/Calls.jsx';
import Executives from './pages/Executives.jsx';
import Team from './pages/Team.jsx';
import Workflows from './pages/Workflows.jsx';
import Developers from './pages/Developers.jsx';
import Providers from './pages/Providers.jsx';
import CrmSync from './pages/CrmSync.jsx';
import WhatsApp from './pages/WhatsApp.jsx';
import Billing from './pages/Billing.jsx';
import Usage from './pages/Usage.jsx';
import Settings from './pages/Settings.jsx';
import Admin from './pages/Admin.jsx';
import Guide from './pages/Guide.jsx';
import Ringg from './pages/Ringg.jsx';
import { supabase, LIVE } from './lib/supabase.js';

const PAGES = {
  dashboard: Dashboard, live: Live, analytics: Analytics, agents: Agents, kb: KnowledgeBase, voices: Voices,
  campaigns: Campaigns, queue: Queue, inbound: Inbound, ringg: Ringg, dialer: Dialer, transfers: Transfers,
  contacts: Contacts, leads: Leads, callbacks: FollowUps, appointments: Appointments, calls: Calls,
  execs: Executives, team: Team, workflows: Workflows, developers: Developers,
  providers: Providers, crm: CrmSync, whatsapp: WhatsApp, billing: Billing, usage: Usage,
  'org-settings': Settings, admin: Admin, backend: Guide,
};

/** While campaigns, the queue or live calls are open, running campaigns "dial" sample contacts. */
function useCampaignSimulation(active) {
  const { up, setE } = useStore();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      const item = up((d) => {
        const run = d.campaigns.filter((c) => c.status === 'Running' && c.done < c.total);
        if (!run.length) return null;
        const c = run[Math.floor(Math.random() * run.length)];
        const pool = d.contacts.filter((x) => x.status !== 'DND' && x.consent !== false);
        const ct = pool[Math.floor(Math.random() * pool.length)];
        const job = d.jobs.find((j) => j.status === 'Queued' && j.campId === c.id);
        if (job) job.status = 'Dialing';
        return { id: Math.random(), name: ct.name, camp: c.name, campId: c.id, jobId: job?.id, state: 'Ringing…', at: Date.now() };
      });
      if (!item) return;
      setE((e) => ({ feed: [item, ...e.feed].slice(0, 9) }));
      setTimeout(() => {
        const r = Math.random(); let state;
        up((d) => {
          const c = d.campaigns.find((x) => x.id === item.campId); const job = d.jobs.find((j) => j.id === item.jobId);
          c.done++;
          if (r < 0.72) { c.connected++; const ok = Math.random() < 0.45; if (ok) c.success++; state = 'Connected · ' + (ok ? 'goal reached' : 'no result'); if (job) job.status = 'Done'; }
          else { state = r < 0.9 ? 'No answer' : 'Busy, retry later'; if (job) { job.attempt++; if (job.attempt > c.ret) { job.status = 'Failed'; job.err = 'No answer on all attempts'; } else { job.status = 'Retry wait'; job.next = Date.now() + (c.gap || 120) * 60000; } } }
          if (c.done >= c.total) c.status = 'Completed';
        });
        setE((e) => ({ feed: e.feed.map((f) => (f.id === item.id ? { ...f, state } : f)) }));
      }, 1300);
    }, 2600);
    return () => clearInterval(t);
  }, [active, up, setE]);
}

/** In live mode, sign the app out if the Supabase session ends (expired, signed out in another tab). */
function useLiveSessionGuard() {
  const { st, up } = useStore();
  const live = !!st.session?.live;
  useEffect(() => {
    if (!supabase || !live) return;
    supabase.auth.getSession().then(({ data }) => { if (!data.session) up((d) => { d.session = null; }); });
    const { data } = supabase.auth.onAuthStateChange((ev, s) => { if (!s && ev === 'SIGNED_OUT') up((d) => { d.session = null; }); });
    return () => data.subscription.unsubscribe();
  }, [live, up]);
}

export default function App() {
  const { st, page } = useStore();
  let v = TITLES[page] && canSee(st, page) ? page : NAV.flatMap((g) => g[1]).map((i) => i[0]).find((h) => canSee(st, h)) || 'dashboard';
  useCampaignSimulation(!!st.session && !st.session.live && ['campaigns', 'queue', 'live'].includes(v));
  useLiveSessionGuard();
  // With Supabase connected, only a real (live) session gets in; demo sessions go back to sign-in.
  if (!st.session || (LIVE && !st.session.live)) return <Auth />;
  const Page = PAGES[v];
  return <Layout page={v}><Page key={v} /></Layout>;
}
