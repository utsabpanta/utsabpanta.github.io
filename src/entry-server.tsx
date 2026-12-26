import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { allPosts, loadBody } from './lib/posts';
import Post from './pages/Post';

// The browser fetches one post at a time. The prerender needs them all.
await Promise.all(allPosts.map((post) => loadBody(post.slug)));

export function render(url: string): { html: string; helmet: HelmetServerState } {
  const context: { helmet?: HelmetServerState } = {};
  const html = renderToString(
    <StrictMode>
      <HelmetProvider context={context}>
        <StaticRouter location={url}>
          <App Post={Post} />
        </StaticRouter>
      </HelmetProvider>
    </StrictMode>
  );
  return { html, helmet: context.helmet! };
}
