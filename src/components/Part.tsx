import { Component, type ReactNode } from 'react';
import { breakPart, parts, report, useDay, type PartId } from '../lib/day';
import Lifeline from './Lifeline';

class Broken extends Error {
  name = 'Broken';
}

/** Throws while it is drawn, as a bug would. */
function Fuse({ id, blown, children }: { id: PartId; blown: boolean; children: ReactNode }) {
  if (blown) throw new Broken(`${parts[id][0]} went down. A visitor broke it.`);
  return children;
}

/** Keeps the failure of one part to itself. */
class Boundary extends Component<
  { id: PartId; blown: boolean; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (error instanceof Broken) report(this.props.id);
  }

  componentDidUpdate() {
    if (this.state.error && !this.props.blown) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    // One that nobody asked for is not part of the game.
    if (!(error instanceof Broken)) throw error;
    return null;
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
          {breaking && home === id && id !== 'intro' && <Lifeline />}
          {/* While it can be broken, the buttons and links in it are out of reach. */}
          <div className="part__in" {...(breaking ? { inert: '' } : {})}>
            {children}
          </div>
          {breaking && (
            <button
              type="button"
              className="part__hit"
              aria-label={`Break ${parts[id][0].replace(/^The/, 'the')}`}
              onClick={({ clientX, clientY, currentTarget, detail }) => {
                const buttons = [...document.querySelectorAll<HTMLElement>('.part__hit')];
                const at = buttons.indexOf(currentTarget);
                breakPart(id, detail ? { x: clientX, y: clientY } : undefined);
                // The button went down with it, so the keyboard goes on to the next one.
                (buttons[at + 1] ?? buttons[at - 1])?.focus({ preventScroll: detail > 0 });
              }}
            />
          )}
        </div>
      </Fuse>
    </Boundary>
  );
}
