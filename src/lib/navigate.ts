import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { isStill } from './motion';

/** The link that was followed from each step of the history: its address, and which of those it is. */
const followed = new Map<string, { href: string; nth: number }>();

const linksTo = (href: string) =>
  [...document.querySelectorAll<HTMLAnchorElement>('main a[href]')].filter(
    (link) => link.getAttribute('href') === href
  );

/** An address can end in anything, and not all of it can be decoded. */
function targetOf(hash: string) {
  try {
    // Some addresses say more than which part of the page it is, as in #pay-1101.
    const id = decodeURIComponent(hash.slice(1));
    return document.getElementById(id) ?? document.getElementById(id.split('-')[0]);
  } catch {
    return null;
  }
}

/** The browser has already put a page back where the reader left it. */
const cameBack = () => {
  const [entry] = performance.getEntriesByType?.('navigation') ?? [];
  const type = (entry as PerformanceNavigationTiming | undefined)?.type;
  return type === 'reload' || type === 'back_forward';
};

function focus(el: HTMLElement | null | undefined) {
  if (!el) return false;
  // Only a link or a button can take the focus as it is.
  if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  return true;
}

/** Puts the window and the focus where someone who follows a link, or goes back, expects them. */
export function useNavigation() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const before = useRef('');

  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      const link = target instanceof Element && target.closest<HTMLAnchorElement>('main a[href]');
      const href = link && link.getAttribute('href');
      if (href) followed.set(key, { href, nth: linksTo(href).indexOf(link) });
    };
    // Before the router, which moves on to the next page.
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [key]);

  useEffect(() => {
    const initial = before.current === '';
    const samePage = before.current === pathname;
    before.current = pathname;
    const heading = () => document.querySelector<HTMLElement>('main h1');
    const main = document.getElementById('main');

    // Going back to a page puts the reader where they left it, and the browser sees to that. The
    // focus goes back to the link they left by.
    if (!initial && !samePage && type === 'POP') {
      // A list that was searched or arranged gets there a moment after the page itself.
      const wait = window.setTimeout(() => {
        const busy = document.activeElement;
        if (busy && busy !== document.body && busy !== main) return;
        const link = followed.get(key);
        if (!focus(link && linksTo(link.href)[link.nth])) focus(heading() ?? main);
      }, 120);
      return () => clearTimeout(wait);
    }
    const target = targetOf(hash);
    if (target) {
      if (initial && cameBack()) return;
      // Gliding is for moving around a page. On a new page it would sweep past everything above.
      target.scrollIntoView({ behavior: samePage && !isStill() ? 'smooth' : 'auto' });
    } else if (!initial && type !== 'POP') {
      window.scrollTo(0, 0);
    }
    if (initial) return;
    // The keyboard and screen readers go where the page went.
    if (target) focus(target);
    else if (!samePage) focus(heading() ?? main);
  }, [pathname, hash, key, type]);
}
