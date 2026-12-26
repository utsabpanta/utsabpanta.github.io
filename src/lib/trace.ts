import {
  edges,
  nodes,
  type Edge,
  type Leg,
  type NodeId,
  type Scenario,
  type Step,
} from '../data/trace';

export type Mark = 'seen' | 'fault';

export interface Trail {
  nodes: Partial<Record<NodeId, Mark>>;
  /** Keyed by index in `edges`. */
  edges: Record<number, Mark>;
  /** Where the request is now. Empty while it is between two nodes. */
  current: NodeId[];
}

export type Point = [number, number];
export type LayoutName = 'mid' | 'tall';

export const layouts = {
  mid: { width: 456, height: 410, node: [124, 50] },
  tall: { width: 350, height: 398, node: [98, 50] },
} as const;

/** The main path runs down the middle, so a node's row is its column on the page. */
const columns = { mid: [332, 174, 16], tall: [252, 137, 22] };
const pitch = { mid: 86, tall: 82 };

export function boxOf(id: NodeId, layout: LayoutName) {
  const { col, row } = nodes[id];
  const [w, h] = layouts[layout].node;
  return { x: columns[layout][row], y: col * pitch[layout], w, h };
}

export function pointsOf(edge: Edge, layout: LayoutName): Point[] {
  const corners = edge[layout];
  if (corners) return corners.split(' ').map((pair) => pair.split(',').map(Number) as Point);
  const a = boxOf(edge.from, layout);
  const b = boxOf(edge.to, layout);
  if (a.x === b.x) {
    const x = a.x + a.w / 2;
    return a.y < b.y
      ? [
          [x, a.y + a.h],
          [x, b.y],
        ]
      : [
          [x, a.y],
          [x, b.y + b.h],
        ];
  }
  const y = a.y + a.h / 2;
  return a.x < b.x
    ? [
        [a.x + a.w, y],
        [b.x, y],
      ]
    : [
        [a.x, y],
        [b.x + b.w, y],
      ];
}

export const pathOf = (points: Point[]) => `M${points.map((point) => point.join(' ')).join('L')}`;

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const lengthOf = (points: Point[]) =>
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

const ends = (leg: Leg) => leg.split('>') as [NodeId, NodeId];

/** The edge a leg runs along, and whether it runs against the way the edge is drawn. */
export function edgeOf(leg: Leg) {
  const [from, to] = ends(leg);
  const index = edges.findIndex(
    (edge) => (edge.from === from && edge.to === to) || (edge.from === to && edge.to === from)
  );
  return { index, backwards: edges[index]?.from !== from };
}

function applyStep(trail: Trail, step: Step, legCount: number): Trail {
  const next: Trail = step.fresh
    ? { nodes: {}, edges: {}, current: [] }
    : { nodes: { ...trail.nodes }, edges: { ...trail.edges }, current: trail.current };
  const mark: Mark = step.fault ? 'fault' : 'seen';

  if (step.legs.length === 0) {
    next.current.forEach((id) => (next.nodes[id] = mark));
    return next;
  }
  const starts = step.parallel ? step.legs : step.legs.slice(0, 1);
  starts.forEach((leg) => (next.nodes[ends(leg)[0]] ??= 'seen'));
  if (step.fresh || next.current.length === 0) next.current = starts.map((leg) => ends(leg)[0]);

  const walked = step.legs.slice(0, step.parallel && legCount > 0 ? undefined : legCount);
  walked.forEach((leg) => {
    const [, to] = ends(leg);
    next.nodes[to] = mark;
    next.edges[edgeOf(leg).index] = mark;
    next.current = [to];
  });
  return next;
}

/** What the diagram shows after `legCount` legs of a step, with every earlier step finished. */
export function trailAfter(scenario: Scenario, step: number, legCount = Infinity): Trail {
  return scenario.steps
    .slice(0, step + 1)
    .reduce<Trail>((trail, item, i) => applyStep(trail, item, i === step ? legCount : Infinity), {
      nodes: {},
      edges: {},
      current: [],
    });
}

const PAUSE = 90;
const LONGEST = 2000;

/** When each move of a step starts and how long it takes, in milliseconds. */
export function timing(step: Step) {
  const moves = step.parallel ? [step.legs] : step.legs.map((leg) => [leg]);
  const times = moves.map((legs) => {
    const length = Math.max(
      ...legs.map((leg) => lengthOf(pointsOf(edges[edgeOf(leg).index], 'mid')))
    );
    return Math.min(600, Math.max(380, length * 4));
  });
  const total = times.reduce((sum, time) => sum + time, 0) + PAUSE * Math.max(0, moves.length - 1);
  const scale = Math.min(1, LONGEST / total);
  let start = 0;
  return moves.map((legs, i) => {
    const move = { legs, start, time: times[i] * scale };
    start += (times[i] + PAUSE) * scale;
    return move;
  });
}
