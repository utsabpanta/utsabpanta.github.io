import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

/** The prerender has no layout to wait for, and React says so if it's asked to. */
export const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type Kept = Record<string, unknown>;

/** What was chosen at this step of the browser's history. */
export const keptHere = (name: string): unknown =>
  (window.history.state as { kept?: Kept } | null)?.kept?.[name];

function keep(name: string, value: unknown) {
  const state = (window.history.state ?? {}) as { kept?: Kept };
  try {
    window.history.replaceState({ ...state, kept: { ...state.kept, [name]: value } }, '');
  } catch {
    // Some browsers limit how often this can be called. The choice still works on the page.
  }
}

/**
 * A choice that is still there after Back, Forward and Reload. It lives in the browser's history,
 * so following a link to the same page starts afresh. `isValid` turns down one from before a new
 * release, when it is no longer on offer.
 */
export function useKept<T>(name: string, initial: T, isValid: (value: T) => boolean = () => true) {
  const [value, setValue] = useState(initial);
  const { key } = useLocation();
  const first = useRef(true);
  const valid = useRef(isValid);

  // The page is prerendered with the first choice, so a kept one can only come after that.
  useBeforePaint(() => {
    const kept = keptHere(name) as T | undefined;
    if (kept !== undefined && valid.current(kept)) setValue(kept);
  }, [name]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (keptHere(name) !== value) keep(name, value);
  }, [name, value, key]);

  return [value, setValue] as const;
}
