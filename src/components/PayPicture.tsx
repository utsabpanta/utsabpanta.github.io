import {
  layouts,
  lineNames,
  lineOf,
  parts,
  routeOf,
  statusOf,
  type LayoutName,
  type Part,
} from '../data/pay';
import { pathOf } from '../lib/lines';
import { isTwice, type Design, type Move, type State } from '../lib/payments';

const names = Object.keys(parts) as Part[];

/** The two servers, and what each part knows by now. Drawn once wide and once tall. */
export default function PayPicture({
  design,
  state,
  move,
  stuck,
}: {
  design: Design;
  state: State;
  move?: Move;
  stuck: boolean;
}) {
  const status = statusOf(design, state, stuck);
  const twice = isTwice(state);
  const route = move ? routeOf(move) : [];
  const used = route.slice(1).map((to, i) => lineOf(route[i], to));
  const dead: Part[] = (['first', 'second'] as const).filter((_, i) => state.servers[i] === 'dead');
  const at = move?.kind === 'crash' ? undefined : route.at(-1);

  const lookOf = (part: Part) => {
    if (dead.includes(part)) return 'is-dead';
    if (part === 'processor' && twice) return 'is-current is-fault';
    if (part === 'customer' && stuck) return 'is-fault';
    return part === at ? 'is-seen' : '';
  };

  return (Object.keys(layouts) as LayoutName[]).map((layout) => {
    const { size, boxes, lines } = layouts[layout];
    return (
      <svg
        key={layout}
        className={`map map--${layout}`}
        viewBox={`-2 -2 ${size[0] + 4} ${size[1] + 4}`}
        aria-hidden
      >
        {lineNames.map((line) => (
          <path
            key={line}
            d={pathOf(lines[line]!)}
            className={`edge ${used.includes(line) ? (twice ? 'is-fault' : 'is-seen') : ''}`}
          />
        ))}
        <g data-square={layout} style={{ visibility: 'hidden' }}>
          <rect className="request" x={-7} y={-7} width={14} height={14} />
        </g>
        {names.map((part) => {
          const [x, y, width, height] = boxes[part];
          return (
            <g key={part} className={`node ${lookOf(part)}`} transform={`translate(${x} ${y})`}>
              <g>
                <rect className="node__box" width={width} height={height} />
                <text className="node__name" x={14} y={height / 2 - 4}>
                  {parts[part]}
                </text>
                <text className="node__sub" x={14} y={height / 2 + 16}>
                  {status[part]}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    );
  });
}
