import React, { useState } from 'react';
import * as Cloud from '../lib/cloud.js';
import { Logo, Wordmark, cx } from '../components/ui.jsx';

function Frame({ children }) {
  return (
    <div className="min-h-full grid lg:grid-cols-[1.1fr_1fr]">
      {/* left art panel */}
      <div className="hidden lg:flex flex-col justify-between gap-8 text-white px-[52px] py-11"
        style={{ background: 'radial-gradient(600px 400px at 80% 10%, rgba(255,209,102,.2), transparent 60%), linear-gradient(160deg,#1D4ED8 0%,#0B1530 75%)' }}>
        <div className="flex items-center gap-2.5"><Logo /><div><Wordmark light /><div className="text-[11.5px] mt-[3px] text-[#9FB0D6]">AI WhatsApp Sales CRM</div></div></div>
        <div>
          <h1 className="text-[40px] leading-[1.12] font-bold max-w-[520px] mb-3.5">Har WhatsApp chat, lead aur comment — ab sale banega.</h1>
          <p className="text-[#C7D4F2] text-base max-w-[480px] mb-[22px]">AI replies, follow-ups, landing pages and leads from every platform in one place — built for Indian businesses.</p>
          <ul className="grid gap-3">
            {[['🤖', 'AI replies on WhatsApp in your tone, 24×7'], ['🔌', 'Leads from Website, Facebook, Instagram, IndiaMART, JustDial, Google Sheet & more'], ['🧲', 'Landing pages and social posts that capture leads'], ['📊', 'Leads, orders and revenue on one dashboard']].map(([i, t]) => (
              <li key={t} className="flex gap-3 items-center text-[15px] text-[#E4EBFA]"><span className="w-9 h-9 rounded-[10px] bg-white/10 grid place-items-center flex-none">{i}</span>{t}</li>
            ))}
          </ul>
        </div>
        <div className="flex gap-[30px]">
          {[['24×7', 'AI on WhatsApp'], ['4 sec', 'AI reply time'], ['1 inbox', 'chats, leads & social']].map(([b, s]) => (
            <div key={b}><b className="block font-display text-2xl">{b}</b><span className="text-xs text-[#9FB0D6]">{s}</span></div>
          ))}
        </div>
      </div>

      <div className="grid place-items-start lg:place-items-center bg-surface px-5 pb-8 pt-[calc(40px+env(safe-area-inset-top,0px))] lg:py-8 min-h-screen lg:min-h-0">
        {children}
      </div>
    </div>
  );
}

/* ---------- real accounts (Supabase) ---------- */
const errText = (e) => {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/invalid login credentials/i.test(m)) return 'Email or password is not correct.';
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first — open the link we sent you.';
  if (/already registered|already been registered/i.test(m)) return 'This email already has an account. Sign in instead.';
  if (/password should be at least/i.test(m)) return 'Password must be at least 6 characters.';
  if (/rate limit/i.test(m)) return 'Too many attempts. Please wait a minute and try again.';
  if (/failed to fetch|network/i.test(m)) return 'Cannot reach the server. Check your internet connection.';
  return m;
};

function Field({ id, label, ...p }) {
  return (<><label className="lbl" htmlFor={id}>{label}</label><input id={id} className="input !py-3 !px-3.5 !text-[15px]" {...p} /></>);
}

