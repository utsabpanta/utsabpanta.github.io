import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { changes, gates, lanes } from '../data/lanes';
import { useMotion } from '../lib/motion';

const START = 3;

/** A decision about a team, to try out: who should read a change before it merges? */
export default function Lanes() {
  const [chosen, setChosen] = useState(START);
  /** Goes up with each run, so that every choice sends a change on its way. */
  const [run, setRun] = useState(0);
  const moving = useMotion();
  const figure = useRef<HTMLOListElement>(null);
  const { lane, reason } = changes[chosen];

  // The first one sets off when the lanes come into view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setRun((before) => before || 1);
      },
      { threshold: 0.6 }
    );
    observer.observe(figure.current!);
    return () => observer.disconnect();
  }, []);

  const choose = (index: number) => {
    setChosen(index);
    setRun((before) => before + 1);
  };

  return (
    <section className="lanes" aria-labelledby="lanes-title">
      <div className="wrap lanes__inner" data-reveal="">
        <div className="lanes__words">
          <h2 id="lanes-title">How much review does a change need?</h2>
          <p>
            A team runs out of careful reading long before it runs out of code. I’d spend that time
            where a mistake costs the most. Pick a change and see who reads it.
          </p>
          <fieldset className="picker">
            <legend className="sr-only">Choose a change</legend>
            {changes.map(({ label }, i) => (
              <label key={label}>
                <input
                  type="radio"
                  name="change"
                  checked={i === chosen}
                  onChange={() => choose(i)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        </div>
        <div className="lanes__figure">
          <ol ref={figure} aria-hidden>
            {lanes.map(({ name, stops }, i) => (
              <li
                key={name}
                className={i !== lane ? undefined : run > 0 ? 'is-open is-running' : 'is-open'}
              >
                <span>{name}</span>
                <div className="lanes__track">
                  {i === lane && moving && run > 0 && (
                    <i
                      key={run}
                      className={`lanes__run lanes__run--${Object.keys(stops).length - 1}`}
                    />
                  )}
                  {gates.map((gate) => (
                    <b
                      // A new run mounts the gates again, so that they light up one by one.
                      key={i === lane ? `${gate}-${run}` : gate}
                      className={gate in stops ? undefined : 'is-skipped'}
                      style={{ '--at': `${stops[gate] ?? 0}s` } as React.CSSProperties}
                    >
                      {gate}
                    </b>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <div className="lanes__caption" aria-live="polite" aria-atomic="true">
            <div key={chosen}>
              <p className="demo__lead">{lanes[lane].lead}</p>
              <p>{reason}</p>
            </div>
          </div>
        </div>
        <p className="lanes__source">
          These are the lanes I’d set up. The reasons are in{' '}
          <Link to="/blog/how-much-human-review-is-enough">my post on review</Link>.
        </p>
      </div>
    </section>
  );
}
