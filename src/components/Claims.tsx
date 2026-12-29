import { useState } from 'react';
import { claims } from '../data/site';

/** Three ways to say who I am. The first one stays until the reader picks another. */
export default function Claims() {
  const [shown, setShown] = useState(0);
  return (
    <div className="claims">
      <div className="claims__stack">
        {claims.map(({ label, claim, more }, i) => (
          <div key={label} className={i === shown ? 'is-shown' : undefined}>
            <p className="intro__claim">{claim}</p>
            <p className="intro__more">{more}</p>
          </div>
        ))}
      </div>
      <div className="claims__stops" role="group" aria-label="Choose an introduction">
        {claims.map(({ label }, i) => (
          <button key={label} type="button" aria-pressed={i === shown} onClick={() => setShown(i)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
