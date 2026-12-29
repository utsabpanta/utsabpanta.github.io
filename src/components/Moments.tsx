import { stepIn, type Place } from '../data/calls';

/** Three steps, from far off to close to the work, and which of them I take. */
const places: Record<Place, { name: string; steps: boolean[] }> = {
  back: { name: 'Step back', steps: [true, false, false] },
  beside: { name: 'Coach', steps: [false, true, false] },
  both: { name: 'Coach, step in', steps: [false, true, true] },
};

/** Five moments in a lead’s week, and how close to the work I get in each. */
export default function Moments() {
  return (
    <div className="moments">
      <header>
        <h3>What I do when…</h3>
        <p>I step back where I can, I coach, and I step in as needed.</p>
      </header>
      <dl>
        {stepIn.map(({ label, place, lead, reason }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="moments__place">
              <span aria-hidden>
                {places[place].steps.map((here, i) => (
                  <i key={i} className={here ? 'is-here' : undefined} />
                ))}
              </span>
              {places[place].name}
            </dd>
            <dd>
              <strong>{lead}</strong> {reason}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
