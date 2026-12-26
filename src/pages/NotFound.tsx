import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

export default function NotFound() {
  return (
    <div className="wrap page not-found">
      <SEO title="Page not found" />
      <h1>Page not found</h1>
      <p>There’s no page at this address. It may have moved, or the link may have a typo.</p>
      <p className="actions">
        <Link className="button" to="/">
          Go home
        </Link>
        <Link to="/blog">Browse the writing</Link>
      </p>
    </div>
  );
}
