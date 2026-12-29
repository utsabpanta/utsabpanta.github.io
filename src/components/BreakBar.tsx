import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EMAIL } from '../data/site';
import {
  breakRest,
  comeBack,
  leave,
  parts,
  startBreaking,
  total,
  useDay,
  type Day,
} from '../lib/day';

const timeOf = (ms: number) => (ms < 1 ? 'under 1 ms' : `${Math.round(ms)} ms`);
const plural = (n: number) => (n === 1 ? '1 part' : `${n} parts`);

function saysNow({ phase, down, moved, last }: Day) {
  if (phase === 'back') {
    return last.broke === total
      ? `You broke all ${total} parts. They were running again in ${timeOf(last.ms)}.`
      : `You broke ${plural(last.broke)}, and the other ${total - last.broke} never noticed. Fixed in ${timeOf(last.ms)}.`;
  }
  const id = down.at(-1);
  if (!id) return 'Press any part of the page to break it.';
  const left = total - down.length;
  if (!left) return 'Everything is down. Hold on.';
  const [name, are = 'is'] = parts[id];
  return `${name} ${are} down. ${
    moved ? '“Email me” moved to a part that’s still up.' : `The other ${left} didn’t notice.`
  }`;
}

/** Runs the bad day from the bottom of the window. */
export default function BreakBar() {
  const { pathname, hash } = useLocation();
  const day = useDay();
  const { phase, down } = day;
  const says = useRef<HTMLParagraphElement>(null);

  // It ends when the visitor goes to another page, and an address can start it.
  useEffect(() => {
    if (pathname === '/' && hash === '#break') startBreaking();
    return leave;
  }, [pathname, hash]);

  useEffect(() => {
    if (phase === 'off') return;
    says.current?.focus({ preventScroll: true });
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return;
      if (phase === 'breaking') comeBack();
      else leave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  // The button that was pressed goes away with the last part.
  const allDown = down.length === total;
  useEffect(() => {
    if (allDown) says.current?.focus({ preventScroll: true });
  }, [allDown]);

  if (phase === 'off') return null;
  return (
    <section className="breakbar" aria-label="Break this page">
      <div className="wrap">
        <ol className="breakbar__count" aria-hidden>
          {Object.keys(parts).map((id, i) => (
            <li key={id} className={i < down.length ? 'is-down' : undefined} />
          ))}
        </ol>
        <p className="breakbar__says" ref={says} tabIndex={-1} role="status">
          {saysNow(day)}
        </p>
        {phase === 'breaking' ? (
          <div className="actions">
            {down.length > 0 && !allDown && (
              <button type="button" className="button button--line" onClick={breakRest}>
                Break the rest
              </button>
            )}
            <button type="button" className="text-button" onClick={comeBack}>
              {down.length ? 'Put it back' : 'Never mind'}
            </button>
          </div>
        ) : (
          <>
            <p className="breakbar__more">
              The failures were real, and they’re in your browser’s console. The same idea at full
              size:{' '}
              <Link to="/projects#system-design-prototypes">
                a system where one failure stays small
              </Link>
              .
            </p>
            <div className="actions">
              <a className="button" href={`mailto:${EMAIL}`}>
                Email me
              </a>
              <button type="button" className="button button--line" onClick={startBreaking}>
                Break it again
              </button>
              <button type="button" className="text-button" onClick={leave}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
