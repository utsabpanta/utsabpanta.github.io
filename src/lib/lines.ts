/** Lines on a drawing, and the way along them. */
export type Point = [number, number];

export const pathOf = (points: Point[]) => `M${points.map((point) => point.join(' ')).join('L')}`;

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const lengthOf = (points: Point[]) =>
  points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0);

/** The point a share of the way along a line, from 0 to 1. */
export function pointAt(points: Point[], share: number): Point {
  let left = lengthOf(points) * share;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const length = distance(a, b);
    if (left <= length || i === points.length - 1) {
      const t = length ? Math.min(1, left / length) : 1;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    left -= length;
  }
  return points[0];
}