function CloudForm({ initial = 'signin' }) {
  const [mode, setMode] = useState(initial);
  const [f, setF] = useState({ name: '', email: '', pass: '', business: '', city: '', industry: '', phone: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setErr(''); };
  const go = (m) => { setMode(m); setErr(''); setNote(''); };
  const fail = (m) => { setErr(m); setShake((x) => x + 1); };

  const submit = async (ev) => {
    ev.preventDefault(); if (busy) return;
    const email = f.email.trim().toLowerCase();
    try {
      setBusy(true);
      if (mode === 'signin') {
        if (!email || !f.pass) return fail('Enter your email and password.');
        const r = await Cloud.signIn(email, f.pass);
        if (r === 'no-workspace') go('setup');
      } else if (mode === 'signup') {
        if (!f.name.trim() || !email || !f.pass) return fail('Fill your name, email and a password.');
        if (f.pass.length < 6) return fail('Password must be at least 6 characters.');
        const r = await Cloud.signUp(f.name.trim(), email, f.pass);
        if (r === 'confirm') { go('signin'); setNote(`We sent a confirmation link to ${email}. Open it, then sign in here.`); }
        else if (r === 'no-workspace') go('setup');
      } else if (mode === 'forgot') {
        if (!email) return fail('Enter your email.');
        await Cloud.resetPassword(email); go('signin'); setNote(`If ${email} has an account, a reset link is on its way.`);
      } else if (mode === 'setup') {
        if (!f.business.trim()) return fail('Enter your business name.');
        await Cloud.createWorkspace({ business: f.business.trim(), city: f.city.trim(), industry: f.industry.trim(), phone: f.phone.trim() });
      }
    } catch (e) { fail(errText(e)); } finally { setBusy(false); }
  };

  const T = { signin: ['Sign in', 'Sign in to your AutoRocket workspace.'], signup: ['Create your account', 'Free to start — set up your business in a minute.'],
    forgot: ['Reset password', 'We will email you a link to set a new password.'], setup: ['Set up your business', 'This creates your workspace. You become its owner.'] }[mode];

  return (
    <Frame>
      <form key={shake} onSubmit={submit} noValidate className={cx('w-full max-w-[400px] mx-auto', shake && 'animate-shake')}>
        <div className="flex lg:hidden items-center gap-2.5 mb-[22px]"><Logo className="w-10 h-10" /><Wordmark /></div>
        <h2 className="text-[28px]">{T[0]}</h2>
        <p className="text-muted text-[13px] mt-1 mb-[18px]">{T[1]}</p>
        {note && <div className="rounded-[12px] bg-brand-soft text-brand-ink text-[13px] px-3 py-2.5 mb-2">{note}</div>}

        {mode === 'signup' && <Field id="cf-n" label="Your name" autoComplete="name" placeholder="Full name" value={f.name} onChange={set('name')} />}
        {mode !== 'setup' && <Field id="cf-e" label="Email" type="email" autoComplete="username" inputMode="email" placeholder="you@business.in" value={f.email} onChange={set('email')} />}
        {(mode === 'signin' || mode === 'signup') && (<>
          <label className="lbl" htmlFor="cf-p">Password</label>
          <div className="relative">
            <input className="input !py-3 !px-3.5 !text-[15px] !pr-16" id="cf-p" type={show ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'} value={f.pass} onChange={set('pass')} />
            <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 border-0 bg-transparent text-brand-ink font-bold text-[13px] p-1.5" onClick={() => setShow(!show)} aria-label="Show password">{show ? 'Hide' : 'Show'}</button>
          </div>
        </>)}
        {mode === 'setup' && (<>
          <Field id="cf-b" label="Business name" placeholder="Your business name" value={f.business} onChange={set('business')} />
          <div className="grid grid-cols-2 gap-2.5">
            <div><Field id="cf-c" label="City" placeholder="Raipur" value={f.city} onChange={set('city')} /></div>
            <div><Field id="cf-i" label="Industry" placeholder="Automobile" value={f.industry} onChange={set('industry')} /></div>
          </div>
          <Field id="cf-ph" label="WhatsApp number (optional)" type="tel" inputMode="tel" placeholder="+91 98765 43210" value={f.phone} onChange={set('phone')} />
        </>)}

        {mode === 'signin' && <div className="flex justify-end mt-2"><button type="button" className="btn btn-ghost btn-sm" onClick={() => go('forgot')}>Forgot password?</button></div>}
        <div className="text-danger text-[13px] font-semibold min-h-[18px] mt-2.5" role="alert" aria-live="assertive">{err}</div>
        <button type="submit" disabled={busy} className="btn btn-pri w-full justify-center mt-3 !py-3 !text-[15px] disabled:opacity-70">
          {busy ? (mode === 'setup' ? 'Setting up your workspace…' : 'Please wait…') : { signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link', setup: 'Create workspace' }[mode]}
        </button>

        <div className="text-center text-[13px] mt-4">
          {mode === 'signin' && <>New to AutoRocket? <button type="button" className="text-brand-ink font-bold bg-transparent border-0 p-0" onClick={() => go('signup')}>Create an account</button></>}
          {(mode === 'signup' || mode === 'forgot') && <>Already have an account? <button type="button" className="text-brand-ink font-bold bg-transparent border-0 p-0" onClick={() => go('signin')}>Sign in</button></>}
          {mode === 'setup' && <button type="button" className="text-muted bg-transparent border-0 p-0 underline" onClick={async () => { await Cloud.signOutCloud(); go('signin'); }}>Use a different account</button>}
        </div>
      </form>
    </Frame>
  );
}

export default function Auth({ cloudMode }) {
  if (!Cloud.cloudOn()) return (
    <Frame>
      <div className="w-full max-w-[400px] mx-auto">
        <div className="flex lg:hidden items-center gap-2.5 mb-[22px]"><Logo className="w-10 h-10" /><Wordmark /></div>
        <h2 className="text-[26px]">Database not connected</h2>
        <p className="text-muted text-[13.5px] mt-2">Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see <code>.env.example</code>) and build again.</p>
      </div>
    </Frame>
  );
  return <CloudForm initial={cloudMode || 'signin'} />;
}
