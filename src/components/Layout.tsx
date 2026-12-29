import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { EMAIL, GITHUB, LINKEDIN } from '../data/site';
import { useCurrentSection, useEntrances, usePastTop } from '../lib/hooks';
import { useDay } from '../lib/day';
import { useNavigation } from '../lib/navigate';
import BreakBar from './BreakBar';
import MotionSwitch from './MotionSwitch';
import Part from './Part';
import Recover from './Recover';
import ThemeSwitch from './ThemeSwitch';

const pages = [
  { label: 'Leadership', to: '/#work', section: 'work' },
  { label: 'Projects', to: '/projects', section: 'projects' },
  { label: 'Writing', to: '/blog', section: 'writing' },
  { label: 'Contact', to: '/#contact', section: 'contact' },
];

function PageLinks({ onClick }: { onClick?: () => void }) {
  const { pathname } = useLocation();
  const here = useCurrentSection(pathname === '/' ? pages.map((page) => page.section) : []);
  return pages.map(({ label, to, section }) => (
    <Link
      key={to}
      to={to}
      onClick={onClick}
      className={here === section ? 'is-here' : undefined}
      aria-current={
        pathname === to
          ? 'page'
          : pathname.startsWith(`${to}/`)
            ? 'true'
            : here === section
              ? 'location'
              : undefined
      }
    >
      {label}
    </Link>
  ));
}

function Header() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  // The dark top can also be gone because someone broke it.
  const past = usePastTop(`${useLocation().pathname} ${useDay().down.length}`);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menu.current?.focus();
    };
    // Pressing or tabbing to anything else closes it, so that it never covers what's in use.
    const onElsewhere = ({ target }: Event) => {
      if (target instanceof Node && !header.current?.contains(target)) setOpen(false);
    };
    // From here on the links are in the header itself. The same width as in index.css.
    const wide = window.matchMedia('(min-width: 40rem)');
    const onWide = () => setOpen(false);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onElsewhere);
    document.addEventListener('focusin', onElsewhere);
    wide.addEventListener('change', onWide);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onElsewhere);
      document.removeEventListener('focusin', onElsewhere);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  return (
    <header className={`masthead ${open ? 'is-open' : ''} ${past ? 'is-past' : ''}`} ref={header}>
      <div className="wrap masthead__bar">
        <Link to="/" className="masthead__name" onClick={close}>
          Utsab Pant
        </Link>
        <nav aria-label="Main">
          <PageLinks onClick={close} />
        </nav>
        <ThemeSwitch />
        <button
          type="button"
          className="masthead__menu"
          ref={menu}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
      </div>
      <div id="menu" className="wrap menu" hidden={!open}>
        <nav aria-label="Menu">
          <PageLinks onClick={close} />
          <a href={LINKEDIN}>LinkedIn</a>
          <a href={GITHUB}>GitHub</a>
        </nav>
        <div className="menu__switches">
          <MotionSwitch named />
          <ThemeSwitch named />
        </div>
      </div>
    </header>
  );
}

export default function Layout() {
  useNavigation();
  const { pathname } = useLocation();
  /** These pages have just said how to get in touch. */
  const said = ['/', '/projects', '/blog'].includes(pathname.replace(/(.)\/$/, '$1'));
  useEntrances(pathname);
  // The first page is already there. Every later one fades in.
  const first = useRef(pathname);
  if (first.current !== pathname) first.current = '';

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <BreakBar />
      <Part id="header" className="part--header">
        <Header />
      </Part>

      <main id="main" tabIndex={-1}>
        <div key={pathname} className={first.current ? undefined : 'arrive'}>
          <Recover>
            <Outlet />
          </Recover>
        </div>
      </main>

      <Part id="footer">
        <footer className="colophon">
          <div className="wrap">
            {/* The page may have been made last year. */}
            <p suppressHydrationWarning>
              © {new Date().getFullYear()} Utsab Pant, Milwaukee, Wisconsin
            </p>
            <ul>
              {!said && (
                <>
                  <li>
                    <a href={`mailto:${EMAIL}`}>Email</a>
                  </li>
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
              <li>
                <MotionSwitch named />
              </li>
            </ul>
          </div>
        </footer>
      </Part>
    </>
  );
}
