import { useMemo, type CSSProperties } from 'react';
import { isTwice, startWith, type Design, type Limits, type Move } from '../lib/payments';
import { mapOf, spotId } from '../lib/runs';

type Point = [number, number];
const sizes = { wide: [760, 330, 8], tall: [350, 250, 7] } as const;

/**
 * Every situation there is, from the first press to every end, with one run lit on it. Two designs
 * that differ only in how they end keep the same drawing, and its colors change from left to right.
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
      const when = (id: string) => ({ '--step': Number(id.split(' ')[0]) }) as CSSProperties;
      return {
        name,
        size: `0 0 ${width} ${height}`,
        box: most,
        places,
        // What is drawn is told apart by its place, so that it stays and only its color changes.
        lines: links.map(([from, to], i) => (
          <path
            key={i}
            className={looks.get(to) === 'is-twice' ? 'ways__line is-twice' : 'ways__line'}
            style={when(to)}
            d={`M${places.get(from)!.join(' ')}L${places.get(to)!.join(' ')}`}
          />
        )),
        spots: [...places].map(([id, [x, y]], i) => (
          <rect
            key={i}
            className={looks.get(id)}
            style={when(id)}
            x={x - box / 2}
            y={y - box / 2}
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
