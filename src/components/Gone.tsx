import EmailMe from './EmailMe';
import { useDay } from '../lib/day';

/** What is left when every part is down. */
export default function Gone() {
  if (useDay().home) return null;
  return (
    <section className="gone">
      <div>
        <h1>Utsab Pant</h1>
        <p>Leader, engineer, architect</p>
        <EmailMe />
      </div>
    </section>
  );
}
