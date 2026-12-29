/** One run through the payment model: sending it to someone, and trying it on another design. */
import {
  idOf,
  isTwice,
  movesFrom,
  startWith,
  type Design,
  type Limits,
  type Move,
  type State,
} from './payments';

/** A run in an address: a digit for each move, its place among everything that could happen then. */
export function encode(design: Design, moves: Move[], limits: Limits) {
  let state = startWith(limits);
  return moves
    .map(({ kind, who, next }) => {
      const at = movesFrom(design, state, limits).findIndex(
        (move) => move.kind === kind && move.who === who
      );
      state = next;
      return at;
    })
    .join('');
}

/** Null when the address was cut off or changed on the way. */
export function decode(design: Design, digits: string, limits: Limits): Move[] | null {
  const moves: Move[] = [];
  let state = startWith(limits);
  for (const digit of digits) {
    const move = movesFrom(design, state, limits)[Number(digit)];
    if (!move) return null;
    moves.push(move);
    state = move.next;
  }
  return moves;
}

/** What someone meant by a move: press, crash, or let that server get on with it. */
const intentOf = ({ kind }: Move) => (kind === 'press' || kind === 'crash' ? kind : 'go on');

/** The same moves on another design. What can't happen there is skipped. */
export function replay(design: Design, moves: Move[], limits: Limits) {
  const again: Move[] = [];
  let state = startWith(limits);
  for (const move of moves) {
    const same = movesFrom(design, state, limits).find(
      (option) => option.who === move.who && intentOf(option) === intentOf(move)
    );
    if (!same) continue;
    again.push(same);
    state = same.next;
  }
  return again;
}

/** Lets a run come to its end with no more bad luck. The customer presses if nothing else is left. */
export function finish(design: Design, moves: Move[], limits: Limits) {
  const all = [...moves];
  for (;;) {
    const state = all.at(-1)?.next ?? startWith(limits);
    if (isTwice(state)) return all;
    const options = movesFrom(design, state, limits).filter(({ kind }) => kind !== 'crash');
    const next = options.find(({ kind }) => kind !== 'press') ?? options[0];
    if (!next) return all;
    all.push(next);
  }
}

export interface Spot {
  /** The step and the situation, since some can be reached in fewer moves or in more. */
  id: string;
  state: State;
  /** Nothing can happen after this. */
  last: boolean;
}

export const spotId = (step: number, state: State) => `${step} ${idOf(state)}`;

/** Every situation there is, in a column for each step, and which leads to which. */
export function mapOf(design: Design, limits: Limits) {
  const columns: Spot[][] = [];
  const links: [from: string, to: string][] = [];
  let here = [startWith(limits)];

  while (here.length) {
    const step = columns.length;
    const found = new Map<string, { state: State; from: number[] }>();
    columns.push(
      here.map((state, i) => {
        const id = spotId(step, state);
        const moves = movesFrom(design, state, limits);
        for (const { next } of moves) {
          const to = spotId(step + 1, next);
          links.push([id, to]);
          const known = found.get(to);
          if (known) known.from.push(i);
          else found.set(to, { state: next, from: [i] });
        }
        return { id, state, last: moves.length === 0 };
      })
    );
    // Each stands level with the ones that lead to it, so that few lines cross.
    const level = ({ from }: { from: number[] }) => from.reduce((a, b) => a + b, 0) / from.length;
    here = [...found.values()].sort((a, b) => level(a) - level(b)).map(({ state }) => state);
  }
  return { columns, links };
}
