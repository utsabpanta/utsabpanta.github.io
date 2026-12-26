import { useSyncExternalStore } from 'react';

const KEY = 'still';
const listeners = new Set<() => void>();
const root = () => document.documentElement;
const system = () => window.matchMedia('(prefers-reduced-motion: reduce)');

const paused = () => root().hasAttribute('data-still');

/** True when the reader's system, or the switch in the header, asks for a still page. */
export const isStill = () => system().matches || paused();

function subscribe(listener: () => void) {
  const query = system();
  listeners.add(listener);
  query.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    query.removeEventListener('change', listener);
  };
}

export function toggleMotion() {
  const still = !paused();
  root().toggleAttribute('data-still', still);
  try {
    if (still) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Private windows can refuse storage. The switch still works for this visit.
  }
  listeners.forEach((listener) => listener());
}

/** The prerendered page is still. Things start to move once it runs in a browser. */
export const useMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => !isStill(),
    () => false
  );

export const useSystemStill = () =>
  useSyncExternalStore(
    subscribe,
    () => system().matches,
    () => false
  );
