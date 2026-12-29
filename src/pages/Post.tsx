import { useEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import portrait from '../assets/utsab.webp';
import CopyButton from '../components/CopyButton';
import PageHead from '../components/PageHead';
import PostGrid from '../components/PostGrid';
import SEO from '../components/SEO';
import { figureSays } from '../data/figures';
import { EMAIL, postCode, SITE_URL } from '../data/site';
import { useCurrentSection } from '../lib/hooks';
import { formatDate, getBody, getPost, loadBody, relatedPosts, tidy, topicOf } from '../lib/posts';
import type { PostMeta } from '../types/blog';
import NotFound from './NotFound';

type HastNode = NonNullable<ExtraProps['node']>['children'][number];

const textOf = (nodes: HastNode[]): string =>
  nodes
    .map((node) =>
      node.type === 'text' ? node.value : 'children' in node ? textOf(node.children) : ''
    )
    .join('');

/** Sets quotes and dashes in the words of a post, and leaves its code alone. */
function tidyText() {
  const walk = (nodes: HastNode[]) =>
    nodes.forEach((node) => {
      if (node.type === 'text') node.value = tidy(node.value);
      else if ('children' in node && !['code', 'pre'].includes(node.tagName)) walk(node.children);
    });
  return (tree: { children: HastNode[] }) => walk(tree.children);
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

/** The h2s of a post, skipping anything that only looks like one inside a code fence. */
function outline(body: string) {
  const seen = new Set<string>();
  return body
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, '')
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) =>
      line
        .slice(3)
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*]/g, '')
        .trim()
    )
    .map((text) => ({ id: slugify(text), text: tidy(text) }))
    .filter(({ id }) => id && !seen.has(id) && seen.add(id));
}

/** Only something that scrolls has to be reachable with the keyboard. */
function useOverflow() {
  const ref = useRef<HTMLPreElement>(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const sizes = new ResizeObserver(() => setOverflows(el.scrollWidth > el.clientWidth + 1));
    sizes.observe(el);
    return () => sizes.disconnect();
  }, []);
  return { ref, tabIndex: overflows ? 0 : undefined };
}

const languages: Record<string, string> = {
  bash: 'shell',
  html: 'HTML',
  javascript: 'JavaScript',
  js: 'JavaScript',
  json: 'JSON',
  markdown: 'Markdown',
  python: 'Python',
  sql: 'SQL',
  tsx: 'TypeScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  yaml: 'YAML',
};

function CodeBlock({ node, children }: ComponentPropsWithoutRef<'pre'> & ExtraProps) {
  const box = useOverflow();
  const text = textOf(node?.children ?? []);
  const says = figureSays(text);
  if (says) {
    return (
      <div className="code code--figure">
        <pre {...box} role="img" aria-label={says}>
          {children}
        </pre>
      </div>
    );
  }
  const code = node?.children.find((child) => child.type === 'element');
  const classes = code?.type === 'element' ? String(code.properties.className ?? '') : '';
  const language = languages[classes.match(/language-(\w+)/)?.[1] ?? ''];
  const name = language ? `${language} code` : 'code';
  return (
    <div className="code">
      <pre
        {...box}
        role={box.tabIndex === 0 ? 'group' : undefined}
        aria-label={box.tabIndex === 0 ? name : undefined}
      >
        {children}
      </pre>
      <CopyButton text={() => text.replace(/\n$/, '')} what={`the ${name}`} />
    </div>
  );
}

const components: Components = {
  // The page already has its h1. A few posts open with one of their own.
  h1: ({ node, children }) => <h2 id={slugify(textOf(node?.children ?? []))}>{children}</h2>,
  h2: ({ node, children }) => <h2 id={slugify(textOf(node?.children ?? []))}>{children}</h2>,
  a: ({ href = '', children }) =>
    href.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a>,
  pre: CodeBlock,
  // The boxes of a checklist. They can't be ticked here, and the words beside them say it all.
  input: () => <span className="box" aria-hidden />,
  // An empty corner cell isn't the heading of anything.
  th: ({ children }) => (children ? <th scope="col">{children}</th> : <td />),
  table: ({ children }) => (
    <div className="post-table" tabIndex={0} role="group" aria-label="Table">
      <table>{children}</table>
    </div>
  ),
};

function Outline({ items }: { items: { id: string; text: string }[] }) {
  const current = useCurrentSection(items.map((item) => item.id));
  const list = (
    <ol>
      {items.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} aria-current={item.id === current ? 'true' : undefined}>
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <nav className="contents-list" aria-label="In this post">
        {list}
      </nav>
      <details className="outline-small">
        <summary>In this post</summary>
        {list}
      </details>
    </>
  );
}

function schemaFor(post: PostMeta) {
  const person = { '@type': 'Person', name: 'Utsab Pant', url: SITE_URL };
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    author: person,
    publisher: person,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${post.slug}` },
    keywords: post.tags.join(', '),
    wordCount: post.words,
    ...(post.coverImage && { image: new URL(post.coverImage, SITE_URL).href }),
  };
}

function Article({ post }: { post: PostMeta }) {
  const [body, setBody] = useState(() => getBody(post.slug));
  const [failed, setFailed] = useState(false);
  const code = postCode[post.slug];
  const items = useMemo(() => (body ? outline(body) : []), [body]);

  useEffect(() => {
    if (body) return;
    let live = true;
    loadBody(post.slug).then(
      () => live && setBody(getBody(post.slug)),
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, [body, post.slug]);

  return (
    <article className="post">
      <SEO
        title={post.title}
        description={post.excerpt}
        path={`/blog/${post.slug}`}
        type="article"
        image={post.coverImage}
        article={{ publishedTime: post.date, tags: post.tags }}
        schema={schemaFor(post)}
      />
      <PageHead mark={topicOf(post)}>
        <p className="post__back">
          <Link to="/blog">All writing</Link>
        </p>
        <h1>{tidy(post.title)}</h1>
        <p className="post__meta">
          <Link to="/" className="byline">
            <img src={portrait} width={32} height={32} alt="" />
            Utsab Pant
          </Link>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span>{post.readTime} min read</span>
          {code && <a href={code.href}>{code.label}</a>}
        </p>
      </PageHead>

      <div className="wrap post__body">
        {items.length > 1 && <Outline items={items} />}
        <div className="post__text">
          <div className={body || failed ? 'prose' : 'prose loading'}>
            {body && (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight, tidyText]}
                components={components}
              >
                {body}
              </ReactMarkdown>
            )}
            {failed && (
              <p>
                The post didn’t load. <a href={`/blog/${post.slug}`}>Try it again</a>.
              </p>
            )}
          </div>
          <footer className="author">
            <img src={portrait} width={72} height={72} loading="lazy" alt="" />
            <div>
              <p>
                I lead the engineering teams behind AP scoring at College Board, and write about
                architecture, leadership and working with agents.
              </p>
              <p>
                <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(post.title)}`}>
                  Reply by email
                </a>
                <a href="/rss.xml">Subscribe by RSS</a>
                <a href={`/blog/${post.slug}.md`}>Read as Markdown</a>
              </p>
            </div>
          </footer>
        </div>
      </div>

      <aside className="wrap related" aria-labelledby="related">
        <h2 id="related">Keep reading</h2>
        <PostGrid posts={relatedPosts(post)} />
      </aside>
    </article>
  );
}

export default function Post() {
  const { slug = '' } = useParams();
  const post = getPost(slug);
  return post ? <Article key={slug} post={post} /> : <NotFound />;
}
