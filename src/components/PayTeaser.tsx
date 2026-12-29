import { Link } from 'react-router-dom';
import { designOf, FIRST } from '../data/pay';
import { check, type Limits } from '../lib/payments';
import WayMap from './WayMap';

const design = designOf(FIRST);
const limits: Limits = { presses: 2, crashes: 1, forgets: 0 };
const answer = check(design, limits);

/** Every way one payment can go, and the way to the page where it can be tried. */
export default function PayTeaser() {
  return (
    <div className="teaser">
      <WayMap design={design} limits={limits} moves={answer.twice!} shown={answer.twice!.length} />
      <h3>
        <Link to="/payments">Try to charge a customer twice</Link>
      </h3>
      <p>
        In this model, one payment with a weak spot can go {answer.ways} ways, and{' '}
        {answer.waysTwice} of them charge the card twice. Those are ways, not odds. Find one
        yourself, and then find what prevents it.
      </p>
    </div>
  );
}
