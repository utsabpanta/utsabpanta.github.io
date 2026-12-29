/** Where a loose piece of the page goes: thrown from where it was hit, down onto the heap. */

export interface Point {
  x: number;
  y: number;
}
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface Step extends Point {
  /** In degrees. */
  turn: number;
  /** In seconds from the hit. */
  at: number;
}
/** How high the pieces lie, for each strip of the floor. */
export interface Heap {
  width: number;
  floor: number;
  tops: number[];
}

const GRAVITY = 2600;
const STRIP = 12;
/** It never gets so high that it covers what is still up. */
export const highest = (width: number) => (width < 640 ? 64 : 120);

export const newHeap = (width: number, floor: number): Heap => ({
  width,
  floor,
  tops: Array(Math.max(1, Math.ceil(width / STRIP))).fill(0),
});

/** Off one side of the window and back in, as often as it takes. */
export function fold(x: number, low: number, high: number) {
  if (high <= low) return (low + high) / 2;
  const span = high - low;
  const along = (((x - low) % (2 * span)) + 2 * span) % (2 * span);
  return low + (along > span ? 2 * span - along : along);
}

/**
 * The way of one piece, as the places its middle passes. The last one is where it lies. The heap
 * grows with it.
 */
export function fall(box: Box, hit: Point, heap: Heap, random: () => number = Math.random): Step[] {
  const from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const away = { x: from.x - hit.x, y: from.y - hit.y };
  const far = Math.hypot(away.x, away.y) || 1;
  const push = 520 / (1 + far / 260);
  const vx = (away.x / far) * push + (random() - 0.5) * 300;
  let vy = (away.y / far) * push * 0.6 - 160 - random() * 180;

  // It ends up on its flat side, give or take, and may go round on the way.
  const tall = box.height > box.width * 1.4;
  const long = Math.max(box.width, box.height);
  const thick = Math.min(box.width, box.height);
  const rounds = [0, 0, 180, 180, 360][Math.floor(random() * 5)];
  const turn = (vx < 0 ? -1 : 1) * (rounds + (tall ? 90 : 0)) + (random() - 0.5) * 26;

  const low = Math.min(long / 2, heap.width / 2);
  const high = heap.width - low;
  const timeTo = (y: number) => {
    const drop = 2 * GRAVITY * (y - from.y);
    if (vy * vy + drop < 0) vy = -Math.sqrt(-drop) - 60;
    return (-vy + Math.sqrt(vy * vy + drop)) / GRAVITY;
  };
  const xAt = (time: number) => fold(from.x + vx * time, low, high);

  const guess = xAt(timeTo(heap.floor - thick / 2));
  const strips = heap.tops
    .map((_, i) => i)
    .filter((i) => (i + 1) * STRIP > guess - long / 2 && i * STRIP < guess + long / 2);
  // It sinks in between whatever sticks out.
  const most = highest(heap.width);
  const under = strips.reduce((sum, i) => sum + heap.tops[i], 0) / (strips.length || 1);
  for (const i of strips) heap.tops[i] = Math.min(most, under + thick * 0.55);
  const lies = heap.floor - Math.min(under, most - thick * 0.5) - thick / 2;
  const time = timeTo(lies);

  const wait = Math.min(0.22, far / 4200);
  const steps = Array.from({ length: 11 }, (_, i): Step => {
    const passed = (time * i) / 10;
    return {
      x: xAt(passed),
      y: from.y + vy * passed + (GRAVITY * passed * passed) / 2,
      turn: (turn * i) / 10,
      at: wait + passed,
    };
  });
  const end = steps[10];
  end.y = lies;
  const hop = Math.min(16, 5 + thick * 0.12);
  return [
    ...steps,
    { ...end, y: lies - hop, turn: turn - 3, at: end.at + 0.08 },
    { ...end, at: end.at + 0.16 },
  ];
}
