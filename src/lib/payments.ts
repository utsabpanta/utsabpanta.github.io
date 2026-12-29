/**
 * Someone presses Pay for $125, hears nothing, and presses again. Can they be charged twice?
 *
 * This is a small model of that, checked in full: every order in which the two presses, the two
 * servers that answer them and one crash can happen. It leaves out what doesn't bear on the
 * question. What it takes for granted:
 *
 * - The customer presses at most twice, and only while no answer has come.
 * - One server may die, at any moment. A lost message looks the same from outside.
 * - Nobody can tell a dead server from a slow one.
 * - The database keeps what it is given, and so does the processor's memory of keys.
 */

export interface Design {
  /** Both presses carry the same key. Otherwise each request gets one of its own. */
  browserKey: boolean;
  /** Checking for the key and writing it down can't be split. */
  claim: boolean;
  /** The key goes along to the card processor, which never charges for the same key twice. */
  processorKey: boolean;
  /** A server that finds a payment unfinished carries on with it. Otherwise it says to wait. */
  takeover: boolean;
}

export type Phase =
  | 'idle'
  | 'arrived'
  | 'looked'
  | 'charging'
  | 'saving'
  | 'answering'
  | 'done'
  | 'refused'
  | 'dead';

export type Entry = 'none' | 'started' | 'paid';

export interface State {
  servers: [Phase, Phase];
  /** What the database says about each key. With one key from the browser, only the first is used. */
  entries: [Entry, Entry];
  /** Whether the processor has seen each key. */
  known: [boolean, boolean];
  charges: number;
  /** How often the processor knew the key and gave back the first charge. */
  repeats: number;
  answered: boolean;
  crashed: boolean;
}

export type Kind =
  | 'press'
  | 'find-none'
  | 'claim'
  | 'write'
  | 'take-over'
  | 'refuse'
  | 'find-paid'
  | 'charge'
  | 'repeat'
  | 'save'
  | 'answer'
  | 'crash';

export interface Move {
  kind: Kind;
  /** The first press and the server that takes it are 0, the second are 1. */
  who: 0 | 1;
  next: State;
}

export const START: State = {
  servers: ['idle', 'idle'],
  entries: ['none', 'none'],
  known: [false, false],
  charges: 0,
  repeats: 0,
  answered: false,
  crashed: false,
};

const put = <T>(pair: [T, T], at: number, value: T): [T, T] =>
  at === 0 ? [value, pair[1]] : [pair[0], value];

/** Everything that could happen next. */
export function movesFrom(design: Design, state: State): Move[] {
  const moves: Move[] = [];

  for (const who of [0, 1] as const) {
    const key = design.browserKey ? 0 : who;
    const phase = state.servers[who];
    const add = (kind: Kind, to: Phase, change: Partial<State> = {}) =>
      moves.push({
        kind,
        who,
        next: { ...state, servers: put(state.servers, who, to), ...change },
      });

    if (phase === 'idle' && !state.answered && (who === 0 || state.servers[0] !== 'idle')) {
      add('press', 'arrived');
    }
    if (phase === 'arrived') {
      const entry = state.entries[key];
      if (entry === 'paid') add('find-paid', 'answering');
      else if (entry === 'started') {
        if (design.takeover) add('take-over', 'charging');
        else add('refuse', 'refused');
      } else if (design.claim) {
        add('claim', 'charging', { entries: put(state.entries, key, 'started') });
      } else add('find-none', 'looked');
    }
    if (phase === 'looked') {
      add('write', 'charging', { entries: put(state.entries, key, 'started') });
    }
    if (phase === 'charging') {
      if (design.processorKey && state.known[key]) {
        add('repeat', 'saving', { repeats: state.repeats + 1 });
      } else {
        add('charge', 'saving', {
          charges: state.charges + 1,
          known: put(state.known, key, true),
        });
      }
    }
    if (phase === 'saving') add('save', 'answering', { entries: put(state.entries, key, 'paid') });
    if (phase === 'answering') add('answer', 'done', { answered: true });

    const running = !['idle', 'done', 'refused', 'dead'].includes(phase);
    if (running && !state.crashed) add('crash', 'dead', { crashed: true });
  }
  return moves;
}

export const isTwice = (state: State) => state.charges > 1;

/** Nothing is left to happen, and the customer never got an answer. */
export const isStuck = (design: Design, state: State) =>
  !state.answered && movesFrom(design, state).length === 0;

/** A server died after charging, and the processor kept the second one from charging again. */
const isSaved = (state: State) =>
  state.crashed && state.answered && state.repeats > 0 && state.charges === 1;

export interface Answer {
  /** The shortest way to each, or null when there is none. */
  twice: Move[] | null;
  stuck: Move[] | null;
  /** The closest call, to show for a design where nothing goes wrong. */
  saved: Move[] | null;
  /** How many different ways the whole thing can play out. */
  ways: number;
  /** How many different situations come up along the way. */
  situations: number;
}

/** Looks at every situation that can come up, nearest first, so the first find is the shortest. */
export function check(design: Design): Answer {
  const id = (state: State) => JSON.stringify(state);
  const seen = new Map<string, { move: Move; from: string } | null>([[id(START), null]]);
  const queue = [START];
  const found: Record<'twice' | 'stuck' | 'saved', string | null> = {
    twice: null,
    stuck: null,
    saved: null,
  };

  for (const state of queue) {
    const here = id(state);
    if (isTwice(state)) found.twice ??= here;
    if (isStuck(design, state)) found.stuck ??= here;
    if (isSaved(state)) found.saved ??= here;
    for (const move of movesFrom(design, state)) {
      const there = id(move.next);
      if (seen.has(there)) continue;
      seen.set(there, { move, from: here });
      queue.push(move.next);
    }
  }

  const wayTo = (goal: string | null) => {
    if (goal === null) return null;
    const moves: Move[] = [];
    for (let step = seen.get(goal); step; step = seen.get(step.from)) moves.unshift(step.move);
    return moves;
  };

  // Every move uses something up, so the ways never loop and can be counted from the end.
  const counted = new Map<string, number>();
  const count = (state: State): number => {
    const here = id(state);
    const known = counted.get(here);
    if (known !== undefined) return known;
    const moves = movesFrom(design, state);
    const ways = moves.length ? moves.reduce((sum, { next }) => sum + count(next), 0) : 1;
    counted.set(here, ways);
    return ways;
  };

  return {
    twice: wayTo(found.twice),
    stuck: wayTo(found.stuck),
    saved: wayTo(found.saved),
    ways: count(START),
    situations: seen.size,
  };
}
