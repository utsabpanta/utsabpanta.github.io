import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gates, lanes } from '../data/lanes';
import { useActive } from '../lib/hooks';

/** The post's own example, drawn: three changes set off together, and stop where they should. */
export default function Lanes() {
  const figure = useRef<HTMLOListElement>(null);
  const active = useActive(figure, 0.6);
  const [ran, setRan] = useState(false);
  useEffect(() => {
    if (active) setRan(true);
  }, [active]);

  return (
    <ol className={ran ? 'lanes is-running' : 'lanes'} ref={figure} aria-hidden>
      {lanes.map(({ name, change, stops }) => (
        <li key={name}>
          <p>
            <strong>{name}:</strong> {change}
          </p>
          <div className="lanes__track">
            {ran && <i className={`lanes__run lanes__run--${Object.keys(stops).length - 1}`} />}
            {gates.map((gate) => (
              <b
                key={gate}
                className={gate in stops ? undefined : 'is-skipped'}
                style={{ '--at': `${stops[gate] ?? 0}s` } as CSSProperties}
              >
                {gate}
              </b>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
