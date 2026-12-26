import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { alarmdrill, awsSystemDesign, projectCount, tracebird } from '../data/projects';
import BreakDemo from './BreakDemo';
import RewindDemo from './RewindDemo';
import Trace from './Trace';

const acts = [
  {
    ...awsSystemDesign,
    verb: 'Design it.',
    short: 'My open reference for AWS and system design',
    Demo: Trace,
    more: <Link to="/projects#aws-system-design">Browse the full reference</Link>,
    note: 'Adapted from a design in the repo. It isn’t a system from work.',
  },
  {
    ...alarmdrill,
    verb: 'Break it.',
    short: 'Breaks a system to see whether your alerts notice',
    Demo: BreakDemo,
    more: null,
    note: 'The coffee shop is its own practice system, redrawn here.',
  },
  {
    ...tracebird,
    verb: 'Rewind it.',
    short: 'Takes an AI agent’s run back, step by step',
    Demo: RewindDemo,
    more: null,
    note: 'These are the sample runs it ships with.',
  },
];

/** Three projects, each on the same stage. */
export default function Stage() {
  const [open, setOpen] = useState(0);
  /** Which side the next project comes in from, once one has been chosen. */
  const [from, setFrom] = useState(0);
  /** A project that has been opened stays as the visitor left it. */
  const [opened, setOpened] = useState([0]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const show = (to: number) => {
    if (to === open) return;
    setFrom(Math.sign(to - open));
    setOpen(to);
    setOpened((before) => [...before, to]);
  };

  // A link such as /#try-alarmdrill opens that project.
  const { hash, key } = useLocation();
  useEffect(() => {
    const to = acts.findIndex(({ name }) => hash === `#try-${name}`);
    if (to === -1) return;
    setOpen(to);
    setOpened((before) => [...before, to]);
  }, [hash, key]);

  const onKeyDown = (event: React.KeyboardEvent) => {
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
    <section className="stage" id="projects" aria-labelledby="projects-title">
      <div className="wrap">
        <header className="stage__head">
          <h2 id="projects-title">Three projects, hands on</h2>
          <Link to="/projects">All {projectCount} projects</Link>
        </header>
        <div
          className="stage__tabs"
          role="tablist"
          aria-labelledby="projects-title"
          data-reveal=""
          onKeyDown={onKeyDown}
          style={{ '--open': open } as React.CSSProperties}
        >
          {acts.map(({ name, verb, short }, i) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`try-${name}`}
              aria-controls={`act-${name}`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              onClick={() => show(i)}
            >
              <span className="stage__verb">{verb}</span>
              <span className="stage__about">
                <strong>{name}</strong>
                {short}
              </span>
            </button>
          ))}
        </div>

        {acts.map(({ name, href, short, Demo, more, note }, i) => (
          <div
            key={name}
            className="stage__act"
            role="tabpanel"
            id={`act-${name}`}
            aria-labelledby={`try-${name}`}
            hidden={i !== open}
            data-from={from || undefined}
            style={{ '--from': from } as React.CSSProperties}
          >
            <p className="stage__about">
              <strong>{name}</strong>
              {short}
            </p>
            {opened.includes(i) && <Demo shown={i === open} />}
            <p className="stage__links">
              <a href={href}>{name} on GitHub</a>
              {more}
              <span>{note}</span>
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
