import { lazy, StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { getPost, loadBody } from './lib/posts';
import { reloadOnce } from './lib/reload';
import './index.css';

const loadPost = () => import('./pages/Post');

/** A post is on its way as soon as someone points at its link, so it opens in one go. */
const fetchAhead = ({ target }: Event) => {
  const link = target instanceof Element && target.closest('a[href^="/blog/"]');
  const slug = link && link.getAttribute('href')?.split('/')[2];
  if (!slug || !getPost(slug)) return;
  Promise.all([loadPost(), loadBody(slug)]).catch(() => {
    // Opening the post tries again, and says so if that fails too.
  });
};
for (const type of ['pointerover', 'touchstart', 'focusin']) {
  document.addEventListener(type, fetchAhead, { passive: true });
}

// GitHub Pages also serves /blog as /blog.html and /blog/index.html. They are the same page here.
const tidied = window.location.pathname.replace(/(\/index)?\.html$/, '') || '/';
if (tidied !== window.location.pathname) {
  const { search, hash } = window.location;
  window.history.replaceState(window.history.state, '', tidied + search + hash);
}

const path = tidied.replace(/(.)\/$/, '$1');
const slug = path.match(/^\/blog\/([^/]+)$/)?.[1] ?? '';

/**
 * Landing on a post: its code and its text come together, and until they are here React leaves the
 * prerendered article alone. The header doesn't wait for them, so its menu works right away.
 */
const landed = getPost(slug) !== undefined;
const Post = lazy(async () => {
  try {
    const [page] = await Promise.all([loadPost(), landed && loadBody(slug)]);
    return page;
  } catch (error) {
    if (!landed) throw error;
    // The article can be read as it is, so it stays. A fresh page usually finds what was missing.
    // If not, links go back to loading whole pages.
    reloadOnce();
    const letGo = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href]')) {
        event.stopImmediatePropagation();
      }
    };
    document.addEventListener('click', letGo, true);
    return new Promise<never>(() => {});
  }
});

const app = (
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App Post={Post} />
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>
);
const root = document.getElementById('root')!;

// An unknown address gets 404.html, which was made for no address in particular.
const known = ['/', '/blog', '/projects', '/payments'].includes(path) || !!getPost(slug);
if (known && root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
