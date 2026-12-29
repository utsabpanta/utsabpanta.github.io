import { flushSync } from 'react-dom';
import { isStill } from '../lib/motion';
import { chooseTheme, themeNow, useTheme } from '../lib/theme';

/** In the header it's a mark alone. In the menu there is room for its name. */
export default function ThemeSwitch({ named }: { named?: boolean }) {
  const name = useTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  const change = () => chooseTheme(themeNow() === 'dark' ? 'light' : 'dark');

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
      aria-label={named ? undefined : name}
    >
      <svg viewBox="0 0 20 20" aria-hidden>
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 2a8 8 0 0 1 0 16Z" fill="currentColor" />
      </svg>
      {named && name}
    </button>
  );
}
