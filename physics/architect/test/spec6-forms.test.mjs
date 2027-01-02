// Независимая проверка форм на других носителях: §9.4 (носитель, устойчивость, обмен, копирование, среда, гибель).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { FORMS } from '../src/laws/forms.js';
import { carriersConfig } from '../src/scenarios/nested.js';
import { readFile, worldFile } from '../src/io/files.js';
import { clone, near } from './spec-kit.mjs';

const P = 'orbital.dimensionless.v1',
  id = i => 'b' + String(i).padStart(4, '0');
const made = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
let seq = 0;
const act = (w, kind, payload) => apply(w, [{ id: `ф${++seq}`, tick: w.tick, seq, kind, payload }]);
const must = (w, kind, payload) => {
  const r = act(w, kind, payload);
  assert.equal(r.accepted.length, 1, `${kind} ${JSON.stringify(payload)}: ${JSON.stringify(r.diagnostics)}`);
  return r.world;
};
const go = (w, n) => run(w, n).world,
  T = 240;
const star = (m = 1, x = [0, 0, 0]) => ({ kind: 'star', name: 'С', m, r: 0.03, x, v: [0, 0, 0] });
const rock = (x, more = {}) => ({ kind: 'body', name: 'К', m: 1e-9, r: 1e-4, x, v: [0, 0, 0], ...more });
const world = (bodies, forms, params = {}) =>
  made({
    profile: P,
    seed: 'формы',
    params: { G: 0, exotic: 'on', c: 100, ...params },
    bodies,
    ...(forms ? { exotic: { forms } } : {}),
  });
const list = w => w.exotic?.list ?? [],
  total = w => list(w).reduce((s, f) => s + f.charge, 0);
/** Сеть: n тел в ряд с шагом d возле звезды. */
const chain = (n, d = 1, p = {}, more = {}) =>
  world(
    [star(1, [0, 5, 0]), ...Array.from({ length: n }, (_, i) => rock([i * d, 0, 0]))],
    [
      {
        kind: 'network',
        nodes: Array.from({ length: n }, (_, i) => id(i + 2)),
        links: Array.from({ length: n - 1 }, (_, i) => [id(i + 2), id(i + 3)]),
        order: 1,
        charge: 1,
        ...more,
      },
    ],
    { networkReach: 1.5, exoticCopy: 1e6, ...p }
  );
const cloudy = (n, r, p = {}, more = {}) =>
  world(
    [
      star(1, [0, 9, 0]),
      ...Array.from({ length: n }, (_, i) => {
        const a = (2 * Math.PI * i) / n;
        return rock([r * Math.cos(a), r * Math.sin(a), 0], { m: 0, r: 0, tracer: true });
      }),
    ],
    [{ kind: 'swarm', nodes: Array.from({ length: n }, (_, i) => id(i + 2)), order: 1, charge: 1, ...more }],
    { exoticCopy: 1e6, ...p }
  );

