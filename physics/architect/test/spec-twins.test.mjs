// T22: таблица §10.2 и обход пар состояний
import test from 'node:test';
import assert from 'node:assert/strict';
import { TWINS, trace, compareWorlds, seeM, seeX } from '../src/observation/automata.js';

const { A, B, C } = TWINS;
// Независимая запись законов §10.2
const law = {
  A: ({ x }, u) => ({ x: x ^ u }),
  B: ({ x, m }, u) => ({ x: x ^ u, m: m ^ x }),
  C: ({ x, m }, u) => ({ x: x ^ u ^ m, m: m ^ x }),
};

test('T22 таблица §10.2 по протоколу 1, 0, 1, 1', () => {
  const t = w => trace(w, [1, 0, 1, 1]).map(r => r.state);
  assert.deepEqual(
    t(A).map(s => s.x),
    [0, 1, 1, 0, 1]
  );
  assert.deepEqual(
    t(B).map(s => s.x),
    [0, 1, 1, 0, 1]
  );
  assert.deepEqual(
    t(B).map(s => s.m),
    [1, 1, 0, 1, 1]
  );
  assert.deepEqual(
    t(C).map(s => s.x),
    [0, 0, 1, 1, 0]
  );
  assert.deepEqual(
    t(C).map(s => s.m),
    [1, 1, 1, 0, 1]
  );
  assert.ok(t(A).every(s => !('m' in s)));
});

test('T22 все 2^8 протоколов: A и B неразличимы по x, C отличается уже на первом шаге', () => {
  for (let code = 0; code < 256; code++) {
    const u = Array.from({ length: 8 }, (_, i) => (code >> i) & 1);
    const seen = w => trace(w, u).map(r => r.seen);
    assert.deepEqual(seen(A), seen(B));
    assert.notEqual(seen(A)[1], seen(C)[1]);
    for (const [k, w] of Object.entries({ A, B, C })) {
      let s = { ...w.init };
      trace(w, u).forEach((r, i) => {
        if (i) s = law[k](s, u[i - 1]);
        assert.deepEqual(r.state, s);
      });
    }
  }
});

test('T22 A/B — эквивалентны, A/C — контрпример длины 1, самопроверка контрпримера', () => {
  const ab = compareWorlds(A, B, { actions: [0, 1], instrument: seeX });
  assert.equal(ab.verdict, 'equivalent');
  for (const order of [[A, C], [C, A], [B, C]]) {
    const r = compareWorlds(...order, { actions: [0, 1], instrument: seeX });
    assert.equal(r.verdict, 'distinguished');
    assert.equal(r.actions.length, 1);
    assert.notEqual(trace(order[0], r.actions).at(-1).seen, trace(order[1], r.actions).at(-1).seen);
  }
  assert.equal(compareWorlds(C, C, {}).verdict, 'equivalent');
});

test('T22 прерванный обход ослабляет вывод, второй прибор различает A и B', () => {
  assert.equal(compareWorlds(A, B, { maxPairs: 1 }).verdict, 'undecided');
  assert.equal(compareWorlds(A, B, { instrument: seeM }).verdict, 'distinguished');
  assert.equal(trace(A, [1], seeM).at(-1).seen, 'нет такого состояния');
});

test('T22 кратчайший контрпример находится и на глубине больше единицы', () => {
  const chain = end => ({ init: { n: 0 }, next: (s, u) => ({ n: u ? Math.min(s.n + 1, end) : 0 }) });
  const seeEnd = s => (s.n >= 5 ? 1 : 0);
  const r = compareWorlds(chain(4), chain(6), { actions: [0, 1], instrument: seeEnd });
  assert.equal(r.verdict, 'distinguished');
  assert.deepEqual(r.actions, [1, 1, 1, 1, 1]);
});

test('T22 миры не меняются обходом', () => {
  const before = JSON.stringify(TWINS);
  compareWorlds(A, B);
  compareWorlds(B, C);
  trace(C, [1, 1, 1]);
  assert.equal(JSON.stringify(TWINS), before);
});
