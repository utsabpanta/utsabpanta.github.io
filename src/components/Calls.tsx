import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { debts, stepIn } from '../data/calls';
import { useKept } from '../lib/kept';
import Acts, { type Act } from './Acts';
import { DebtFigure, PlaceFigure } from './CallFigures';
import Lanes from './Lanes';

interface Situation {
  label: string;
  lead: string;
  reason: string;
}

/** Pick a situation on one side, and see what I’d do on the other. */
function Call<T extends Situation>({
  name,
  title,
  intro,
  situations,
  start,
  figure,
  source,
}: {
  name: string;
  title: string;
  intro: string;
  situations: T[];
  start: number;
  figure: (situation: T) => ReactNode;
  source: ReactNode;
}) {
  const [chosen, setChosen] = useKept(name, start, (kept) => kept in situations);
  const situation = situations[chosen];
  return (
    <div className="call">
      <div className="call__words">
        <h3>{title}</h3>
        <p>{intro}</p>
        <fieldset className="picker">
          <legend className="sr-only">Choose a situation</legend>
          {situations.map(({ label }, i) => (
            <label key={label}>
              <input
                type="radio"
                name={name}
                checked={i === chosen}
                onChange={() => setChosen(i)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="call__figure">
        {figure(situation)}
        <div className="call__answer" aria-live="polite" aria-atomic="true">
          <div key={chosen}>
            <p className="demo__lead">{situation.lead}</p>
            <p>{situation.reason}</p>
          </div>
        </div>
      </div>
      <p className="call__source">{source}</p>
    </div>
  );
}

const acts: Act[] = [
  {
    id: 'step-in',
    verb: 'Step in?',
    about: 'When I stay out of the work, coach, or join it',
    panel: () => (
      <Call
        name="step-in"
        title="How close should a lead get to the work?"
        intro="Close enough to understand it, and no closer than the team needs. Pick a situation and see where I’d stand."
        situations={stepIn}
        start={2}
        figure={({ place }) => <PlaceFigure place={place} />}
        source={
          <>
            The reasons are in{' '}
            <Link to="/blog/technically-sharp-engineering-manager">
              my post on staying technical as a manager
            </Link>
            .
          </>
        }
      />
    ),
  },
  {
    id: 'fix-it',
    verb: 'Fix it?',
    about: 'Which technical debt is worth paying down',
    panel: () => (
      <Call
        name="fix-it"
        title="Is this debt hurting us, or just bothering us?"
        intro="Every codebase has debt. The job is to choose it on purpose. Pick one and see what I’d do with it."
        situations={debts}
        start={0}
        figure={({ course }) => <DebtFigure key={course} course={course} />}
        source={
          <>
            The reasons are in{' '}
            <Link to="/blog/technical-debt-as-leadership">my post on technical debt</Link>.
          </>
        }
      />
    ),
  },
  {
    id: 'review-it',
    verb: 'Review it?',
    about: 'Who should read a change before it merges',
    panel: () => <Lanes />,
  },
];

/** Leading, as something to try: three questions that come up every week, and how I’d answer. */
export default function Calls() {
  return (
    <section className="calls" id="calls" aria-labelledby="calls-title">
      <div className="wrap">
        <header className="stage__head">
          <h2 id="calls-title">Three calls, and how I’d make them</h2>
        </header>
        <Acts acts={acts} titleId="calls-title" />
      </div>
    </section>
  );
}
