/** One run through the payment model: sending it to someone, and trying it on another design. */
import {
  idOf,
  isTwice,
  movesFrom,
  startWith,
  type Design,
  type Limits,
  type Move,
  type Phase,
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

/** Null when it asks for something that can't happen. */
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

/** Bad luck, as opposed to a server getting on with it. */
export const isBadLuck = ({ kind }: Move) => ['press', 'crash', 'forget'].includes(kind);

/** How far a server has got, whatever the design: it has looked, taken the key, charged, saved. */
const REACHED: Record<Phase, number> = {
  idle: 0,
  arrived: 0,
  looked: 1,
  refused: 1,
  dead: 1,
  charging: 2,
  saving: 3,
  answering: 4,
  done: 5,
};

/**
 * The same attack on another design. Each server gets as far as it did before the next piece of bad
 * luck, however many steps that takes there. What can't happen there is skipped.
 */
export function replay(design: Design, moves: Move[], limits: Limits) {
  const again: Move[] = [];
  let state = startWith(limits);
  const go = (move?: Move) => {
    if (!move) return false;
    again.push(move);
    state = move.next;
    return true;
  };
  for (const move of moves) {
    const { kind, who, next } = move;
    const options = () => movesFrom(design, state, limits).filter((option) => option.who === who);
    if (isBadLuck(move)) {
      go(options().find((option) => option.kind === kind));
      continue;
    }
    while (
      REACHED[state.servers[who]] < REACHED[next.servers[who]] &&
      go(options().find((option) => !isBadLuck(option)))
    );
  }
  return again;
}

/** Lets a run come to its end with no more bad luck. The customer presses if nothing else is left. */
export function finish(design: Design, moves: Move[], limits: Limits) {
  const all = [...moves];
  for (;;) {
    const state = all.at(-1)?.next ?? startWith(limits);
    if (isTwice(state)) return all;
    const options = movesFrom(design, state, limits);
    const next =
      options.find((move) => !isBadLuck(move)) ?? options.find(({ kind }) => kind === 'press');
    if (!next) return all;
    all.push(next);
  }
}

/** How much of a run to keep for a double charge to be possible still. */
export function lastChance(design: Design, moves: Move[], limits: Limits) {
  const hopeless = new Set<string>();
  const canGoWrong = (state: State): boolean => {
    if (isTwice(state)) return true;
    const id = idOf(state);
    if (hopeless.has(id)) return false;
    if (movesFrom(design, state, limits).some(({ next }) => canGoWrong(next))) return true;
    hopeless.add(id);
    return false;
  };
  for (let kept = moves.length; kept > 0; kept--) {
    if (canGoWrong(moves[kept - 1].next)) return kept;
  }
  return 0;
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
