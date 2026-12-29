import { Suspense, type ComponentType } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Blog from './pages/Blog';
import Home from './pages/Home';
import Payments from './pages/Payments';
import NotFound from './pages/NotFound';
import Projects from './pages/Projects';

/**
 * The post page brings the markdown renderer with it, so it loads on demand in the browser.
 * The server passes the real component, because it can't wait for a lazy one.
 */
export default function App({ Post }: { Post: ComponentType }) {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="projects" element={<Projects />} />
        <Route path="payments" element={<Payments />} />
        <Route path="blog" element={<Blog />} />
        <Route
          path="blog/:slug"
          element={
            <Suspense fallback={<div className="loading" />}>
              <Post />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
