/**
 * Someone presses Pay for $125, hears nothing, and presses again. Can they be charged twice?
 *
 * This is a small model of that, checked in full: every order in which the presses, the servers
 * that answer them and the crashes can happen. What it takes for granted:
 *
 * - The customer keeps pressing until an answer comes or they run out of presses: two, unless it's
 *   told otherwise. Someone who gives up after one can be charged and never know.
 * - As many servers may die as it's told, one if it isn't, each at any moment. Nobody can tell a
 *   dead server from a slow one.
 * - The database keeps what it is given. So does the processor, unless it's told that it may forget
 *   its keys once. Real ones do, after a day or so.
 *
 * What it leaves out: declined cards, a server that reports a failure that didn't happen, and a
 * customer who reloads the page and comes back with a new key. A real system has to face those too.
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

export interface Limits {
  presses: number;
  crashes: number;
  /** How often the processor may forget every key it has seen. */
  forgets: number;
}
export const LIMITS: Limits = { presses: 2, crashes: 1, forgets: 0 };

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
  /** One for each press. */
  servers: Phase[];
  /** What the database says about each key. With one key from the browser, only the first is used. */
  entries: Entry[];
  /** Whether the processor has seen each key. */
  known: boolean[];
  charges: number;
  /** How often the processor knew the key and gave back the first charge. */
  repeats: number;
  answered: boolean;
  crashes: number;
  forgets: number;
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
  | 'crash'
  | 'forget';

export interface Move {
  kind: Kind;
  /** The first press and the server that takes it are 0, the second are 1. */
  who: number;
  next: State;
}

export const startWith = ({ presses }: Limits): State => ({
  servers: Array<Phase>(presses).fill('idle'),
  entries: Array<Entry>(presses).fill('none'),
  known: Array<boolean>(presses).fill(false),
  charges: 0,
  repeats: 0,
  answered: false,
  crashes: 0,
  forgets: 0,
});
export const START = startWith(LIMITS);

const put = <T>(list: T[], at: number, value: T) =>
  list.map((item, i) => (i === at ? value : item));

/** Everything that could happen next. */
export function movesFrom(design: Design, state: State, limits = LIMITS): Move[] {
  const moves: Move[] = [];

  state.servers.forEach((phase, who) => {
    const key = design.browserKey ? 0 : who;
    const add = (kind: Kind, to: Phase, change: Partial<State> = {}) =>
      moves.push({
        kind,
        who,
        next: { ...state, servers: put(state.servers, who, to), ...change },
      });

    if (phase === 'idle' && !state.answered && (who === 0 || state.servers[who - 1] !== 'idle')) {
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
      // A plain write, so it goes over whatever the other server wrote in the meantime.
      add('write', 'charging', { entries: put(state.entries, key, 'started') });
    }
    if (phase === 'charging') {
      if (design.processorKey && state.known[key]) {
        add('repeat', 'saving', { repeats: state.repeats + 1 });
      } else {
        add('charge', 'saving', {
          charges: state.charges + 1,
          // It can only know a key that it was sent.
          known: design.processorKey ? put(state.known, key, true) : state.known,
        });
      }
    }
    if (phase === 'saving') add('save', 'answering', { entries: put(state.entries, key, 'paid') });
    if (phase === 'answering') add('answer', 'done', { answered: true });

    const running = !['idle', 'done', 'refused', 'dead'].includes(phase);
    if (running && state.crashes < limits.crashes) {
      add('crash', 'dead', { crashes: state.crashes + 1 });
    }
  });

  // Once everyone is done, it makes no difference any more.
  if (moves.length && state.known.includes(true) && state.forgets < limits.forgets) {
    const next = { ...state, known: state.known.map(() => false), forgets: state.forgets + 1 };
    moves.push({ kind: 'forget', who: 0, next });
  }
  return moves;
}

export const isTwice = (state: State) => state.charges > 1;

/** Nothing is left to happen, and the customer never got an answer. */
export const isStuck = (design: Design, state: State, limits = LIMITS) =>
  !state.answered && movesFrom(design, state, limits).length === 0;

/** Nothing is left to happen, and an order that was charged isn't down as paid. */
export const isLost = (design: Design, state: State, limits = LIMITS) =>
  state.charges > 0 &&
  !state.entries.includes('paid') &&
  movesFrom(design, state, limits).length === 0;

/** A server died after charging, and the processor kept the second one from charging again. */
const isSaved = (state: State) =>
  state.crashes > 0 && state.answered && state.repeats > 0 && state.charges === 1;

export interface Answer {
  /** The shortest way to each, or null when there is none. */
  twice: Move[] | null;
  stuck: Move[] | null;
  lost: Move[] | null;
  /** The closest call, to show for a design where nothing goes wrong. */
  saved: Move[] | null;
  /** How many different ways the whole thing can play out, and in how many each goes wrong. */
  ways: number;
  waysTwice: number;
  waysStuck: number;
  waysLost: number;
  /** How many different situations come up along the way. */
  situations: number;
}

export const idOf = (state: State) => JSON.stringify(state);

/** Looks at every situation that can come up, nearest first, so the first find is the shortest. */
export function check(design: Design, limits = LIMITS): Answer {
  const start = startWith(limits);
  const seen = new Map<string, { move: Move; from: string } | null>([[idOf(start), null]]);
  const queue = [start];
  const found: Record<'twice' | 'stuck' | 'lost' | 'saved', string | null> = {
    twice: null,
    stuck: null,
    lost: null,
    saved: null,
  };

  for (const state of queue) {
    const here = idOf(state);
    if (isTwice(state)) found.twice ??= here;
    if (isStuck(design, state, limits)) found.stuck ??= here;
    if (isLost(design, state, limits)) found.lost ??= here;
    if (isSaved(state)) found.saved ??= here;
    for (const move of movesFrom(design, state, limits)) {
      const there = idOf(move.next);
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
  type Ways = [all: number, twice: number, stuck: number, lost: number];
  const counted = new Map<string, Ways>();
  const count = (state: State): Ways => {
    const here = idOf(state);
    const known = counted.get(here);
    if (known) return known;
    const moves = movesFrom(design, state, limits);
    const ways: Ways = moves.length
      ? [0, 0, 0, 0]
      : [1, Number(isTwice(state)), Number(!state.answered), Number(isLost(design, state, limits))];
    for (const { next } of moves) count(next).forEach((n, i) => (ways[i] += n));
    counted.set(here, ways);
    return ways;
  };
  const [ways, waysTwice, waysStuck, waysLost] = count(start);

  return {
    twice: wayTo(found.twice),
    stuck: wayTo(found.stuck),
    lost: wayTo(found.lost),
    saved: wayTo(found.saved),
    ways,
    waysTwice,
    waysStuck,
    waysLost,
    situations: seen.size,
  };
}
