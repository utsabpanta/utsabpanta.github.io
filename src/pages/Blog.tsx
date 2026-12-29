import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Contact from '../components/Contact';
import Mark from '../components/Mark';
import PageHead from '../components/PageHead';
import SEO from '../components/SEO';
import { SITE_URL } from '../data/site';
import { useKept } from '../lib/kept';
import { allPosts, formatDate, tidy, topicOf, topics } from '../lib/posts';
import type { PostMeta } from '../types/blog';

const blogSchema = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'Utsab Pant: Writing',
  url: `${SITE_URL}/blog`,
  author: { '@type': 'Person', name: 'Utsab Pant', url: SITE_URL },
};

const views = ['By topic', 'By date'] as const;

const yearOf = (post: PostMeta) => post.date.slice(0, 4);
const years = [...new Set(allPosts.map(yearOf))];

function Rows({ posts, withTopic }: { posts: PostMeta[]; withTopic?: boolean }) {
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.slug} className="post-row">
          <h3>
            <Link to={`/blog/${post.slug}`}>
              <span>{tidy(post.title)}</span>
            </Link>
          </h3>
          <p className="meta">
            {withTopic && <span>{topicOf(post)}</span>}
            <time dateTime={post.date}>{formatDate(post.date, 'short')}</time>
            <span>{post.readTime} min</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

function Latest({ post }: { post: PostMeta }) {
  return (
    <section className="group latest" aria-label="Latest">
      <h2>Latest</h2>
      <div>
        <h3>
          <Link to={`/blog/${post.slug}`}>
            <span>{tidy(post.title)}</span>
          </Link>
        </h3>
        <p>{tidy(post.excerpt)}</p>
        <p className="meta">
          <time dateTime={post.date}>{formatDate(post.date, 'short')}</time>, {post.readTime} min
        </p>
        <Mark name={topicOf(post)} />
      </div>
    </section>
  );
}

export default function Blog() {
  const [view, setView] = useKept<(typeof views)[number]>('posts-by', 'By topic', (kept) =>
    views.includes(kept)
  );
  const [arranged, setArranged] = useState(false);
  const [search, setSearch] = useKept('posts-search', '');
  const term = useDeferredValue(search.trim().toLowerCase());

  const found = useMemo(
    () =>
      term
        ? allPosts.filter((post) =>
            [post.title, post.excerpt, post.tags.join(' ').replace(/-/g, ' ')].some((text) =>
              text.toLowerCase().includes(term)
            )
          )
        : allPosts,
    [term]
  );

  const clear = () => {
    setSearch('');
    // The button is about to disappear, so the keyboard goes back to the search.
    document.getElementById('post-search')?.focus();
  };

  const groups =
    view === 'By topic'
      ? // The latest post is just above. "Other" is under By date.
        topics
          .filter((topic) => topic !== 'Other')
          .map((topic) => ({
            title: topic,
            posts: allPosts.slice(1).filter((post) => topicOf(post) === topic),
          }))
      : years.map((year) => ({
          title: year,
          posts: allPosts.filter((post) => yearOf(post) === year),
        }));

  return (
    <>
      <SEO
        title="Writing"
        description="Essays by Utsab Pant on software architecture, leading engineering teams and working with coding agents."
        path="/blog"
        schema={blogSchema}
      />
      <PageHead mark="receipts">
        <h1>Writing</h1>
        <p>
          Software architecture, leading engineering teams, and working with coding agents.{' '}
          <a href="/rss.xml">Subscribe by RSS</a>
        </p>
      </PageHead>
      <div className="wrap page">
        <div className="tools">
          {/* What a search finds is one list, so there is nothing to arrange. */}
          <fieldset className="picker" disabled={!!term}>
            <legend className="sr-only">Arrange posts</legend>
            {views.map((name) => (
              <label key={name}>
                <input
                  type="radio"
                  name="view"
                  value={name}
                  checked={view === name}
                  onChange={() => {
                    setView(name);
                    setArranged(true);
                  }}
                />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          <label className="search">
            <span>Search titles and topics</span>
            <input
              id="post-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        <p role="status" className={term ? 'found' : 'sr-only'}>
          {term &&
            (found.length
              ? `${found.length} ${found.length === 1 ? 'post' : 'posts'}`
              : 'No posts match that.')}
        </p>

        {term ? (
          found.length > 0 ? (
            <Rows posts={found} withTopic />
          ) : (
            <p className="after">
              <button type="button" className="button" onClick={clear}>
                Show all posts
              </button>
            </p>
          )
        ) : (
          <div key={view} className={arranged ? 'swap' : undefined}>
            {view === 'By topic' && <Latest post={allPosts[0]} />}
            {groups.map(({ title, posts }) => (
              <section key={title} className="group" aria-label={title}>
                <h2>
                  {view === 'By topic' && <Mark name={title} />}
                  {title}
                </h2>
                <Rows posts={posts} withTopic={view === 'By date'} />
              </section>
            ))}
          </div>
        )}
      </div>
      <Contact />
    </>
  );
}
