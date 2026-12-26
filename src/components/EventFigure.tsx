import { useMotion } from '../lib/motion';

const readers = [
  { name: 'Inventory', y: 24 },
  { name: 'Shipping', y: 80 },
  { name: 'Analytics', y: 136 },
];
const wayTo = (y: number) => `M80 80H200V${y}H320`;

/** The post's own example, drawn: one order, and three services that never hear of each other. */
export default function EventFigure() {
  const moving = useMotion();
  return (
    <svg className="figure" viewBox="0 0 400 160" aria-hidden>
      {readers.map(({ y }) => (
        <path key={y} className="edge" d={wayTo(y)} />
      ))}
      {readers.map(({ y }, i) =>
        [0, 1].map((n) => (
          <rect
            key={`${y}-${n}`}
            className="request"
            x={-4}
            y={-4}
            width={8}
            height={8}
            transform={moving ? undefined : `translate(${n ? 120 : 264 + i * 14} ${n ? 80 : y})`}
          >
            {moving && (
              <animateMotion
                path={wayTo(y)}
                dur="3.6s"
                begin={`${-n * 1.8}s`}
                repeatCount="indefinite"
              />
            )}
          </rect>
        ))
      )}
      <rect className="figure__box is-source" x={1} y={56} width={84} height={48} />
      <text className="is-source" x={43} y={84.5}>
        Order
      </text>
      <rect className="figure__box" x={152} y={1} width={92} height={158} />
      <text x={198} y={84.5}>
        Event bus
      </text>
      {readers.map(({ name, y }) => (
        <g key={name}>
          <rect className="figure__box" x={307} y={y - 22} width={92} height={44} />
          <text x={353} y={y + 4.5}>
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}
