// T11, ветви и равенство непрерывного прогона сохранённому: §5.3, §12.2, §14
import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash, progressHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { createTimeline, advance, issue, fork, worldAt, activeBranch } from '../src/history/timeline.js';
import { firstDivergence } from '../src/history/compare.js';
import { worldFile, experimentFile, readFile, restoreExperiment } from '../src/io/files.js';
import { body, makeWorld, pairWorld, cmd, startTask, clone, seal, deepFreeze, hasError } from './spec-kit.mjs';

const both = w => [physicalHash(w), progressHash(w)];
const branchOf = (tl, id) => (tl.branches instanceof Map ? tl.branches.get(id) : tl.branches[id]);
const reread = w => {
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
  return r.world;
};
const reopen = tl => {
  const r = readFile(JSON.stringify(experimentFile(tl, { title: 'опыт' })));
  assert.equal(r.kind, 'experiment', JSON.stringify(r.diagnostics));
  return restoreExperiment(r.data);
};

test('T11 ветвь на 3000-м такте, файл, восстановление, повтор до 10 000; родитель неизменен', () => {
  const tl = createTimeline(pairWorld(0.8, { noiseSigma: 0.01 }));
  issue(tl, startTask());
  advance(tl, 3000);
  const at3000 = both(activeBranch(tl).head);
  const copy = fork(tl, { from: 'main', tick: 3000, name: 'копия' });
  const edited = fork(tl, {
    from: 'main',
    tick: 3000,
    name: 'правка',
    change: { kind: 'param.set', payload: { name: 'G', value: 1.1 } },
  });
  assert.ok(copy && edited);
  assert.deepEqual(both(copy.root), at3000);
  const r = reopen(tl);
  assert.ok(
    r.report.every(q => q.match),
    JSON.stringify(r.report)
  );
  assert.equal(r.report.length, 3);

  const whole = createTimeline(pairWorld(0.8, { noiseSigma: 0.01 }));
  issue(whole, { ...branchOf(tl, 'main').log[0].command });
  advance(whole, 10000);
  const want = both(activeBranch(whole).head);
  for (const t of [tl, r.timeline]) {
    for (const id of ['main', copy.id]) {
      t.active = id;
      advance(t, 7000);
      assert.equal(activeBranch(t).head.tick, 10000);
      assert.deepEqual(both(activeBranch(t).head), want, `ветвь ${id}`);
    }
  }
  tl.active = edited.id;
  issue(tl, cmd('param.set', { name: 'G', value: 1.2 }, { tick: 3000, seq: 1e6 }));
  advance(tl, 500);
  assert.notDeepEqual(both(activeBranch(tl).head), both(worldAt(tl, 'main', 3500)));
  assert.deepEqual(both(worldAt(tl, 'main', 3000)), at3000);
  assert.deepEqual(both(branchOf(tl, 'main').head), want);
  assert.equal(branchOf(tl, 'main').log.length, 1);
});

test('T11 worldAt на любом такте равен прямому прогону, в том числе через опорные точки', () => {
  const c = cmd('body.edit', { id: 'b0002', set: { m: 0.01 } }, { tick: 2401 });
  const tl = createTimeline(pairWorld(0.9, { noiseSigma: 0.02 }));
  advance(tl, 2401);
  issue(tl, c);
  advance(tl, 2600);
  for (const t of [0, 1, 2399, 2400, 2402, 4800, 5001]) {
    const direct = run(apply(pairWorld(0.9, { noiseSigma: 0.02 }), [c]).world, t).world;
    if (t >= 2402) assert.equal(physicalHash(worldAt(tl, 'main', t)), physicalHash(direct), `такт ${t}`);
    else assert.deepEqual(worldAt(tl, 'main', t).entities, direct.entities, `такт ${t}`);
  }
  assert.equal(worldAt(tl, 'main', 2401, 0).entities[1].m, 0.001, 'до правки');
  assert.equal(worldAt(tl, 'main', 2401).entities[1].m, 0.01, 'после правки');
});

