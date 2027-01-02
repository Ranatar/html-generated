// Независимая проверка R3: возникновение структуры (§7.3) и энтропия ячеек (§7.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { measures } from '../src/core/cosmos.js';
import { gridMass, entropy, contrast } from '../src/systems/structure.js';
import { PARAMS, defaultsOf } from '../src/laws/params.js';
import { worldFile, readFile } from '../src/io/files.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { cmd, near } from './spec-kit.mjs';

const LUMP = { n: 12, size: 4, amplitude: 0, lump: 6, width: 0.15, temperature: 300 };
const make = (grid, params = {}, seed = 'сетка') =>
  createWorld({ profile: 'cosmic.v1', seed, params: { structure: 'on', ...params }, cosmos: { grid } });
const space = (grid, params, seed) => {
  const r = make(grid, params, seed);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const go = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r;
};
// Своя сумма по всем хранилищам
function stock(g) {
  let mass = 0,
    heavy = 0;
  g.gas.forEach((q, i) => {
    mass += q;
    heavy += q * g.metal[i];
  });
  for (const h of g.halos) {
    mass += h.gas + h.past.m + h.past.disk + h.past.planets;
    heavy += h.gas * h.metal;
    for (const s of h.stars) {
      mass += s.m + s.disk + s.planets;
      heavy += (s.m + s.disk + s.planets) * s.metal;
    }
  }
  return { mass, heavy, past: g.halos.some(h => h.past.count > 0) };
}
const numbers = (o, path = '') =>
  typeof o === 'number'
    ? [[path, o]]
    : o && typeof o === 'object'
      ? Object.entries(o).flatMap(([k, v]) => numbers(v, `${path}.${k}`))
      : [];
function sane(w, what) {
  const g = w.cosmos.grid;
  for (const [p, v] of numbers(g)) assert.ok(Number.isFinite(v), `${what}: ${p} = ${v} на такте ${w.tick}`);
  for (const k of ['gas', 'temp', 'metal', 'wait'])
    g[k].forEach((v, i) => assert.ok(v >= 0, `${what}: ${k}[${i}] = ${v}`));
  g.metal.forEach(v => assert.ok(v <= 1 + 1e-9, `${what}: доля тяжёлых ${v}`));
  for (const h of g.halos) {
    assert.ok(h.gas >= 0 && h.metal >= 0 && h.metal <= 1 + 1e-9, `${what}: гало`);
    for (const s of h.stars) assert.ok(s.m >= 0 && s.disk >= 0 && s.planets >= 0, `${what}: звезда`);
  }
}

test('§7.3 однородное поле без возмущений остаётся однородным и сгущений не даёт', () => {
  for (const params of [
    {},
    { expansion: 'power' },
    { expansion: 'cyclic', cycP: 3, cycB: 0.8 },
    { coolRate: 20, haloDense: 1.01, haloTime: 0, haloCold: 1e6 },
  ]) {
    const w = go(space({ n: 9, size: 3, amplitude: 0, lump: 0, temperature: 50, metal: 0.03 }, params), 400).world,
      g = w.cosmos.grid;
    for (const k of ['gas', 'temp', 'metal', 'px', 'py']) {
      const a = g[k][0];
      g[k].forEach(v => near(v, a, 1e-12 * (1 + Math.abs(a)), `${k} ${JSON.stringify(params)}`));
    }
    assert.equal(g.halos.length, 0);
    near(entropy(g), Math.log(81), 1e-12, 'энтропия');
    near(contrast(g), 1, 1e-12, 'контраст');
  }
});

test('§7.3 поле возмущений: то же зерно — та же сетка, другое — другая; масса задана ρ₀', () => {
  const grid = { n: 10, size: 5, amplitude: 0.4, slope: -1, lump: 2 };
  assert.equal(physicalHash(go(space(grid, {}, 'x'), 200).world), physicalHash(go(space(grid, {}, 'x'), 200).world));
  assert.notDeepEqual(space(grid, {}, 'x').cosmos.grid.gas, space(grid, {}, 'y').cosmos.grid.gas);
  const w = space(grid, { rho0: 3 });
  near(stock(w.cosmos.grid).mass, 75, 1e-9, 'ρ₀·площадь');
  near(measures(w).comoving, 75, 1e-9, 'масса');
  for (const amplitude of [0, 0.5, 1, 5]) sane(space({ ...grid, amplitude }), `размах ${amplitude}`);
});

