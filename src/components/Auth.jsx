import { useState } from 'react';
import { useStore, audit } from '../store.jsx';
import { reps } from '../lib/logic.js';
import { Logo } from './ui.jsx';
import { LIVE, supabase, loadMembership } from '../lib/supabase.js';

const emailOk = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

/** Login, sign-up and organisation setup. Demo mode: real sign-in is Supabase Auth on the backend. */
export default function Auth() {
  const { st, up, toast, go } = useStore();
  const [view, setView] = useState('login');
  const [err, setErr] = useState('');
  const [f, setF] = useState({});
  const [signup, setSignup] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const minPwd = st.settings.sec.pwdLen || 8;

  const [busy, setBusy] = useState(false);
  /** Real sign-in: Supabase Auth, then the user's organisation and role from `memberships`. */
  const enter = async () => {
    const m = await loadMembership();
    if (!m?.orgId) { setSignup({ name: m?.name, email: m?.user?.email }); setErr(''); setView('org'); return; }
    up((d) => { d.session = { name: m.name, email: m.user.email, at: Date.now(), live: true, orgId: m.orgId, orgName: m.orgName }; d.role = m.role; d.org = m.orgName || d.org; audit(d, 'Signed in'); });
    toast('Welcome, ' + m.name);
  };
  const liveLogin = async () => {
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.pwd });
    if (error) { setBusy(false); return setErr(error.message); }
    try { await enter(); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const liveSignup = async () => {
    setBusy(true); setErr('');
    const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.pwd, options: { data: { full_name: f.name } } });
    setBusy(false);
    if (error) return setErr(error.message);
    if (!data.session) { setView('login'); toast('Check your email to confirm the account, then sign in.'); return; }
    setSignup({ name: f.name, email: f.email }); setView('org');
  };
  const liveCreateOrg = async () => {
    setBusy(true); setErr('');
    const { error } = await supabase.rpc('create_org', { p_name: f.org });
    if (error) { setBusy(false); return setErr(error.message); }
    try { await enter(); go('ringg'); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const login = (e) => {
    e.preventDefault();
    if (!emailOk(f.email || '')) return setErr('Enter a valid email address.');
    if ((f.pwd || '').length < 8) return setErr('Password must be at least 8 characters.');
    if (LIVE) return liveLogin();
    const m = st.members.find((x) => x.email.toLowerCase() === f.email.toLowerCase());
    const name = m?.name || f.email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    up((d) => {
      d.session = { name, email: f.email, at: Date.now() }; d.role = m?.role || 'owner';
      if (d.role === 'executive') d.me = reps(d).find((r) => r.email === f.email)?.id || 'r3';
      audit(d, 'Signed in');
    });
    toast('Welcome, ' + name);
  };
  const step1 = (e) => {
    e.preventDefault();
    const er = !f.name ? 'Enter your name.' : !emailOk(f.email || '') ? 'Enter a valid email address.' : (f.pwd || '').length < minPwd ? `Password must be at least ${minPwd} characters.` : f.pwd !== f.pwd2 ? 'The passwords do not match.' : '';
    if (er) return setErr(er);
    if (LIVE) return liveSignup();
    setSignup({ name: f.name, email: f.email }); setErr(''); setView('org');
  };
  const createOrg = (e) => {
    e.preventDefault();
    if (!f.org) return setErr('Enter your organisation name.');
    if (LIVE) return liveCreateOrg();
    up((d) => {
      Object.assign(d.settings.org, { name: f.org, industry: f.industry || 'Financial services', size: f.size || '1–10', tz: f.tz || 'Asia/Kolkata' });
      d.org = f.org; d.session = { ...signup, at: Date.now() }; d.role = 'owner';
      if (!d.members.some((m) => m.email === signup.email)) d.members.unshift({ name: signup.name, email: signup.email, role: 'owner', status: 'Active' });
      audit(d, `Created organisation "${f.org}" (${f.use || 'Sales'}, ${f.prov || 'provider not chosen'})`);
    });
    go('dashboard'); toast('Organisation created. The sample data stays so you can explore.');
  };

  const Field = ({ k, label, type = 'text', ac }) => (
    <label className="label">{label}<input className="input" type={type} autoComplete={ac} value={f[k] || ''} onChange={set(k)} /></label>
  );
  const Sel = ({ k, label, opts }) => (
    <label className="label">{label}<select className="input" value={f[k] || opts[0]} onChange={set(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>
  );
  const Steps = ({ n }) => <div className="flex gap-1.5">{[1, 2].map((i) => <i key={i} className={`flex-1 h-[5px] rounded ${i <= n ? 'bg-brand' : 'bg-line'}`} />)}</div>;
  const link = 'text-brand-text font-semibold bg-transparent border-0 p-1 cursor-pointer';

  return (
    <div className="fixed inset-0 z-[100] bg-page grid place-items-center p-5 overflow-y-auto">
      <div className="card w-full max-w-[440px] grid gap-3.5">
        <div className="flex justify-center mb-1.5"><Logo dark={false} /></div>
        {view === 'login' && (<>
          <h2 className="text-xl">Sign in</h2>
          <form onSubmit={login} className="grid gap-3" noValidate>
            {Field({ k: 'email', label: 'Work email', type: 'email', ac: 'username' })}
            {Field({ k: 'pwd', label: 'Password', type: 'password', ac: 'current-password' })}
            {err && <p className="text-red-600 text-[13px] m-0">{err}</p>}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <div className="row"><button className={link} onClick={async () => { if (!LIVE) return toast('A reset link would be emailed by Supabase Auth.'); if (!emailOk(f.email || '')) return setErr('Enter your email first.'); const { error } = await supabase.auth.resetPasswordForEmail(f.email); toast(error ? error.message : 'Password reset link sent.'); }}>Forgot password?</button><span className="grow" /><button className={link} onClick={() => { setErr(''); setView('signup'); }}>Create an account</button></div>
          <p className="note">{LIVE ? 'Connected to Supabase: sign in with your real account.' : 'Demo mode: any email and a password of 8+ characters signs in. Add your Supabase keys to .env to use real accounts.'}</p>
        </>)}
        {view === 'signup' && (<>
          <Steps n={1} /><h2 className="text-xl">Create your account</h2>
          <form onSubmit={step1} className="grid gap-3" noValidate>
            {Field({ k: 'name', label: 'Your name', ac: 'name' })}
            {Field({ k: 'email', label: 'Work email', type: 'email', ac: 'email' })}
            {Field({ k: 'pwd', label: 'Password', type: 'password', ac: 'new-password' })}
            {Field({ k: 'pwd2', label: 'Confirm password', type: 'password', ac: 'new-password' })}
            {err && <p className="text-red-600 text-[13px] m-0">{err}</p>}
            <button className="btn btn-primary">Continue</button>
          </form>
          <button className={link} onClick={() => { setErr(''); setView('login'); }}>I already have an account</button>
        </>)}
        {view === 'org' && (<>
          <Steps n={2} /><h2 className="text-xl">Set up your organisation</h2>
          <form onSubmit={createOrg} className="grid gap-3">
            {Field({ k: 'org', label: 'Organisation name' })}
            <div className="grid-auto">
              {Sel({ k: 'industry', label: 'Industry', opts: ['Financial services', 'Healthcare', 'E-commerce', 'Real estate', 'Education', 'Insurance', 'Other'] })}
              {Sel({ k: 'size', label: 'Team size', opts: ['1–10', '11–50', '51–200', '200+'] })}
              {Sel({ k: 'tz', label: 'Time zone', opts: ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York'] })}
              {Sel({ k: 'use', label: 'Main use', opts: ['Sales and lead qualification', 'Customer support', 'Appointments', 'Collections'] })}
            </div>
            {Sel({ k: 'prov', label: 'Telephony provider you use', opts: [...st.providers.filter((p) => p.kind === 'tel').map((p) => p.name), 'Not sure yet'] })}
            {err && <p className="text-red-600 text-[13px] m-0">{err}</p>}
            <button className="btn btn-primary">Create organisation</button>
          </form>
        </>)}
      </div>
    </div>
  );
}
