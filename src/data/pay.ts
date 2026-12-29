import type { Point } from '../lib/lines';
import type { Design, Limits, Move, State } from '../lib/payments';

/** The four decisions, in the order they are made. The address of a design has a digit for each. */
export const decisions: { key: keyof Design; name: string; what: string }[] = [
  { key: 'browserKey', name: 'The browser makes the key', what: 'Both presses carry the same one' },
  { key: 'claim', name: 'Claim it in one step', what: 'No gap between looking and writing' },
  { key: 'processorKey', name: 'Send it to the processor', what: 'It won’t charge one key twice' },
  { key: 'takeover', name: 'Take over unfinished work', what: 'A retry carries on, not waits' },
];

export const codeOf = (design: Design) =>
  decisions.map(({ key }) => (design[key] ? '1' : '0')).join('');

export const designOf = (code: string) =>
  Object.fromEntries(decisions.map(({ key }, i) => [key, code[i] === '1'])) as unknown as Design;

/** Looks careful, and still charges twice. */
export const FIRST = '1101';

/** Charged twice, left with no answer, or neither. The tests hold this to what the checker finds. */
export type Outcome = 'safe' | 'twice' | 'waits';
export const safe = ['1111', '1011'];
const waits = ['1110', '1100', '1010'];
export const outcomeOf = (code: string): Outcome =>
  safe.includes(code) ? 'safe' : waits.includes(code) ? 'waits' : 'twice';

export const codes = Array.from({ length: 16 }, (_, i) => (15 - i).toString(2).padStart(4, '0'));

/**
 * What there is to learn from a design. The tests hold these to what the checker finds. `third` is
 * the number of ways there are when both servers may die and the customer may press a third time.
 */
export function lessonOf(design: Design, limits: Limits, third = ''): string {
  const { browserKey, claim, processorKey, takeover } = design;
  if (!browserKey)
    return 'Each press gets a key of its own, so nothing further on can tell that both are the same payment.';
  if (processorKey && limits.forgets)
    return takeover
      ? 'A key has to outlive every retry. Once the processor forgets it, a retry is a new payment.'
      : claim
        ? 'Even a processor that forgets can’t charge twice here, because nobody ever asks it twice. The price is a customer left waiting.'
        : 'Both servers can get past the look, and a processor that forgets charges for each.';
  if (processorKey && takeover) {
    if (limits.crashes > 1)
      return `Two crashes use up both presses. Let the customer press a third time and it’s safe again, in all ${third} ways.`;
    return claim
      ? 'Safe, as long as only one server dies. Now switch off “Claim it in one step” and see what changes.'
      : 'Still safe for the customer. But without the claim, the database can end up saying “started” for an order that was paid.';
  }
  if (processorKey)
    return 'Nobody pays twice. But when a server dies halfway, every retry is told to wait for it.';
  if (takeover)
    return claim
      ? 'It looks careful. But the second server can’t know whether the first already charged, and waiting longer won’t tell it.'
      : 'The second server can’t tell whether the first has charged yet, so it charges too.';
  return claim
    ? 'Nobody pays twice, but someone can be left with no answer. Without the processor’s help, you have to choose.'
    : 'Both servers look, both find nothing, and both charge.';
}

const servers = ['The first server', 'The second server'];

/** One line for each thing that happens. */
export function say({ kind, who }: Pick<Move, 'kind' | 'who'>): string {
  const server = servers[who];
  switch (kind) {
    case 'press':
      return who === 0 ? 'The customer presses Pay.' : 'No answer yet, so they press Pay again.';
    case 'find-none':
      return `${server} looks for the key and finds nothing.`;
    case 'claim':
      return `${server} claims the key.`;
    case 'write':
      return `${server} writes the key down.`;
    case 'take-over':
      return `${server} finds the payment unfinished and takes over.`;
    case 'refuse':
      return `${server} finds the payment unfinished and says to wait.`;
    case 'find-paid':
      return `${server} finds the payment already made.`;
    case 'charge':
      return `${server} charges the card $125.`;
    case 'repeat':
      return `${server} asks for $125. The processor knows the key and returns the first charge.`;
    case 'save':
      return `${server} saves the result.`;
    case 'answer':
      return `${server} answers the customer.`;
    case 'crash':
      return `${server} dies.`;
    case 'forget':
      return 'The processor forgets every key it has seen.';
  }
}

/** The same, as something to do. */
export function offer({ kind, who }: Pick<Move, 'kind' | 'who'>): string {
  const server = who === 0 ? 'First server' : 'Second server';
  switch (kind) {
    case 'press':
      return who === 0 ? 'Press Pay' : 'Press Pay again';
    case 'crash':
      return who === 0 ? 'Crash the first server' : 'Crash the second server';
    case 'forget':
      return 'Let the processor forget';
    case 'write':
      return `${server}: write the key down`;
    case 'charge':
    case 'repeat':
      return `${server}: charge the card`;
    case 'save':
      return `${server}: save the result`;
    case 'answer':
      return `${server}: answer`;
    default:
      return `${server}: look for the key`;
  }
}

