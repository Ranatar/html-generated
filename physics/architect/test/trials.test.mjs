import test from 'node:test';
import assert from 'node:assert/strict';
import { TRIALS } from '../src/scenarios/trials.js';
import { TASKS } from '../src/scenarios/tasks.js';
import { createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
for (const t of TRIALS)
  test(`§11.3 ${TASKS[t.task.kind].label}, ${{ success: 'успех', near: 'близкий неуспех', bypass: 'обход' }[t.what]}: ${t.name}`, () => {
    const made = createWorld(t.config());
    assert.ok(made.world, JSON.stringify(made.diagnostics));
    let n = 0,
      w = made.world;
    const give = (kind, payload, refused) => {
      const r = apply(w, [{ id: 'c' + ++n, tick: w.tick, seq: n, kind, payload }]);
      assert.equal(!r.accepted.length, !!refused, JSON.stringify(r.diagnostics));
      w = r.world;
    };
    give('task.start', {
      kind: t.task.kind,
      args: { ...t.task.args, ...(t.deadline ? { deadline: t.deadline } : {}) },
    });
    for (const s of t.steps ?? []) {
      w = run(w, s.tick - w.tick).world;
      give(s.kind, s.payload, s.refused);
    }
    w = run(w, t.ticks - w.tick, r => r.world.tasks[0].status !== 'active').world;
    assert.equal(w.halted, null);
    assert.equal(w.tasks[0].status, t.end, `${w.tasks[0].reason} t=${w.tick}`);
  });
test('§11.3 у каждого задания есть все три прохождения', () => {
  for (const k of Object.keys(TASKS))
    assert.deepEqual(new Set(TRIALS.filter(t => t.task.kind === k).map(t => t.what)).size, 3, k);
});
