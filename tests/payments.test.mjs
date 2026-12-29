// The checker says what can and can't happen. These tests ask the same questions in other ways.
// They run before every build, so a page that claims something false is never deployed.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runnerImport } from 'vite';

// Vite reads the TypeScript, since not every Node that builds the site can.
const load = async (file) => (await runnerImport(file, { configFile: false })).module;
const { check, idOf, isLost, isStuck, isTwice, movesFrom, START, startWith } =
  await load('./src/lib/payments.ts');
const { decode, encode, finish, lastChance, mapOf, replay, spotId } =
  await load('./src/lib/runs.ts');
const { addressOf, readAddress } = await load('./src/lib/address.ts');
const { codeOf, codes, designOf, lessonOf, outcomeOf } = await load('./src/data/pay.ts');

const ONE = { presses: 2, crashes: 1, forgets: 0 };
const TWO = { ...ONE, crashes: 2 };
const FORGETFUL = { ...ONE, forgets: 1 };
const BOTH = { ...TWO, forgets: 1 };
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
function* histories(design, limits = ONE, state = startWith(limits), path = []) {
  const moves = movesFrom(design, state, limits);
  if (moves.length === 0) yield { state, path };
  for (const move of moves) yield* histories(design, limits, move.next, [...path, move]);
}

for (const design of designs) {
  for (const limits of [ONE, TWO, FORGETFUL, BOTH]) {
    test(`${nameOf(design)}, ${limits.crashes} may die, ${limits.forgets} forgotten`, () => {
      const answer = check(design, limits);
      const all = [...histories(design, limits)];
      const twice = all.filter(({ state }) => isTwice(state));
      const stuck = all.filter(({ state }) => isStuck(design, state, limits));
      const lost = all.filter(({ state }) => state.charges > 0 && !state.entries.includes('paid'));

      assert.equal(answer.ways, all.length);
      assert.equal(answer.waysTwice, twice.length);
      assert.equal(answer.waysStuck, stuck.length);
      assert.equal(answer.twice !== null, twice.length > 0);
      assert.equal(answer.stuck !== null, stuck.length > 0);
      assert.equal(answer.waysLost, lost.length);
      assert.equal(answer.lost !== null, lost.length > 0);

      // What it shows really happens, and no other way there is shorter.
      for (const [moves, isGoal] of [
        [answer.twice, isTwice],
        [answer.stuck, (state) => isStuck(design, state, limits)],
        [answer.lost, (state) => isLost(design, state, limits)],
      ]) {
        if (!moves) continue;
        let state = START;
        for (const { kind, who, next } of moves) {
          const move = movesFrom(design, state, limits).find(
            (option) => option.kind === kind && option.who === who
          );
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
        assert.ok(path.filter(({ kind }) => kind === 'crash').length <= limits.crashes);
        if (state.answered) assert.ok(state.charges >= 1, 'an answer means a charge');
      }

      // The drawing has every situation on it, and every way through it can be followed.
      const spots = mapOf(design, limits).columns.flat();
      const ids = new Set(spots.map(({ id }) => id));
      assert.equal(ids.size, spots.length);
      assert.equal(new Set(spots.map(({ state }) => idOf(state))).size, answer.situations);
      for (const { path } of all) {
        assert.ok(path.every(({ next }, i) => ids.has(spotId(i + 1, next))));
      }
    });
  }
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
    assert.equal(/^(still )?safe/i.test(lessonOf(design, ONE)), !twice && !stuck, code);
    if (twice || stuck) continue;
    for (const { state } of histories(design)) {
      assert.ok(state.answered && state.charges === 1, `${code} ends with one charge`);
    }
  }
});

test('two crashes beat every design, and a third press makes the same two safe again', () => {
  const isSafe = (limits) => (design) => {
    const { twice, stuck } = check(design, limits);
    return !twice && !stuck;
  };
  assert.deepEqual(designs.filter(isSafe(TWO)), []);
  assert.deepEqual(designs.filter(isSafe(FORGETFUL)), []);
  assert.deepEqual(
    designs.filter(isSafe({ ...TWO, presses: 3 })).map(codeOf),
    designs.filter(isSafe(ONE)).map(codeOf)
  );
});

test('a processor that was never sent a key has none to forget', () => {
  for (const design of designs.filter(({ processorKey }) => !processorKey)) {
    assert.deepEqual(check(design, FORGETFUL), check(design, ONE));
  }
});

test('three decisions are the fewest that are safe', () => {
  for (const code of codes) {
    const isOn = [...code].filter((digit) => digit === '1').length;
    if (isOn < 3) assert.notEqual(outcomeOf(code), 'safe', code);
  }
});

test('without the claim, a paid order can be left as started, and with it, never', () => {
  assert.equal(check(designOf('1111')).waysLost, 0);
  assert.ok(check(designOf('1011')).waysLost > 0);
});

test('a run can be sent in an address, and tried on another design', () => {
  for (const code of codes) {
    const design = designOf(code);
    for (const { path } of histories(design)) {
      const digits = encode(design, path, ONE);
      assert.match(digits, /^\d{1,16}$/);
      assert.deepEqual(decode(design, digits, ONE), path);
    }
    const { path } = histories(design).next().value;
    assert.deepEqual(replay(design, path, ONE), path);
    for (const other of designs) {
      const { state } = { state: finish(other, replay(other, path, ONE), ONE).at(-1).next };
      assert.ok(isTwice(state) || movesFrom(other, state).every(({ kind }) => kind === 'crash'));
    }
  }
  assert.equal(decode(designOf('1111'), '0999', ONE), null);
});

test('every attack that works on the first design still works with no protection at all', () => {
  const [first, bare] = ['1101', '0000'].map(designOf);
  for (const limits of [ONE, TWO]) {
    for (const { state, path } of histories(first, limits)) {
      if (!isTwice(state)) continue;
      const moves = path.slice(0, path.findIndex(({ next }) => isTwice(next)) + 1);
      assert.ok(isTwice(finish(bare, replay(bare, moves, limits), limits).at(-1).next));
    }
  }
});

test('an address says which design, how hard it is tested and which run', () => {
  const moves = check(designOf('1101')).twice;
  for (const crashes of [1, 2]) {
    for (const forgets of [0, 1]) {
      const hash = addressOf({ code: '1101', crashes, forgets }, moves);
      const read = readAddress(`${hash}.`);
      assert.deepEqual(read.test, { code: '1101', crashes, forgets });
      assert.deepEqual(
        read.moves.map(({ kind, who }) => [kind, who]),
        moves.map(({ kind, who }) => [kind, who])
      );
    }
  }
  const whole = addressOf({ code: '1101', crashes: 1, forgets: 0 }, moves);
  for (let end = '#pay-1101-'.length + 1; end < whole.length; end++) {
    assert.equal(readAddress(whole.slice(0, end)).broken, true, whole.slice(0, end));
  }
  assert.equal(readAddress('#pay-1101-4-0999').broken, true);
  assert.equal(readAddress('#try-alarmdrill'), null);
});

test('it is known where a run can still go wrong', () => {
  const design = designOf('1101');
  for (const { state, path } of histories(design)) {
    const kept = lastChance(design, path, ONE);
    if (isTwice(state)) assert.equal(kept, path.length);
    else assert.ok(kept > 0 && kept < path.length);
  }
  assert.equal(lastChance(designOf('1111'), check(designOf('1111')).saved, ONE), 0);
});
