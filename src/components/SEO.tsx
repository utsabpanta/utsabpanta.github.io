import { Helmet } from 'react-helmet-async';
import { DESCRIPTION, ROLE, SITE_URL } from '../data/site';

const SITE_NAME = 'Utsab Pant';
const DEFAULT_TITLE = `${SITE_NAME} | ${ROLE}`;

/** What the pictures say. Pages without one of their own share the name. */
const NAME = '/social-name.png';
const pictures: Record<string, string> = {
  [NAME]: SITE_NAME,
  '/social-home.png':
    'Knock out a piece of this page, by Utsab Pant. Words and pictures from the page lie in a heap at the bottom.',
  '/social.png':
    'Try to charge this customer twice, by Utsab Pant. A drawing of the 512 ways a payment can go. In 405 of them, the card is charged twice.',
};

interface SEOProps {
  title?: string;
  description?: string;
  /** Leave out on a page that shouldn't be indexed. */
  path?: string;
  type?: 'website' | 'article';
  image?: string;
  article?: { publishedTime: string; tags: string[] };
  schema?: Record<string, unknown>;
}

export default function SEO({
  title,
  description = DESCRIPTION,
  path,
  type = 'website',
  image = NAME,
  article,
  schema,
}: SEOProps) {
  const pageTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
  const url = `${SITE_URL}${path ?? '/'}`;
  const picture = new URL(image, SITE_URL).href;

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      {path === undefined ? (
        <meta name="robots" content="noindex" />
      ) : (
        <link rel="canonical" href={url} />
      )}

      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={picture} />
      <meta property="og:image:alt" content={pictures[image] ?? SITE_NAME} />

      {article && <meta property="article:published_time" content={article.publishedTime} />}
      {article?.tags.map((tag) => (
        <meta key={tag} property="article:tag" content={tag} />
      ))}
      {article && <meta property="article:author" content={SITE_NAME} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={picture} />

      {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
    </Helmet>
  );
}
