import { Component, type ReactNode } from 'react';
import { reloadOnce } from '../lib/reload';
import PageHead from './PageHead';

/** Without this, one part of a page that fails to load would take the header and the rest with it. */
export default class Recover extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    reloadOnce();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <PageHead>
        <h1>This page didn’t load</h1>
        <p>The connection may have dropped on the way.</p>
        <p className="actions">
          {/* Its own address, as a full page load. */}
          <a className="button" href="">
            Try again
          </a>
          <a href="/">Go home</a>
        </p>
      </PageHead>
    );
  }
}
