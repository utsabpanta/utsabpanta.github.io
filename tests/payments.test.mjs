// The checker says what can and can't happen. These tests ask the same questions in other ways.
// npm test, on Node 22.18 or later, which reads TypeScript by itself.
import assert from 'node:assert/strict';
import test from 'node:test';
import { codeOf, codes, designOf, lessonOf, outcomeOf } from '../src/data/pay.ts';
import { check, isStuck, isTwice, movesFrom, START } from '../src/lib/payments.ts';

const on = [true, false];
const designs = on.flatMap((browserKey) =>
  on.flatMap((claim) =>
    on.flatMap((processorKey) =>
      on.map((takeover) => ({ browserKey, claim, processorKey, takeover }))
    )
  )
);
const nameOf = (design) =>
  Object.keys(design)
    .filter((key) => design[key])
    .join(', ') || 'nothing on';

/** Every way it can play out, one after the other, with nothing remembered between them. */
function* histories(design, state = START, path = []) {
  const moves = movesFrom(design, state);
  if (moves.length === 0) yield { state, path };
  for (const move of moves) yield* histories(design, move.next, [...path, move]);
}

for (const design of designs) {
  test(nameOf(design), () => {
    const answer = check(design);
    const all = [...histories(design)];

    assert.equal(answer.ways, all.length, 'counts every way');
    assert.equal(
      answer.twice !== null,
      all.some(({ state }) => isTwice(state)),
      'charged twice'
    );
    assert.equal(
      answer.stuck !== null,
      all.some(({ state }) => isStuck(design, state)),
      'no answer'
    );

    // What it shows really happens, and no other way there is shorter.
    for (const [moves, isGoal] of [
      [answer.twice, isTwice],
      [answer.stuck, (state) => isStuck(design, state)],
    ]) {
      if (!moves) continue;
      let state = START;
      for (const { kind, who, next } of moves) {
        const move = movesFrom(design, state).find((m) => m.kind === kind && m.who === who);
        assert.deepEqual(move?.next, next);
        state = next;
      }
      assert.ok(isGoal(state));
      const lengths = all
        .map(({ path }) => path.findIndex(({ next }) => isGoal(next)) + 1)
        .filter((length) => length > 0);
      assert.equal(moves.length, Math.min(...lengths));
    }

    for (const { state, path } of all) {
      assert.ok(state.charges <= 2);
      assert.ok(path.filter(({ kind }) => kind === 'crash').length <= 1);
      if (state.answered) assert.ok(state.charges >= 1, 'an answer means a charge');
    }
  });
}

test('two of the sixteen designs are safe, and both send the key to the processor', () => {
  const safe = designs.filter((design) => {
    const { twice, stuck } = check(design);
    return !twice && !stuck;
  });
  assert.deepEqual(safe, [
    { browserKey: true, claim: true, processorKey: true, takeover: true },
    { browserKey: true, claim: false, processorKey: true, takeover: true },
  ]);
});

test('what the page says about each design is what the checker finds', () => {
  assert.equal(new Set(codes).size, 16);
  for (const code of codes) {
    const design = designOf(code);
    assert.equal(codeOf(design), code);
    const { twice, stuck, saved } = check(design);
    assert.equal(outcomeOf(code), twice ? 'twice' : stuck ? 'waits' : 'safe', code);
    assert.ok(twice || stuck || saved, `${code} has something to show`);
    assert.equal(/safe/i.test(lessonOf(design)), !twice && !stuck, code);
    if (twice || stuck) continue;
    for (const { state } of histories(design)) {
      assert.ok(state.answered && state.charges === 1, `${code} ends with one charge`);
    }
  }
});
