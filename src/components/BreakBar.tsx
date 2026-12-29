import { useEffect, useRef } from 'react';
import { useBeforePaint } from '../lib/kept';
import { Link, useLocation } from 'react-router-dom';
import { EMAIL, GITHUB } from '../data/site';
import {
  breakRest,
  comeBack,
  isQuiet,
  leave,
  parts,
  startBreaking,
  total,
  useDay,
  type Day,
} from '../lib/day';

const HOW = `${GITHUB}/utsabpanta.github.io/blob/main/src/components/Part.tsx`;
const timeOf = (ms: number) => (ms < 1 ? 'under 1 ms' : `${Math.round(ms)} ms`);
const plural = (n: number) => (n === 1 ? '1 part' : `${n} parts`);

function saysNow({ phase, down, moved, rest, last }: Day) {
  if (phase === 'back') {
    return last.broke === total
      ? `You broke all ${total} parts, and “Email me” never went away.`
      : `You broke ${plural(last.broke)}, and the other ${total - last.broke} never noticed.`;
  }
  const id = down.at(-1);
  if (!id) return `This page is ${total} separate parts. Press one to break it.`;
  const left = total - down.length;
  if (!left) return 'Everything is down, except the way to reach me.';
  if (rest) return 'Taking down the rest…';
  const [name, are = 'is'] = parts[id];
  return `${name} ${are} down. ${
    moved ? '“Email me” moved to a part that’s still up.' : `The other ${left} didn’t notice.`
  }`;
}

/** Runs the bad day from the bottom of the window. */
export default function BreakBar() {
  const { pathname, hash } = useLocation();
  const day = useDay();
  const { phase, down, rest, last } = day;
  const bar = useRef<HTMLElement>(null);
  const says = useRef<HTMLParagraphElement>(null);

  // It ends when the visitor goes to another page, and an address can start it.
  useEffect(() => {
    if (pathname === '/' && hash === '#break') startBreaking();
    return leave;
  }, [pathname, hash]);

  const on = phase !== 'off';
  // The end of the page has to be able to scroll clear of the bar.
  useBeforePaint(() => {
    if (!on || !bar.current) return;
    const { style } = document.documentElement;
    const watch = new ResizeObserver(() =>
      style.setProperty('--bar', `${bar.current?.offsetHeight ?? 0}px`)
    );
    watch.observe(bar.current);
    return () => {
      watch.disconnect();
      style.removeProperty('--bar');
    };
  }, [on]);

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

  if (!on) return null;
  return (
    <section className="breakbar" aria-label="Break this page" ref={bar}>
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
            {!rest && (
              <button type="button" className="button button--line" onClick={breakRest}>
                {down.length ? 'Break the rest' : 'Break everything'}
              </button>
            )}
            <button type="button" className="text-button" onClick={comeBack}>
              {down.length ? 'Put it back' : 'Never mind'}
              <kbd>Esc</kbd>
            </button>
          </div>
        ) : (
          <>
            <p className="breakbar__more">
              The failures were real: the errors are in your browser’s console. Drawing{' '}
              {last.broke === 1 ? 'it' : 'them'} again took {timeOf(last.ms)}, and the flying was
              just for show. See <a href={HOW}>the code</a>, or{' '}
              <Link to="/projects#system-design-prototypes">the same idea in a bigger system</Link>.
            </p>
            <div
              className="actions"
              onClickCapture={(event) => {
                // These have just taken the place of the buttons that were here.
                if (event.detail === 0 || !isQuiet()) return;
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              <a className="button" href={`mailto:${EMAIL}`}>
                Email me
              </a>
              <button type="button" className="button button--line" onClick={() => startBreaking()}>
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
