import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { isStill } from '../lib/motion';

type Theme = 'light' | 'dark';

/** The browser's own bar takes the color of the header. */
const paintBar = () =>
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    const band = getComputedStyle(document.documentElement).getPropertyValue('--band');
    meta.setAttribute('content', band.trim());
  });

export default function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    paintBar();
  }, []);

  const change = () => {
    const next: Theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.documentElement.classList.toggle('light', next === 'light');
    setTheme(next);
    paintBar();
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private windows can refuse storage. The switch still works for this visit.
    }
  };

  /** The new theme opens as a circle from the switch, where the browser can do that. */
  const toggle = (event: React.MouseEvent) => {
    if (!document.startViewTransition || isStill()) return change();
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const { ready } = document.startViewTransition(() => flushSync(change));
    ready.then(
      () =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 480, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
        ),
      () => undefined
    );
  };

  return (
    <button
      type="button"
      className="theme-switch"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <svg viewBox="0 0 20 20" aria-hidden>
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 2a8 8 0 0 1 0 16Z" fill="currentColor" />
      </svg>
    </button>
  );
}