test('§14 непрерывный прогон = «сохранить → прочитать → продолжить» при шуме, заданиях и ждущих командах', () => {
  const start = apply(
    makeWorld(
      [
        body([-0.5, 0, 0], [0, -0.5, 0.1], 1, 0.02),
        body([0.5, 0, 0], [0, 0.5, 0], 1, 0.02),
        body([0.1, 3, 0], [0, -2, 0], 0.2, 0.05),
        body([4, 4, 1], [0, 0, 0], 0, 0, { tracer: true }),
      ],
      { noiseSigma: 0.2 }
    ),
    [
      cmd('body.add', body([-3, 0, 0], [1, 0, 0], 0.1), { tick: 300 }),
      cmd('param.set', { name: 'epsilon', value: 0.01 }, { tick: 555 }),
      cmd('body.remove', { id: 'b0004' }, { tick: 700 }),
    ]
  ).world;
  const want = run(start, 1500);
  assert.ok(want.ok);
  for (const cuts of [[1], [299, 300, 301], [555], [700, 1499], [100, 200, 800]]) {
    let w = start;
    const events = [];
    for (const cut of [...cuts, 1500]) {
      const r = run(w, cut - w.tick);
      events.push(...r.events);
      const back = reread(r.world);
      assert.deepEqual(back, r.world, `файл на такте ${cut}`);
      w = back;
    }
    assert.deepEqual(both(w), both(want.world), `разрезы ${cuts}`);
    assert.deepEqual(events, want.events);
  }
});

test('§14 сохранение слившегося и остановленного мира', () => {
  const list = [
    body([-0.1, 0.01, 0], [60, 0, 0], 1, 0.05),
    body([0.1, 0, 0], [-60, 0, 0], 1, 0.05),
    body([5, 0, 0], [0, 0, 0], 0.1),
  ];
  const merged = run(makeWorld(list), 3).world;
  assert.ok(merged.entities.some(e => e.parents.length));
  assert.equal(physicalHash(run(reread(merged), 100).world), physicalHash(run(merged, 100).world));
  const halted = run(makeWorld(list, { contact: 'halt' }), 3).world;
  assert.ok(halted.halted);
  assert.deepEqual(reread(halted), halted);
});

test('§12.2 отложенные команды после ветвления: общая — в обеих ветвях, новая — только в своей', () => {
  const tl = createTimeline(pairWorld());
  issue(tl, cmd('param.set', { name: 'G', value: 1.5 }, { tick: 50 }));
  advance(tl, 20);
  const b = fork(tl, { from: 'main', tick: 20, name: 'б' });
  tl.active = b.id;
  const r = issue(tl, cmd('param.set', { name: 'epsilon', value: 0.3 }, { tick: 40 }));
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  advance(tl, 60);
  tl.active = 'main';
  advance(tl, 60);
  const p = id => branchOf(tl, id).head.params;
  assert.equal(p(b.id).G, 1.5);
  assert.equal(p(b.id).epsilon, 0.3);
  assert.equal(p('main').G, 1.5);
  assert.equal(p('main').epsilon, 0);
});

test('§12.2 ветвь из такта ДО подачи отложенной команды этой команды не содержит', () => {
  const tl = createTimeline(pairWorld());
  advance(tl, 30);
  issue(tl, cmd('param.set', { name: 'G', value: 2 }, { tick: 60 }));
  advance(tl, 10);
  const b = fork(tl, { from: 'main', tick: 10, name: 'раньше' });
  tl.active = b.id;
  advance(tl, 80);
  assert.equal(activeBranch(tl).head.params.G, 1);
  assert.equal(activeBranch(tl).head.pending.length, 0);
});

test('§12.2 отложенные команды переживают файл опыта: ждущая в голове исполняется после загрузки', () => {
  const tl = createTimeline(pairWorld(1, { noiseSigma: 0.01 }));
  advance(tl, 10);
  issue(tl, cmd('param.set', { name: 'G', value: 1.2 }, { tick: 50 }));
  advance(tl, 10);
  const b = fork(tl, { from: 'main', tick: 15, name: 'б' });
  tl.active = b.id;
  advance(tl, 10);
  issue(tl, cmd('body.edit', { id: 'b0002', set: { m: 0.005 } }, { tick: 60 }));
  const r = reopen(tl);
  assert.ok(
    r.report.every(q => q.match),
    JSON.stringify(r.report)
  );
  for (const t of [tl, r.timeline])
    for (const id of ['main', b.id]) {
      t.active = id;
      advance(t, 90 - activeBranch(t).head.tick);
    }
  for (const id of ['main', b.id])
    assert.deepEqual(both(branchOf(r.timeline, id).head), both(branchOf(tl, id).head), id);
  assert.equal(branchOf(tl, 'main').head.params.G, 1.2);
  assert.equal(branchOf(tl, b.id).head.params.G, 1.2);
  assert.equal(branchOf(tl, b.id).head.entities[1].m, 0.005);
});

