type Box = [x: number, y: number, width: number, height: number];

interface Mark {
  /** The way through the picture. A request runs along it when the row is pointed at. */
  way?: string;
  /** Other lines that are part of the picture. */
  lines?: string;
  boxes?: Box[];
  /** What matters in the picture: what is on, and what is broken. */
  on?: Box[];
  broken?: Box[];
}

/** One small diagram for each project and each topic, on a grid of 56 by 56, in the style of the big ones. */
const marks: Record<string, Mark> = {
  // A shelf of parts, one of them taken down.
  'aws-system-design': {
    way: 'M10 28H46',
    boxes: [3, 21, 39].flatMap((x) => [3, 21, 39].map((y): Box => [x, y, 14, 14])),
    on: [[21, 21, 14, 14]],
  },
  // Four cells. One is down and the others carry on.
  'system-design-prototypes': {
    way: 'M16 16H40V40',
    boxes: [
      [5, 5, 20, 20],
      [31, 5, 20, 20],
      [31, 31, 20, 20],
    ],
    broken: [[5, 31, 20, 20]],
  },
  // One way in, three ways out.
  'lambda-expressway': {
    way: 'M3 28H24V10H46',
    lines: 'M24 28H46M24 28V46H46',
    boxes: [
      [41, 23, 10, 10],
      [41, 41, 10, 10],
    ],
    on: [[41, 5, 10, 10]],
  },
  // A line with a piece knocked out of it.
  alarmdrill: {
    lines: 'M3 28H18M38 28H53',
    way: 'M3 28H18',
    boxes: [[18, 38, 20, 13]],
    broken: [[21, 21, 14, 14]],
  },
  // A bug that has run into the wire.
  tripline: {
    way: 'M3 22H30',
    lines: 'M36 5V51M30 5H42M30 51H42',
    broken: [[24, 16, 12, 12]],
  },
  // A slip with its proof ticked off.
  receipts: {
    lines: 'M12 4H44V52L36 46L28 52L20 46L12 52ZM20 15H36M20 23H30',
    way: 'M20 15H36',
    on: [[20, 31, 9, 9]],
  },
  // Small steps, each one standing before the next.
  evergreen: {
    way: 'M9 40V30H22V20H35V10H47',
    boxes: [
      [4, 38, 11, 13],
      [17, 28, 11, 23],
      [30, 18, 11, 33],
    ],
    on: [[43, 5, 10, 46]],
  },
  // Three candidates, one hired.
  'agent-factory': {
    way: 'M14 28H42',
    boxes: [
      [5, 5, 12, 12],
      [5, 39, 12, 12],
      [35, 19, 18, 18],
    ],
    on: [[5, 22, 12, 12]],
  },
  // A gate that stays shut.
  'claude-code-toolkit': {
    way: 'M3 28H27',
    lines: 'M34 28H53',
    boxes: [[27, 5, 7, 46]],
    broken: [[12, 22, 12, 12]],
  },
  // Bars on a tape, and the head that runs over them.
  tracebird: {
    lines: 'M36 3V53',
    way: 'M36 3V53',
    boxes: [[36, 38, 15, 10]],
    on: [
      [5, 8, 20, 10],
      [17, 23, 19, 10],
    ],
  },
  // A voice on the line.
  'personal-assistant': {
    way: 'M3 28H53',
    on: [
      [9, 21, 5, 14],
      [18, 12, 5, 32],
      [27, 6, 5, 44],
      [36, 16, 5, 24],
      [45, 23, 5, 10],
    ],
  },
  // Round again.
  loopcraft: {
    way: 'M28 10H46V46H10V10H28',
    on: [[4, 4, 12, 12]],
    boxes: [[40, 40, 12, 12]],
  },
  // One question leads to the next, and the last step is the learner's.
  'ai-tutoring': {
    way: 'M9 46H28V28H47V10',
    boxes: [
      [3, 40, 12, 12],
      [22, 22, 12, 12],
    ],
    on: [[41, 4, 12, 12]],
  },
  // A question and an answer.
  'interview-coach': {
    way: 'M14 27V40H18',
    boxes: [[5, 7, 32, 18]],
    on: [[18, 32, 33, 17]],
  },
  // Up one side of a mountain, over the top and down.
  'himal-walk': {
    way: 'M4 46L18 24L25 32L36 14L52 46',
    lines: 'M3 50H53',
    on: [[30, 8, 12, 12]],
  },
  // The sun’s way over a day.
  sunlap: {
    way: 'M5 44V36H14V22H42V36H51V44',
    lines: 'M3 50H53',
    on: [[21, 8, 14, 14]],
  },
  // A bell, and its clapper.
  stormbell: {
    way: 'M28 12V5',
    lines: 'M8 40H48',
    boxes: [[15, 12, 26, 28]],
    on: [[23, 43, 10, 9]],
  },
  // Two worlds, side by side.
  'interactive-learning': {
    way: 'M17 34V44H39V34',
    boxes: [[5, 10, 21, 24]],
    on: [[30, 10, 21, 24]],
  },
  // A story, a mark where you stopped, and what is new.
  news: {
    way: 'M3 28H53',
    lines: 'M31 8V48',
    boxes: [
      [4, 23, 10, 10],
      [18, 23, 10, 10],
    ],
    on: [[40, 23, 10, 10]],
  },
  // Beams on columns.
  Architecture: {
    way: 'M9 44V18H47V44',
    boxes: [
      [4, 44, 48, 8],
      [22, 26, 12, 18],
    ],
    on: [[4, 6, 48, 12]],
  },
  // One in the middle, and everyone it reaches.
  Leadership: {
    way: 'M28 28V10H46',
    lines: 'M28 28V46H46M28 28H10',
    boxes: [
      [40, 4, 12, 12],
      [40, 40, 12, 12],
      [4, 22, 12, 12],
    ],
    on: [[21, 21, 14, 14]],
  },
  // A loop with a check that everything goes through.
  'Agentic engineering': {
    way: 'M28 46H10V10H46V46H28',
    boxes: [
      [4, 22, 12, 12],
      [40, 22, 12, 12],
    ],
    on: [[21, 39, 14, 14]],
  },
};

export default function Mark({ name }: { name: string }) {
  if (!(name in marks)) return null;
  const { way, lines, boxes = [], on = [], broken = [] } = marks[name];
  const draw = (list: Box[], className: string) =>
    list.map(([x, y, width, height]) => (
      <rect key={`${x}-${y}`} className={className} x={x} y={y} width={width} height={height} />
    ));
  return (
    <svg className="mark" viewBox="0 0 56 56" aria-hidden>
      {lines && <path d={lines} />}
      {way && <path d={way} />}
      {draw(boxes, 'mark__box')}
      {draw(on, 'is-on')}
      {draw(broken, 'is-broken')}
      {way && <path className="mark__run" d={way} pathLength={1} />}
    </svg>
  );
}