test('§7.3 контраст и энтропия ячеек считаются по определению', () => {
  const g = space({ n: 10, size: 5, amplitude: 0.5, lump: 4 }).cosmos.grid,
    m = g.gas.reduce((s, v) => s + v, 0);
  near(entropy(g), -g.gas.reduce((s, v) => s + (v > 0 ? (v / m) * Math.log(v / m) : 0), 0), 1e-10, 'S');
  near(gridMass(g), m, 1e-10, 'масса');
  near(contrast(g), Math.max(...g.gas) / (m / 100), 1e-9, 'контраст');
});

test('§7.3 потоки через грани: вещество и тяжёлые элементы сохраняются на каждом шаге', () => {
  let w = space({ ...LUMP, amplitude: 0.3, metal: 0.05 }, { haloDense: 1000 });
  const s0 = stock(w.cosmos.grid);
  for (let i = 0; i < 300; i++) {
    w = go(w, 1).world;
    const s = stock(w.cosmos.grid);
    near(s.mass, s0.mass, 1e-11 * s0.mass * 10, 'масса');
    near(s.heavy, s0.heavy, 1e-10, 'тяжёлые');
  }
  sane(w, 'потоки');
});

test('§7.3 лестница: масса сохраняется, тяжёлые прибывают только с выбросом звёзд', () => {
  for (const starEject of [0, 0.3]) {
    let w = space({ ...LUMP, amplitude: 0.1, metal: 0.05 }, { haloDense: 2, coolRate: 5, starEject });
    const s0 = stock(w.cosmos.grid);
    let died = 0;
    for (let i = 0; i < 200; i++) {
      const r = go(w, 1);
      w = r.world;
      died += r.events.filter(e => e.kind === 'structure.died').reduce((s, e) => s + e.facts.ejected, 0);
      const s = stock(w.cosmos.grid);
      near(s.mass, s0.mass, 1e-10, `масса, такт ${i}`);
      near(gridMass(w.cosmos.grid), s0.mass, 1e-10, 'gridMass');
      if (!s.past) {
        assert.ok(s.heavy - s0.heavy >= -1e-10 && s.heavy - s0.heavy <= died + 1e-10, 'прирост тяжёлых');
        if (!died) near(s.heavy, s0.heavy, 1e-10, 'без выброса');
      }
    }
    if (starEject) assert.ok(died > 0);
  }
});

test('§7.3 одно сгущение порождает гало на своём месте; источники — соседние ячейки, масса из них', () => {
  let w = space({ ...LUMP, n: 13 }, { coolRate: 5 }),
    ev = [],
    before; // нечётная сторона: у сгущения одна вершина
  const peak = w.cosmos.grid.gas.indexOf(Math.max(...w.cosmos.grid.gas));
  for (let i = 0; i < 600 && !ev.length; i++) {
    before = w;
    const r = go(w, 1);
    w = r.world;
    ev = r.events.filter(e => e.kind === 'structure.halo');
  }
  assert.equal(ev.length, 1);
  const { cells, mass } = ev[0].facts;
  assert.ok(cells.includes(peak), `ячейка ${peak}, источники ${cells}`);
  const x = c => [Math.floor(c / 13), c % 13],
    d = (a, b) => Math.min(Math.abs(a - b), 13 - Math.abs(a - b));
  for (const c of cells) assert.ok(d(x(c)[0], x(cells[0])[0]) + d(x(c)[1], x(cells[0])[1]) <= 1, 'сосед по грани');
  const share = defaultsOf('cosmic.v1').haloShare,
    pool = cells.reduce((s, c) => s + before.cosmos.grid.gas[c], 0);
  assert.ok(Math.abs(mass - share * pool) < 0.1 * mass, `масса ${mass}, доля источников ${share * pool}`);
  assert.equal(w.cosmos.grid.halos.length, 1);
  near(stock(w.cosmos.grid).mass, 16, 1e-10);
});

test('§7.3 порядок лестницы и задержки: гало → звёзды → планеты, причины связаны', () => {
  const p = { haloDense: 2, coolRate: 5, cloudTime: 0.4, planetTime: 0.7, starLife: 1.3, cloudMass: 0.01 };
  const { events } = go(space({ ...LUMP, metal: 0.05 }, p), 400),
    by = new Map(events.map(e => [e.id, e]));
  const first = k => events.find(e => e.kind === k),
    up = (e, kind) => {
      for (let q = e; q; q = by.get(q.causes[0])) if (q.kind === kind) return q;
      return null;
    };
  const halo = first('structure.halo'),
    star = first('structure.star'),
    planets = first('structure.planets'),
    died = first('structure.died');
  near(star.time - halo.time, 0.4, 0.034, 'задержка облака');
  near(planets.time - star.time, 0.7, 0.034, 'задержка планет');
  near(died.time - star.time, 1.3, 0.034, 'срок звёзд');
  assert.equal(up(star, 'structure.halo')?.id, halo.id);
  assert.equal(up(planets, 'structure.star')?.id, star.id);
  const gone = events.filter(e => e.kind === 'structure.died')[0];
  assert.equal(up(gone, 'structure.star')?.id, star.id, 'гибель ссылается на рождение этих звёзд');
});

