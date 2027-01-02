// Независимая проверка вложенных миров R6: §9.4, T33. Ожидания — из плана; счёт шагов и энергии ведётся здесь.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { createHost } from '../src/runtime/host.js';
import { createTimeline, advance, fork, issue } from '../src/history/timeline.js';
import { experimentFile, readFile, restoreExperiment, worldFile } from '../src/io/files.js';
import { nestedConfig } from '../src/scenarios/nested.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { pairConfig } from '../src/scenarios/catalog.js';
import { clone, near } from './spec-kit.mjs';

const root = new URL('../', import.meta.url),
  load = p => fs.readFileSync(new URL(p, root), 'utf8');
const made = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
let seq = 0;
const act = (w, kind, payload) => {
  seq++;
  return apply(w, [{ id: `я${seq}`, tick: w.tick, seq, kind, payload }]);
};
const must = (w, kind, payload) => {
  const r = act(w, kind, payload);
  assert.equal(r.accepted.length, 1, `${kind} ${JSON.stringify(payload)}: ${JSON.stringify(r.diagnostics)}`);
  return r.world;
};
const never = (w, kind, payload) => {
  const h = physicalHash(w),
    r = act(w, kind, payload);
  assert.equal(r.accepted.length, 0, `${kind} ${JSON.stringify(payload)?.slice(0, 200)} принято`);
  assert.ok(r.diagnostics[0]?.message);
  assert.equal(physicalHash(r.world), h);
  return r.diagnostics[0];
};
/** Мир-хост: по умолчанию сытый, мощный и без самовольных дел (цели «выжить»). */
const base = ({
  params = {},
  energy = 1000,
  sims = [{ group: 'g0001', template: 'pair', rate: 1, keep: 0 }],
  ...more
} = {}) => {
  const c = nestedConfig({ energy });
  delete c.rules;
  c.society.groups.forEach(g => {
    g.goal = 'survive';
    g.energy = energy;
  });
  c.params = { ...c.params, nestQuota: 1e9, nestPower: 1e9, ...params };
  c.nested = { sims };
  if (!sims.length) delete c.nested;
  return { ...c, ...more };
};
const sim = (w, i = 0) => w.nested.sims[i],
  go = (w, n) => {
    const r = run(w, n);
    return r.world;
  };
/** Шаги, которые кто-то на самом деле посчитал: сумма продвижений всех миров всех уровней. */
const deep = w => (w?.nested ? w.nested.sims.reduce((s, q) => s + q.ticks + deep(q.world), 0) : 0);

