// Независимая проверка R3: области, часы и каналы (§7.2 «Мультивселенная», T21).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run, step } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { measures } from '../src/core/cosmos.js';
import { cmd, near, clone } from './spec-kit.mjs';

const H = 1 / 60;
const b = (m, x = [0, 0, 0], v = [0, 0, 0], extra = {}) => ({
  kind: 'body',
  name: `т${m}`,
  m,
  r: 0.001,
  x,
  v,
  ...extra,
});
const dom = (name, x, bodies, { per = [1, 1], params = {}, profile = 'orbital.dimensionless.v1' } = {}) => ({
  name,
  x,
  per: { num: per[0], den: per[1] },
  config: { profile, seed: `зерно ${name}`, params, bodies },
});
const pair = () => [b(1), b(0.01, [1, 0, 0], [0, 1, 0])];
const make = (cosmos, params = {}) => createWorld({ profile: 'cosmic.v1', seed: 'области', params, cosmos });
const space = (cosmos, params) => {
  const r = make(cosmos, params);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const go = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r;
};
const send = (w, kind, payload) => {
  const r = apply(w, [cmd(kind, payload, { tick: w.tick })]);
  assert.deepEqual(
    r.diagnostics.filter(d => d.severity === 'error'),
    [],
    kind
  );
  return r;
};
const refuse = (w, kind, payload, what = '') => {
  const r = apply(w, [cmd(kind, payload, { tick: w.tick })]);
  assert.ok(
    r.diagnostics.some(d => d.severity === 'error'),
    `${kind} ${what || JSON.stringify(payload)} принят`
  );
  assert.equal(
    physicalHash({ ...r.world, applied: [] }),
    physicalHash({ ...w, applied: [] }),
    `${what}: мир изменён отказом`
  );
};
const D = (w, id) => w.cosmos.domains.find(d => d.id === id);
const mass = (w, id) => D(w, id).world.entities.reduce((s, e) => s + e.m, 0);
const hash = (w, id) => physicalHash(D(w, id).world);
const channel = (o = {}) => ({ from: 'd1', to: 'd2', kind: 'mass', mode: 'fixed', delay: 0.5, name: 'к', ...o });
const two = (ch = [], params = {}, far = 1) =>
  space({ domains: [dom('A', [0, 0, 0], [b(5)]), dom('B', [far, 0, 0], [b(1)])], channels: ch }, params);

test('T21 импульс в первой области не виден второй до доставки, запас списан один раз', () => {
  const ref = go(two([channel()]), 200).world;
  let w = two([channel()]);
  w = send(w, 'domain.command', {
    domain: 'd1',
    command: { kind: 'body.edit', payload: { id: 'b0001', set: { v: [3, 0, 0] } } },
  }).world;
  const s = send(w, 'channel.send', { channel: 'k1', amount: 2 });
  w = s.world;
  assert.equal(s.events.filter(e => e.kind === 'channel.sent').length, 1);
  assert.equal(mass(w, 'd1'), 3);
  let base = two([channel()]);
  for (let i = 0; i < 60; i++) {
    w = go(w, 1).world;
    base = go(base, 1).world;
    assert.equal(mass(w, 'd1'), 3, 'списано ещё раз');
    if (w.tick < 30) {
      assert.equal(hash(w, 'd2'), hash(base, 'd2'), `реакция на такте ${w.tick}`);
      assert.equal(w.cosmos.parcels.length, 1);
    }
    if (w.tick > 30) {
      assert.equal(mass(w, 'd2'), 3);
      assert.equal(w.cosmos.parcels.length, 0);
    }
  }
  assert.equal(mass(ref, 'd2'), 1);
});

test('§7.2 область считается так же, как отдельный мир с тем же описанием', () => {
  const config = dom('A', [0, 0, 0], pair(), { params: { noiseSigma: 0.01 } });
  const alone = createWorld(clone(config.config)).world;
  const w = go(space({ domains: [config, dom('B', [1, 0, 0], [b(1)])] }), 300).world;
  assert.equal(hash(w, 'd1'), physicalHash(run(alone, 300).world));
});

