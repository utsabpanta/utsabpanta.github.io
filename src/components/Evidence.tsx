import { faults, runs } from '../data/demos';

/** What alarmdrill found in its own practice shop. */
export function DrillResults() {
  return (
    <div className="evidence">
      <p>Four faults in its practice shop, and whether anyone was told.</p>
      <ul className="tally">
        {faults.map(({ label, alert }) => (
          <li key={label} className={alert ? 'is-heard' : 'is-missed'}>
            {label}
            <span>{alert ? 'Phone rang' : 'Silent'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One of tracebird's sample runs, laid out as it shows it: the one with a failed step. */
export function RunTape() {
  const { title, length, steps } = runs.find((run) => run.steps.some(({ failed }) => failed))!;
  return (
    <div className="evidence">
      <p>A sample run: someone asks “{title}” and the lookup fails.</p>
      <ol className="tape">
        {steps.map(({ name, from, to, failed }) => (
          <li key={name} className={failed ? 'is-failed' : undefined}>
            <span>
              <strong>{name}</strong>
              {to - from} ms{failed && ', failed'}
            </span>
            <span className="tape__track" aria-hidden>
              <i
                style={{
                  left: `${(from / length) * 100}%`,
                  width: `${((to - from) / length) * 100}%`,
                }}
              >
                <b />
              </i>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