export type Part = 'customer' | 'first' | 'second' | 'processor' | 'database';
export type LayoutName = 'wide' | 'tall';

export const parts: Record<Part, string> = {
  customer: 'Customer',
  first: 'First server',
  second: 'Second server',
  processor: 'Card processor',
  database: 'Database',
};

type Box = [x: number, y: number, width: number, height: number];
type Line = `${Part}>${Part}`;

export const layouts: Record<
  LayoutName,
  { size: [number, number]; boxes: Record<Part, Box>; lines: Partial<Record<Line, Point[]>> }
> = {
  wide: {
    size: [760, 300],
    boxes: {
      customer: [0, 116, 136, 68],
      first: [232, 8, 184, 68],
      second: [232, 224, 184, 68],
      processor: [576, 8, 184, 68],
      database: [576, 224, 184, 68],
    },
    lines: {
      'customer>first': [
        [136, 136],
        [184, 136],
        [184, 42],
        [232, 42],
      ],
      'customer>second': [
        [136, 164],
        [184, 164],
        [184, 258],
        [232, 258],
      ],
      'first>processor': [
        [416, 28],
        [576, 28],
      ],
      'second>database': [
        [416, 272],
        [576, 272],
      ],
      'first>database': [
        [416, 56],
        [472, 56],
        [472, 252],
        [576, 252],
      ],
      'second>processor': [
        [416, 238],
        [520, 238],
        [520, 56],
        [576, 56],
      ],
    },
  },
  tall: {
    size: [350, 326],
    boxes: {
      customer: [103, 0, 144, 58],
      first: [0, 112, 164, 58],
      second: [186, 112, 164, 58],
      processor: [0, 266, 164, 58],
      database: [186, 266, 164, 58],
    },
    lines: {
      'customer>first': [
        [145, 58],
        [145, 85],
        [82, 85],
        [82, 112],
      ],
      'customer>second': [
        [205, 58],
        [205, 85],
        [268, 85],
        [268, 112],
      ],
      'first>processor': [
        [52, 170],
        [52, 266],
      ],
      'second>database': [
        [298, 170],
        [298, 266],
      ],
      'first>database': [
        [112, 170],
        [112, 202],
        [232, 202],
        [232, 266],
      ],
      'second>processor': [
        [250, 170],
        [250, 234],
        [118, 234],
        [118, 266],
      ],
    },
  },
};

export const lineNames = Object.keys(layouts.wide.lines) as Line[];

const server = (who: number): Part => (who === 0 ? 'first' : 'second');

/** The parts that a request passes on its way. A crash goes nowhere. */
export function routeOf({ kind, who }: Pick<Move, 'kind' | 'who'>): Part[] {
  const it = server(who);
  switch (kind) {
    case 'crash':
    case 'forget':
      return [];
    case 'press':
      return ['customer', it];
    case 'answer':
      return [it, 'customer'];
    case 'write':
    case 'save':
      return [it, 'database'];
    case 'refuse':
      return [it, 'database', it, 'customer'];
    case 'charge':
    case 'repeat':
      return [it, 'processor', it];
    default:
      return [it, 'database', it];
  }
}

/** The way itself, one line for each part to the next. */
export const legsOf = (route: Part[], layout: LayoutName): Point[][] =>
  route.slice(1).map((to, i) => {
    const { lines } = layouts[layout];
    return lines[`${route[i]}>${to}`] ?? [...(lines[`${to}>${route[i]}`] ?? [])].reverse();
  });

/** The line that a leg runs along, whichever way it goes. */
export const lineOf = (from: Part, to: Part) =>
  lineNames.find((line) => line === `${from}>${to}` || line === `${to}>${from}`);

const phases: Record<State['servers'][0], string> = {
  idle: 'Not asked yet',
  arrived: 'Has the request',
  looked: 'Found no key',
  charging: 'Has the key',
  saving: 'Knows it’s paid',
  answering: 'Has the answer',
  done: 'Answered',
  refused: 'Said to wait',
  dead: 'Dead',
};

const entries = { none: 'no key', started: 'started', paid: 'paid' };

/** What each part would say about itself. */
export function statusOf(design: Design, state: State, stuck: boolean): Record<Part, string> {
  const [one, two] = state.entries;
  const kept = [one, two].flatMap((entry, i) =>
    entry === 'none' ? [] : [`${design.browserKey ? 'Key' : `Key ${i + 1}`}: ${entries[entry]}`]
  );
  return {
    customer: state.answered
      ? 'Has an answer'
      : stuck
        ? state.servers.includes('refused')
          ? 'Told to wait'
          : 'Never hears back'
        : state.servers[0] === 'idle'
          ? 'Ready to pay'
          : 'Waiting',
    first: phases[state.servers[0]],
    second: phases[state.servers[1]],
    processor:
      state.forgets && state.charges < 2 && !state.known.includes(true)
        ? 'Forgot the key'
        : ['No charges', 'Charged once', 'Charged twice'][state.charges],
    database: kept.length === 2 ? `1: ${entries[one]}, 2: ${entries[two]}` : (kept[0] ?? 'Empty'),
  };
}
