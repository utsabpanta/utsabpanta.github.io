/**
 * The payment system from aws-system-design, as something to break. The facts come from
 * docs/03-interview-designs/payment-system.md, docs/02-patterns/idempotency.md and
 * docs/02-patterns/saga.md in that repo.
 */

export interface TraceNode {
  col: number;
  row: number;
  name: string;
  sub: string;
  kind: 'outside' | 'service' | 'store';
}

export const nodes = {
  customer: { col: 0, row: 1, name: 'Customer', sub: 'Browser', kind: 'outside' },
  api: { col: 1, row: 1, name: 'Payments API', sub: 'API Gateway', kind: 'service' },
  handler: { col: 2, row: 1, name: 'Payment handler', sub: 'Lambda', kind: 'service' },
  machine: { col: 3, row: 1, name: 'State machine', sub: 'Step Functions', kind: 'service' },
  processor: { col: 4, row: 1, name: 'Card processor', sub: 'Outside our system', kind: 'outside' },
  keys: { col: 2, row: 0, name: 'Idempotency keys', sub: 'DynamoDB', kind: 'store' },
  bus: { col: 3, row: 0, name: 'Event bus', sub: 'EventBridge', kind: 'service' },
  finance: { col: 0, row: 2, name: 'Finance team', sub: 'People', kind: 'outside' },
  check: { col: 1, row: 2, name: 'Nightly check', sub: 'Glue, reports in S3', kind: 'service' },
  ledger: { col: 2, row: 2, name: 'Ledger', sub: 'Aurora PostgreSQL', kind: 'store' },
  webhook: {
    col: 4,
    row: 2,
    name: 'Webhook handler',
    sub: 'API Gateway, Lambda',
    kind: 'service',
  },
} satisfies Record<string, TraceNode>;

export type NodeId = keyof typeof nodes;
export type Leg = `${NodeId}>${NodeId}`;

export interface Edge {
  from: NodeId;
  to: NodeId;
  /** Runs nightly, not once per payment. */
  nightly?: boolean;
  /** Corners for the few edges that can't be a straight line. */
  mid?: string;
  tall?: string;
}

export const edges: Edge[] = [
  { from: 'customer', to: 'api' },
  { from: 'api', to: 'handler' },
  { from: 'handler', to: 'machine' },
  { from: 'machine', to: 'processor' },
  { from: 'handler', to: 'keys' },
  { from: 'handler', to: 'ledger' },
  { from: 'machine', to: 'bus' },
  { from: 'processor', to: 'webhook' },
  { from: 'ledger', to: 'check', nightly: true },
  { from: 'check', to: 'finance', nightly: true },
  {
    from: 'machine',
    to: 'ledger',
    mid: '174,275 64,275 64,222',
    tall: '137,262 60,262 60,214',
  },
  {
    from: 'webhook',
    to: 'machine',
    mid: '108,344 108,293 174,293',
    tall: '82,328 82,280 137,280',
  },
  {
    from: 'processor',
    to: 'check',
    nightly: true,
    mid: '236,394 236,407 4,407 4,111 16,111',
    tall: '186,378 186,392 6,392 6,107 22,107',
  },
];

export interface Step {
  /** Moves from one node to the next. None means the request stays where it is. */
  legs: Leg[];
  text: string;
  /** Clears the trail first, for a second request. */
  fresh?: boolean;
  fault?: boolean;
  /** Runs the legs at the same time. */
  parallel?: boolean;
}

export interface Scenario {
  id: string;
  label: string;
  title: string;
  steps: Step[];
  result: string;
  why?: string;
}

