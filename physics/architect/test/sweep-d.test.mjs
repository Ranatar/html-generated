// Независимая проверка D: §11 (роли, критерии заданий, каталог), §13.2, §16.2 — то, что видно без браузера.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { elements } from '../src/systems/orbit.js';
import {
  SCENARIOS,
  pairConfig,
  galaxiesConfig,
  binaryConfig,
  lastLightConfig,
  starlessConfig,
  solarConfig,
} from '../src/scenarios/catalog.js';
import { genesis } from '../src/scenarios/tasks/living.js';
import { leftOf } from '../src/roles/roles.js';

let n = 0;
const world = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const give = (w, kind, payload) => apply(w, [{ id: 'q' + ++n, tick: w.tick, seq: n, kind, payload }]);
const ok = (w, kind, payload) => {
  const r = give(w, kind, payload);
  assert.equal(r.accepted.length, 1, JSON.stringify(r.diagnostics));
  return r.world;
};
const no = (w, kind, payload) => {
  const r = give(w, kind, payload);
  assert.equal(r.accepted.length, 0, `${kind} принята`);
  return r;
};
const pair = { primary: 'b0001', secondary: 'b0002' },
  orbit = { kind: 'orbit.circular', args: pair };

test('§11.2 числа первого прохождения: v_c, период, ×0,8 и ×1,5', () => {
  const at = speedFactor => {
    const w = world(pairConfig({ speedFactor }));
    return elements(w.entities[0], w.entities[1], 1);
  };
  const c = at(1),
    e = at(0.8),
    h = at(1.5);
  assert.ok(Math.abs(c.speed - 1.0005) < 1e-5 && Math.abs(c.period - 6.28005) < 1e-4);
  assert.ok(Math.abs(e.e - 0.36) < 1e-9 && Math.abs(e.periapsis - 0.47059) < 1e-5 && e.bound);
  assert.ok(h.energy > 0 && !h.bound);
});
test('§11.2 скорость 1,5 круговой задание не закрывает', () => {
  const w = run(ok(world(pairConfig({ speedFactor: 1.5 })), 'task.start', orbit), 4000).world;
  assert.notEqual(w.tasks[0].status, 'done');
});
test('§11.3 круговая: два оборота, не раньше', () => {
  const r = run(ok(world(pairConfig()), 'task.start', orbit), 4000, x => x.world.tasks[0].status !== 'active').world;
  assert.equal(r.tasks[0].status, 'done');
  assert.equal(r.tick, Math.ceil(2 * 6.280046 * 240));
});
test('§11.3 круговая: правка любого тела пары обнуляет отсчёт', () => {
  for (const id of ['b0001', 'b0002']) {
    const w = run(ok(world(pairConfig()), 'task.start', orbit), 1000).world,
      q = ok(w, 'body.edit', { id, set: { m: id === 'b0001' ? 1.0001 : 0.0011 } });
    assert.equal(q.tasks[0].progress.angle, 0);
  }
});
test('§11.3 круговая: слишком крупный такт — требование меньшего шага', () => {
  const w = run(ok(world({ ...pairConfig(), step: { num: 1, den: 1 } }), 'task.start', orbit), 3).world;
  assert.equal(w.tasks[0].status, 'failed');
  assert.match(w.tasks[0].reason, /уменьшите шаг/);
});
test('§11.3 круговая: третье массивное тело — отказ с подсказкой другого задания', () => {
  const r = no(world(binaryConfig()), 'task.start', orbit);
  assert.match(r.diagnostics[0].fix, /Устойчивая пара/);
});
test('§11.3 срок — по модельным часам; повтор получает новый ID', () => {
  let w = run(ok(world(pairConfig()), 'task.start', { kind: orbit.kind, args: { ...pair, deadline: 1 } }), 240).world;
  assert.equal(w.tasks[0].status, 'failed');
  w = ok(w, 'task.start', orbit);
  assert.notEqual(w.tasks.at(-1).attempt, w.tasks[0].attempt);
});
test('§11.3 зарождение: чужая линия не засчитывается; нулевой ресурсный баланс — ещё не положительный', () => {
  const line = {
    id: 'l0001',
    root: 'l0001',
    origin: 'genesis',
    born: 0,
    gen: 5,
    balance: 0,
    n: [5, 0, 0, 0],
    rest: [0, 0, 0, 0],
  };
  const w = { tick: 2400, step: { num: 1, den: 240 }, life: { list: [{ body: 'b0002', lines: [line], past: [] }] } },
    t = { args: { body: 'b0002', window: 5, generations: 3 }, progress: { since: 0, gen: 0, count: 0, balance: 0 } };
  assert.equal(
    genesis.advance(
      { ...w, life: { list: [{ body: 'b0002', lines: [{ ...line, origin: 'migration' }], past: [] }] } },
      { ...t, progress: { ...t.progress, since: null } }
    ).status,
    undefined
  );
  assert.equal(genesis.advance(w, t).status, undefined, 'задание закрыто при нулевом балансе');
});

