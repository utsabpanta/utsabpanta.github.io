import posts from 'virtual:posts';
import type { PostMeta } from '../types/blog';
import { parsePost } from './frontmatter';

const files = import.meta.glob<string>('../content/blog/*.md', {
  query: '?raw',
  import: 'default',
});

/** Bodies already in memory. A post page is prerendered, so its body has to be here to hydrate. */
const bodies = new Map<string, string>();

/** Straight quotes and spaced hyphens, set as a printer would. The posts themselves stay as written. */
export const tidy = (text: string) => text.replace(/(\w)'(\w)/g, '$1’$2').replace(/ - /g, ' – ');

export const allPosts: PostMeta[] = posts;

export const getPost = (slug: string) => posts.find((post) => post.slug === slug);

export const getBody = (slug: string) => bodies.get(slug);

export async function loadBody(slug: string): Promise<void> {
  const file = files[`../content/blog/${slug}.md`];
  if (file && !bodies.has(slug)) bodies.set(slug, parsePost(slug, await file()).body);
}

export const topics = ['Architecture', 'Leadership', 'Agentic engineering', 'Other'] as const;

export type Topic = (typeof topics)[number];

/** One home for each post on the writing page. Tags overlap too much to group by. */
const topicBySlug: Record<string, Topic> = {
  'event-driven-architecture-guide': 'Architecture',
  'api-design-principles': 'Architecture',
  'the-art-of-good-abstractions': 'Architecture',
  'rag-architecture-patterns': 'Architecture',
  'aws-reinvent-2025-serverless-revolution': 'Architecture',
  'technically-sharp-engineering-manager': 'Leadership',
  'technical-debt-as-leadership': 'Leadership',
  'code-review-culture': 'Leadership',
  'how-engineering-organizations-should-adopt-ai-agents': 'Leadership',
  'ai-in-edtech-teaching-not-shortcuts': 'Leadership',
  'welcome-to-my-blog': 'Other',
};

const agentTags = ['agentic-engineering', 'artificial-intelligence', 'ai', 'claude'];
const leadershipTags = ['leadership', 'engineering-leadership', 'engineering-management'];

/** A new post that isn't in the list above goes by its tags. */
export function topicOf(post: PostMeta): Topic {
  const has = (tags: string[]) => post.tags.some((tag) => tags.includes(tag));
  if (topicBySlug[post.slug]) return topicBySlug[post.slug];
  if (has(agentTags)) return 'Agentic engineering';
  return has(leadershipTags) ? 'Leadership' : 'Architecture';
}

/** The closest posts by shared tags, with one from another topic where there is one. */
export function relatedPosts(post: PostMeta): PostMeta[] {
  const shared = (other: PostMeta) => other.tags.filter((tag) => post.tags.includes(tag)).length;
  const others = posts
    .filter((other) => other.slug !== post.slug)
    .sort((a, b) => shared(b) - shared(a) || b.date.localeCompare(a.date));
  const [first, second, ...rest] = others;
  const third = [first, second].some((other) => topicOf(other) !== topicOf(post))
    ? rest[0]
    : rest.find((other) => !['Other', topicOf(post)].includes(topicOf(other)));
  return [first, second, third ?? rest[0]];
}

const MONTHS =
  'January February March April May June July August September October November December'.split(
    ' '
  );

/**
 * Formats the date as written. `new Date('2026-12-25')` is midnight UTC, which is still the
 * 24th in Chicago, so going through Date showed US readers the day before.
 */
export function formatDate(date: string, style: 'long' | 'short' | 'day' = 'long'): string {
  const [year, month, day] = date.split('-').map(Number);
  const name = MONTHS[month - 1];
  if (style === 'day') return `${name.slice(0, 3)} ${day}`;
  if (style === 'short') return `${name.slice(0, 3)} ${day}, ${year}`;
  return `${name} ${day}, ${year}`;
}
