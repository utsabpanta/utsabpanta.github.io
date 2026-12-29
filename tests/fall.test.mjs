// The pieces of a broken page have to land where they can be seen, and leave room for the rest.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runnerImport } from 'vite';

const { fall, fold, highest, newHeap } = (
  await runnerImport('./src/lib/fall.ts', { configFile: false })
).module;

/** The same numbers every time. */
function dice(seed) {
  let now = seed;
  return () => (now = (now * 16807) % 2147483647) / 2147483647;
}

test('a piece that leaves one side comes back in from it', () => {
  assert.equal(fold(5, 0, 10), 5);
  assert.equal(fold(12, 0, 10), 8);
  assert.equal(fold(-3, 0, 10), 3);
  assert.equal(fold(23, 0, 10), 3);
  assert.equal(fold(99, 6, 6), 6);
});

for (const [width, height] of [
  [1440, 900],
  [390, 760],
  [320, 480],
]) {
  test(`on ${width} by ${height}, every piece ends on the heap and inside the window`, () => {
    const random = dice(width);
    const heap = newHeap(width, height - 70);
    for (let i = 0; i < 400; i++) {
      const size = { width: 12 + random() * 260, height: 12 + random() * 90 };
      const box = {
        left: random() * Math.max(0, width - size.width),
        top: random() * (height - 90),
        ...size,
      };
      const steps = fall(box, { x: random() * width, y: random() * height }, heap, random);
      const end = steps.at(-1);
      const thick = Math.min(size.width, size.height);
      for (const { x, y, turn, at } of steps) {
        assert.ok([x, y, turn, at].every(Number.isFinite));
        assert.ok(x >= 0 && x <= width);
      }
      steps.slice(1).forEach(({ at }, n) => assert.ok(at >= steps[n].at));
      assert.ok(end.at < 1.8, `it takes ${end.at} s`);
      assert.ok(end.y + thick / 2 <= heap.floor + 0.01);
      assert.ok(end.y - thick / 2 >= heap.floor - highest(width) - thick);
    }
    assert.ok(Math.max(...heap.tops) <= highest(width));
  });
}
