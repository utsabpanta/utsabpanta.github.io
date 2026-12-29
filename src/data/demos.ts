/**
 * What happens in alarmdrill's own practice system when a part of it breaks. From
 * apps/lab/README.md and README.md in that repo.
 */
export const shop = {
  customers: { x: 152, y: 0, name: 'Customers', sub: 'Buying coffee' },
  gateway: { x: 152, y: 86, name: 'Gateway', sub: 'The way in' },
  checkout: { x: 0, y: 172, name: 'Checkout', sub: 'Orders' },
  catalog: { x: 228, y: 172, name: 'Catalog', sub: 'Products' },
  payments: { x: 0, y: 258, name: 'Payments', sub: 'Charges cards' },
  postgres: { x: 152, y: 258, name: 'Database', sub: 'PostgreSQL' },
  redis: { x: 304, y: 258, name: 'Cache', sub: 'Redis' },
  processor: { x: 0, y: 344, name: 'Card processor', sub: 'Outside the shop' },
} as const;

export type Part = keyof typeof shop;

export const pipes = {
  'customers>gateway': 'M218 50V86',
  'gateway>checkout': 'M190 136V154H66V172',
  'gateway>catalog': 'M246 136V154H294V172',
  'checkout>payments': 'M66 222V258',
  'payments>processor': 'M66 308V344',
  'checkout>postgres': 'M100 222V240H190V258',
  'catalog>postgres': 'M256 222V258',
  'catalog>redis': 'M336 222V258',
} as const;

export type Pipe = keyof typeof pipes;

/** Whole routes for the customers' requests to run along, behind the parts. */
export const routes = {
  buy: 'M218 25V111H190V154H66V369',
  /** There and back: the answer a customer gets when the payment fails. */
  paymentsAndBack: 'M218 25V111H190V154H66V258V154H190V111H218V25',
  processorAndBack: 'M218 25V111H190V154H66V344V154H190V111H218V25',
  browse: 'M218 25V111H246V154H294V197H336V283',
  browseWithoutCache: 'M218 25V111H246V154H294V197H256V283',
} as const;

export interface Fault {
  label: string;
  broken: Part;
  /** Lines the trouble travels along, and lines that take over. */
  hit: Pipe[];
  spare?: Pipe[];
  /** The alert that fires, or null when nobody is told. */
  alert: string | null;
  /** Where buying and browsing go while it is broken, and how many of five go wrong. */
  buy?: { seconds: number; failing?: number; back?: keyof typeof routes };
  browse?: keyof typeof routes;
  customers: string;
  lesson: string;
}

const checkoutPath: Pipe[] = ['checkout>payments', 'gateway>checkout', 'customers>gateway'];

export const faults: Fault[] = [
  {
    label: 'Stop payments',
    broken: 'payments',
    hit: checkoutPath,
    alert: 'ServiceDown',
    buy: { seconds: 4, failing: 5, back: 'paymentsAndBack' },
    customers: 'Nobody can pay.',
    lesson: 'An alert fires within about 20 seconds and names the right service.',
  },
  {
    label: 'Slow payments down',
    broken: 'payments',
    hit: checkoutPath,
    alert: 'GatewayHighLatency',
    buy: { seconds: 13 },
    customers: 'Every checkout takes 800 ms longer.',
    lesson: 'An alert says the shop is slow. It doesn’t say where, so someone still has to look.',
  },
  {
    label: 'Stop the cache',
    broken: 'redis',
    hit: ['catalog>redis'],
    spare: ['catalog>postgres'],
    alert: null,
    browse: 'browseWithoutCache',
    customers: 'Pages still load, straight from the database.',
    lesson: 'The error count climbs, but no rule reads it. The fix is to write that rule.',
  },
  {
    label: 'Decline cards',
    broken: 'processor',
    hit: ['payments>processor'],
    alert: null,
    buy: { seconds: 5, failing: 3, back: 'processorAndBack' },
    customers: 'Six in ten payments are declined.',
    lesson: 'Nothing records a declined payment, so no rule could catch it. Measure it first.',
  },
];