export const scenarios: Scenario[] = [
  {
    id: 'normal',
    label: 'A normal payment',
    title: 'What happens when someone pays?',
    steps: [
      {
        legs: ['customer>api', 'api>handler'],
        text: 'The browser swaps the card number for a token, so the card itself never reaches our servers. Then it asks for $125.',
      },
      {
        legs: ['handler>keys', 'keys>handler', 'handler>ledger'],
        text: 'The handler hasn’t seen this checkout’s key before. It stores the key and records the payment.',
      },
      {
        legs: ['ledger>handler', 'handler>machine', 'machine>processor', 'processor>machine'],
        text: 'A state machine asks the processor to authorize the card, and gets a yes.',
      },
      {
        legs: ['machine>processor', 'processor>machine', 'machine>ledger'],
        text: 'Then it captures the money. The ledger records it as entries that must add up to zero.',
      },
      {
        legs: ['ledger>machine', 'machine>bus'],
        text: 'Order fulfillment and accounting hear about it as an event, so neither can slow the payment down.',
      },
    ],
    result: 'Charged once, and the ledger balances.',
  },
  {
    id: 'twice',
    label: 'Pays twice',
    title: 'What happens when someone pays twice?',
    steps: [
      {
        legs: ['customer>api', 'api>handler'],
        text: 'The customer pays $125. The browser makes a key for this checkout and sends it along.',
      },
      {
        legs: ['handler>keys'],
        text: 'The key is new, so the handler stores it with the payment and starts the charge.',
      },
      {
        legs: [
          'keys>handler',
          'handler>machine',
          'machine>processor',
          'processor>machine',
          'machine>handler',
          'handler>keys',
        ],
        text: 'The processor charges the card. The result is saved next to the key.',
      },
      {
        fresh: true,
        legs: ['customer>api', 'api>handler'],
        text: 'The charge went through, but the reply never arrived. The customer clicks Pay again: same checkout, same key.',
      },
      {
        legs: ['handler>keys', 'keys>handler', 'handler>api', 'api>customer'],
        text: 'The handler finds the key and sends back the saved result. It never calls the processor.',
      },
    ],
    result: 'The card is charged once.',
    why: 'The key has to come from the browser. One made on the server couldn’t tell a retry from a new purchase.',
  },
  {
    id: 'capture',
    label: 'Capture fails',
    title: 'What happens when the charge fails?',
    steps: [
      {
        legs: [
          'customer>api',
          'api>handler',
          'handler>machine',
          'machine>processor',
          'processor>machine',
        ],
        text: 'The card is authorized. The bank is holding $125, but no money has moved yet.',
      },
      {
        fault: true,
        legs: ['machine>processor', 'processor>machine'],
        text: 'Capture fails. A timeout isn’t proof of failure, so the state machine tries again before it gives up.',
      },
      {
        fault: true,
        legs: ['machine>processor', 'processor>machine'],
        text: 'The processor confirms that the capture failed. Now it’s safe to undo what was already done.',
      },
      {
        legs: ['machine>processor', 'processor>machine'],
        text: 'The state machine voids the authorization, and the processor releases the hold.',
      },
      {
        legs: ['machine>ledger'],
        text: 'The void goes into the ledger as a new entry. Nothing is deleted.',
      },
    ],
    result: 'The customer isn’t charged, and the history shows why.',
  },
  {
    id: 'webhook',
    label: 'Webhook repeats',
    title: 'What happens when a message repeats?',
    steps: [
      {
        legs: ['processor>webhook'],
        text: 'A day or more later the money settles, and the processor sends a webhook to say so.',
      },
      {
        legs: [],
        text: 'The handler checks the signature first, so nobody can fake a payment.',
      },
      {
        legs: ['webhook>machine', 'machine>ledger'],
        text: 'It records the event’s ID and moves the payment to settled.',
      },
      {
        fresh: true,
        legs: ['processor>webhook'],
        text: 'The processor sends the same webhook again. That’s normal: delivery is at least once, not exactly once.',
      },
      {
        legs: ['webhook>processor'],
        text: 'The event’s ID is already on record, so the handler answers OK and does nothing else.',
      },
    ],
    result: 'The payment settles once.',
  },
  {
    id: 'books',
    label: 'Books don’t match',
    title: 'What happens when the books don’t match?',
    steps: [
      {
        parallel: true,
        legs: ['ledger>check', 'processor>check'],
        text: 'Every night a job pulls the day’s ledger entries and the processor’s own report.',
      },
      {
        fault: true,
        legs: [],
        text: 'The processor says $1,000,234. The ledger says $1,000,247.',
      },
      {
        legs: [],
        text: 'The job matches payments one by one, using the processor’s reference, to find the $13.',
      },
      {
        legs: ['check>finance'],
        text: 'Whatever is left goes to the finance team. Often it’s rounding, or a fee that isn’t booked yet.',
      },
    ],
    result: 'A machine finds the gap. A person explains it.',
  },
];
