import { Link } from 'react-router-dom';
import { alarmdrill, awsSystemDesign, projectCount, tracebird } from '../data/projects';
import Acts, { type Act } from './Acts';
import BreakDemo from './BreakDemo';
import RewindDemo from './RewindDemo';
import Trace from './Trace';

const acts: Act[] = [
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
].map(({ name, href, verb, short, Demo, more, note }) => ({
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
        {more}
        <span>{note}</span>
      </p>
    </>
  ),
}));

/** Three projects, each on the same stage. */
export default function Stage() {
  return (
    <section className="stage" id="hands-on" aria-labelledby="hands-on-title">
      <div className="wrap">
        <header className="stage__head">
          <h2 id="hands-on-title">Three projects, hands on</h2>
          <Link to="/projects">All {projectCount} projects</Link>
        </header>
        <Acts acts={acts} titleId="hands-on-title" />
      </div>
    </section>
  );
}