test('§7.3 без охлаждения горячий газ звёзд не даёт; без тяжёлых элементов нет планет', () => {
  const hot = go(space(LUMP, { coolRate: 0 }), 1200).events;
  assert.ok(!hot.some(e => /halo|star/.test(e.kind)));
  const poor = go(space({ ...LUMP, metal: 0 }, { coolRate: 5, haloDense: 2, starEject: 0 }), 600).events;
  assert.ok(poor.some(e => e.kind === 'structure.star') && poor.some(e => e.kind === 'structure.barren'));
  assert.ok(!poor.some(e => e.kind === 'structure.planets'));
  const rich = go(space({ ...LUMP, metal: 0 }, { coolRate: 5, haloDense: 2, starEject: 0.5, starLife: 1 }), 600).events;
  const died = rich.findIndex(e => e.kind === 'structure.died'),
    planets = rich.findIndex(e => e.kind === 'structure.planets');
  assert.ok(died >= 0 && planets > died, 'планеты — только после обогащения');
});

test('§7.3 сильнее расширение — первое гало позже или никогда', () => {
  const at = hubble => {
    const e = go(space({ ...LUMP, lump: 3 }, { expansion: 'exponential', hubble, coolRate: 5 }), 900).events.find(
      q => q.kind === 'structure.halo'
    );
    return e ? e.time : Infinity;
  };
  const list = [0, 0.05, 0.1, 0.2, 0.4, 0.8, 3].map(at);
  assert.ok(list[0] < Infinity, 'без расширения гало есть');
  assert.equal(list.at(-1), Infinity, 'при H=3 гало нет');
  list.slice(1).forEach((t, i) => assert.ok(t >= list[i], `${list}`));
});