test('§7.2 изоляция: правки, шум, остановка, рождения в одной области не меняют хеш другой', () => {
  const start = () =>
    space({
      domains: [
        dom('A', [0, 0, 0], pair(), { params: { contact: 'halt' } }),
        dom('B', [1, 0, 0], pair(), { params: { noiseSigma: 0.02 } }),
      ],
      channels: [channel(), channel({ from: 'd2', to: 'd1' })],
    });
  const inside = (kind, payload) => w => send(w, 'domain.command', { domain: 'd1', command: { kind, payload } }).world;
  const base = go(start(), 120).world,
    edits = {
      'добавить тело': inside('body.add', b(3, [5, 0, 0])),
      'удалить тело': inside('body.remove', { id: 'b0002' }),
      шум: inside('param.set', { name: 'noiseSigma', value: 0.5 }),
      правка: inside('body.edit', { id: 'b0001', set: { m: 7 } }),
      'новая область': w => send(w, 'domain.add', dom('C', [2, 0, 0], pair())).world,
      'удалить область': w => send(w, 'domain.remove', { id: 'd1' }).world,
      'новый канал': w => send(w, 'channel.add', channel({ name: 'ещё' })).world,
      расширение: w => send(w, 'param.set', { name: 'expansion', value: 'power' }).world,
    };
  for (const [name, f] of Object.entries(edits)) {
    let w = go(start(), 40).world;
    w = f(w);
    let r = run(w, 80);
    assert.equal(r.world.tick, 120, `${name}: космос остановился — ${JSON.stringify(r.diagnostics)}`);
    assert.equal(hash(r.world, 'd2'), hash(base, 'd2'), name);
  }
});

test('§7.2 свои часы: дробный ход, число тактов и доли не накапливают ошибки', () => {
  for (const [num, den] of [[1, 1], [3, 1], [1, 2], [2, 3], [7, 5], [1, 60], [0, 1]]) {
    const r = make({ domains: [dom('A', [0, 0, 0], pair(), { per: [num, den] })] });
    if (num === 0) {
      if (r.world) assert.equal(D(go(r.world, 10).world, 'd1').world.tick, 0);
      continue;
    }
    let w = r.world;
    const alone = createWorld(clone(dom('A', [0, 0, 0], pair()).config)).world;
    for (let i = 1; i <= 130; i++) {
      w = go(w, 1).world;
      near(D(w, 'd1').world.tick, (i * num) / den, 1, `${num}/${den}`);
      assert.equal(D(w, 'd1').world.tick, Math.floor((i * num) / den), `${num}/${den} на такте ${i}`);
    }
    assert.equal(hash(w, 'd1'), physicalHash(run(alone, Math.floor((130 * num) / den)).world));
  }
  for (const per of [[-1, 1], [1, 0], [1.5, 1], [NaN, 1], [1, -2]])
    assert.equal(make({ domains: [dom('A', [0, 0, 0], [b(1)], { per })] }).world, null, `ход ${per}`);
});

test('§7.2 область, добавленная посреди истории: остальные не меняются, её часы начинаются с нуля', () => {
  const start = space({ domains: [dom('A', [0, 0, 0], pair(), { per: [2, 3] })] });
  const mid = go(start, 50).world;
  let w = send(mid, 'domain.add', dom('B', [4, 0, 0], pair(), { per: [2, 3] })).world;
  assert.deepEqual(
    w.cosmos.domains.map(d => d.id),
    ['d1', 'd2']
  );
  assert.equal(D(w, 'd2').world.tick, 0);
  w = go(w, 60).world;
  assert.equal(D(w, 'd2').world.tick, 40);
  assert.equal(hash(w, 'd1'), hash(go(start, 110).world, 'd1'));
  const alone = createWorld(clone(dom('B', [4, 0, 0], pair()).config)).world;
  assert.equal(hash(w, 'd2'), physicalHash(run(alone, 40).world));
  // ID не переиспользуются
  w = send(w, 'domain.remove', { id: 'd2' }).world;
  w = send(w, 'domain.add', dom('C', [1, 0, 0], [b(1)])).world;
  assert.deepEqual(
    w.cosmos.domains.map(d => d.id),
    ['d1', 'd3']
  );
});

