import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { GITHUB, LINKEDIN } from '../data/site';
import { useCurrentSection, useEntrances } from '../lib/hooks';
import { isStill } from '../lib/motion';
import MotionSwitch from './MotionSwitch';
import ThemeSwitch from './ThemeSwitch';

const pages = [
  { label: 'Leadership', to: '/#work', section: 'work' },
  { label: 'Projects', to: '/projects', section: 'projects' },
  { label: 'Writing', to: '/blog', section: 'writing' },
  { label: 'Contact', to: '/#contact', section: 'contact' },
];

function useScrollOnNavigate() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const before = useRef('');

  useEffect(() => {
    const initial = before.current === '';
    const samePage = before.current === pathname;
    before.current = pathname;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    // Going back to a page puts the reader where they left it, and the browser sees to that.
    const returning = !initial && !samePage && type === 'POP';
    if (returning) return;
    if (target) {
      // Gliding is for moving around a page. On a new page it would sweep past everything above.
      target.scrollIntoView({ behavior: samePage && !isStill() ? 'smooth' : 'auto' });
    } else if (!initial && type !== 'POP') {
      window.scrollTo(0, 0);
    }
    if (initial) return;
    // The keyboard and screen readers go where the page went.
    if (target && target.tabIndex < 0) target.tabIndex = -1;
    if (target) target.focus({ preventScroll: true });
    else if (!samePage) document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, hash, key, type]);
}

function PageLinks({ onClick }: { onClick?: () => void }) {
  const { pathname } = useLocation();
  const here = useCurrentSection(pathname === '/' ? pages.map((page) => page.section) : []);
  return pages.map(({ label, to, section }) => (
    <Link
      key={to}
      to={to}
      onClick={onClick}
      className={here === section ? 'is-here' : undefined}
      aria-current={pathname === to ? 'page' : pathname.startsWith(`${to}/`) ? 'true' : undefined}
    >
      {label}
    </Link>
  ));
}

function Header() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menu.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={open ? 'masthead is-open' : 'masthead'}>
      <div className="wrap masthead__bar">
        <Link to="/" className="masthead__name" onClick={close}>
          Utsab Pant
        </Link>
        <nav aria-label="Main">
          <PageLinks onClick={close} />
        </nav>
        <MotionSwitch />
        <ThemeSwitch />
        <button
          type="button"
          className="masthead__menu"
          ref={menu}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <div id="menu" className="wrap menu" hidden={!open}>
        <nav aria-label="Menu">
          <PageLinks onClick={close} />
          <a href={LINKEDIN}>LinkedIn</a>
          <a href={GITHUB}>GitHub</a>
        </nav>
        <div className="menu__switches">
          <MotionSwitch />
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}

export default function Layout() {
  useScrollOnNavigate();
  const { pathname } = useLocation();
  const home = pathname === '/';
  useEntrances(pathname);
  // The first page is already there. Every later one slides in.
  const first = useRef(pathname);
  if (first.current !== pathname) first.current = '';

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />

      <main id="main" tabIndex={-1}>
        <div key={pathname} className={first.current ? undefined : 'arrive'}>
          <Outlet />
        </div>
      </main>

      <footer className="colophon">
        <div className="wrap">
          <p>© {new Date().getFullYear()} Utsab Pant, Milwaukee, Wisconsin</p>
          <ul>
            {/* The home page has just shown these two. */}
            {!home && (
              <>
                <li>
                  <a href={GITHUB}>GitHub</a>
                </li>
                <li>
                  <a href={LINKEDIN}>LinkedIn</a>
                </li>
              </>
            )}
            <li>
              <a href="/rss.xml">RSS</a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  );
}
