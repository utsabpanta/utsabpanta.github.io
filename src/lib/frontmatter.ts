import type { PostMeta } from '../types/blog';

/** Reads a post's frontmatter. Shared by the Vite plugin at build time and the site at run time. */
export function parsePost(slug: string, raw: string): { meta: PostMeta; body: string } {
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  // The page prints the title itself, so a post that opens by repeating it doesn't need to.
  const body = (match ? match[2] : raw).replace(/^\s*# .*\n/, '');
  const data: Record<string, unknown> = {};

  for (const line of match ? match[1].split('\n') : []) {
    const field = line.match(/^(\w+):\s*(.*)$/);
    if (!field) continue;
    const text = field[2].trim();
    let value: unknown = text;
    if (text.startsWith('"') && text.endsWith('"')) value = text.slice(1, -1);
    else if (text.startsWith('[')) {
      try {
        value = JSON.parse(text.replace(/'/g, '"'));
      } catch {
        value = [];
      }
    } else if (text === 'true') value = true;
    else if (text === 'false') value = false;
    data[field[1]] = value;
  }

  const words = body.trim().split(/\s+/).length;
  return {
    body,
    meta: {
      slug,
      title: (data.title as string) || 'Untitled',
      excerpt: (data.excerpt as string) || '',
      date: (data.date as string) || new Date().toISOString().slice(0, 10),
      tags: (data.tags as string[]) || [],
      published: data.published !== false,
      coverImage: (data.coverImage as string) || undefined,
      words,
      readTime: Math.max(1, Math.ceil(words / 200)),
    },
  };
}
