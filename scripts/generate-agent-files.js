import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadPosts } from './posts.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '../dist');

const SITE_URL = 'https://utsabpant.com';
const SITE_TITLE = 'Utsab Pant';
const SITE_DESCRIPTION =
  'Senior Software Engineering Manager at College Board, leading the engineering teams behind AP scoring. Writing about software architecture, engineering leadership and agentic engineering.';

function writeMarkdownEndpoints(posts) {
  const blogDir = path.join(DIST_DIR, 'blog');
  fs.mkdirSync(blogDir, { recursive: true });
  for (const post of posts) {
    fs.writeFileSync(path.join(blogDir, `${post.slug}.md`), post.raw);
  }
  console.log(`Wrote ${posts.length} markdown endpoints under /blog/*.md`);
}

function writeLlmsTxt(posts) {
  const lines = [
    `# ${SITE_TITLE}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    'This site is a personal blog covering software engineering, architecture, engineering leadership, and AI-assisted development. Each post is available as markdown at `/blog/{slug}.md`.',
    '',
    '## Blog Posts',
    '',
    ...posts.map(
      (p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}.md): ${p.excerpt}`
    ),
    '',
    '## Site Pages',
    '',
    `- [Home](${SITE_URL}/): Current role, open-source projects, how I work, and contact details`,
    `- [Blog](${SITE_URL}/blog): All blog posts`,
    `- [Projects](${SITE_URL}/projects): Open-source projects, from an AWS system design reference to a virtual trek in Nepal, two browser games, a learning app for kids and a news page`,
    `- [RSS Feed](${SITE_URL}/rss.xml): Subscribe to new posts`,
    '',
  ];
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), lines.join('\n'));
  console.log(`Wrote llms.txt with ${posts.length} posts`);
}

const posts = loadPosts();
writeMarkdownEndpoints(posts);
writeLlmsTxt(posts);
