/** A design, how hard it's tested, and a run, as in /payments#pay-1101-6-002220. */
import { designOf } from '../data/pay';
import type { Limits, Move } from './payments';
import { decode, encode } from './runs';

export interface Test {
  /** A digit for each decision. */
  code: string;
  /** How many servers may die. */
  crashes: number;
  /** Whether the processor may forget its keys. */
  forgets: number;
}

export const limitsOf = ({ crashes, forgets }: Test): Limits => ({ presses: 2, crashes, forgets });

export const addressOf = (test: Test, moves: Move[] = []) =>
  `#pay-${test.code}${test.crashes > 1 ? 'x2' : ''}${test.forgets ? 'f' : ''}${
    moves.length ? `-${moves.length}-${encode(designOf(test.code), moves, limitsOf(test))}` : ''
  }`;

/** Null for any other address. A run that was changed on the way comes back as `broken`. */
export function readAddress(hash: string) {
  // Mail and chat apps can take the end of a sentence for the end of the link.
  const found = hash.match(/^#pay-([01]{4})(x2)?(f)?(?:-(\d+)(?:-(\d+))?)?[-.,;:!?)]*$/);
  if (!found) return null;
  const [, code, two, forgets, length, digits = ''] = found;
  const test: Test = { code, crashes: two ? 2 : 1, forgets: forgets ? 1 : 0 };
  // Its length comes first, so that one that lost its end is noticed.
  const whole = Number(length ?? 0) === digits.length;
  const moves = whole ? decode(designOf(code), digits, limitsOf(test)) : null;
  return { test, moves: moves ?? [], broken: moves === null };
}
