import { useSyncExternalStore } from 'react';

export type Tab = 'home' | 'map' | 'care' | 'library';
export type Screen =
  | { name: 'paint'; mode: 'new' }
  | { name: 'paint'; mode: 'after'; sessionId: string }
  | { name: 'record'; id: string }
  | { name: 'care'; beforeId: string | null }
  | { name: 'session'; activityId: string; durationSec: number; beforeId: string | null }
  | { name: 'compare'; sessionId: string }
  | { name: 'me' };

interface NavState { tab: Tab; stack: Screen[] }
let nav: NavState = { tab: 'home', stack: [] };
const ls = new Set<() => void>();
const set = (n: NavState) => {
  nav = n;
  ls.forEach((l) => l());
  window.scrollTo(0, 0);
};

export function useNav() {
  return useSyncExternalStore(
    (l) => {
      ls.add(l);
      return () => ls.delete(l);
    },
    () => nav,
  );
}
export const go = {
  tab(tab: Tab) { set({ tab, stack: [] }); },
  push(s: Screen) { set({ ...nav, stack: [...nav.stack, s] }); },
  pop() { set({ ...nav, stack: nav.stack.slice(0, -1) }); },
  replace(s: Screen) { set({ ...nav, stack: [...nav.stack.slice(0, -1), s] }); },
  reset(tab: Tab, s?: Screen) { set({ tab, stack: s ? [s] : [] }); },
};