test('T33 §9.4 хост оплачивает шаги, память и каналы: убыль энергии хоста равна счёту', () => {
  for (const template of ['pair', 'climate', 'people']) {
    const quiet = c => {
      c.society.groups.forEach(g => {
        g.tech = ['writing', 'power', 'radio', 'optics', 'physics', 'computing'];
      });
      return c;
    };
    let w = made(quiet(base({ sims: [{ group: 'g0001', template, rate: 2, keep: 0 }] }))),
      z = made(quiet(base({ sims: [], params: { nesting: 'off' } })));
    const fee = z.society.groups[0].energy - w.society.groups[0].energy;
    near(fee, sim(w).paid, 1e-9, 'создание');
    assert.ok(fee > 0, 'создание бесплатно');
    w = must(w, 'nest.send', { id: 'n0001', text: 'тест' });
    for (let i = 0; i < 6; i++) {
      w = go(w, 60);
      z = go(z, 60);
      if (template !== 'people')
        near(
          z.society.groups[0].energy - w.society.groups[0].energy,
          sim(w).paid,
          1e-6,
          `${template}, такт ${w.tick}`
        ); /* с жителями группа сама переписывается вместо наблюдений: там сверяем только счёт */
    }
    const q = sim(w);
    assert.ok(q.ticks > 0);
    const channels = 0.5 * (q.sent + q.heard);
    near(q.paid, fee + (q.given * 0.5) / 1000 + q.memory + channels, 1e-6, 'счёт = шаги + память + каналы');
    assert.ok(q.memory > 0);
    assert.ok(q.spent <= q.given + 1e-9);
  }
});
test('T33 шаги дочернего мира равны самостоятельному расчёту того же мира: ни скрытого входа от хоста, ни пропусков', () => {
  const child = pairConfig({ speedFactor: 0.9 }),
    { scenario, ...config } = child;
  void scenario;
  let w = made(base({ sims: [{ group: 'g0001', config, rate: 3, keep: 0 }] }));
  w = go(w, 100);
  w = must(w, 'param.set', { name: 'G', value: 1.3 });
  w = must(w, 'body.impulse', { id: 'b0002', j: [0, 0, 1e-8] });
  w = go(w, 100);
  const own = sim(w).world;
  assert.ok(own.tick > 50);
  const solo = go(made(config), own.tick);
  assert.deepEqual(own.entities, solo.entities);
  assert.equal(own.params.G, 1);
  assert.deepEqual(own.ledger, solo.ledger);
  assert.equal(sim(w).ticks, own.tick);
});
test('T33 содержимое дочернего мира не влияет на хост: два потомка, различные внутри, но равные по счёту, — один и тот же ход хоста', () => {
  const run1 = speedFactor => {
    const { scenario, ...config } = pairConfig({ speedFactor });
    void scenario;
    const w = go(made(base({ sims: [{ group: 'g0001', config, rate: 1, keep: 0 }] })), 240);
    return { entities: w.entities, society: w.society, counters: w.counters, paid: sim(w).paid };
  };
  assert.deepEqual(run1(1), run1(0.7));
});
test('T33 внутреннее состояние потомка не узнаёт о копиях, темпе, паузах и цене', () => {
  const at = script => {
    let w = made(base({ sims: [{ group: 'g0001', template: 'climate', rate: 1, keep: 0 }] }));
    w = script(w);
    while (sim(w).ticks < 40) w = go(w, 1);
    return physicalHash(sim(w).world);
  };
  const plain = at(w => w);
  assert.equal(
    at(w => must(w, 'nest.copy', { id: 'n0001' })),
    plain,
    'копия'
  );
  assert.equal(
    at(w => go(must(w, 'nest.pace', { id: 'n0001', rate: 0.3 }), 50)),
    plain,
    'темп'
  );
  assert.equal(
    at(w => must(go(must(w, 'nest.pause', { id: 'n0001', on: true }), 50), 'nest.pause', { id: 'n0001', on: false })),
    plain,
    'пауза'
  );
  assert.equal(
    at(w => must(w, 'param.set', { name: 'nestCost', value: 3 })),
    plain,
    'цена'
  );
});
const ops16 = 16; // столько операций сам мир объявляет за шаг пары (событие nest.created)
test('T33 квота одна на мир со всеми копиями: сколько ни восстанавливай — у себя, у соседа, по кругу — шагов не прибавится', () => {
  const quota = 4000;
  let w = made(
    base({
      params: { nestQuota: quota, nestActive: 4 },
      sims: [{ group: 'g0001', template: 'pair', rate: 20, keep: 0 }],
    })
  );
  const c = act(w, 'nest.copy', { id: 'n0001' });
  w = c.world;
  w = must(w, 'nest.copy', { id: 'n0001', to: 'g0002' });
  let peak = 0;
  for (let k = 0; k < 40; k++) {
    w = go(w, 20);
    for (const q of w.nested.copies.filter(x => !x.way).slice(0, 2)) {
      const r = act(w, 'nest.restore', { copy: q.id });
      w = r.world;
    }
    const live = w.nested.sims.filter(q => q.phase !== 'ended').slice(0, 1);
    for (const q of live) {
      if (k % 3 === 0) w = act(w, 'nest.copy', { id: q.id }).world;
      w = act(w, 'nest.stop', { id: q.id }).world;
    }
    peak = Math.max(
      peak,
      w.nested.sims.reduce((s, q) => s + q.given, 0)
    );
  }
  assert.ok(peak <= quota + 1e-6, `выдано ${peak} при квоте ${quota}`);
});
/** Чистый учёт: каждый такт складываем настоящие продвижения миров, не веря счётчикам. */
const total = {
  of(w0, n, before = new Map()) {
    let w = w0,
      steps = 0;
    const seen = new Map(before);
    for (const q of w.nested.sims) if (!seen.has(q.id)) seen.set(q.id, q.world?.tick ?? 0);
    for (let i = 0; i < n; i++) {
      const was = new Map(w.nested.sims.map(q => [q.id, q.world?.tick]));
      w = go(w, 1);
      for (const q of w.nested.sims) if (q.world && was.get(q.id) !== undefined) steps += q.world.tick - was.get(q.id);
    }
    return { w, steps };
  },
};
test('T33 настоящие шаги всех копий × цена шага не превышают квоту, даже когда список миров переполнен и старые записи вытеснены', () => {
  const quota = 3000;
  let w = made(
      base({
        params: { nestQuota: quota, nestActive: 4, nestMemory: 0, nestChannel: 0, nestCost: 0 },
        sims: [{ group: 'g0001', template: 'pair', rate: 20, keep: 0 }],
      })
    ),
    steps = 0;
  w = must(w, 'nest.copy', { id: 'n0001' });
  for (let k = 0; k < 60; k++) {
    const r = total.of(w, 4);
    w = r.w;
    steps += r.steps;
    for (const q of w.nested.sims) if (q.phase !== 'ended') w = act(w, 'nest.stop', { id: q.id }).world;
    w = act(w, 'nest.restore', { copy: w.nested.copies[0]?.id }).world;
    if (k % 5 === 0) w = act(w, 'nest.create', { group: 'g0002', template: 'pair', rate: 0 }).world;
  }
  assert.ok(steps * ops16 <= quota + 1e-6, `${steps} шагов × ${ops16} = ${steps * ops16} при квоте ${quota}`);
  assert.ok(w.nested.sims.length <= 16);
  assert.ok(readFile(JSON.stringify(worldFile(w))).world, 'файл после 60 восстановлений');
});
test('T33 исчерпанная квота: мир стоит, причина названа, темп и пауза шагов не дают; подняли предел — в журнале', () => {
  let w = made(base({ params: { nestQuota: 800 } }));
  w = go(w, 480);
  const q = sim(w);
  assert.equal(q.phase, 'exhausted');
  assert.ok(q.spent <= 800 && q.spent > 800 - 2 * ops16);
  assert.ok(q.log.some(l => l.phase === 'exhausted' && l.why && Number.isFinite(l.t) && l.tick === q.ticks));
  const t = q.ticks;
  for (const p of [{ rate: 1000 }, { rate: 0 }, { keep: 0 }]) {
    w = act(w, 'nest.pace', { id: 'n0001', ...p }).world;
    w = go(w, 30);
  }
  w = act(w, 'nest.pause', { id: 'n0001', on: true }).world;
  w = go(w, 5);
  w = act(w, 'nest.pause', { id: 'n0001', on: false }).world;
  w = go(w, 60);
  assert.equal(sim(w).ticks, t, 'после паузы и смены темпа шагов прибавилось');
  assert.equal(sim(w).phase, 'exhausted');
  const r = act(w, 'param.set', { name: 'nestQuota', value: 1600 });
  assert.equal(r.accepted.length, 1);
  assert.ok(
    r.events.some(e => JSON.stringify(e.facts).includes('nestQuota')),
    'смены предела нет в хронике'
  );
  w = must(r.world, 'nest.pace', { id: 'n0001', rate: 1 });
  w = go(w, 240);
  assert.ok(sim(w).ticks > t);
  assert.ok(sim(w).spent <= 1600);
});
test('T33 нехватка мощности: часы потомка отстают, счёт идёт по настоящим шагам; нехватка энергии — то же, и запас не уходит ниже нуля', () => {
  let w = go(made(base({ params: { nestPower: 400 } })), 480);
  let q = sim(w);
  assert.ok(q.given <= 400 * 2 + 1e-6, `выдано ${q.given}`);
  assert.ok(q.ticks <= 800 / ops16 && q.ticks > 40);
  assert.equal(q.phase, 'slow');
  assert.ok(q.flow < 1);
  assert.ok(q.log.at(-1).why);
  assert.ok((q.world.tick * q.world.step.num) / q.world.step.den < 2, 'часы потомка отстали');
  w = made(base({ energy: 12, params: { nestCost: 500 } }));
  for (let i = 0; i < 60; i++) {
    w = go(w, 8);
    assert.ok(w.society.groups[0].energy >= 0);
    q = sim(w);
    assert.ok((q.given * 500) / 1000 <= 12, `на 12 единиц энергии выдано ${q.given} операций по 0,5`);
  }
  assert.ok(['slow', 'ended'].includes(q.phase));
});
test('T33 неприкосновенный запас хоста (keep) счёт не трогает', () => {
  let w = made(
      base({ energy: 60, params: { nestCost: 100 }, sims: [{ group: 'g0001', template: 'pair', rate: 5, keep: 50 }] })
    ),
    before = w.society.groups[0].energy;
  const q0 = sim(w).given;
  w = go(w, 120);
  assert.ok(sim(w).given > q0);
  const spentOnSteps = (sim(w).given * 100) / 1000;
  assert.ok(spentOnSteps <= before - 50 + 1e-6, `на шаги ушло ${spentOnSteps} из ${before} при запасе 50`);
});
test('T33 пауза: ни шага, но память оплачивается; остановленный мир не держит ни шага, ни мира', () => {
  let w = go(made(base()), 60);
  w = must(w, 'nest.pause', { id: 'n0001', on: true });
  const q = sim(w);
  w = go(w, 120);
  assert.equal(sim(w).ticks, q.ticks);
  assert.equal(sim(w).spent, q.spent);
  assert.equal(sim(w).given, q.given);
  assert.ok(sim(w).memory > q.memory, 'память на паузе бесплатна');
  w = must(w, 'nest.stop', { id: 'n0001' });
  assert.equal(sim(w).phase, 'ended');
  assert.equal(sim(w).world, null);
  assert.ok(sim(w).why);
  const paid = sim(w).paid;
  w = go(w, 60);
  assert.equal(sim(w).paid, paid);
  for (const [k, p] of [
    ['nest.pause', { id: 'n0001', on: false }],
    ['nest.pace', { id: 'n0001', rate: 2 }],
    ['nest.send', { id: 'n0001', text: 'э' }],
    ['nest.copy', { id: 'n0001' }],
    ['nest.stop', { id: 'n0001' }],
    ['nest.push', { id: 'n0001', body: 'b0002', j: [1, 0, 0] }],
  ])
    never(w, k, p);
  const phases = sim(w).log.map(l => l.phase);
  assert.deepEqual(phases, ['running', 'paused', 'ended'], 'история причин');
});
test('T33 на паузе почта и толчки доходят не раньше, чем потомок сделает шаг; бесплатных сообщений нет', () => {
  let w = go(made(base({ sims: [{ group: 'g0001', template: 'people', rate: 1, keep: 0 }] })), 30);
  w = must(w, 'nest.pause', { id: 'n0001', on: true });
  const e0 = w.society.groups[0].energy,
    v = sim(w).world.entities,
    t0 = sim(w).world.tick;
  const r = act(w, 'nest.push', { id: 'n0001', body: 'b0002', j: [0, 0, 1e-7] });
  if (r.accepted.length) {
    assert.ok(r.world.society.groups[0].energy < e0);
    w = go(r.world, 30);
    assert.equal(sim(w).world.tick, t0);
    assert.deepEqual(
      sim(w).world.entities.map(b => b.x),
      v.map(b => b.x)
    );
    w = go(must(w, 'nest.pause', { id: 'n0001', on: false }), 10);
    assert.notEqual(sim(w).world.entities[1].v[2], 0, 'толчок не дошёл после паузы');
  }
  let p = made(base({ energy: 10.2, params: { nestChannel: 3, nestMemory: 0, nestCost: 0 } })),
    n = 0;
  while (act(p, 'nest.send', { id: 'n0001', text: 'х' }).accepted.length && n < 50) {
    p = act(p, 'nest.send', { id: 'n0001', text: 'х' }).world;
    n++;
  }
  assert.ok(n <= 3, `${n} сообщений по 3 из запаса 10,2`);
  assert.ok(p.society.groups[0].energy >= 0);
});
test('T33 гибель хоста: мир прекращён с причиной, копия у соседа восстанавливается соседом, копия у погибшего пропала', () => {
  let w = go(made(base({ params: { nestActive: 2 } })), 48);
  w = must(w, 'nest.copy', { id: 'n0001' });
  w = must(w, 'nest.copy', { id: 'n0001', to: 'g0002' });
  w = go(w, 120);
  const saved = w.nested.copies.find(c => c.holder === 'g0002'),
    t = sim(w).ticks;
  assert.ok(saved && !saved.way, 'копия в пути слишком долго');
  assert.ok(t > saved.tick);
  const d = act(w, 'body.remove', { id: 'b0002' });
  assert.equal(d.accepted.length, 1);
  w = go(d.world, 1);
  assert.equal(sim(w).phase, 'ended');
  assert.match(sim(w).why, /хост/i);
  assert.equal(
    w.nested.copies.some(c => c.holder === 'g0001'),
    false,
    'копия у погибшего цела'
  );
  never(w, 'nest.create', { group: 'g0001', template: 'pair' });
  /* сосед мог восстановить копию сам, по своей воле */ if (
    !w.nested.sims.some(x => x.host === 'g0002' && x.root === 'n0001')
  )
    w = must(w, 'nest.restore', { copy: saved.id });
  const q = w.nested.sims.find(x => x.host === 'g0002' && x.root === 'n0001');
  assert.equal(q.host, 'g0002');
  assert.ok(q.world.tick >= saved.tick && q.world.tick < t, 'восстановлена копия, а не погибшее состояние');
  assert.deepEqual(q.world.entities, go(saved.world, q.world.tick - saved.tick).entities);
  assert.equal(q.root, 'n0001');
  w = go(w, 60);
  assert.ok(w.nested.sims.find(x => x.host === 'g0002' && x.root === 'n0001').ticks > q.ticks - 1);
});
test('T33 удалили группу-хост командой — без копии восстановить нечего', () => {
  let w = go(made(base()), 20);
  w = must(w, 'group.remove', { id: 'g0001' });
  w = go(w, 1);
  assert.equal(sim(w).phase, 'ended');
  assert.equal(sim(w).world, null);
  never(w, 'nest.restore', { copy: 'y0001' });
});
test('T33 копия до соседа идёт не быстрее света и до прихода не восстанавливается', () => {
  let w = go(made(base({ params: { c: 5 } })), 10);
  w = must(w, 'nest.copy', { id: 'n0001', to: 'g0002' });
  const d = Math.hypot(...w.entities[1].x.map((q, i) => q - w.entities[2].x[i]));
  never(w, 'nest.restore', { copy: 'y0001' });
  let n = 0;
  while (w.nested.copies[0]?.way && n < 2000) {
    w = go(w, 1);
    n++;
  }
  assert.ok(n / 240 >= (d / 5) * 0.75, `пришла за ${n / 240} на расстояние ${d} при c = 5`);
  assert.ok(n < 2000);
  if (w.nested.sims.length === 1) must(w, 'nest.restore', { copy: 'y0001' });
});
test('T33 копия — точный снимок: восстановленный мир идёт так же, как исходный', () => {
  let w = go(made(base({ params: { nestActive: 2 } })), 40);
  w = must(w, 'nest.copy', { id: 'n0001' });
  const c = w.nested.copies[0];
  w = must(w, 'nest.restore', { copy: c.id });
  w = go(w, 200);
  const [a, b] = w.nested.sims,
    t = Math.min(a.world.tick, b.world.tick);
  assert.ok(t > c.world.tick + 30);
  assert.deepEqual(go(c.world, t - c.world.tick).entities, (a.world.tick === t ? a : b).world.entities);
});
test('T33 тело хоста слилось с другим: хост либо жив на наследнике вместе с миром, либо мир прекращён с причиной', () => {
  const c = base();
  c.bodies[1].v = [-8, 0, 0];
  c.bodies[1].x = [0.8, 0, 0];
  let w = made(c),
    i = 0;
  while (w.entities.length === 3 && i++ < 400) w = go(w, 1);
  assert.equal(w.entities.length, 2);
  w = go(w, 2);
  const alive = w.society.groups.find(g => g.id === 'g0001'),
    q = sim(w);
  if (alive) {
    assert.ok(w.entities.some(b => b.id === alive.body));
    assert.notEqual(q.phase, 'ended');
  } else {
    assert.equal(q.phase, 'ended');
    assert.ok(q.why);
  }
  assert.ok(readFile(JSON.stringify(worldFile(w))).world);
});
test('§9.4 по умолчанию — один уровень, один активный мир на хост, конечная квота; вложенность выключена', () => {
  const p = made(pairConfig()).params;
  assert.equal(p.nesting, 'off');
  assert.equal(p.nestDepth, 1);
  assert.equal(p.nestActive, 1);
  assert.ok(Number.isFinite(p.nestQuota) && p.nestQuota > 0);
  const w = made(base());
  never(w, 'nest.create', { group: 'g0001', template: 'pair' });
  const off = made(base({ sims: [], params: { nesting: 'off' } }));
  never(off, 'nest.create', { group: 'g0001', template: 'pair' });
  const inner = base();
  delete inner.scenario;
  assert.equal(
    createWorld(base({ sims: [{ group: 'g0001', config: inner }] })).world,
    null,
    'второй уровень при пределе 1'
  );
  const poor = base({ sims: [] });
  poor.society.groups[1].tech = ['writing'];
  never(made(poor), 'nest.create', { group: 'g0002', template: 'pair' });
  never(made(base({ sims: [], energy: 0 })), 'nest.create', { group: 'g0001', template: 'pair' });
});
/** Второй уровень: описать внука в файле нельзя, его заводят сами жители потомка, если им это разрешено. */
const ladder = (inner = {}, outer = {}) => {
  const mk = params => {
    const c = nestedConfig();
    delete c.rules;
    delete c.scenario;
    delete c.nested;
    c.society.groups.forEach(g => {
      g.energy = 1000;
    });
    Object.assign(c.params, { nestQuota: 1e9, ...params });
    return c;
  };
  const c = mk({ nestDepth: 2, nestPower: 1e9, nestCost: 0.02, ...outer });
  c.nested = { sims: [{ group: 'g0001', config: mk({ nestDepth: 2, ...inner }), rate: 1, keep: 0 }] };
  return c;
};
const grand = w => sim(w).world?.nested?.sims ?? [];
test('T33 вложенность 2: верхний хост платит за шаги внуков, хотя внутри их счёт объявлен бесплатным', () => {
  for (const inner of [{}, { nestCost: 0, nestMemory: 0, nestChannel: 0 }]) {
    const w = go(made(ladder(inner)), 480),
      top = sim(w),
      below = grand(w).reduce((s, q) => s + q.spent, 0);
    assert.ok(below > 1000, 'внуков нет: опыт пуст');
    assert.ok(top.spent >= below + top.ticks * ops16, `верхний счёт ${top.spent}, внуки потратили ${below}`);
    near(
      top.paid,
      (top.given * 0.02) / 1000 + top.memory + 0.5 * (top.sent + top.heard) + made(ladder(inner)).nested.sims[0].paid,
      1e-6
    );
  }
});
test('T33 темп — предел: потомок, в котором есть свой вложенный мир, не обгоняет заказанный темп', () => {
  const pace = inner => {
    const w = go(made(ladder(inner)), 480),
      q = sim(w);
    return (q.world.tick * q.world.step.num) / q.world.step.den / 2;
  };
  for (const inner of [{ nestDepth: 2, nestPower: 400 }, {}, { nestPower: 1e5 }]) {
    const x = pace(inner);
    assert.ok(
      x <= 1 + 0.02,
      `темп 1, а часы потомка идут в ${x.toFixed(2)} раза быстрее хоста (${JSON.stringify(inner)})`
    );
  }
});
test('T33 оплачены настоящие шаги: выданные операции не расходятся с израсходованными больше чем на шаг', () => {
  const w = go(made(ladder({ nestPower: 1e9 })), 480),
    q = sim(w);
  assert.ok(
    q.given - q.spent <= (2 * q.spent) / Math.max(1, q.ticks) + 1000,
    `оплачено ${Math.round(q.given)} операций, сделано ${q.spent}; состояние «${q.phase}» — ${q.why}`
  );
});
test('§9.4 изнутри пределы не поднять: потомок с nestDepth 3 не заведёт уровень глубже предела верхнего мира', () => {
  const w = go(made(ladder({ nestDepth: 3 }, { nestDepth: 1 })), 480);
  assert.ok(sim(w).ticks > 100);
  assert.equal(grand(w).length, 0);
  const two = go(made(ladder({ nestDepth: 3 })), 480);
  assert.ok(grand(two).length > 0);
  for (const q of grand(two)) assert.equal(q.world?.nested?.sims?.length ?? 0, 0);
});
test('§9.4 объявленный предел «3 уровня» достижим: при nestDepth 3 третий уровень хоть когда-нибудь появляется', () => {
  let w = made(ladder({ nestDepth: 3, nestPower: 1e5 }, { nestDepth: 3 })),
    third = 0;
  for (let i = 0; i < 6 && !third; i++) {
    w = go(w, 240);
    third = grand(w).reduce((s, q) => s + (q.world?.nested?.sims.length ?? 0), 0);
  }
  assert.ok(third > 0, 'nestDepth 3 ничем не отличается от 2');
});
test('T33 верхняя квота общая: внуки стоят вместе с потомком, а копия потомка не возвращает операций', () => {
  let w = made(ladder({}, { nestQuota: 20000 }));
  w = must(go(w, 60), 'nest.copy', { id: 'n0001' });
  w = go(w, 480);
  assert.equal(sim(w).phase, 'exhausted');
  const still = JSON.stringify(grand(w).map(q => q.ticks));
  w = go(w, 60);
  assert.equal(JSON.stringify(grand(w).map(q => q.ticks)), still);
  w = must(w, 'nest.stop', { id: 'n0001' });
  const r = act(w, 'nest.restore', { copy: 'y0001' });
  w = go(r.world, 240);
  const given = w.nested.sims.filter(q => q.root === 'n0001').reduce((s, q) => s + q.given, 0);
  assert.ok(given <= 20000 + 1e-6, `выдано ${given}`);
});
test('§9.4 догадка о создателе — только по следам: без толчков и писем подозрений нет, с ними — есть', () => {
  const play = f => {
    let w = made(base({ sims: [{ group: 'g0001', template: 'people', rate: 4, keep: 0 }] })),
      hint = false;
    for (let i = 0; i < 12; i++) {
      if (f) w = f(w, i);
      w = go(w, 40);
      hint ||= (sim(w).world?.outer.suspects.length ?? 0) > 0;
    }
    return { hint, w };
  };
  const calm = play(null);
  assert.equal(calm.w.nested.sims[0].sent > 0 || !calm.hint, true, 'подозрение без единого следа');
  const loud = play((w, i) =>
    i > 3
      ? act(w, 'nest.push', { id: 'n0001', body: 'b0002', j: [0, 0, 2e-7] }).world
      : act(w, 'nest.send', { id: 'n0001', text: 'Мы снаружи' }).world
  );
  assert.equal(loud.hint, true, 'след есть, а догадки нет');
  const inner = JSON.stringify(sim(loud.w).world.society.groups.map(g => g.archive));
  assert.doesNotMatch(inner, /g0001.*Вычислители/);
  assert.doesNotMatch(inner, /nested-0001/);
});
test('T33 детерминизм: повтор, сохранение посреди счёта, ветвь и файл опыта дают один хеш', () => {
  const c = base({ sims: [{ group: 'g0001', template: 'people', rate: 2, keep: 0 }] }),
    a = go(made(c), 200),
    b = go(made(clone(c)), 200);
  assert.equal(physicalHash(a), physicalHash(b));
  let m = go(made(c), 77);
  const f = readFile(JSON.stringify(worldFile(m)));
  assert.ok(f.world, JSON.stringify(f.diagnostics));
  assert.equal(physicalHash(f.world), physicalHash(m));
  assert.equal(physicalHash(go(f.world, 123)), physicalHash(a));
  const tl = createTimeline(made(c));
  advance(tl, 50);
  let k = 0;
  const put = (kind, payload) => {
    const w = tl.branches.get(tl.active).head;
    k++;
    const r = issue(tl, { id: `в${k}`, tick: w.tick, seq: k, kind, payload });
    assert.equal(r.accepted.length, 1, JSON.stringify(r.diagnostics));
  };
  put('nest.copy', { id: 'n0001' });
  put('nest.push', { id: 'n0001', body: 'b0002', j: [0, 0, 1e-8] });
  advance(tl, 30);
  put('nest.stop', { id: 'n0001' });
  put('nest.restore', { copy: 'y0001' });
  advance(tl, 60);
  const main = tl.branches.get('main').head;
  fork(tl, { from: 'main', tick: 55 });
  put('nest.pause', { id: 'n0001', on: true });
  advance(tl, 50);
  const text = JSON.stringify(experimentFile(tl)),
    r = readFile(text);
  assert.equal(r.kind, 'experiment', JSON.stringify(r.diagnostics));
  const back = restoreExperiment(r.data);
  assert.ok(back.timeline, JSON.stringify(back.report));
  assert.equal(physicalHash(back.timeline.branches.get('main').head), physicalHash(main));
  for (const [id, br] of tl.branches)
    assert.equal(physicalHash(back.timeline.branches.get(id).head), physicalHash(br.head));
  assert.ok(valid.experiment(JSON.parse(text)), JSON.stringify(valid.experiment.errors?.slice(0, 3)));
});
const ajv = new Ajv({ strict: false, allErrors: false }),
  valid = Object.fromEntries(
    ['universe', 'experiment'].map(k => [k, ajv.compile(JSON.parse(load(`schemas/${k}.schema.json`)))])
  );