// Путь света: ∫ c dt / a = |Δx|. Свой интегратор Симпсона и деление пополам.
function lightTime(scale, t0, dx, c) {
  const path = t => {
    const n = 2000,
      h = (t - t0) / n;
    let s = 1 / scale(t0) + 1 / scale(t);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) / scale(t0 + i * h);
    return (c * s * h) / 3;
  };
  let lo = t0,
    hi = t0 + 1;
  while (path(hi) < dx) {
    hi = t0 + 2 * (hi - t0);
    if (hi > 1e4) return null;
  }
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (path(m) < dx) lo = m;
    else hi = m;
  }
  return hi - t0;
}

test('§7.2 задержка света в расширяющемся мире: ∫c dt/a = |Δx|', () => {
  const laws = [
    [{}, () => 1],
    [{ expansion: 'power' }, t => Math.sqrt(1 + t)],
    [{ expansion: 'power', expP: 2, t0: 3 }, t => (1 + t / 3) ** 2],
    [{ expansion: 'exponential', hubble: 0.5 }, t => Math.exp(0.5 * t)],
    [{ expansion: 'cyclic', cycB: 0.8, cycP: 2 }, t => 1 + 0.8 * Math.sin(Math.PI * t)],
    [
      { expansion: 'inflation', inflH: 2, inflN: 1 },
      t => (t < 0.5 ? Math.exp(2 * t) : Math.E * Math.sqrt(1 + 4 * (t - 0.5))),
    ],
  ];
  for (const [params, scale] of laws)
    for (const dx of [0.5, 3])
      for (const wait of [0, 37]) {
        let w = two([channel({ mode: 'light' })], { ...params, c: 5 }, dx);
        w = go(w, wait).world;
        const s = send(w, 'channel.send', { channel: 'k1', amount: 1 });
        const r = go(s.world, 900);
        const e = r.events.find(q => q.kind === 'channel.delivered'),
          want = lightTime(scale, wait * H, dx, 5);
        assert.ok(e, `не доставлено: ${JSON.stringify(params)}`);
        near(e.facts.delay, want, 1e-4 * want, `задержка ${JSON.stringify(params)} dx=${dx} t₀=${wait}`);
        near(e.time, wait * H + want, 1e-4 * (1 + want), 'время события');
        {
          const exact = (wait * H + want) * 60;
          assert.ok(e.tick >= exact - 1e-6 && e.tick <= exact + 1 + 1e-6, `такт доставки ${e.tick} при ${exact}`);
        }
      }
});

test('§7.2 за горизонтом событий посылка не доходит никогда и остаётся учтённой', () => {
  // exp: весь путь c/H = 10; до 9,9 — дойдёт, до 10,1 — нет
  for (const [dx, arrives] of [[9.9, true], [10.1, false]]) {
    const w = send(
      two([channel({ mode: 'light' })], { expansion: 'exponential', hubble: 0.5, c: 5 }, dx),
      'channel.send',
      { channel: 'k1', amount: 1 }
    ).world;
    const r = go(w, 60 * 30);
    assert.equal(
      r.events.some(e => e.kind === 'channel.delivered'),
      arrives,
      `dx=${dx}`
    );
    near(
      mass(r.world, 'd1') + mass(r.world, 'd2') + r.world.cosmos.parcels.reduce((s, p) => s + p.amount, 0),
      6,
      1e-12,
      'сумма'
    );
  }
});

test('§7.2 фиксированная задержка от расширения не зависит, доля такта учтена', () => {
  for (const expansion of ['static', 'exponential', 'cyclic'])
    for (const delay of [0.5, 0.123, 0.001, 0]) {
      const w = send(two([channel({ delay })], { expansion, hubble: 1 }), 'channel.send', { channel: 'k1', amount: 1 });
      const e = [...w.events, ...go(w.world, 60).events].filter(q => q.kind === 'channel.delivered');
      assert.equal(e.length, 1);
      near(e[0].facts.delay, delay, 1e-9, 'задержка');
      near(e[0].time, delay, 1e-9, 'время');
    }
});

