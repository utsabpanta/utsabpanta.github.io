import { Component, type ReactNode } from 'react';
import { breakPart, isQuiet, parts, report, useDay, type PartId } from '../lib/day';
import { useMotion } from '../lib/motion';
import Lifeline from './Lifeline';

class Broken extends Error {
  name = 'Broken';
}

/** Throws while it is drawn, as a bug would. */
function Fuse({ id, blown, children }: { id: PartId; blown: boolean; children: ReactNode }) {
  if (blown) throw new Broken(`${parts[id][0]} went down. A visitor knocked it out.`);
  return children;
}

/** What is left of a part. The pieces of one that a visitor broke say enough, if they may fall. */
function Gap({ id, planned }: { id: PartId; planned: boolean }) {
  const moving = useMotion();
  const { home } = useDay();
  if (planned && (moving || !home)) return null;
  const [name, are = 'is'] = parts[id];
  return (
    <p className="part__gap">
      {name} {are} down.{!planned && ' That wasn’t planned, and it goes no further than this.'}
    </p>
  );
}

/** Keeps the failure of one part to itself, whether a visitor caused it or a mistake of mine. */
class Boundary extends Component<
  { id: PartId; blown: boolean; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    report(this.props.id, error instanceof Broken);
  }

  componentDidUpdate(before: { blown: boolean }) {
    if (this.state.error && before.blown && !this.props.blown) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <Gap id={this.props.id} planned={error instanceof Broken} />;
  }
}

/** A part of the page that can fail without the others. */
export default function Part({
  id,
  className = '',
  children,
}: {
  id: PartId;
  className?: string;
  children: ReactNode;
}) {
  const { phase, broken, home } = useDay();
  const blown = broken.includes(id);
  const breaking = phase === 'breaking';

  return (
    <Boundary id={id} blown={blown}>
      <Fuse id={id} blown={blown}>
        <div className={`part ${className}`} data-part={id}>
          {home === id && id !== 'intro' && <Lifeline />}
          {/* While it can be broken, the buttons and links in it are out of reach. */}
          <div className="part__in" {...(breaking ? { inert: '' } : {})}>
            {children}
          </div>
          {breaking && (
            <button
              type="button"
              className="part__hit"
              aria-label={`Knock out ${parts[id][0].replace(/^The/, 'the')}`}
              onClick={({ clientX, clientY, currentTarget, detail }) => {
                if (detail === 0) {
                  const buttons = [...document.querySelectorAll<HTMLElement>('.part__hit')];
                  const at = buttons.indexOf(currentTarget);
                  breakPart(id);
                  // The button went down with it, so the keyboard goes on to the next one.
                  const next = buttons[at + 1] ?? buttons[at - 1];
                  next?.focus({ preventScroll: true });
                  window.setTimeout(() => next?.scrollIntoView({ block: 'nearest' }), 500);
                } else if (!isQuiet()) {
                  breakPart(id, { x: clientX, y: clientY });
                  // Not to the next one, or the space bar would break that instead of scrolling.
                  document
                    .querySelector<HTMLElement>('.breakbar__says')
                    ?.focus({ preventScroll: true });
                }
              }}
            />
          )}
        </div>
      </Fuse>
    </Boundary>
  );
}