test('§14.1 файл с вложенными мирами во всех состояниях проходит схему и читается', () => {
  let w = go(made(ladder()), 120);
  assert.ok(grand(w).length);
  const check = (w1, what) => {
    const f = JSON.parse(JSON.stringify(worldFile(w1)));
    assert.ok(valid.universe(f), `${what}: ${JSON.stringify(valid.universe.errors?.slice(0, 2))}`);
    const r = readFile(JSON.stringify(f));
    assert.ok(r.world, `${what}: ${JSON.stringify(r.diagnostics)}`);
  };
  check(w, 'два уровня');
  w = go(w, 30);
  w = must(w, 'nest.send', { id: 'n0001', text: 'э'.repeat(200) });
  w = must(w, 'nest.push', { id: 'n0001', body: 'b0002', j: [1e-9, 0, 0] });
  w = must(w, 'nest.copy', { id: 'n0001', to: 'g0002' });
  check(w, 'порты и копия в пути');
  w = go(w, 60);
  w = must(w, 'nest.pause', { id: 'n0001', on: true });
  check(w, 'пауза');
  w = must(w, 'nest.stop', { id: 'n0001' });
  check(w, 'конец');
  check(go(made(base({ energy: 6, params: { nestCost: 90 } })), 300), 'голод');
});
test('§14.1 файлы 0.5 открываются, идут дальше и ничего от R6 в мир не вносят', () => {
  for (const n of ['idealism', 'lastlight', 'multiverse', 'trace', 'wormhole']) {
    const text = load(`test/fixtures/r5-${n}.universe.json`),
      old = JSON.parse(text),
      r = readFile(text);
    assert.ok(r.world, `${n}: ${JSON.stringify(r.diagnostics)}`);
    assert.deepEqual(r.world.entities, old.world.entities, n);
    assert.equal(r.world.tick, old.world.tick);
    for (const k of ['nested', 'outer', 'exotic', 'laws', 'gauges']) assert.equal(r.world[k], undefined, `${n}.${k}`);
    const w = go(r.world, 200),
      again = go(readFile(text).world, 200);
    assert.equal(w.tick, old.world.tick + 200);
    assert.equal(physicalHash(w), physicalHash(again));
    const f = readFile(JSON.stringify(worldFile(w)));
    assert.equal(physicalHash(f.world), physicalHash(w));
  }
  const e = readFile(load('test/fixtures/r5-orbit.experiment.json'));
  assert.equal(e.kind, 'experiment', JSON.stringify(e.diagnostics));
  const t = restoreExperiment(e.data);
  assert.ok(t.timeline);
  const old = JSON.parse(load('test/fixtures/r5-orbit.experiment.json'));
  for (const b of old.branches)
    assert.deepEqual(
      t.timeline.branches.get(b.id).head.entities,
      b.head.world.entities,
      `ветвь ${b.id}: ход мира не тот же`
    );
});
test('§9.4 включённая, но пустая вложенность и чужие параметры не меняют ход тел и общества', () => {
  const q = nesting => {
    const c = SCENARIOS.trace.config();
    delete c.rules;
    c.role = 'sandbox';
    c.society.groups.forEach(g => {
      g.tech = (g.tech ?? []).filter(t => t !== 'computing');
    });
    c.params = { ...c.params, nesting };
    return go(made(c), 300);
  };
  const a = q('off'),
    b = q('on');
  assert.deepEqual(a.entities, b.entities);
  assert.deepEqual(a.society, b.society);
});
test('§9.4 никакого произвольного кода и чужих прав в описании потомка', () => {
  const w = made(base({ sims: [] })),
    ok = (() => {
      const { scenario, ...c } = pairConfig();
      void scenario;
      return c;
    })();
  must(w, 'nest.create', { group: 'g0001', config: ok });
  for (const config of [
    null,
    1,
    'pair',
    [],
    {},
    { ...ok, role: 'demiurge', budget: 1000 },
    { ...ok, role: 'sandbox', code: 'x' },
    { ...ok, outer: { level: 1 } },
    { ...ok, rules: { allow: null, max: null } },
    { ...ok, profile: 'cosmic.v1' },
    { ...ok, bodies: [], laws: ['eval'] },
    {
      ...ok,
      bodies: Array.from({ length: 500 }, (_, i) => ({
        kind: 'body',
        name: 'т',
        m: 1e-6,
        r: 1e-6,
        x: [i + 2, 0, 0],
        v: [0, 0, 0],
      })),
    },
    JSON.parse('{"__proto__":{"profile":"orbital.dimensionless.v1","seed":"x","bodies":[]}}'),
  ]) {
    const r = act(w, 'nest.create', { group: 'g0001', config });
    assert.equal(r.accepted.length, 0, `принято: ${JSON.stringify(config)?.slice(0, 120)}`);
  }
  assert.equal({}.profile, undefined);
  for (const p of [
    { group: 'g0001' },
    { group: 'g0001', template: 'pair', config: ok },
    { group: 'g0001', template: '__proto__' },
    { group: 'g0001', template: 'toString' },
    { group: '__proto__', template: 'pair' },
    { group: 'g0001', template: 'pair', rate: -1 },
    { group: 'g0001', template: 'pair', rate: null },
    { group: 'g0001', template: 'pair', rate: 1e9 },
    { group: 'g0001', template: 'pair', keep: -1 },
    { group: 'g0001', template: 'pair', name: {} },
    { group: 'g0001', template: 'pair', name: 'я'.repeat(5000) },
  ])
    never(w, 'nest.create', p);
});
test('§9.4 пределы: 16 миров и 16 копий, почта и журнал не растут без конца', () => {
  let w = made(base({ params: { nestActive: 4, nestMemory: 0, nestChannel: 0, nestCost: 0 } }));
  let n = 0;
  for (let i = 0; i < 40; i++)
    if (act(w, 'nest.copy', { id: 'n0001' }).accepted.length) {
      w = act(w, 'nest.copy', { id: 'n0001' }).world;
      n++;
    }
  assert.ok(w.nested.copies.length <= 16);
  for (let i = 0; i < 70; i++) {
    w = act(w, 'nest.send', { id: 'n0001', text: 'э' }).world;
    w = act(w, 'nest.push', { id: 'n0001', body: 'b0002', j: [0, 1e-9, 0] }).world;
    w = act(w, 'nest.pause', { id: 'n0001', on: i % 2 === 0 }).world;
  }
  const q = sim(w);
  assert.ok(
    q.mail.length <= 50 && q.log.length <= 40 && q.world.outer.inbox.length <= 50 && q.world.outer.jolts.length <= 50
  );
  never(w, 'nest.send', { id: 'n0001', text: 'э'.repeat(5000) });
  never(w, 'nest.send', { id: 'n0001', text: '' });
  never(w, 'nest.send', { id: 'n0001', text: { html: 1 } });
  assert.ok(readFile(JSON.stringify(worldFile(w))).world);
  w = go(w, 20);
  assert.ok(readFile(JSON.stringify(worldFile(w))).world);
  assert.ok(n > 0);
});

