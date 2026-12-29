import { useEffect, useRef } from 'react';
import { EMAIL } from '../data/site';

/** The button that can't be broken. It has just moved here, perhaps right under the pointer. */
export default function EmailMe() {
  const since = useRef(0);
  useEffect(() => {
    since.current = performance.now();
  }, []);
  return (
    <a
      className="button"
      href={`mailto:${EMAIL}`}
      data-life=""
      onClick={(event) => {
        // A press this soon was meant for what was here before.
        if (event.detail > 0 && performance.now() - since.current < 700) event.preventDefault();
      }}
    >
      Email me
    </a>
  );
}
