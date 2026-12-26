import { useState } from 'react';
import { claims } from '../data/site';
import { useMotion } from '../lib/motion';

/** Three ways to say who I am. They take turns until the reader picks one. */
export default function Claims() {
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState(false);
  /** The first one arrives with the page, so only the later ones have an entrance of their own. */
  const [turns, setTurns] = useState(0);
  const running = useMotion() && !picked;

  const show = (index: number) => {
    setShown(index);
    setTurns((before) => before + 1);
  };

  return (
    <div className="claims">
      <div className="claims__stack">
        {claims.map(({ label, claim, more }, i) => (
          <div
            key={label}
            className={i !== shown ? undefined : turns > 0 ? 'is-shown is-next' : 'is-shown'}
          >
            <p className="intro__claim">{claim}</p>
            <p className="intro__more">{more}</p>
          </div>
        ))}
      </div>
      <div className="claims__stops" role="group" aria-label="Choose an introduction">
        {claims.map(({ label }, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={i === shown}
            onClick={() => {
              setPicked(true);
              show(i);
            }}
          >
            {i === shown && (
              <i
                className={running ? 'is-running' : undefined}
                onAnimationEnd={() => running && show((shown + 1) % claims.length)}
              />
            )}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
