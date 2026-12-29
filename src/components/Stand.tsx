import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { stepIn, type Place } from '../data/calls';
import { useKept } from '../lib/kept';

const spots: { place: Place; name: string; what: string }[] = [
  { place: 'out', name: 'Stay out', what: 'It’s theirs' },
  { place: 'beside', name: 'Coach', what: 'Ask, don’t solve' },
  { place: 'in', name: 'Join in', what: 'Do some of the work' },
];
const nameOf = (place: Place) => spots.find((spot) => spot.place === place)!.name;

const isPicks = (kept: Place[]) =>
  Array.isArray(kept) &&
  kept.length <= stepIn.length &&
  kept.every((place) => spots.some((spot) => spot.place === place));

/** Five moments in a lead’s week. The reader takes a place first, and then I take mine. */
export default function Stand() {
  const [picks, setPicks] = useKept<Place[]>('stand', [], isPicks);
  /** The one on screen. After the last comes the tally. */
  const [at, setAt] = useState(0);
  const question = useRef<HTMLHeadingElement>(null);
  const asked = useRef(false);

  const situation = stepIn[at];
  const pick = picks[at];
  const agreed = picks.filter((place, i) => place === stepIn[i].place).length;

  const go = (to: number) => {
    asked.current = true;
    setAt(to);
  };
  // The button that was pressed is gone, so the keyboard goes on to the next question.
  useEffect(() => {
    if (asked.current) question.current?.focus({ preventScroll: true });
  }, [at]);

  return (
    <section className="stand" id="stand" aria-labelledby="stand-title">
      <div className="wrap">
        <header className="stand__head">
          <h2 id="stand-title">Where would you stand?</h2>
          <p>
            Five moments that every lead runs into. Choose how close you’d get to the work, and then
            see what I’d do.
          </p>
        </header>

        <div className="stand__stage">
          <ol className="steps" aria-hidden>
            {stepIn.map(({ label }, i) => (
              <li key={label} className={i < at ? 'is-done' : i === at ? 'is-now' : undefined} />
            ))}
          </ol>
          {situation ? (
            <>
              <h3 ref={question} tabIndex={-1}>
                <span className="sr-only">
                  {at + 1} of {stepIn.length}:{' '}
                </span>
                {situation.label}.
              </h3>
              <fieldset className="spots" key={at}>
                <legend className="sr-only">Where would you stand?</legend>
                {spots.map(({ place, name, what }) => (
                  <label key={place}>
                    <input
                      type="radio"
                      name="stand"
                      checked={pick === place}
                      onChange={() => setPicks([...picks.slice(0, at), place])}
                    />
                    <span className="spots__box">
                      <strong>{name}</strong>
                      {what}
                      <span className="spots__who" aria-hidden>
                        {pick === place && <i>You</i>}
                        {pick && situation.place === place && <b>Me</b>}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="stand__answer" aria-live="polite" aria-atomic="true">
                {!pick && <p>Pick one, and I’ll take my place too.</p>}
                {pick && (
                  <div>
                    <p className="demo__lead">
                      {pick === situation.place ? 'Same here. ' : ''}
                      {situation.lead}
                    </p>
                    <p>{situation.reason}</p>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="button button--next"
                disabled={!pick}
                onClick={() => go(at + 1)}
              >
                {at + 1 < stepIn.length ? 'Next moment' : 'See where we agree'}
              </button>
            </>
          ) : (
            <>
              <h3 ref={question} tabIndex={-1}>
                We agreed on {agreed} of {stepIn.length}.
              </h3>
              <ul className="stand__tally">
                {stepIn.map(({ label, place }, i) => (
                  <li key={label} className={picks[i] === place ? 'is-same' : undefined}>
                    <strong>{label}</strong>
                    <span>You: {nameOf(picks[i])}</span>
                    <span>Me: {nameOf(place)}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="button button--next"
                onClick={() => {
                  setPicks([]);
                  go(0);
                }}
              >
                Start again
              </button>
            </>
          )}
        </div>

        <details className="stand__all">
          <summary>Just show me your five answers</summary>
          <dl>
            {stepIn.map(({ label, lead, reason }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <strong>{lead}</strong> {reason}
                </dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="stand__source">
          The reasons are in{' '}
          <Link to="/blog/technically-sharp-engineering-manager">
            my post on staying technical as a manager
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
