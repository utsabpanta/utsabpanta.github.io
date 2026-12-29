import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { loadPosts } from './posts.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '../dist');
const SSR_ENTRY = path.join(__dirname, '../dist-ssr/entry-server.js');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');

function loadRoutes() {
  // Each route is written both as <dir>/index.html (serves the trailing-slash
  // URL) and as <name>.html (GitHub Pages serves it at the extensionless URL,
  // so the canonical no-slash URL returns 200 instead of a 301).
  return [
    { url: '/', outPaths: [path.join(DIST_DIR, 'index.html')] },
    {
      url: '/projects',
      outPaths: [
        path.join(DIST_DIR, 'projects', 'index.html'),
        path.join(DIST_DIR, 'projects.html'),
      ],
    },
    {
      url: '/payments',
      outPaths: [
        path.join(DIST_DIR, 'payments', 'index.html'),
        path.join(DIST_DIR, 'payments.html'),
      ],
    },
    {
      url: '/blog',
      outPaths: [
        path.join(DIST_DIR, 'blog', 'index.html'),
        path.join(DIST_DIR, 'blog.html'),
      ],
    },
    // GitHub Pages serves this one, with a 404 status, for any address that has no page.
    { url: '/404', outPaths: [path.join(DIST_DIR, '404.html')] },
    ...loadPosts().map((p) => ({
      url: `/blog/${p.slug}`,
      outPaths: [
        path.join(DIST_DIR, 'blog', p.slug, 'index.html'),
        path.join(DIST_DIR, 'blog', `${p.slug}.html`),
      ],
    })),
  ];
}

function stripHeadDefaults(template) {
  return template
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*\/?>/g, '')
    .replace(/\s*<meta property="og:title"[^>]*\/?>/g, '')
    .replace(/\s*<meta property="og:description"[^>]*\/?>/g, '')
    .replace(/\s*<meta property="og:url"[^>]*\/?>/g, '')
    .replace(/\s*<meta property="og:type"[^>]*\/?>/g, '')
    .replace(/\s*<meta property="og:site_name"[^>]*\/?>/g, '')
    .replace(/\s*<meta property="og:image"[^>]*\/?>/g, '')
    .replace(/\s*<meta name="twitter:card"[^>]*\/?>/g, '')
    .replace(/\s*<meta name="twitter:title"[^>]*\/?>/g, '')
    .replace(/\s*<meta name="twitter:description"[^>]*\/?>/g, '')
    .replace(/\s*<meta name="twitter:image"[^>]*\/?>/g, '')
    .replace(/\s*<link rel="canonical"[^>]*\/?>/g, '')
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
}

function injectIntoTemplate(template, { headTags, bodyHtml }) {
  const stripped = stripHeadDefaults(template);
  let html = stripped.replace(/(\s*)<\/head>/, `\n    ${headTags}\n  </head>`);
  html = html.replace(/<div id="root">\s*<\/div>/, `<div id="root">${bodyHtml}</div>`);
  return html;
}

function writePage(outPath, html) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html);
}

async function prerender() {
  const { render } = await import(pathToFileURL(SSR_ENTRY).href);
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  const routes = loadRoutes();

  for (const route of routes) {
    const { html: bodyHtml, helmet } = render(route.url);

    const headTags = [
      helmet.title.toString(),
      helmet.meta.toString(),
      helmet.link.toString(),
      helmet.script.toString(),
    ]
      .filter(Boolean)
      .join('\n    ');

    const fullHtml = injectIntoTemplate(template, { headTags, bodyHtml });
    for (const outPath of route.outPaths) {
      writePage(outPath, fullHtml);
    }
  }

  console.log(`Prerendered ${routes.length} pages.`);
}

prerender().catch((err) => {
  console.error(err);
  process.exit(1);
});
