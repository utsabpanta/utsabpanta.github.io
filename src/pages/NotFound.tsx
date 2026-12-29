import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead';
import SEO from '../components/SEO';

export default function NotFound() {
  return (
    <>
      <SEO title="Page not found" />
      <PageHead>
        <h1>Page not found</h1>
        <p>There’s no page at this address. It may have moved, or the link may have a typo.</p>
        <p className="actions">
          <Link className="button" to="/">
            Go home
          </Link>
          <Link to="/projects">See the projects</Link>
          <Link to="/blog">Browse the writing</Link>
        </p>
      </PageHead>
      {/* A line that stops before it gets there. */}
      <div className="wrap page">
        <svg className="lost" viewBox="0 0 640 130" aria-hidden>
          <path className="edge" d="M52 65H236V27H338" />
          <path className="edge edge--nightly" d="M392 27H484V65H588" />
          <rect className="node__box" x="2" y="40" width="50" height="50" />
          <rect className="lost__gap" x="340" y="2" width="50" height="50" />
          <rect className="node__box" x="588" y="40" width="50" height="50" />
          <rect className="request" x="300" y="21" width="12" height="12" />
        </svg>
      </div>
    </>
  );
}
