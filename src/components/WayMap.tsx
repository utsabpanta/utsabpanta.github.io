import { useMemo } from 'react';
import { isTwice, startWith, type Design, type Limits, type Move } from '../lib/payments';
import { mapOf, spotId } from '../lib/runs';

const sizes = { wide: [760, 330, 8], tall: [350, 268, 7] } as const;

/** Every situation there is, from the first press to every end, with one run lit on it. */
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
    return Object.entries(sizes).map(([name, [width, height, box]]) => {
      const places = new Map(
        columns.flatMap((column, i) => {
          const gap = Math.min(25, (height - box) / (rows - 1));
          return column.map(({ id }, n): [string, [number, number]] => [
            id,
            [
              box + (i * (width - 2 * box)) / (columns.length - 1),
              height / 2 + (n - (column.length - 1) / 2) * gap,
            ],
          ]);
        })
      );
      const line = (to: (id: string) => boolean) =>
        links
          .filter(([, id]) => to(id))
          .map(([from, id]) => `M${places.get(from)!.join(' ')}L${places.get(id)!.join(' ')}`)
          .join('');
      const twice = new Set(
        columns.flatMap((column) =>
          column.filter(({ state }) => isTwice(state)).map(({ id }) => id)
        )
      );
      return {
        name,
        width,
        height,
        box,
        places,
        spots: columns.flat().map(({ id, state, last }) => ({
          id,
          at: places.get(id)!,
          look: isTwice(state)
            ? 'is-twice'
            : last
              ? state.answered
                ? 'is-fine'
                : 'is-stuck'
              : undefined,
        })),
        lines: line((id) => !twice.has(id)),
        bad: line((id) => twice.has(id)),
      };
    });
  }, [design, limits]);

  const route = [startWith(limits), ...moves.slice(0, shown).map(({ next }) => next)].map(
    (state, step) => spotId(step, state)
  );

  return drawn.map(({ name, width, height, box, places, spots, lines, bad }) => {
    const way = route.flatMap((id) => (places.has(id) ? [places.get(id)!] : []));
    const now = way.at(-1)!;
    return (
      <svg
        key={name}
        className={`map ways map--${name}`}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden
      >
        <path className="ways__line" d={lines} />
        <path className="ways__line is-twice" d={bad} />
        {spots.map(({ id, at: [x, y], look }) => (
          <rect
            key={id}
            className={look}
            x={x - box / 2}
            y={y - box / 2}
            width={box}
            height={box}
          />
        ))}
        <path className="ways__route" d={`M${way.map((point) => point.join(' ')).join('L')}`} />
        <rect
          className="ways__now"
          x={now[0] - box}
          y={now[1] - box}
          width={2 * box}
          height={2 * box}
        />
      </svg>
    );
  });
}