test('§7.3 температура газа ограничена: без внешнего источника она не растёт в миллионы раз', () => {
  const cases = {
    'обычная сетка': [{ n: 24, size: 10, amplitude: 0.3, lump: 6, width: 0.15 }, {}, 600],
    'сгущение, остывание 5': [{ ...LUMP, amplitude: 0.1 }, { coolRate: 5, haloDense: 2 }, 2400],
    'G = 1': [{ n: 16, size: 10, amplitude: 0.3, lump: 6, width: 0.15 }, { G: 1 }, 400],
  };
  const bad = [];
  for (const [name, [grid, params, n]] of Object.entries(cases)) {
    let w = space(grid, params);
    const t0 = Math.max(...w.cosmos.grid.temp);
    for (let i = 0; i < n; i += 20) {
      w = go(w, 20).world;
      const t = Math.max(...w.cosmos.grid.temp);
      if (!(t < 1e6 * t0)) {
        bad.push(`${name}: ${t0} K → ${t} K на такте ${w.tick}`);
        break;
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('§7.3 бесконечность в сетке не живёт в мире: либо остановка, либо мир читается из файла', () => {
  const w = run(space({ n: 16, size: 10, amplitude: 0.3, lump: 6, width: 0.15 }, { G: 1 }), 900).world;
  const inf = numbers(w.cosmos.grid).filter(([, v]) => !Number.isFinite(v));
  let r;
  try {
    r = readFile(JSON.stringify(worldFile(w)));
  } catch (e) {
    assert.fail(`мир идёт (halted: ${w.halted}), но не записывается: ${e.message}`);
  }
  assert.ok(r.world, `файл продолжающегося мира не читается: ${JSON.stringify(r.diagnostics[0])}`);
  assert.ok(!inf.length || w.halted, `${inf.length} нечисел в сетке, мир идёт дальше`);
});

test('§7.3 враждебные параметры на границах: ни NaN, ни отрицательных масс', () => {
  const defs = defaultsOf('cosmic.v1'),
    list = (Array.isArray(PARAMS) ? PARAMS : Object.values(PARAMS)).filter(p => p.id in defs || p.k in defs);
  let state = 12345;
  const rnd = () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648,
    bad = new Map();
  const attempt = (params, grid, what) => {
    const r = make(grid, params);
    if (!r.world) return;
    const q = run(r.world, 60);
    if (!q.ok && !q.world.halted) bad.set(what, 'сбой без причины');
    try {
      sane(q.world, what);
      near(stock(q.world.cosmos.grid).mass / q.world.cosmos.mass, 1, 1e-6, `${what}: масса`);
    } catch (e) {
      bad.set(what, e.message.slice(0, 160));
    }
  };
  const grid = { n: 6, size: 3, amplitude: 0.5, lump: 4, temperature: 100, metal: 0.1 };
  for (const p of list)
    for (const v of p.values ? Object.keys(p.values) : [p.min, p.max])
      attempt({ [p.k ?? p.id]: v, structure: 'on' }, grid, `${p.k ?? p.id}=${v}`);
  for (let i = 0; i < 150; i++) {
    const params = {};
    for (const p of list)
      if (rnd() < 0.35 && (p.k ?? p.id) !== 'structure')
        params[p.k ?? p.id] = p.values
          ? Object.keys(p.values)[Math.floor(rnd() * Object.keys(p.values).length)]
          : rnd() < 0.5
            ? p.min
            : p.max;
    attempt(params, grid, JSON.stringify(params));
  }
  assert.equal(
    bad.size,
    0,
    `${bad.size} случаев:\n${[...bad]
      .slice(0, 12)
      .map(([k, v]) => `${k} → ${v}`)
      .join('\n')}`
  );
});

test('§7.3 враждебные сетки: отказ с путём либо исправный мир', () => {
  const base = { n: 6, size: 3, amplitude: 0.2, lump: 2, width: 0.2, temperature: 100, metal: 0.1, slope: 0 };
  for (const k of Object.keys(base))
    for (const v of [NaN, Infinity, -1, null, '5', [], {}, 1e308, 1e-308, 0.5, true]) {
      let r;
      assert.doesNotThrow(() => {
        r = make({ ...base, [k]: v });
      }, `${k}=${v}`);
      if (!r.world) {
        assert.ok(r.diagnostics[0].path.startsWith('cosmos.grid'), `${k}=${v}: путь ${r.diagnostics[0].path}`);
        continue;
      }
      const q = run(r.world, 30);
      if (q.ok) sane(q.world, `${k}=${v}`);
    }
  for (const grid of [5, 'x', [], true]) assert.doesNotThrow(() => make(grid), String(grid));
});

test('§7.3 неизвестное поле сетки — отказ, а не молчаливая потеря', () => {
  const r = make({ ...LUMP, amplitde: 0.5 });
  assert.ok(r.world === null, 'опечатка в имени поля принята молча');
});

test('§7.3 выключение и включение сетки посреди истории вещество не теряет', () => {
  let w = go(space({ ...LUMP, metal: 0.05 }, { haloDense: 2, coolRate: 5 }), 150).world;
  const m = stock(w.cosmos.grid).mass;
  for (const value of ['off', 'on', 'off', 'on']) {
    const r = apply(w, [cmd('param.set', { name: 'structure', value }, { tick: w.tick })]);
    assert.deepEqual(r.diagnostics, []);
    w = go(r.world, 50).world;
    near(stock(w.cosmos.grid).mass, m, 1e-10, value);
    near(w.cosmos.mass, m, 1e-10, 'масса космоса');
  }
});

test('§7.3 источник вещества и сетка: масса космоса равна массе сетки', () => {
  let w = space({ ...LUMP }, { expansion: 'exponential', hubble: 0.3, source: 'on' });
  for (let i = 0; i < 4; i++) {
    w = go(w, 50).world;
    near(stock(w.cosmos.grid).mass / w.cosmos.mass, 1, 1e-9, 'доля');
    near(measures(w).density, 1, 1e-9, 'плотность');
  }
});

test('§7.3 миры каталога с сеткой: 10 единиц времени без взрыва температуры', () => {
  const bad = [];
  for (const [key, s] of Object.entries(SCENARIOS)) {
    const config = s.config();
    if (config.profile !== 'cosmic.v1' || !config.cosmos.grid) continue;
    let { world: w } = createWorld(config);
    assert.ok(w, key);
    const t0 = w.cosmos.grid ? Math.max(...w.cosmos.grid.temp) : 0;
    for (let i = 0; i < 600; i += 60) {
      const r = run(w, 60);
      w = r.world;
      if (!r.ok) {
        bad.push(`${key}: остановка ${w.halted?.code} на такте ${w.tick}`);
        break;
      }
      if (w.cosmos.grid && !(Math.max(...w.cosmos.grid.temp) < 1e6 * t0)) {
        bad.push(`${key}: ${t0} K → ${Math.max(...w.cosmos.grid.temp)} K к такту ${w.tick}`);
        break;
      }
    }
  }
  assert.deepEqual(bad, []);
});
