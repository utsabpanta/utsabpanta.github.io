import { Link } from 'react-router-dom';
import { tidy, topicOf } from '../lib/posts';
import type { PostMeta } from '../types/blog';

export default function PostGrid({ posts }: { posts: PostMeta[] }) {
  return (
    <ul className="post-grid">
      {posts.map((post) => (
        <li key={post.slug}>
          <h3>
            <Link to={`/blog/${post.slug}`}>{tidy(post.title)}</Link>
          </h3>
          <p className="meta">
            {topicOf(post)}, {post.readTime} min
          </p>
        </li>
      ))}
    </ul>
  );
}
