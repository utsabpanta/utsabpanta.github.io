import fs from 'node:fs';
import path from 'node:path';

const POSTS_DIR = path.join(import.meta.dirname, '../src/content/blog');

/** Splits a post into its frontmatter and its text. Null when it has none. */
export function parse(raw) {
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) return null;

  const data = {};
  for (const line of match[1].split('\n')) {
    const field = line.match(/^(\w+):\s*(.*)$/);
    if (!field) continue;
    let value = field[2].trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    else if (value.startsWith('[')) value = JSON.parse(value.replace(/'/g, '"'));
    else if (value === 'true') value = true;
    else if (value === 'false') value = false;
    data[field[1]] = value;
  }
  return { data, body: match[2] };
}

/** Every published post, newest first. A post that can't be read stops the build. */
export function loadPosts() {
  return fs
    .readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf-8');
      const post = parse(raw);
      if (!post?.data.title || !post.data.date) throw new Error(`${file} has no title or date`);
      return { slug: file.replace(/\.md$/, ''), excerpt: '', ...post.data, raw };
    })
    .filter((post) => post.published !== false)
    .sort((a, b) => b.date.localeCompare(a.date));
}
