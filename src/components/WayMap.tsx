import { useMemo, type CSSProperties } from 'react';
import { isTwice, startWith, type Design, type Limits, type Move } from '../lib/payments';
import { mapOf, spotId, type Spot } from '../lib/runs';

type Point = [number, number];
const sizes = { wide: [760, 330, 8], tall: [350, 250, 7] } as const;

/**
 * What a situation is called on every design: what the servers were doing, the customer knew and the
 * card was charged. It keeps its name when the design changes, so it can move to its new place.
 */
function namesOf(column: Spot[], step: number) {
  const taken = new Map<string, number>();
  return column.map(({ id, state }): [string, string] => {
    const name = `${step} ${state.servers.join(' ')} ${state.charges}`;
    const nth = taken.get(name) ?? 0;
    taken.set(name, nth + 1);
    return [id, `${name} ${nth}`];
  });
}

/**
 * Every situation there is, from the first press to every end, with one run lit on it. When the
 * design changes, what both have in common moves to its new place, from left to right.
 */
export default function WayMap({
  design,
  limits,
  moves,
  shown,
}: {
  design: Design;
  limits: Limits;
  moves: Move[];
  shown: number;
}) {
  const drawn = useMemo(() => {
    const { columns, links } = mapOf(design, limits);
    const rows = Math.max(...columns.map((column) => column.length));
    const looks = new Map(
      columns
        .flat()
        .map(({ id, state, last }): [string, string | undefined] => [
          id,
          isTwice(state)
            ? 'is-twice'
            : last
              ? state.answered
                ? 'is-fine'
                : 'is-stuck'
              : undefined,
        ])
    );
    return Object.entries(sizes).map(([name, [width, height, most]]) => {
      const gap = Math.min(25, (height - most) / (rows - 1));
      // However many there are in a column, they stay apart.
      const box = Math.min(most, gap * 0.7);
      const places = new Map(
        columns.flatMap((column, i) =>
          column.map(({ id }, n): [string, Point] => [
            id,
            [
              most + (i * (width - 2 * most)) / (columns.length - 1),
              height / 2 + (n - (column.length - 1) / 2) * gap,
            ],
          ])
        )
      );
      const when = (id: string) => ({ '--step': Number(id.split(' ')[0]) });
      const names = new Map(columns.flatMap(namesOf));
      return {
        name,
        size: `0 0 ${width} ${height}`,
        box: most,
        places,
        lines: links.map(([from, to]) => {
          const way = `M${places.get(from)!.join(' ')}L${places.get(to)!.join(' ')}`;
          return (
            <path
              key={`${names.get(from)} ${names.get(to)}`}
              className={looks.get(to) === 'is-twice' ? 'ways__line is-twice' : 'ways__line'}
              style={{ ...when(to), d: `path("${way}")` } as CSSProperties}
              d={way}
            />
          );
        }),
        spots: [...places].map(([id, [x, y]]) => (
          <rect
            key={names.get(id)}
            className={looks.get(id)}
            style={
              {
                ...when(id),
                transform: `translate(${x - box / 2}px, ${y - box / 2}px)`,
              } as CSSProperties
            }
            width={box}
            height={box}
          />
        )),
      };
    });
  }, [design, limits]);

  const route = [startWith(limits), ...moves.slice(0, shown).map(({ next }) => next)].map(
    (state, step) => spotId(step, state)
  );

  return drawn.map(({ name, size, box, places, lines, spots }) => {
    const way = route.flatMap((id) => (places.has(id) ? [places.get(id)!] : []));
    const [x, y] = way.at(-1)!;
    return (
      <svg key={name} className={`map ways map--${name}`} viewBox={size} aria-hidden>
        {lines}
        {spots}
        <path className="ways__route" d={`M${way.map((point) => point.join(' ')).join('L')}`} />
        <rect className="ways__now" x={x - box} y={y - box} width={2 * box} height={2 * box} />
      </svg>
    );
  });
}