/** tracebird's own sample runs, from libs/fixtures/src/otlp in that repo. Times are in milliseconds. */
export interface Run {
  label: string;
  title: string;
  length: number;
  steps: {
    name: string;
    from: number;
    to: number;
    /** Above the text, where it isn't the name. */
    lead?: string;
    text: string;
    failed?: boolean;
  }[];
  /** What had been said, and when. */
  said: { at: number; who: string; text: string; failed?: boolean }[];
  end: { lead: string; text: string };
}

export const runs: Run[] = [
  {
    label: 'A good answer',
    title: 'What should I wear in Paris today?',
    length: 1300,
    steps: [
      {
        name: 'Plan',
        from: 10,
        to: 520,
        text: 'The agent reads the question and decides to look up the weather and the forecast.',
      },
      {
        name: 'Weather',
        from: 530,
        to: 548,
        lead: 'Weather and forecast',
        text: 'Both lookups come back: 18°C and sunny now, with a high of 21°C and no rain.',
      },
      {
        name: 'Forecast',
        from: 532,
        to: 560,
        lead: 'Weather and forecast',
        text: 'Both lookups come back: 18°C and sunny now, with a high of 21°C and no rain.',
      },
      {
        name: 'Answer',
        from: 580,
        to: 1290,
        text: 'It writes the answer from the two results, and from nothing else.',
      },
    ],
    said: [
      { at: 0, who: 'Person', text: 'What should I wear in Paris today?' },
      { at: 548, who: 'Weather', text: '18°C, sunny' },
      { at: 560, who: 'Forecast', text: 'High of 21°C, no rain' },
      {
        at: 1290,
        who: 'Agent',
        text: 'It’s 18°C and sunny in Paris. A light jacket or long sleeves will be perfect.',
      },
    ],
    end: {
      lead: 'A good answer, and you can see why.',
      text: 'Drag the tape back to see what the agent knew at any moment.',
    },
  },
  {
    label: 'A failed lookup',
    title: 'What’s the weather in Atlantis?',
    length: 900,
    steps: [
      {
        name: 'Plan',
        from: 8,
        to: 410,
        text: 'The agent takes the question at face value and asks for the weather in Atlantis.',
      },
      {
        name: 'Weather',
        from: 420,
        to: 438,
        text: 'Here it is. The lookup fails: no such location.',
        failed: true,
      },
      {
        name: 'Answer',
        from: 450,
        to: 890,
        text: 'It reads the error and asks the person to check the name. It doesn’t make up a forecast.',
      },
    ],
    said: [
      { at: 0, who: 'Person', text: 'What’s the weather in Atlantis?' },
      { at: 438, who: 'Weather', text: 'UnknownLocationError: no such location', failed: true },
      {
        at: 890,
        who: 'Agent',
        text: 'I couldn’t find a place called “Atlantis”. Could you double-check the spelling?',
      },
    ],
    end: {
      lead: 'Nothing crashed, but one lookup failed.',
      text: 'Go back to Weather, the step that failed, to see what the agent knew at that moment.',
    },
  },
  {
    label: 'A changed answer',
    title: 'Same ticket, new answer. What changed?',
    length: 640,
    steps: [
      {
        name: 'Yesterday',
        from: 6,
        to: 636,
        text: 'A checkout page fails now and then. The agent has to say how urgent that is.',
      },
      {
        name: 'Today',
        from: 7,
        to: 406,
        text: 'The same ticket and the same instructions, a day apart. Today’s run finishes first.',
      },
    ],
    said: [
      {
        at: 0,
        who: 'Ticket',
        text: 'Checkout returns a 500 error intermittently on mobile Safari.',
      },
      { at: 406, who: 'Today', text: 'Priority: P2. A retry path exists. Route to the web team.' },
      {
        at: 636,
        who: 'Yesterday',
        text: 'Priority: P1. Escalate to the payments team immediately.',
      },
    ],
    end: {
      lead: 'Yesterday it said urgent. Today it didn’t.',
      text: 'Put side by side, the two runs differ in one place: today’s used a smaller model.',
    },
  },
];
