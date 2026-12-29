import { useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

const KEY = 'theme';
const listeners = new Set<() => void>();
const root = () => document.documentElement;

export const themeNow = (): Theme => (root().classList.contains('dark') ? 'dark' : 'light');

/** The browser's own bar takes the color of the header. */
const paintBar = () =>
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', getComputedStyle(root()).getPropertyValue('--band').trim());
  });

function apply(theme: Theme) {
  root().classList.toggle('dark', theme === 'dark');
  root().classList.toggle('light', theme === 'light');
  paintBar();
  listeners.forEach((listener) => listener());
}

const saved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function chooseTheme(theme: Theme) {
  apply(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private windows can refuse storage. The switch still works for this visit.
  }
}

function subscribe(listener: () => void) {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  // Until the reader has chosen, the page goes with their system, also while it's open.
  const follow = () => {
    if (!saved() && themeNow() !== (system.matches ? 'dark' : 'light')) {
      apply(system.matches ? 'dark' : 'light');
    }
  };
  if (listeners.size === 0) paintBar();
  listeners.add(listener);
  system.addEventListener('change', follow);
  return () => {
    listeners.delete(listener);
    system.removeEventListener('change', follow);
  };
}

/** One theme for every switch on the page, so that their labels always agree. */
export const useTheme = () => useSyncExternalStore(subscribe, themeNow, (): Theme => 'light');