test('§12.2 правка на такте развилки: родитель, ветвь и повтор из файла согласованы (ревизии)', () => {
  const tl = createTimeline(pairWorld());
  advance(tl, 5);
  for (const v of [1.1, 1.2, 1.3]) issue(tl, cmd('param.set', { name: 'G', value: v }, { tick: 5 }));
  const b = fork(tl, { from: 'main', tick: 5, name: 'б' });
  assert.equal(b.root.params.G, 1.3);
  tl.active = b.id;
  issue(tl, cmd('param.set', { name: 'G', value: 2 }, { tick: 5 }));
  advance(tl, 10);
  tl.active = 'main';
  advance(tl, 10);
  const r = reopen(tl);
  assert.ok(
    r.report.every(q => q.match),
    JSON.stringify(r.report)
  );
  assert.equal(branchOf(r.timeline, 'main').head.params.G, 1.3);
});

test('§12.2 общий шум не зависит от ветви', () => {
  const tl = createTimeline(pairWorld(1, { noiseSigma: 0.3 }));
  advance(tl, 50);
  const b = fork(tl, { from: 'main', tick: 20, name: 'б' });
  tl.active = b.id;
  advance(tl, 30);
  assert.deepEqual(activeBranch(tl).head.entities, branchOf(tl, 'main').head.entities);
});

test('§12.2 развилка вне истории отклоняется, дерево не меняется', () => {
  const tl = createTimeline(pairWorld());
  advance(tl, 10);
  for (const o of [
    { from: 'main', tick: -1 },
    { from: 'main', tick: 11 },
    { from: 'нет', tick: 1 },
    { from: '__proto__', tick: 1 },
    { from: 'main', tick: NaN },
  ]) {
    const b = fork(tl, o);
    assert.ok(!b, JSON.stringify(o));
  }
  assert.equal(tl.active, 'main');
  assert.equal(experimentFile(tl, { title: '' }).branches.length, 1);
});

test('§12.2 миры внутри истории неизменны: заморозка головы и снимков не мешает', () => {
  const tl = createTimeline(deepFreeze(pairWorld(1, { noiseSigma: 0.1 })));
  for (let i = 0; i < 5; i++) {
    deepFreeze(activeBranch(tl).head);
    advance(tl, 20);
    issue(tl, cmd('param.set', { name: 'G', value: 1 + i / 10 }, { tick: activeBranch(tl).head.tick }));
  }
  assert.equal(activeBranch(tl).head.tick, 100);
});

test('§12.2 сравнение: до развилки расхождения нет, после правки найдено', () => {
  const tl = createTimeline(pairWorld());
  advance(tl, 200);
  const b = fork(tl, { from: 'main', tick: 100, name: 'б' });
  tl.active = b.id;
  issue(tl, cmd('param.set', { name: 'G', value: 2 }, { tick: 100 }));
  advance(tl, 100);
  const d = firstDivergence(branchOf(tl, 'main').recorder.list(), branchOf(tl, b.id).recorder.list(), 'speed', 1e-6);
  assert.ok(d.tick !== null && d.tick >= 100 && d.tick <= 108, JSON.stringify(d));
  const same = firstDivergence(branchOf(tl, 'main').recorder.list(), branchOf(tl, 'main').recorder.list(), 'speed', 0);
  assert.equal(same.tick, null);
});

test('§12.2 счётчик ветвей в файле занижен: новая ветвь не затирает существующую', () => {
  const tl = createTimeline(pairWorld());
  advance(tl, 20);
  const old = fork(tl, { from: 'main', tick: 10, name: 'ценная' });
  const r = readFile(JSON.stringify(seal({ ...clone(experimentFile(tl, { title: 't' })), counter: 0 })));
  if (!r.kind) return; // отказ — тоже верный ответ
  const t2 = restoreExperiment(r.data).timeline;
  fork(t2, { from: 'main', tick: 3, name: 'новая' });
  assert.equal(branchOf(t2, old.id).name, 'ценная');
  assert.equal(experimentFile(t2, { title: '' }).branches.length, 3);
});

test('§4.2 отказ отложенной команды на её такте виден из advance', () => {
  const tl = createTimeline(pairWorld());
  issue(tl, cmd('body.remove', { id: 'b0099' }, { tick: 3 }));
  assert.ok(hasError(advance(tl, 10).diagnostics));
});