test('§7.2 одновременная доставка: порядок отправок на итог по массам не влияет, повтор до бита', () => {
  const build = order => {
    let w = space({
      domains: [dom('A', [0, 0, 0], [b(5)]), dom('B', [1, 0, 0], [b(4)]), dom('C', [0, 1, 0], [b(3)])],
      channels: [
        channel({ to: 'd3' }),
        channel({ from: 'd2', to: 'd3' }),
        channel({ from: 'd3', to: 'd1' }),
        channel({ from: 'd1', to: 'd2' }),
      ],
    });
    for (const [k, amount] of order) w = send(w, 'channel.send', { channel: k, amount }).world;
    return go(w, 40);
  };
  const list = [
    ['k1', 1],
    ['k2', 2],
    ['k3', 0.5],
    ['k4', 0.25],
  ];
  const x = build(list),
    y = build(list),
    z = build([...list].reverse());
  assert.equal(physicalHash(x.world), physicalHash(y.world));
  for (const r of [x, z]) {
    near(mass(r.world, 'd1'), 4.25, 1e-12);
    near(mass(r.world, 'd2'), 2.25, 1e-12);
    near(mass(r.world, 'd3'), 5.5, 1e-12);
    assert.equal(r.events.filter(e => e.kind === 'channel.delivered').length, 4);
  }
});

test('§7.2 постоянный поток: every и amount, посылки в пути учтены, пустой источник — channel.dry', () => {
  let w = space({
    domains: [dom('A', [0, 0, 0], [b(5)]), dom('B', [1, 0, 0], [b(1)])],
    channels: [channel({ amount: 0.5, every: 0.25, delay: 0.6 })],
  });
  const ev = [];
  for (let i = 0; i < 60 * 6; i++) {
    const r = go(w, 1);
    w = r.world;
    ev.push(...r.events);
    near(
      mass(w, 'd1') + mass(w, 'd2') + w.cosmos.parcels.reduce((s, p) => s + p.amount, 0),
      6,
      1e-9,
      `сумма на такте ${w.tick}`
    );
    assert.ok(mass(w, 'd1') > 0);
  }
  const sent = ev.filter(e => e.kind === 'channel.sent');
  sent.slice(1).forEach((e, i) => near(e.time - sent[i].time, 0.25, H + 1e-9, 'промежуток'));
  assert.ok(sent.length >= 8 && sent.length <= 10, `отправок ${sent.length}`);
  assert.ok(ev.some(e => e.kind === 'channel.dry'));
});

test('§7.2 перевод единиц: масса умножается на factor один раз, без factor соединение запрещено', () => {
  const domains = [dom('A', [0, 0, 0], [b(5)]), dom('B', [1, 0, 0], [b(1)], { profile: 'planetary.v1' })];
  const no = make({ domains, channels: [channel()] });
  assert.equal(no.world, null);
  assert.match(no.diagnostics[0].path, /channels/);
  for (const factor of [0, -1, NaN, Infinity, '2'])
    assert.equal(make({ domains, channels: [channel({ factor })] }).world, null, `factor ${factor}`);
  const w = send(space({ domains, channels: [channel({ factor: 3 })] }), 'channel.send', {
    channel: 'k1',
    amount: 2,
  }).world;
  const r = go(w, 60).world;
  near(mass(r, 'd1'), 3, 1e-12);
  near(mass(r, 'd2'), 7, 1e-12);
  const w0 = space({ domains });
  refuse(w0, 'channel.add', channel());
  send(w0, 'channel.add', channel({ factor: 2 }));
});

