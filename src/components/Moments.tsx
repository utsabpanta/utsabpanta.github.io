import { Link } from 'react-router-dom';
import { stepIn, type Place } from '../data/calls';

/** From far off to close to the work. */
const places: { place: Place; name: string }[] = [
  { place: 'back', name: 'Step back' },
  { place: 'beside', name: 'Coach' },
  { place: 'in', name: 'Join in' },
];

/** Five moments in a lead’s week, and how close to the work I get in each. */
export default function Moments() {
  return (
    <div className="moments">
      <header>
        <h3>What I do when…</h3>
        <p>
          Sometimes I step back, sometimes I coach, and sometimes I join in.{' '}
          <Link to="/blog/technically-sharp-engineering-manager">Why I stay technical</Link>
        </p>
      </header>
      <dl>
        {stepIn.map(({ label, place, lead, reason }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="moments__place">
              <span aria-hidden>
                {places.map((step) => (
                  <i key={step.place} className={step.place === place ? 'is-here' : undefined} />
                ))}
              </span>
              {places.find((step) => step.place === place)!.name}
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
