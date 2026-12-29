import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { stepIn, type Place } from '../data/calls';
import { useKept } from '../lib/kept';

const spots: { place: Place; name: string; what: string }[] = [
  { place: 'out', name: 'Stay out', what: 'Leave the work with them' },
  { place: 'beside', name: 'Coach', what: 'Help them think it through' },
  { place: 'in', name: 'Join in', what: 'Do some of the work' },
];
const nameOf = (place: Place) => spots.find((spot) => spot.place === place)!.name;

interface Answers {
  picks: Place[];
  /** The one on screen. After the last comes the tally. */
  at: number;
}
const NONE: Answers = { picks: [], at: 0 };
const isAnswers = (kept: Answers) =>
  Array.isArray(kept?.picks) &&
  kept.picks.length <= stepIn.length &&
  kept.picks.every((place) => spots.some((spot) => spot.place === place)) &&
  Number.isInteger(kept.at) &&
  kept.at >= 0 &&
  kept.at <= kept.picks.length;

/** Five moments in a lead’s week. The reader takes a place first, and then I take mine. */
export default function Stand() {
  const [{ picks, at }, setAnswers] = useKept('stand', NONE, isAnswers);
  const question = useRef<HTMLHeadingElement>(null);
  const asked = useRef(false);

  const situation = stepIn[at];
  const pick = picks[at];
  const agreed = picks.filter((place, i) => place === stepIn[i].place).length;

  const go = (next: Answers) => {
    asked.current = true;
    setAnswers(next);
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
                      onChange={() => setAnswers({ picks: [...picks.slice(0, at), place], at })}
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
                onClick={() => go({ picks, at: at + 1 })}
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
                {stepIn.map(({ label, place, lead, reason }, i) => (
                  <li key={label} className={picks[i] === place ? 'is-same' : undefined}>
                    <strong>{label}</strong>
                    <span>You: {nameOf(picks[i])}</span>
                    <span>Me: {nameOf(place)}</span>
                    {picks[i] !== place && (
                      <p>
                        {lead} {reason}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" className="button button--next" onClick={() => go(NONE)}>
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
          There’s more on this in{' '}
          <Link to="/blog/technically-sharp-engineering-manager">
            my post on staying technical as a manager
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
