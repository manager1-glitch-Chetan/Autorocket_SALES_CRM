import React, { useEffect, useState } from 'react';
import * as C from './lib/core.js';
import * as A from './lib/actions.js';
import * as Cloud from './lib/cloud.js';
import { useStore } from './lib/store.js';
import Auth from './views/Auth.jsx';
import Shell from './layout/Shell.jsx';
import ModalHost from './modals/ModalHost.jsx';
import Toasts from './components/Toasts.jsx';
import { Logo } from './components/ui.jsx';

A.initTheme();
if (typeof window !== 'undefined') window.__C = C; /* handy for debugging in the console */
let booted = false;

function Splash({ text }) {
  return (
    <div className="min-h-screen grid place-items-center bg-surface">
      <div className="flex flex-col items-center gap-3 text-muted text-[13px]">
        <Logo className="w-12 h-12 animate-pulse" />
        {text}
      </div>
    </div>
  );
}

export default function App() {
  useStore();
  const [boot, setBoot] = useState(Cloud.cloudOn() ? 'loading' : 'done');
  const [authMode, setAuthMode] = useState(null);
  useEffect(() => {
    if (booted) return; booted = true;
    if (Cloud.cloudOn()) {
      C.loadPlatform();
      if (C.P.session) { C.P.session = null; C.savePlatform(); }
      Cloud.bootCloud()
        .then((r) => { if (r === 'no-workspace') setAuthMode('setup'); })
        .catch((e) => { console.error(e); C.toast('Could not load your workspace — ' + (e.message || 'please sign in again')); })
        .finally(() => setBoot('done'));
    } else { C.loadPlatform(); C.P.session = null; }
    const onKey = (e) => { if (e.key === 'Escape' && C.getModal()) C.closeModal(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  if (!C.P || boot === 'loading') return <Splash text="Loading your workspace…" />;
  return (
    <>
      {C.MODE === 'client' && C.S ? <Shell /> : <Auth cloudMode={authMode} />}
      <ModalHost />
      <Toasts />
    </>
  );
}