test('§7.2 баланс области: пришедшее и ушедшее — во внешнем счёте, движущиеся тела не ломают закон сохранения', () => {
  let w = space({
    domains: [dom('A', [0, 0, 0], pair(), { per: [4, 1] }), dom('B', [1, 0, 0], pair(), { per: [4, 1] })],
    channels: [channel({ delay: 0.1 })],
  });
  w = go(send(w, 'channel.send', { channel: 'k1', amount: 0.25 }).world, 600).world;
  for (const [id, change] of [
    ['d1', -0.25],
    ['d2', 0.25],
  ]) {
    near(D(w, id).world.ledger.external.mass, change, 1e-12, `внешний счёт ${id}`);
    assert.equal(D(w, id).world.halted, null);
    assert.equal(D(w, id).world.tick, 2400);
  }
});

test('§7.2 отправка: враждебные суммы и адреса — отказ без изменения мира', () => {
  const w = two([channel(), channel({ kind: 'signal' })]);
  for (const amount of [0, -1, NaN, Infinity, '1', null, undefined, 5.0001, 1e300])
    refuse(w, 'channel.send', { channel: 'k1', amount });
  for (const ch of ['k9', null, undefined, 1, {}, '__proto__'])
    refuse(w, 'channel.send', { channel: ch, amount: 1 }, `канал ${ch}`);
  refuse(w, 'channel.send', { channel: 'k1', amount: 1, source: 'b0099' });
  for (const p of [null, undefined, 5, [], {}])
    for (const k of ['channel.send', 'channel.add', 'channel.remove', 'domain.add', 'domain.remove', 'domain.command'])
      refuse(w, k, p, `${k} ${JSON.stringify(p)}`);
  refuse(w, 'channel.add', channel({ to: 'd9' }));
  refuse(w, 'channel.add', channel({ to: 'd1' }));
  refuse(w, 'channel.add', channel({ kind: 'мысль' }));
  refuse(w, 'channel.add', channel({ mode: 'мгновенно' }));
  refuse(w, 'channel.add', channel({ every: -1, amount: 1 }));
  refuse(w, 'channel.add', channel({ every: 1, amount: -1 }));
  refuse(w, 'domain.add', { ...dom('C', [0, NaN, 0], [b(1)]) });
  refuse(w, 'domain.add', {
    name: 'вложенный',
    x: [0, 0, 0],
    per: { num: 1, den: 1 },
    config: { profile: 'cosmic.v1', seed: 's', params: {}, cosmos: {} },
  });
  refuse(w, 'domain.command', { domain: 'd1', command: { kind: 'domain.add', payload: dom('X', [0, 0, 0], []) } });
});

test('§7.2 получатель, канал или источник исчезли, пока посылка в пути', () => {
  const total = w =>
    w.cosmos.domains.reduce((s, d) => s + mass(w, d.id), 0) +
    w.cosmos.parcels.reduce((s, p) => s + p.amount, 0) +
    w.cosmos.lost;
  const sent = () => send(two([channel()]), 'channel.send', { channel: 'k1', amount: 2 }).world;
  // область-получатель удалена
  let w = send(go(sent(), 5).world, 'domain.remove', { id: 'd2' });
  let r = go(w.world, 60);
  let lost = [...w.events, ...r.events].filter(e => e.kind === 'channel.lost');
  assert.equal(lost.length, 1, 'получатель-область');
  near(r.world.cosmos.lost, 2, 1e-12, 'lost');
  assert.equal(r.world.cosmos.parcels.length, 0);
  // тело-получатель удалено
  w = send(go(sent(), 5).world, 'domain.command', {
    domain: 'd2',
    command: { kind: 'body.remove', payload: { id: 'b0001' } },
  });
  r = go(w.world, 60);
  lost = [...w.events, ...r.events].filter(e => e.kind === 'channel.lost');
  assert.equal(lost.length, 1, 'получатель-тело');
  near(r.world.cosmos.lost, 2, 1e-12, 'lost');
  near(total(r.world), 5, 1e-12, 'сумма');
  // область-источник удалена: отправленное не отзывается
  w = send(go(sent(), 5).world, 'domain.remove', { id: 'd1' });
  r = go(w.world, 60);
  const all = [...w.events, ...r.events];
  assert.equal(all.filter(e => /delivered|lost/.test(e.kind)).length, 1);
  near(total(r.world), 3, 1e-12, 'источник удалён: сумма');
  // канал удалён
  w = send(go(sent(), 5).world, 'channel.remove', { id: 'k1' });
  r = go(w.world, 60);
  assert.equal([...w.events, ...r.events].filter(e => /delivered|lost/.test(e.kind)).length, 1);
  near(total(r.world), 6, 1e-12, 'канал удалён: сумма');
  // §10.1: при уничтожении источника уже отправленное сохраняется
  assert.ok(
    all.some(e => e.kind === 'channel.delivered'),
    'посылка исчезла вместе с источником'
  );
});

