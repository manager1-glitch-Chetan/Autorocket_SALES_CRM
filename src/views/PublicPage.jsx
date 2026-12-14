import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { LpPage } from '../components/LpBlock.jsx';

/* The public landing page a customer opens: /?p=<slug>
   Loads the published page from Supabase and sends form fills to the business's Inbox. */
export default function PublicPage({ slug }) {
  const [pg, setPg] = useState(null);
  const [state, setState] = useState('loading');
  const [done, setDone] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!supabase) { setState('missing'); return; }
    supabase.rpc('get_public_page', { p_slug: slug }).then(({ data, error }) => {
      const r = Array.isArray(data) ? data[0] : data;
      if (error || !r) { setState('missing'); return; }
      setPg({ id: r.id, name: r.name, theme: { color: '#2563EB', font: 'Outfit', ...(r.theme || {}) }, blocks: r.blocks || [], business: r.business, city: '' });
      document.title = `${r.name} · ${r.business}`; setState('ok');
    });
  }, [slug]);

  const send = async (kind, f) => {
    setErr('');
    const { error } = await supabase.rpc('submit_page_lead', { p_slug: slug, p_name: f.name || '', p_phone: f.phone || '', p_city: f.city || null, p_message: f.message || null, p_kind: kind });
    if (error) { setErr(/10-digit/.test(error.message) ? 'Please enter a 10-digit WhatsApp number.' : 'Could not send — please try again.'); return false; }
    setDone(kind === 'wa' ? 'Thanks! We will message you on WhatsApp shortly.' : 'Thank you! We will contact you on WhatsApp within minutes.'); window.scrollTo({ top: 0, behavior: 'smooth' }); return true;
  };
  const onSubmit = (b, form) => {
    const v = (n) => (form.querySelector(`[name="${n}"]`) || {}).value || '';
    const extra = [v('car') && 'Car: ' + v('car'), v('message')].filter(Boolean).join(' · ');
    send('form', { name: v('name'), phone: v('phone'), city: v('city'), message: extra });
  };
  const onAction = () => { const el = document.querySelector('.lp-form'); if (el) el.scrollIntoView({ behavior: 'smooth' }); };

  if (state === 'loading') return <div className="min-h-screen grid place-items-center text-muted text-sm">Loading…</div>;
  if (state === 'missing') return (
    <div className="min-h-screen grid place-items-center p-6 text-center"><div><div className="text-5xl mb-3">🔍</div><h1 className="text-2xl">Page not found</h1><p className="text-muted mt-2 text-sm">This offer may have ended or the link is not correct.</p></div></div>
  );
  return (
    <div className="min-h-screen bg-white">
      {(done || err) && (
        <div className={`sticky top-0 z-10 text-center px-4 py-3 text-sm font-semibold ${done ? 'bg-[#E7F8EF] text-[#0E7A45]' : 'bg-[#FDECEC] text-[#B42318]'}`} role="status">{done || err}</div>
      )}
      <div className="max-w-[980px] mx-auto"><LpPage pg={pg} onAction={onAction} onSubmit={onSubmit} /></div>
    </div>
  );
}
