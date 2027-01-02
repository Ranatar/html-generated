// Команды: §4.2, §5.2
import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step, run } from '../src/core/step.js';
import { body, makeWorld, pairWorld, cmd, startTask, hasError } from './spec-kit.mjs';

const codes = r => r.diagnostics.map(d => d.code);
function refused(w, c, why) {
  const before = JSON.stringify(w),
    r = apply(w, [c]);
  assert.ok(hasError(r.diagnostics), `${why}: должна быть ошибка`);
  assert.deepEqual(r.accepted, [], why);
  assert.deepEqual(r.events, [], why);
  assert.equal(JSON.stringify(r.world), before, `${why}: мир изменился`);
  for (const d of r.diagnostics)
    assert.ok(d.code && d.message && 'path' in d && ['error', 'warning'].includes(d.severity));
}

test('§4.2 пакет атомарен: одна негодная команда отменяет всё', () => {
  const w = pairWorld(),
    good = { kind: 'body.add', payload: body([5, 0, 0], [0, 0, 0]) };
  for (const bad of [
    { kind: 'body.remove', payload: { id: 'b0099' } },
    { kind: 'param.set', payload: { name: 'G', value: '1' } },
    { kind: 'нет', payload: {} },
    null,
    5,
    { kind: 'body.add', payload: null },
    { kind: 'body.add', payload: body([5, 0, 0], [0, 0, 0]) },
  ])
    for (const commands of [
      [good, bad],
      [bad, good],
      [good, { kind: 'param.set', payload: { name: 'G', value: 2 } }, bad],
    ])
      refused(w, cmd('batch', { commands }), `пакет с ${JSON.stringify(bad)}`);
  // после отказа счётчик ID не сдвинут
  const ok = apply(apply(w, [cmd('batch', { commands: [good, { kind: 'x' }] })]).world, [
    cmd('body.add', good.payload),
  ]).world;
  assert.equal(ok.entities.at(-1).id, 'b0003');
});

test('§4.2 отложенный пакет атомарен и на своём такте', () => {
  const w = apply(pairWorld(), [
    cmd(
      'batch',
      {
        commands: [
          { kind: 'param.set', payload: { name: 'G', value: 2 } },
          { kind: 'body.remove', payload: { id: 'b0099' } },
        ],
      },
      { tick: 2 }
    ),
  ]).world;
  const r = run(w, 4);
  assert.ok(r.ok);
  assert.equal(r.world.params.G, 1);
  assert.ok(hasError(r.diagnostics), 'отказ отложенной команды должен быть виден');
});

test('§4.2 просроченная команда — отказ command.late', () => {
  const w = run(pairWorld(), 3).world;
  const late = cmd('param.set', { name: 'G', value: 2 }, { tick: 2 });
  assert.deepEqual(codes(apply(w, [late])), ['command.late']);
  refused(w, late, 'просрочена');
  refused(w, { ...late, tick: -1 }, 'минус один');
});

test('§4.2 повтор id не исполняется: сразу, в одном вызове, через такты, для ждущей команды', () => {
  const c = cmd('body.add', body([5, 0, 0], [0, 0, 0])),
    w = pairWorld();
  const one = apply(w, [c]).world,
    dup = apply(one, [c]);
  assert.deepEqual(codes(dup), ['command.duplicate']);
  assert.equal(dup.diagnostics[0].severity, 'warning');
  assert.equal(physicalHash(dup.world), physicalHash(one));
  assert.equal(apply(w, [c, c]).world.entities.length, 3);
  const later = run(one, 5).world;
  assert.equal(apply(later, [{ ...c, tick: 5 }]).world.entities.length, 3);
  assert.equal(apply(later, [{ ...c, tick: 9 }]).world.pending.length, 0);
  const f = { ...c, tick: 3 },
    wait = apply(w, [f]).world;
  assert.equal(apply(wait, [f]).world.pending.length, 1);
  assert.equal(run(apply(wait, [f]).world, 6).world.entities.length, 3);
});

test('§5.2 порядок (tick, seq, id) не зависит от порядка подачи', () => {
  const g = (value, seq, id, tick = 0) => ({ id, tick, seq, kind: 'param.set', payload: { name: 'G', value } });
  for (const tick of [0, 4]) {
    const list = [g(2, 10, 'b', tick), g(3, 9, 'c', tick), g(4, 10, 'a', tick)];
    for (const o of [[0, 1, 2], [2, 1, 0], [1, 2, 0]])
      assert.equal(
        run(
          apply(
            pairWorld(),
            o.map(i => list[i])
          ).world,
          6
        ).world.params.G,
        2
      );
    // порознь поданные отложенные
    let w = pairWorld();
    if (tick) {
      for (const c of list) w = apply(w, [c]).world;
      assert.equal(run(w, 6).world.params.G, 2);
    }
  }
});

test('§5.2 отложенная команда исполняется на своём такте один раз', () => {
  let w = apply(pairWorld(), [cmd('param.set', { name: 'G', value: 2 }, { tick: 3 })]).world,
    hits = [];
  for (let i = 0; i < 6; i++) {
    const r = step(w);
    for (const e of r.events) hits.push([e.kind, e.tick]);
    w = r.world;
  }
  assert.deepEqual(hits, [['param.changed', 3]]);
  assert.equal(w.pending.length, 0);
});

