import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { keptHere, useKept } from '../lib/kept';

export interface Act {
  /** Also the end of the address that opens it, as in /projects#try-alarmdrill. */
  id: string;
  verb: string;
  about: ReactNode;
  panel: (shown: boolean) => ReactNode;
}

/** A few things on one stage, one at a time, with a big word for each to choose it by. */
export default function Acts({ acts, titleId }: { acts: Act[]; titleId: string }) {
  const [open, setOpen] = useKept(titleId, 0, (kept) => kept in acts);
  /** Which side the next one comes in from, once one has been chosen. */
  const [from, setFrom] = useState(0);
  /** One that has been opened stays as the visitor left it. */
  const [opened, setOpened] = useState([0]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const show = (to: number) => {
    if (to === open) return;
    setFrom(Math.sign(to - open));
    setOpen(to);
    setOpened((before) => [...before, open, to]);
  };

  // A link such as /projects#try-alarmdrill opens that one.
  const { hash, key } = useLocation();
  const arrived = useRef(false);
  useEffect(() => {
    // Coming back to the page, the one that was open last wins.
    const cameBack = !arrived.current && keptHere(titleId) !== undefined;
    arrived.current = true;
    if (cameBack) return;
    const to = acts.findIndex(({ id }) => hash === `#try-${id}`);
    if (to === -1) return;
    setOpen(to);
    setOpened((before) => [...before, to]);
  }, [acts, hash, key, setOpen, titleId]);

  const onKeyDown = (event: KeyboardEvent) => {
    const to = {
      ArrowRight: (open + 1) % acts.length,
      ArrowLeft: (open + acts.length - 1) % acts.length,
      Home: 0,
      End: acts.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    show(to);
    tabs.current[to]?.focus();
  };

  return (
    <>
      <div
        className="stage__tabs"
        role="tablist"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        style={{ '--open': open, '--count': acts.length } as CSSProperties}
      >
        {acts.map(({ id, verb, about }, i) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`try-${id}`}
            aria-controls={`act-${id}`}
            aria-selected={i === open}
            tabIndex={i === open ? 0 : -1}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            onClick={() => show(i)}
          >
            <span className="stage__verb">{verb}</span>
            <span className="stage__about">{about}</span>
          </button>
        ))}
      </div>

      {acts.map(({ id, about, panel }, i) => (
        <div
          key={id}
          className="stage__act"
          role="tabpanel"
          id={`act-${id}`}
          aria-labelledby={`try-${id}`}
          hidden={i !== open}
          data-from={from || undefined}
          style={{ '--from': from } as CSSProperties}
        >
          <p className="stage__about">{about}</p>
          {(i === open || opened.includes(i)) && panel(i === open)}
        </div>
      ))}
    </>
  );
}
