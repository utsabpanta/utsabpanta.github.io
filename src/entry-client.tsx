import { lazy, StrictMode, type ComponentType } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { getPost, loadBody } from './lib/posts';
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

async function start() {
  const slug = window.location.pathname.match(/^\/blog\/([^/]+)\/?$/)?.[1];
  let Post: ComponentType = lazy(loadPost);

  // Landing on a post: get its code and its text first, so React adopts the prerendered article
  // instead of swapping it for a loading state. The article is readable the whole time.
  if (slug && getPost(slug)) {
    const [page] = await Promise.all([loadPost(), loadBody(slug)]);
    Post = page.default;
  }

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

  // Unknown addresses arrive through 404.html with the home page's markup, which isn't theirs.
  const path = window.location.pathname.replace(/(.)\/$/, '$1');
  const known = ['/', '/blog', '/projects'].includes(path) || !!getPost(slug ?? '');
  if (known && root.hasChildNodes()) hydrateRoot(root, app);
  else createRoot(root).render(app);
}

start();
