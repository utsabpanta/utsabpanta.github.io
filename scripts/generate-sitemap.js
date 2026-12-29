import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadPosts } from './posts.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, '../dist');

const SITE_URL = 'https://utsabpant.com';

function generateSitemap() {
  const today = new Date().toISOString().split('T')[0];

  // Static pages
  const staticPages = [
    { url: '', priority: '1.0', changefreq: 'weekly' },
    { url: '/blog', priority: '0.9', changefreq: 'daily' },
    { url: '/projects', priority: '0.7', changefreq: 'monthly' },
    { url: '/payments', priority: '0.6', changefreq: 'monthly' },
  ];

  const blogPosts = loadPosts().map(({ slug, date }) => ({
    url: `/blog/${slug}`,
    lastmod: date,
    priority: '0.8',
    changefreq: 'monthly',
  }));

  const allUrls = [...staticPages, ...blogPosts];

  const urlEntries = allUrls
    .map(
      (page) => `  <url>
    <loc>${SITE_URL}${page.url}</loc>
    <lastmod>${page.lastmod || today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
    )
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>`;

  fs.writeFileSync(path.join(OUTPUT_DIR, 'sitemap.xml'), sitemap);
  console.log('Sitemap generated successfully!');
}

generateSitemap();
