import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { produce } from 'immer';
import { freshState } from './lib/core.js';
import { servicesReady } from './lib/claude.js';
import { isExec, repName, TITLES } from './lib/logic.js';

const KEY = 'autorocket-react-v4';
const load = () => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 4 && s.wa) return s; } catch {}
  return freshState();
};

const Store = createContext(null);
export const useStore = () => useContext(Store);

/** Adds an audit-log entry inside an `up()` call. */
export function audit(d, text) {
  d.audit = d.audit || [];
  d.audit.unshift({ at: Date.now(), by: isExec(d) ? repName(d, d.me) : d.session?.name || 'System', text });
  if (d.audit.length > 300) d.audit.length = 300;
}

export function StoreProvider({ children }) {
  const ref = useRef(null);
  if (!ref.current) ref.current = load();
  const [st, setSt] = useState(ref.current);

  /** up(draft => { ... }) applies a change and returns whatever the function returned. */
  const up = useCallback((fn) => {
    let out;
    const next = produce(ref.current, (d) => { out = fn(d); });
    ref.current = next;
    setSt(next);
    return out;
  }, []);
  const get = useCallback(() => ref.current, []);
  const reset = useCallback(() => { ref.current = freshState(); setSt(ref.current); }, []);

  useEffect(() => {
    const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }, 300);
    return () => clearTimeout(t);
  }, [st]);

  // Session-only state (not saved): test-call context, live simulation, campaign feed.
  const [eph, setEph] = useState({ ctxVal: 'in', feed: [], liveSim: [], testCall: null, selCall: null, cbPrefill: null, dialContact: null, dialCb: null });
  const setE = useCallback((patch) => setEph((e) => ({ ...e, ...(typeof patch === 'function' ? patch(e) : patch) })), []);

  // Re-render once optional AI services (Claude, voice, mic, downloads) are known.
  const [svc, setSvc] = useState(0);
  useEffect(() => { servicesReady.then(() => setSvc(1)); }, []);

  // Toasts
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((msg) => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  // Hash routing
  const [page, setPage] = useState(() => location.hash.slice(1));
  useEffect(() => { const f = () => setPage(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const go = useCallback((h) => { if (!TITLES[h]) return; if (location.hash.slice(1) !== h) location.hash = h; setPage(h); scrollTo(0, 0); }, []);

  return (
    <Store.Provider value={{ st, up, get, reset, eph, setE, toast, page, go, svc }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[120] grid gap-2 max-w-[min(92vw,380px)]" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className="bg-ink text-white px-3.5 py-3 rounded-xl text-sm shadow-xl">{t.msg}</div>)}
      </div>
    </Store.Provider>
  );
}

/** Starts an AI test call from anywhere: picks the agent and context, then opens AI agents. */
export function useAiCall() {
  const { up, setE, go } = useStore();
  return useCallback((ctxVal, agentId) => {
    if (agentId) up((d) => { d.cur = agentId; });
    setE({ ctxVal });
    go('agents');
  }, [up, setE, go]);
}