const god = (more = {}) => world({ ...pairConfig(), role: 'demiurge', ...more });
test('§11.1 демиург: бюджет 10; импульс 1 за начатую единицу, тело 2 + ⌈m⌉, местный закон 5', () => {
  const w = god();
  assert.equal(leftOf(w), 10);
  const cost = (kind, p) => 10 - leftOf(ok(w, kind, p));
  assert.equal(cost('body.impulse', { id: 'b0001', j: [1, 0, 0] }), 1);
  assert.equal(cost('body.impulse', { id: 'b0001', j: [1.001, 0, 0] }), 2);
  assert.equal(cost('body.impulse', { id: 'b0001', j: [0.01, 0, 0] }), 1);
  const b = m => ({ kind: 'body', m, r: 0.001, x: [5, 0, 0], v: [0, 0, 0] });
  assert.equal(cost('body.add', b(0.5)), 3);
  assert.equal(cost('body.add', b(2)), 4);
  assert.equal(cost('body.add', b(2.1)), 5);
  assert.equal(cost('zone.add', { x: [0, 0, 0], r: 1, drag: 0.1, push: [0, 0, 0], from: 0, until: null }), 5);
});
test('§11.1 демиург: отрицательного остатка нет ни командой, ни пакетом; чужие правки запрещены', () => {
  const w = god();
  no(w, 'body.impulse', { id: 'b0001', j: [10.5, 0, 0] });
  const hit = { kind: 'body.impulse', payload: { id: 'b0001', j: [6, 0, 0] } };
  assert.equal(leftOf(no(w, 'batch', { commands: [hit, hit] }).world), 10);
  for (const [k, p] of [
    ['param.set', { name: 'G', value: 2 }],
    ['body.remove', { id: 'b0002' }],
    ['body.edit', { id: 'b0002', set: { m: 1 } }],
  ])
    no(w, k, p);
});
test('§11.1 архитектор: правит до старта, после — только задания', () => {
  const w = world({ ...pairConfig(), role: 'architect' });
  ok(w, 'param.set', { name: 'G', value: 2 });
  const q = run(w, 1).world;
  for (const [k, p] of [
    ['param.set', { name: 'G', value: 2 }],
    ['body.impulse', { id: 'b0001', j: [1, 0, 0] }],
    ['instrument.add', { kind: 'gravity', x: [1, 1, 0] }],
  ])
    no(q, k, p);
  ok(q, 'task.start', orbit);
});
test('§11.1 исследователь и внутренний наблюдатель мир не правят', () => {
  for (const k of ['hidden', 'inner']) {
    const w = world(SCENARIOS[k].config());
    for (const [c, p] of [
      ['body.edit', { id: 'b0001', set: { m: 2 } }],
      ['param.set', { name: 'G', value: 2 }],
      ['body.add', { kind: 'body', m: 1, r: 0.1, x: [9, 0, 0], v: [0, 0, 0] }],
    ])
      no(w, c, p);
  }
});

