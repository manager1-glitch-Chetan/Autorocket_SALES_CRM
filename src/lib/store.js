import { useSyncExternalStore } from 'react';
import { subscribe } from './core.js';

/* A tiny version counter: every core render() bumps it, React re-renders. */
let version = 0;
subscribe(() => { version++; });
const getVersion = () => version;

export function useStore() {
  return useSyncExternalStore(
    (cb) => subscribe(cb),
    getVersion,
    getVersion,
  );
}