test('§7.2 остановка области в ударе не останавливает остальные и космос', () => {
  const w = space({
    domains: [
      dom('A', [0, 0, 0], [b(1), b(1, [0.1, 0, 0], [-1, 0, 0])], { params: { contact: 'halt' }, per: [4, 1] }),
      dom('B', [1, 0, 0], pair()),
    ],
    channels: [channel({ from: 'd2', to: 'd1', delay: 0.1 })],
  });
  const r = run(w, 100);
  assert.equal(r.world.tick, 100, JSON.stringify(r.diagnostics));
  assert.ok(D(r.world, 'd1').world.halted);
  assert.equal(D(r.world, 'd2').world.tick, 100);
});

test('§7.2 событие области: domain и приставка к ID; ссылки причин не ведут в пустоту', () => {
  const w = space({
    domains: [
      dom('A', [0, 0, 0], [b(1), b(1, [0.1, 0, 0], [-1, 0, 0])], { per: [4, 1] }),
      dom('B', [1, 0, 0], [b(1), b(1, [0.1, 0, 0], [-1, 0, 0])], { per: [4, 1] }),
    ],
  });
  const { events } = go(w, 60),
    ids = new Set(events.map(e => e.id));
  assert.equal(ids.size, events.length);
  assert.ok(events.filter(e => e.kind === 'body.merged').length === 2);
  for (const e of events) {
    assert.ok(e.domain);
    assert.ok(e.id.startsWith(`${e.domain}:`));
    for (const c of e.causes) assert.ok(ids.has(c), `причина ${c}`);
  }
});

test('§7.2 доставка ложится на границу такта области с редкими часами и не теряется', () => {
  let w = space({
    domains: [dom('A', [0, 0, 0], [b(5)]), dom('B', [1, 0, 0], [b(1)], { per: [1, 50] })],
    channels: [channel({ delay: 0.1 })],
  });
  w = send(w, 'channel.send', { channel: 'k1', amount: 1 }).world;
  w = go(w, 20).world;
  assert.equal(D(w, 'd2').world.tick, 0);
  near(mass(w, 'd1') + mass(w, 'd2') + w.cosmos.parcels.reduce((s, p) => s + p.amount, 0), 6, 1e-12);
  w = go(w, 40).world;
  near(mass(w, 'd2'), 2, 1e-12);
});

test('§7.2 смена закона и скорости света, пока свет в пути: путь уже пройденный сохраняется', () => {
  const w = send(two([channel({ mode: 'light' })], { c: 5 }, 5), 'channel.send', { channel: 'k1', amount: 1 }).world; // 1 T в покое
  const half = go(w, 30).world;
  const e = go(send(half, 'param.set', { name: 'c', value: 2.5 }).world, 120).events.find(
    q => q.kind === 'channel.delivered'
  );
  near(e.facts.delay, 1.5, 1e-6, 'половина пути вдвое медленнее');
  const g = go(send(half, 'param.set', { name: 'expansion', value: 'exponential' }).world, 120).events.find(
    q => q.kind === 'channel.delivered'
  );
  near(g.facts.delay, 0.5 - Math.log(1 - 0.1 * 0.5) / 0.1, 1e-4, 'расширение включено на полпути');
});

test('§7.2 неизменяемость: шаг и команды не трогают переданный космос', () => {
  const w = two([channel()]),
    before = JSON.stringify(w);
  send(w, 'channel.send', { channel: 'k1', amount: 1 });
  step(w);
  send(w, 'domain.remove', { id: 'd2' });
  assert.equal(JSON.stringify(w), before);
  assert.ok(measures(w));
});
