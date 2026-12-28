import type { Course, Place } from '../data/calls';
import { useMotion } from '../lib/motion';

const people = [24, 132, 240, 348, 456];
const LINE = 'M0 132H560';

/** Where I can stand: outside the team’s work, beside someone, or in it. */
const places: { place: Place; x: number; y: number; name: string; at: [number, number] }[] = [
  { place: 'out', x: 484, y: 8, name: 'Stay out', at: [474, 35] },
  { place: 'beside', x: 236, y: 24, name: 'Coach', at: [226, 51] },
  { place: 'in', x: 290, y: 110, name: 'Join in', at: [344, 182] },
];

/** The team’s work runs along the line, and I move to where the situation needs me. */
export function PlaceFigure({ place }: { place: Place }) {
  const moving = useMotion();
  const me = places.find((option) => option.place === place)!;
  return (
    <svg className={`place place--${place}`} viewBox="0 0 560 192" aria-hidden>
      <path className="edge" d={LINE} />
      <path className="place__talk" d="M262 68V110" />
      {moving &&
        [0, 1, 2].map((n) => (
          <rect key={n} className="request" x={-4} y={-4} width={8} height={8}>
            <animateMotion path={LINE} dur="6s" begin={`${-n * 2}s`} repeatCount="indefinite" />
          </rect>
        ))}
      {people.map((x, i) => (
        <rect
          key={x}
          className={i === 2 ? 'place__one is-met' : 'place__one'}
          x={x}
          y={110}
          width={44}
          height={44}
        />
      ))}
      <text x={24} y={182}>
        The team and its work
      </text>
      {places.map(({ x, y, name, at, ...option }) => (
        <g key={name}>
          <rect className="place__spot" x={x} y={y} width={52} height={44} />
          <text
            className={option.place === place ? 'is-strong' : undefined}
            x={at[0]}
            y={at[1]}
            textAnchor="end"
          >
            {name}
          </text>
        </g>
      ))}
      <g className="place__me" style={{ transform: `translate(${me.x}px, ${me.y}px)` }}>
        <rect width={52} height={44} />
        <text x={26} y={27}>
          Me
        </text>
      </g>
    </svg>
  );
}

const lines: Record<Course, string> = {
  pay: 'M36 178C116 175.5 181 168 256 146.75V188H540',
  pass: 'M36 132H136V144H236V155H336V165H436V174H540',
  live: 'M36 160H540',
};
const GROWS = 'M256 146.75C331 125.5 416 90.5 536 33';

/** What the debt costs as time goes by, on the course that was chosen. A sketch, not data. */
export function DebtFigure({ course }: { course: Course }) {
  return (
    <svg className="debt" viewBox="0 0 560 236" aria-hidden>
      <path className="debt__axis" d="M36 14V206H544" />
      <text x={48} y={26}>
        What it costs us
      </text>
      <text x={544} y={226} textAnchor="end">
        Time
      </text>
      {course === 'pay' && (
        <>
          <path className="debt__grows" d={GROWS} pathLength={1} />
          <text className="is-fault" x={404} y={62} textAnchor="end">
            If nobody does
          </text>
        </>
      )}
      {course === 'live' && (
        <>
          <path className="debt__limit" d="M36 92H540" />
          <text x={540} y={82} textAnchor="end">
            If it gets here, we look again
          </text>
        </>
      )}
      <path className="debt__line" d={lines[course]} pathLength={1} />
      {course === 'pay' && (
        <>
          <rect className="debt__mark" x={250} y={141} width={12} height={12} />
          <text className="is-strong" x={244} y={134} textAnchor="end">
            We fix it here
          </text>
        </>
      )}
    </svg>
  );
}