test('§4.2 немедленная правка на такте N равна отложенной на такт N', () => {
  const c = cmd('body.edit', { id: 'b0002', set: { m: 0.002 } }, { tick: 7 });
  const a = run(apply(run(pairWorld(), 7).world, [c]).world, 20).world,
    b = run(apply(pairWorld(), [c]).world, 27).world;
  assert.equal(physicalHash(a), physicalHash(b));
});

test('§4.2 граничные и враждебные поля отклоняются без следа', () => {
  const w = pairWorld(),
    B = body([5, 0, 0], [0, 0, 0]);
  const bad = {
    'масса строкой': { ...B, m: '1' },
    'масса NaN': { ...B, m: NaN },
    'масса −1': { ...B, m: -1 },
    'масса 0 без трассера': { ...B, m: 0 },
    'масса 1e300': { ...B, m: 1e300 },
    'x из двух': { ...B, x: [1, 2] },
    'x Infinity': { ...B, x: [Infinity, 0, 0] },
    'x объект': { ...B, x: { 0: 1, 1: 2, 2: 3, length: 3 } },
    'v строкой': { ...B, v: ['1', 0, 0] },
    'r −1': { ...B, r: -1 },
    'r Infinity': { ...B, r: Infinity },
    вид: { ...B, kind: 'constructor' },
    'трассер с массой': { ...B, tracer: true },
    'имя объект': { ...B, name: { a: 1 } },
    'имя 1e6': { ...B, name: 'я'.repeat(1e6) },
  };
  for (const [k, p] of Object.entries(bad)) refused(w, cmd('body.add', p), k);
  for (const [name, value] of [
    ['G', '1'],
    ['G', NaN],
    ['G', -1],
    ['G', 1e300],
    ['G', null],
    ['epsilon', -0.1],
    ['noiseSigma', -1],
    ['contact', 'x'],
    ['__proto__', { G: 5 }],
    ['constructor', 1],
    ['toString', 1],
    [undefined, 1],
  ])
    refused(w, cmd('param.set', { name, value }), `param ${String(name)}=${value}`);
  for (const set of [
    { id: 'b0099' },
    { parents: ['x'] },
    { heat: 5 },
    { spin: [1, 1, 1] },
    { tracer: true },
    JSON.parse('{"__proto__":{"m":9}}'),
    { m: 0 },
    { x: [0.9990009990009991, 0] },
    { r: 5 },
  ])
    refused(w, cmd('body.edit', { id: 'b0001', set }), `edit ${JSON.stringify(set)}`);
  refused(w, cmd('body.edit', { id: 'b0001', set: { x: w.entities[1].x } }), 'совпадение центров');
  for (const id of ['b0099', '__proto__', null, 1]) refused(w, cmd('body.remove', { id }), `remove ${id}`);
  for (const c of [
    null,
    5,
    {},
    { ...cmd('task.cancel'), id: 5 },
    { ...cmd('task.cancel'), tick: 0.5 },
    { ...cmd('task.cancel'), tick: NaN },
    { ...cmd('param.set', { name: 'G', value: 2 }), seq: '1' },
    { ...cmd('param.set', { name: 'G', value: 2 }), branchId: 'чужая' },
    cmd('__proto__', {}),
    cmd('hasOwnProperty', {}),
  ])
    refused(w, c, JSON.stringify(c));
  assert.equal({}.G, undefined);
});

test('§4.2 тело, добавленное на место, занятое слиянием или движением, проверяется в момент исполнения', () => {
  const w = makeWorld([body([0, 0, 0], [24, 0, 0], 1, 0.1)], { G: 0 }); // 0,1 за такт
  const r = run(apply(w, [cmd('body.add', body([1, 0, 0], [0, 0, 0], 1, 0.1), { tick: 10 })]).world, 11);
  assert.ok(r.ok);
  assert.equal(r.world.entities.length, 1);
  assert.ok(hasError(r.diagnostics));
});

test('§4.2 хеш: имя и ревизия не входят, физика и будущие команды входят', () => {
  const w = pairWorld(),
    h = physicalHash(w);
  assert.equal(physicalHash(apply(w, [cmd('body.edit', { id: 'b0001', set: { name: 'Иное' } })]).world), h);
  const reordered = Object.fromEntries(Object.entries(w).reverse());
  assert.equal(physicalHash(reordered), h, 'порядок ключей');
  for (const c of [
    cmd('param.set', { name: 'G', value: 1.0000000000000002 }),
    cmd('param.set', { name: 'noiseSigma', value: 1e-300 }),
    cmd('param.set', { name: 'contact', value: 'halt' }),
    cmd('param.set', { name: 'G', value: 2 }, { tick: 5 }),
    cmd('body.edit', { id: 'b0002', set: { r: 0.005 } }),
  ])
    assert.notEqual(physicalHash(apply(w, [c]).world), h, JSON.stringify(c.payload));
  assert.notEqual(physicalHash(step(w).world), h);
});

test('§11.3 событие о закрытии прошлой попытки при перезапуске задания', () => {
  const r = apply(apply(pairWorld(), [startTask()]).world, [startTask()]);
  assert.deepEqual(r.events.map(e => e.kind).sort(), ['task.cancelled', 'task.started']);
});