test('§9.4 у каждой формы объявлены все шесть правил', () => {
  assert.deepEqual(Object.keys(FORMS).sort(), ['network', 'plasma', 'swarm']);
  for (const f of Object.values(FORMS))
    for (const k of ['carrier', 'stability', 'exchange', 'copying', 'environment', 'death'])
      assert.ok(typeof f[k] === 'string' && f[k].length > 10, k);
});
test('§9.4 без расчётных правил — только иллюстрация: неизвестный вид формы в расчёт не принят; выключенные формы не создаются', () => {
  const w = world([star(), rock([1, 0, 0])]);
  for (const kind of ['нейтринная', '__proto__', 'constructor', 'toString', null, {}, undefined])
    assert.equal(act(w, 'form.add', { kind, nodes: [id(1)] }).accepted.length, 0, String(kind));
  assert.equal(
    act(world([star()], null, { exotic: 'off' }), 'form.add', { kind: 'plasma', nodes: [id(1)] }).accepted.length,
    0
  );
});
test('§9.4 плазма: живёт в звезде, не живёт в камне, планете и чёрной дыре; обязателен ровно один носитель', () => {
  const w = world([
    star(),
    rock([3, 0, 0]),
    { kind: 'blackhole', name: 'Д', m: 5, r: 0.01, x: [9, 0, 0], v: [0, 0, 0] },
    star(1, [20, 0, 0]),
  ]);
  must(w, 'form.add', { kind: 'plasma', nodes: [id(1)] });
  for (const nodes of [
    [id(2)],
    [id(3)],
    [],
    [id(1), id(4)],
    [id(1), id(1)],
    ['b9999'],
    ['__proto__'],
    null,
    'b0001',
    [null],
    [{ id: id(1) }],
  ])
    assert.equal(act(w, 'form.add', { kind: 'plasma', nodes }).accepted.length, 0, JSON.stringify(nodes));
  const q = go(must(w, 'form.add', { kind: 'plasma', nodes: [id(1)] }), 2 * T);
  assert.equal(list(q).length >= 1, true);
  assert.ok(list(q)[0].order > 0.5);
});
test('§9.4 плазма гибнет вместе со звездой', () => {
  let w = must(world([star(), star(1, [9, 0, 0])]), 'form.add', { kind: 'plasma', nodes: [id(1)] });
  w = go(w, 20);
  const r = act(w, 'body.remove', { id: id(1) });
  w = r.world;
  const q = run(w, 2);
  assert.equal(list(q.world).length, 0);
  assert.ok(
    [...r.events, ...q.events].some(e => /form/.test(e.kind) && e.facts.why),
    'гибель без причины в хронике'
  );
});
test('§9.4 сеть: связный кусок от трёх узлов держится; меньше трёх связанных узлов — гибель с причиной', () => {
  let w = go(chain(4), T);
  assert.equal(list(w).length, 1);
  assert.ok(list(w)[0].stable);
  near(list(w)[0].order, 1, 0.02, 'порядок');
  w = chain(3, 1, { exoticTime: 0.5 });
  w = must(w, 'form.link', { id: 'x0001', a: id(2), b: id(3), on: false });
  const ev = [];
  for (let i = 0; i < 2 * T && list(w).length; i++) {
    const r = run(w, 1);
    w = r.world;
    ev.push(...r.events);
  }
  assert.equal(list(w).length, 0, 'два связанных узла — уже не сеть');
  assert.ok(ev.some(e => /^form\./.test(e.kind) && e.facts.why));
});
test('§9.4 сеть: связь рвётся, когда узлы разошлись дальше предела, и не ставится на такое расстояние', () => {
  const c = {
    profile: P,
    seed: 'р',
    params: { G: 0, exotic: 'on', networkReach: 1.5, c: 100 },
    bodies: [star(1, [0, 5, 0]), rock([0, 0, 0]), rock([1, 0, 0]), rock([2, 0, 0]), rock([3, 0, 0], { v: [1, 0, 0] })],
    exotic: {
      forms: [
        {
          kind: 'network',
          nodes: [2, 3, 4, 5].map(id),
          links: [[2, 3], [3, 4], [4, 5]].map(l => l.map(id)),
          order: 1,
          charge: 5,
        },
      ],
    },
  };
  let w = go(made(c), 0.4 * T);
  assert.equal(list(w)[0].links.length, 3);
  w = go(w, 0.2 * T);
  assert.equal(
    list(w)[0].links.some(l => l.includes(id(5))),
    false,
    'связь на расстоянии больше предела'
  );
  assert.ok(list(w)[0].stable);
  assert.equal(act(w, 'form.link', { id: 'x0001', a: id(4), b: id(5), on: true }).accepted.length, 0);
});
test('§9.4 обмен не быстрее света: время обхода сети и роя не меньше пути, делённого на c', () => {
  const w = go(chain(6, 1, { c: 2 }), 5);
  assert.ok(list(w)[0].sync >= 5 / 2 - 1e-9, `обход ${list(w)[0].sync}`);
  const s = go(cloudy(12, 1, { c: 4, swarmMemory: 10 }), 5);
  near(list(s)[0].sync, 2 / 4, 0.02, 'рой');
});
test('§9.4 рой: тесный держится, медленный обмен губит; меньше восьми — не рой', () => {
  let w = go(cloudy(12, 1, { c: 100 }, { charge: 20 }), T);
  assert.equal(list(w).length, 1);
  assert.ok(list(w)[0].stable);
  w = cloudy(12, 1, { c: 1, swarmMemory: 0.5, exoticTime: 0.5 }, { charge: 20 });
  w = go(w, 3 * T);
  assert.equal(list(w).length, 0, 'обмен 2 T при памяти 0,5 T');
  const q = world([star(), ...Array.from({ length: 7 }, (_, i) => rock([i + 1, 0, 0]))]);
  assert.equal(act(q, 'form.add', { kind: 'swarm', nodes: [2, 3, 4, 5, 6, 7, 8].map(id) }).accepted.length, 0);
  w = cloudy(9, 1);
  w = must(must(w, 'body.remove', { id: id(2) }), 'body.remove', { id: id(3) });
  w = go(w, 2);
  assert.equal(list(w).length, 0, 'семь участников — уже не рой');
});
test('§9.4 копирование делит запас, а не удваивает; копия помнит родителя', () => {
  for (const [name, w0] of [
    [
      'плазма',
      must(world([star()], null, { exoticCopy: 0.5, exoticUpkeep: 0 }), 'form.add', {
        kind: 'plasma',
        nodes: [id(1)],
        charge: 0.499,
        order: 1,
      }),
    ],
    ['рой', cloudy(24, 0.5, { exoticCopy: 0.5, exoticUpkeep: 0 }, { charge: 11.99 })],
  ]) {
    let w = w0,
      split = false;
    for (let i = 0; i < 20 * T && !split; i += 1) {
      const a = total(w),
        n = list(w).length;
      const r = run(w, 1);
      w = r.world;
      if (list(w).length > n) {
        split = true;
        assert.ok(total(w) <= a * 1.05 + 0.02, `${name}: запас ${a} → ${total(w)}`);
        const kid = list(w).at(-1),
          par = list(w).find(f => f.id === kid.parent);
        assert.ok(par, `${name}: родителя нет`);
        near(kid.charge / kid.nodes.length, par.charge / par.nodes.length, 0.02 * par.charge + 1e-9, name);
        const nodes = list(w).flatMap(f => f.nodes);
        if (name === 'рой') assert.equal(new Set(nodes).size, nodes.length, 'участник в двух роях');
        assert.ok(r.events.some(e => /^form\./.test(e.kind) && e.participants.includes(kid.id)));
      }
    }
    assert.ok(split, `${name}: копии не случилось`);
  }
});
test('§9.4 копий в одной звезде и всего в мире — конечное число; файл читается', () => {
  let w = must(world([star()], null, { exoticCopy: 0.01, exoticUpkeep: 0, exoticTime: 0.01 }), 'form.add', {
    kind: 'plasma',
    nodes: [id(1)],
    charge: 100,
    order: 1,
  });
  w = go(w, 3 * T);
  assert.ok(list(w).length > 1 && list(w).length <= FORMS.plasma.perBody, `${list(w).length} форм`);
  assert.ok(readFile(JSON.stringify(worldFile(w))).world);
});
test('§9.4 без света форма гаснет: запас расходуется, не уходит ниже нуля, порядок распадается', () => {
  const c = {
    profile: P,
    seed: 'тьма',
    params: { G: 0, exotic: 'on', exoticUpkeep: 2, exoticTime: 0.3, networkReach: 2, c: 100 },
    bodies: [0, 1, 2].map(i => rock([i, 0, 0])),
    exotic: {
      forms: [
        {
          kind: 'network',
          nodes: [1, 2, 3].map(id),
          links: [[1, 2], [2, 3]].map(l => l.map(id)),
          charge: 3,
          order: 1,
        },
      ],
    },
  };
  let w = made(c),
    last = 3;
  const at = {};
  for (let i = 0; i < 3 * T && list(w).length; i++) {
    w = go(w, 1);
    const f = list(w)[0];
    if (!f) {
      at.end = w.tick / T;
      break;
    }
    assert.ok(f.charge >= 0 && f.charge <= last + 1e-12);
    if (f.charge === 0 && at.zero === undefined) at.zero = w.tick / T;
    last = f.charge;
  }
  near(at.zero, 3 / (3 * 2), 0.02, 'запас 3 при расходе 2 на узел за T');
  assert.ok(at.end > at.zero, 'порядок упал раньше, чем кончился запас');
});
test('§9.4 формы не толкают тела: с формами и без — один и тот же ход', () => {
  const c = carriersConfig(),
    d = carriersConfig();
  d.params.exotic = 'off';
  delete d.exotic;
  const a = go(made(c), 300),
    b = go(made(d), 300);
  assert.deepEqual(a.entities, b.entities);
  assert.deepEqual(a.ledger, b.ledger);
});
test('§9.4 носитель слился с другим телом: сеть переходит на наследника без повторов либо теряет узел; ссылки на исчезнувшее тело не остаются', () => {
  const c = {
    profile: P,
    seed: 'сл',
    params: { G: 0, exotic: 'on', networkReach: 3, c: 100 },
    bodies: [
      star(1, [0, 5, 0]),
      rock([0, 0, 0], { r: 0.1 }),
      rock([1, 0, 0], { r: 0.1, v: [-2, 0, 0] }),
      rock([2, 0, 0]),
      rock([2, 1, 0]),
    ],
    exotic: {
      forms: [
        {
          kind: 'network',
          nodes: [2, 3, 4, 5].map(id),
          links: [[2, 3], [3, 4], [4, 5], [2, 4]].map(l => l.map(id)),
          charge: 9,
          order: 1,
        },
      ],
    },
  };
  let w = made(c);
  for (let i = 0; i < T; i++) {
    w = go(w, 1);
    const live = new Set(w.entities.map(b => b.id));
    for (const f of list(w)) {
      assert.ok(
        f.nodes.every(n => live.has(n)),
        `такт ${w.tick}`
      );
      assert.equal(new Set(f.nodes).size, f.nodes.length);
      for (const [a, b] of f.links) {
        assert.notEqual(a, b);
        assert.ok(f.nodes.includes(a) && f.nodes.includes(b));
      }
    }
  }
  assert.equal(w.entities.length, 4);
  assert.ok(readFile(JSON.stringify(worldFile(w))).world);
});
test('§9.4 негодные описания форм — отказ без следа', () => {
  const w = world([star(), ...[1, 2, 3, 4].map(i => rock([i, 0, 0]))]),
    h = physicalHash(w),
    N = [2, 3, 4].map(id),
    L = [[2, 3], [3, 4]].map(l => l.map(id));
  must(w, 'form.add', { kind: 'network', nodes: N, links: L });
  for (const p of [
    { kind: 'network', nodes: N, links: [[id(2), id(2)]] },
    { kind: 'network', nodes: N, links: [[id(2), id(5)]] },
    { kind: 'network', nodes: N, links: 'x' },
    { kind: 'network', nodes: N, links: [null] },
    { kind: 'network', nodes: [id(2), id(3)], links: [] },
    { kind: 'network', nodes: [id(2), id(2), id(3)], links: L },
    { kind: 'network', nodes: N, links: L, charge: -1 },
    { kind: 'network', nodes: N, links: L, charge: 'x' },
    { kind: 'network', nodes: N, links: L, order: 2 },
    { kind: 'network', nodes: N, links: L, order: null },
    { kind: 'network', nodes: N, links: L, name: {} },
    { kind: 'network', nodes: N, links: L, name: 'я'.repeat(999) },
    { kind: 'network', nodes: N, links: L, лишнее: 1 },
    null,
    [],
    'x',
    JSON.parse('{"__proto__":{"kind":"plasma"},"nodes":["b0001"]}'),
  ]) {
    const r = act(w, 'form.add', p);
    assert.equal(r.accepted.length, 0, JSON.stringify(p));
    assert.equal(physicalHash(r.world), h);
    assert.ok(r.diagnostics[0]?.message);
  }
  for (const [k, p] of [
    ['form.remove', { id: 'x0099' }],
    ['form.remove', { id: '__proto__' }],
    ['form.link', { id: 'x0099', a: id(2), b: id(3), on: true }],
  ])
    assert.equal(act(w, k, p).accepted.length, 0);
});
test('§9.4 готовый мир «Другие носители»: ход повторим, посередине сохраняется и проходит схему', () => {
  const v = new Ajv({ strict: false }).compile(
      JSON.parse(fs.readFileSync(new URL('../schemas/universe.schema.json', import.meta.url), 'utf8'))
    ),
    a = go(made(carriersConfig()), 150),
    f = JSON.parse(JSON.stringify(worldFile(a)));
  assert.ok(v(f), JSON.stringify(v.errors?.slice(0, 2)));
  const b = readFile(JSON.stringify(f)).world;
  assert.equal(physicalHash(go(b, 250)), physicalHash(go(made(clone(carriersConfig())), 400)));
  assert.equal(new Set(list(a).map(q => q.kind)).size, 3, 'к t = 0,6 живы все три вида');
});