// ---------- найдено чтением кода ----------
const ns = (x, vx) => ({ kind: 'neutronstar', name: 'НЗ', m: 1.4, r: 0.01, x: [x, 0, 0], v: [vx, 0, 0] });
const crash = {
  profile: 'orbital.dimensionless.v1',
  step: { num: 1, den: 60 },
  params: { c: 50 },
  bodies: [ns(-0.3, 0.5), ns(0.3, -0.5)],
};
test('T33 скрытый обмен: слияние внутри дочернего мира не рождает гравитационную волну в мире хоста', () => {
  const c = base({ sims: [{ group: 'g0001', config: crash, rate: 4, keep: 0 }] });
  c.instruments = [{ kind: 'gravity', name: 'Детектор', x: [5, 0, 0], threshold: 0 }];
  let w = made(c);
  const seen = [];
  for (let i = 0; i < 480; i++) {
    const r = run(w, 1);
    w = r.world;
    seen.push(...r.events.map(e => `${e.domain ?? 'хост'}:${e.kind}`));
  }
  assert.ok(
    seen.some(k => k === 'n0001:compact.merged'),
    `слияния в потомке не было: ${[...new Set(seen)]}`
  );
  assert.equal(w.entities.length, 3);
  assert.equal(w.counters.signal, 0, 'мир хоста излучил волну от чужого слияния');
  assert.deepEqual(w.instruments[0].log, [], 'прибор хоста измерил событие внутри симуляции');
});
test('T33 бесплатного счёта нет: законы из файла внутри потомка входят в цену его шага', () => {
  const many = Array.from({ length: 32 }, (_, i) => ({
      kind: 'body',
      name: 'т',
      m: 1e-6,
      r: 1e-6,
      x: [i + 1, 0, 0],
      v: [0, 0, 0],
    })),
    heavy = {
      format: 'architect.extension',
      schemaVersion: '1.0',
      class: 'law',
      id: 'heavy',
      version: 1,
      title: 'Т',
      params: { k: { value: 1e-9, unit: '1/(M·T²)' } },
      writes: [
        {
          to: 'acceleration',
          value: [
            'mul',
            '$k',
            ['sum', ['mul', 'other.m', ['add', ...Array(15).fill(['mul', 1e-3, ['sub', 'other.x', 'x']])]]],
          ],
        },
      ],
    },
    ops = laws => {
      const w = made(base({ sims: [] })),
        r = act(w, 'nest.create', {
          group: 'g0001',
          config: { profile: 'orbital.dimensionless.v1', bodies: many, ...(laws ? { laws } : {}) },
        });
      assert.ok(r.accepted.length, JSON.stringify(r.diagnostics));
      return r.events[0].facts.ops;
    };
  const plain = ops(null),
    full = ops([heavy]);
  assert.ok(full > plain, `закон на ${32 * 31} пар ничего не стоит: ${full} операций и с ним, и без него`);
});
test('T33 недостижимый темп виден: если потомок не успевает за заказом, он не числится идущим в срок', () => {
  const w = go(
      made(
        base({
          sims: [
            {
              group: 'g0001',
              config: {
                profile: 'orbital.dimensionless.v1',
                bodies: [{ kind: 'star', name: 'С', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] }],
              },
              rate: 1000,
              keep: 0,
            },
          ],
          energy: 1e6,
        })
      ),
      120
    ),
    q = sim(w),
    real = (q.world.tick * q.world.step.num) / q.world.step.den / 0.5;
  assert.ok(
    real >= 990 || q.phase === 'slow' || q.flow < 0.9,
    `заказано 1000, идёт ${real}, а состояние «${q.phase}», доля ${q.flow}`
  );
});

