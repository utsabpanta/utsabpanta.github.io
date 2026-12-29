import { Link } from 'react-router-dom';
import { alarmdrill, projectCount, tracebird } from '../data/projects';
import Acts, { type Act } from './Acts';
import BreakDemo from './BreakDemo';
import RewindDemo from './RewindDemo';

const acts: Act[] = [
  {
    ...alarmdrill,
    verb: 'Break it.',
    short: 'Breaks things on purpose, because your alerts are untested code',
    Demo: BreakDemo,
    note: 'The coffee shop is its own practice system, redrawn here.',
  },
  {
    ...tracebird,
    verb: 'Rewind it.',
    short: 'Takes an AI agent’s run back, step by step',
    Demo: RewindDemo,
    note: 'These are the sample runs it ships with.',
  },
].map(({ name, href, verb, short, Demo, note }) => ({
  id: name,
  verb,
  about: (
    <>
      <strong>{name}</strong>
      {short}
    </>
  ),
  panel: (shown) => (
    <>
      <Demo shown={shown} />
      <p className="stage__links">
        <a href={href}>{name} on GitHub</a>
        <span>{note}</span>
      </p>
    </>
  ),
}));

/** Two projects, each on the same stage. */
export default function Stage() {
  return (
    <section className="stage" id="hands-on" aria-labelledby="hands-on-title">
      <div className="wrap">
        <header className="stage__head">
          <h2 id="hands-on-title">Two projects, hands on</h2>
          <Link to="/projects">All {projectCount} projects</Link>
        </header>
        <Acts acts={acts} titleId="hands-on-title" />
      </div>
    </section>
  );
}