test('§11.4 Солнечная система: восемь именованных планет, масса одной возмущает другую', () => {
  const w = world(solarConfig()),
    names = w.entities.filter(b => b.kind === 'planet').map(b => b.name);
  assert.deepEqual(names, ['Меркурий', 'Венера', 'Земля', 'Марс', 'Юпитер', 'Сатурн', 'Уран', 'Нептун']);
  const j = w.entities.find(b => b.name === 'Юпитер'),
    a = run(w, 300).world,
    b = run(ok(w, 'body.edit', { id: j.id, set: { m: j.m * 50 } }), 300).world,
    at = q => q.entities.find(x => x.name === 'Марс').x;
  assert.ok(Math.hypot(...at(a).map((c, i) => c - at(b)[i])) > 1e-4);
});
test('§11.4 двойная звезда: в выводе — диапазон потока', () => {
  const w = run(
    ok(world(binaryConfig()), 'task.start', SCENARIOS.binary.task),
    14000,
    x => x.world.tasks[0].status !== 'active'
  ).world;
  assert.equal(w.tasks[0].status, 'done');
  assert.match(w.tasks[0].reason, /Поток на планете менялся/);
});
test('§11.4 галактики: прицельный параметр и скорость отделяют пролёт от слияния, потеря газа измерена', () => {
  const end = q => {
    const c = galaxiesConfig({ count: 0, ...q }),
      w = run(
        ok(world(c), 'task.start', SCENARIOS.galaxies.task),
        6000,
        x => x.world.tasks[0].status !== 'active'
      ).world;
    return w.tasks[0].reason;
  };
  assert.match(end({}), /^Слияние\. Потеряно газа: [\d,]+ %/);
  assert.match(end({ speed: 6 }), /^Пролёт\. Потеряно газа/);
});
test('§11.4 последний свет: доли выживших и архивов', () => {
  const w = run(
    ok(world(lastLightConfig()), 'task.start', SCENARIOS.lastlight.task),
    5400,
    x => x.world.tasks[0].status !== 'active'
  ).world;
  assert.match(w.tasks[0].reason, /Выжило \d+ из \d+ \(\d+ %\), архивов сохранилось \d+ %/);
});
test('§11.4 Вселенная без звёзд: исход зависит и от расширения, и от охлаждения', () => {
  const end = q =>
    run(
      ok(world(starlessConfig(q)), 'task.start', SCENARIOS.starless.task),
      500,
      x => x.world.tasks[0].status !== 'active'
    ).world.tasks[0].status;
  assert.equal(end({}), 'failed');
  assert.equal(end({ expansion: 'exponential', hubble: 1.2 }), 'done');
  assert.equal(end({ coolRate: 0.001 }), 'done');
});
test('§13.2 червоточина: одинаковые входы отклоняются, судьба груза задана заранее', () => {
  const w = world(pairConfig()),
    m = { x: [3, 0, 0], n: [1, 0, 0], r: 0.2 },
    q = { a: m, b: m, delay: 1, capacity: 10, cooldown: 0 };
  no(w, 'gate.add', { ...q, loss: 'return' });
  for (const loss of ['return', 'lose', 'hold']) ok(w, 'gate.add', { ...q, b: { ...m, x: [-3, 0, 0] }, loss });
  no(w, 'gate.add', { ...q, b: { ...m, x: [-3, 0, 0] }, loss: 'что-нибудь' });
});
test('§16.2 изолированное слияние: масса и импульс до 10⁻¹⁰', () => {
  const w = world(pairConfig({ speedFactor: 0.05, masses: [1, 0.3], radii: [0.05, 0.05] })),
    r = run(w, 2000, x => x.world.entities.length === 1).world,
    P = q => [0, 1, 2].map(i => q.entities.reduce((s, b) => s + b.m * b.v[i], 0));
  assert.equal(r.entities.length, 1);
  assert.ok(Math.abs(r.entities[0].m - 1.3) < 1.3e-10);
  assert.ok(Math.hypot(...P(r).map((c, i) => c - P(w)[i])) < 1e-10);
});