// ---------- роли ----------
const rig = (config, task) => {
  let t = 0,
    req = 0;
  const out = [],
    h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) });
  const s = {
    out,
    h,
    ask(type, o = {}) {
      const id = ++req;
      h.handle({ type, req: id, ...clone(o) });
      for (let i = 0; i < 6; i++) h.pump();
      return out.find(m => m.type === 'reply' && m.req === id);
    },
    cmd: (kind, payload) => s.ask('command', { kind, payload }),
    frame: () => h.frame(),
    step(n) {
      s.ask('step', { n });
      return s;
    },
  };
  const r = s.ask('new', { config, task });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  s.ask('stops', { on: false });
  return s;
};
test('T33 роли: демиург, архитектор и исследователь не обходят цену через вложенные миры', () => {
  const d = rig(base({ role: 'demiurge' }));
  for (const [k, p] of [
    ['nest.create', { group: 'g0002', template: 'pair' }],
    ['nest.push', { id: 'n0001', body: 'b0002', j: [1, 0, 0] }],
    ['nest.send', { id: 'n0001', text: 'э' }],
    ['nest.copy', { id: 'n0001' }],
    ['nest.pace', { id: 'n0001', rate: 9 }],
    ['form.add', { kind: 'plasma', nodes: ['b0001'] }],
    ['law.install', { def: JSON.parse(load('examples/drag.extension.json')) }],
    ['gauge.add', { def: JSON.parse(load('examples/kinetic.extension.json')) }],
  ]) {
    const before = d.frame().party.left,
      r = d.cmd(k, p);
    if (r.ok) assert.ok(d.frame().party.left < before, `демиургу ${k} досталось бесплатно`);
  }
  assert.ok(d.ask('enter', { id: 'n0001' }).ok);
  const left = d.frame().party.left,
    r = d.cmd('body.impulse', { id: 'b0002', j: [0, 0, 1e-7] });
  if (r.ok) assert.ok(d.frame().party.left < left, 'изнутри потомка импульс демиурга бесплатен');
  const a = rig(base({ role: 'architect' }));
  a.step(10);
  const ha = a.ask('hash').hash,
    tick = a.frame().headTick,
    ra = a.cmd('nest.pace', { id: 'n0001', rate: 9 });
  if (ra.ok) assert.ok(ra.restarted || a.frame().headTick < tick);
  else assert.equal(a.ask('hash').hash, ha);
  const late = rig(base({ role: 'architect' }));
  late.step(10);
  late.ask('enter', { id: 'n0001' });
  const rl = late.cmd('body.impulse', { id: 'b0002', j: [0, 0, 1e-7] });
  if (rl.ok) assert.ok(rl.restarted, 'архитектор вмешался в потомка после старта');
});
test('T33 вошли в потомка: снаружи правит только через порты, и порты платные; отмена возвращает прежнее состояние', () => {
  const s = rig(base());
  s.step(20);
  assert.ok(s.ask('enter', { id: 'n0001' }).ok);
  assert.equal(s.frame().domain, 'n0001');
  const h = s.ask('hash').hash;
  for (const [k, p] of [
    ['param.set', { name: 'G', value: 5 }],
    ['body.edit', { id: 'b0002', set: { m: 1 } }],
    ['body.add', { kind: 'body', m: 1, r: 0.01, x: [5, 5, 5], v: [0, 0, 0] }],
    ['batch', { commands: [{ kind: 'param.set', payload: { name: 'G', value: 5 } }] }],
    ['body.remove', { id: 'b0002' }],
  ])
    assert.equal(s.cmd(k, p).ok, false, `${k} изнутри принято`);
  assert.equal(s.ask('hash').hash, h);
  assert.ok(s.cmd('body.impulse', { id: 'b0002', j: [0, 0, 1e-7] }).ok);
  assert.notEqual(s.ask('hash').hash, h);
  assert.ok(s.ask('undo').ok);
  assert.equal(s.ask('hash').hash, h);
  assert.ok(s.ask('enter', { id: null }).ok);
  assert.equal(s.ask('enter', { id: 'n0099' }).ok, false);
  assert.equal(s.ask('enter', { id: '__proto__' }).ok, false);
  assert.equal(s.ask('enter', { id: 'constructor' }).ok, false);
});
test('T33 внутренний наблюдатель: действует только приказами своей группы; в кадре нет ни настоящих ID, ни устройства миров', () => {
  const c = base({
      role: 'inner',
      group: 'g0001',
      sims: [
        { group: 'g0001', template: 'people', rate: 2, keep: 0 },
        { group: 'g0002', template: 'people', rate: 2, keep: 0, name: 'Тайный мир Хранителей' },
      ],
    }),
    s = rig(c);
  s.step(200);
  for (const [k, p] of [
    ['nest.create', { group: 'g0002', template: 'pair' }],
    ['nest.stop', { id: 'n0002' }],
    ['nest.send', { id: 'n0001', text: 'э' }],
    ['nest.copy', { id: 'n0001' }],
    ['law.install', { def: JSON.parse(load('examples/drag.extension.json')) }],
    ['form.add', { kind: 'plasma', nodes: ['b0001'] }],
  ])
    assert.equal(s.cmd(k, p).ok, false, k);
  s.ask('enter', { id: 'n0001' });
  s.ask('enter', { id: 'n0002' });
  for (const deed of ['speak', 'backup', 'nest', 'revive']) {
    s.cmd('group.order', { id: 'self', deed });
    s.step(30);
  }
  s.step(200);
  for (const m of s.out.slice(20)) {
    const text = JSON.stringify(m);
    for (const [re, what] of [
      [/"(?:[bgyxjcsm]\d{3,}|n0\d{3})"/, 'настоящий ID'],
      [/Тайный мир/, 'чужой вложенный мир'],
      [/nested-0001/, 'зерно'],
      [/Солнце/, 'настоящее имя'],
    ])
      assert.doesNotMatch(
        text,
        re,
        `${what} в ${m.type}: ${text.match(re)?.[0]} … ${text.slice(Math.max(0, text.search(re) - 120), text.search(re) + 60)}`
      );
  }
  for (const q of ['hash', 'export', 'explain', 'bodiesOf', 'thesis.record', 'thesis.run', 'consequences'])
    assert.equal(
      s.ask(q, { what: 'universe', event: 'e000001', branch: 'main', tick: 0 }).ok,
      false,
      `${q} открыт закрытой роли`
    );
});
