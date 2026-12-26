import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { parsePost } from './src/lib/frontmatter';

const POSTS_DIR = path.resolve(import.meta.dirname, 'src/content/blog');

/**
 * `virtual:posts` is every post's metadata without its body. The home page and the blog list
 * need titles and dates, not 18 essays, so the bodies stay in one chunk per post.
 */
function postsMeta(): Plugin {
  const id = 'virtual:posts';
  const resolved = `\0${id}`;
  return {
    name: 'posts-meta',
    resolveId: (source) => (source === id ? resolved : undefined),
    load(source) {
      if (source !== resolved) return;
      const posts = fs
        .readdirSync(POSTS_DIR)
        .filter((file) => file.endsWith('.md'))
        .map((file) => {
          const full = path.join(POSTS_DIR, file);
          this.addWatchFile(full);
          return parsePost(file.replace(/\.md$/, ''), fs.readFileSync(full, 'utf-8')).meta;
        })
        .filter((post) => post.published)
        .sort((a, b) => b.date.localeCompare(a.date));
      return `export default ${JSON.stringify(posts)}`;
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), postsMeta()],
  base: '/',
  ssr: {
    noExternal: true,
  },
});
