// Независимая проверка R3: файлы с космосом (§14), повтор и ветви.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { measures } from '../src/core/cosmos.js';
import { createTimeline, advance, issue, fork, worldAt, activeBranch } from '../src/history/timeline.js';
import { worldFile, experimentFile, readFile, restoreExperiment } from '../src/io/files.js';
import { cmd, seal, clone } from './spec-kit.mjs';

const b = (m, x = [0, 0, 0], v = [0, 0, 0]) => ({ kind: 'body', name: `т${m}`, m, r: 0.001, x, v });
const dom = (name, x, per, params = {}) => ({
  name,
  x,
  per: { num: per[0], den: per[1] },
  config: {
    profile: 'orbital.dimensionless.v1',
    seed: `з${name}`,
    params,
    bodies: [b(3), b(0.01, [1, 0, 0], [0, 1.7, 0])],
  },
});
const config = (params = {}) => ({
  profile: 'cosmic.v1',
  seed: 'файл',
  params: {
    expansion: 'inflation',
    inflH: 1,
    inflN: 1.5,
    structure: 'on',
    coolRate: 5,
    haloDense: 2,
    source: 'on',
    ...params,
  },
  cosmos: {
    markers: [[0, 0, 0], [1, 2, 3]],
    grid: { n: 7, size: 4, amplitude: 0.1, lump: 6, width: 0.15, temperature: 300, metal: 0.03 },
    domains: [dom('A', [0, 0, 0], [2, 3], { noiseSigma: 0.01 }), dom('Б', [1, 0, 0], [5, 2])],
    channels: [
      { from: 'd1', to: 'd2', kind: 'mass', mode: 'light', factor: 2, amount: 0.05, every: 0.2, name: 'свет' },
      { from: 'd2', to: 'd1', kind: 'mass', mode: 'fixed', delay: 0.37, name: 'трос' },
      { from: 'd1', to: 'd2', kind: 'signal', mode: 'light', name: 'весть' },
    ],
  },
});
const world = params => {
  const r = createWorld(config(params));
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const at = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r.world;
};
const command = (kind, payload, tick) => cmd(kind, payload, { tick });
// Обе контрольные суммы пересчитаны: отказать должна проверка полей, а не хеш
const reseal = g => {
  const o = g.world ?? g;
  try {
    if (g.worldHash) g.worldHash = physicalHash(o);
  } catch {
    /* мир не хешируется — отказ тем более обязателен */
  }
  return seal(g);
};
const save = w => JSON.stringify(worldFile(w));

test('§14 снимок: запись, чтение и продолжение совпадают до бита в любой момент', () => {
  let w = world();
  for (const n of [0, 7, 40, 43, 90, 61]) {
    w = at(w, n);
    const r = readFile(save(w));
    assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
    assert.equal(physicalHash(r.world), physicalHash(w));
    assert.deepEqual(r.world.cosmos, clone(w.cosmos));
    assert.equal(physicalHash(at(r.world, 100)), physicalHash(at(w, 100)), `с такта ${w.tick}`);
  }
  assert.ok(w.cosmos.parcels.length, 'посылки в пути проверены');
});

test('§14 физический хеш видит область, посылку, канал, часы, сетку; имя области — нет', () => {
  const w = at(world(), 50),
    h = physicalHash(w),
    change = f => {
      const q = clone(w);
      f(q.cosmos);
      return physicalHash(q);
    };
  for (const [name, f] of Object.entries({
    область: c => {
      c.domains[0].world.entities[0].m += 1e-9;
    },
    посылка: c => {
      c.parcels[0].amount += 1e-9;
    },
    канал: c => {
      c.channels[0].factor = 3;
    },
    место: c => {
      c.domains[1].x[0] = 2;
    },
    часы: c => {
      c.domains[0].per.den = 4;
    },
    сетка: c => {
      c.grid.gas[0] += 1e-9;
    },
    масштаб: c => {
      c.s += 1e-9;
    },
    масса: c => {
      c.mass += 1e-6;
    },
    'счётчик посылок': c => {
      c.counters.parcel += 1;
    },
  }))
    assert.notEqual(change(f), h, name);
  assert.equal(
    change(c => {
      c.domains[0].name = 'иначе';
    }),
    h,
    'имя области'
  );
  assert.equal(
    change(c => {
      c.channels[0].name = 'иначе';
    }),
    h,
    'имя канала'
  );
});

function story() {
  const tl = createTimeline(world());
  tl.active ??= tl.active;
  const give = (kind, payload) => {
    const r = issue(tl, command(kind, payload, activeBranch(tl).head.tick));
    assert.deepEqual(
      (r?.diagnostics ?? []).filter(d => d.severity === 'error'),
      [],
      kind
    );
  };
  advance(tl, 30);
  give('channel.send', { channel: 'k2', amount: 0.5 });
  advance(tl, 10);
  give('domain.command', {
    domain: 'd2',
    command: { kind: 'body.edit', payload: { id: 'b0002', set: { v: [0, 1.5, 0.1] } } },
  });
  advance(tl, 10);
  give('domain.add', dom('В', [0, 1, 0], [1, 1]));
  advance(tl, 10);
  give('channel.add', {
    from: 'd3',
    to: 'd1',
    kind: 'mass',
    mode: 'fixed',
    delay: 0.1,
    amount: 0.01,
    every: 0.3,
    name: 'новый',
  });
  give('param.set', { name: 'expansion', value: 'power' });
  advance(tl, 40);
  give('domain.remove', { id: 'd2' });
  advance(tl, 40);
  return tl;
}
test('§14 опыт с областями: запись, чтение, повтор совпадает до бита, продолжение тоже', () => {
  const tl = story(),
    main = activeBranch(tl);
  fork(tl, { from: main.id, tick: 45, name: 'без сетки' });
  const side = activeBranch(tl);
  assert.notEqual(side.id, main.id);
  issue(tl, command('param.set', { name: 'structure', value: 'off' }, 45));
  advance(tl, 80);
  const r = readFile(JSON.stringify(experimentFile(tl, { title: 'проверка' })));
  assert.equal(r.kind, 'experiment', JSON.stringify(r.diagnostics));
  const back = restoreExperiment(r.data);
  assert.equal(back.report.length, 2);
  for (const q of back.report) assert.equal(q.match, true, JSON.stringify(q));
  const head = (t, id) =>
    (t.branches instanceof Map
      ? t.branches.get(id)
      : Array.isArray(t.branches)
        ? t.branches.find(q => q.id === id)
        : t.branches[id]
    ).head;
  for (const br of [main, side])
    assert.equal(physicalHash(at(head(back.timeline, br.id), 50)), physicalHash(at(br.head, 50)));
});

test('§12.2 перемотка: мир на такте восстанавливается из снимков и команд', () => {
  const tl = story(),
    id = activeBranch(tl).id;
  for (const tick of [0, 30, 59, 60, 99, 140]) {
    const w = worldAt(tl, id, tick);
    assert.equal(w.tick, tick);
  }
  const again = story();
  assert.equal(physicalHash(worldAt(tl, id, 77)), physicalHash(worldAt(again, activeBranch(again).id, 77)));
});

const SPOIL = {
  's строка': c => {
    c.s = '0';
  },
  's null': c => {
    c.s = null;
  },
  's сверх предела': c => {
    c.s = 1e9;
  },
  's удалено': c => {
    delete c.s;
  },
  'shift null': c => {
    c.shift = null;
  },
  'volume 0': c => {
    c.volume = 0;
  },
  'volume −1': c => {
    c.volume = -1;
  },
  'mass −1': c => {
    c.mass = -1;
  },
  'mass null': c => {
    c.mass = null;
  },
  'made −1': c => {
    c.made = -1;
  },
  'lost строка': c => {
    c.lost = 'x';
  },
  'temp −1': c => {
    c.temp = -1;
  },
  'phase неизвестна': c => {
    c.phase = 'хаос';
  },
  'phase null': c => {
    c.phase = null;
  },
  'rules нет': c => {
    delete c.rules;
  },
  'rules чужая версия': c => {
    c.rules['space.scale'] = 99;
  },
  'markers не список': c => {
    c.markers = {};
  },
  'marker короткий': c => {
    c.markers[0] = [1, 2];
  },
  'marker null': c => {
    c.markers[0][0] = null;
  },
  'markers много': c => {
    c.markers = Array(5000).fill([0, 0, 0]);
  },
  'grid число': c => {
    c.grid = 5;
  },
  'grid n': c => {
    c.grid.n = 8;
  },
  'grid n огромно': c => {
    c.grid.n = 1e9;
  },
  'gas короче': c => {
    c.grid.gas.pop();
  },
  'gas −1': c => {
    c.grid.gas[3] = -1;
  },
  'gas null': c => {
    c.grid.gas[3] = null;
  },
  'temp −1 в ячейке': c => {
    c.grid.temp[0] = -1;
  },
  'metal 2': c => {
    c.grid.metal[0] = 2;
  },
  'wait −1': c => {
    c.grid.wait[0] = -1;
  },
  'px строка': c => {
    c.grid.px[0] = '1';
  },
  'halos не список': c => {
    c.grid.halos = 7;
  },
  'size 0': c => {
    c.grid.size = 0;
  },
  'гало null': c => {
    c.grid.halos = [null];
  },
  'гало пустое': c => {
    c.grid.halos = [{}];
  },
  'domains не список': c => {
    c.domains = {};
  },
  'domain null': c => {
    c.domains[0] = null;
  },
  'два d1': c => {
    c.domains[1].id = 'd1';
  },
  'id области': c => {
    c.domains[0].id = '__proto__';
  },
  'id не по порядку': c => {
    c.domains.reverse();
  },
  'x области': c => {
    c.domains[0].x = [0, 0];
  },
  'per 0': c => {
    c.domains[0].per = { num: 1, den: 0 };
  },
  'per дробный': c => {
    c.domains[0].per.num = 0.5;
  },
  'per −1': c => {
    c.domains[0].per.num = -1;
  },
  'per нет': c => {
    delete c.domains[0].per;
  },
  'base нет': c => {
    delete c.domains[0].base;
  },
  'base.own −5': c => {
    c.domains[0].base.own = -5;
  },
  'base.tick из будущего': c => {
    c.domains[0].base.tick = 1e6;
  },
  'имя области число': c => {
    c.domains[0].name = 5;
  },
  'мир области нет': c => {
    c.domains[0].world = null;
  },
  'мир области пустой': c => {
    c.domains[0].world = {};
  },
  'тело без массы': c => {
    delete c.domains[0].world.entities[0].m;
  },
  'масса тела −1': c => {
    c.domains[0].world.entities[0].m = -1;
  },
  'такт области −1': c => {
    c.domains[0].world.tick = -1;
  },
  'такт области не по часам': c => {
    c.domains[0].world.tick += 7;
  },
  'профиль области космос': c => {
    c.domains[0].world.profile = 'cosmic.v1';
  },
  'параметр области вне границ': c => {
    c.domains[0].world.params.G = -1;
  },
  'областей много': c => {
    c.domains = Array.from({ length: 40 }, (_, i) => ({ ...c.domains[0], id: `d${i + 1}` }));
    c.channels = [];
    c.parcels = [];
    c.counters.domain = 40;
  },
  'channels не список': c => {
    c.channels = null;
  },
  'канал в никуда': c => {
    c.channels[0].to = 'd9';
  },
  'канал в себя': c => {
    c.channels[0].to = 'd1';
  },
  'канал kind': c => {
    c.channels[0].kind = 'мысль';
  },
  'канал mode': c => {
    c.channels[0].mode = 'миг';
  },
  'канал factor 0': c => {
    c.channels[0].factor = 0;
  },
  'канал factor null': c => {
    c.channels[0].factor = null;
  },
  'канал delay −1': c => {
    c.channels[1].delay = -1;
  },
  'канал amount −1': c => {
    c.channels[0].amount = -1;
  },
  'канал every −1': c => {
    c.channels[0].every = -1;
  },
  'канал last строка': c => {
    c.channels[0].last = 'вчера';
  },
  'два k1': c => {
    c.channels[1].id = 'k1';
  },
  'parcels не список': c => {
    c.parcels = 5;
  },
  'посылка null': c => {
    c.parcels[0] = null;
  },
  'посылка −1': c => {
    c.parcels[0].amount = -1;
  },
  'посылка сумма null': c => {
    c.parcels[0].amount = null;
  },
  'посылка kind': c => {
    c.parcels[0].kind = 'мысль';
  },
  'посылка sent строка': c => {
    c.parcels[0].sent = 'x';
  },
  'посылка left −1': c => {
    c.parcels[0].left = -1;
  },
  'посылка без срока': c => {
    c.parcels[0].left = null;
    c.parcels[0].due = null;
  },
  'две p': c => {
    c.parcels.push(clone(c.parcels[0]));
  },
  'посылка event число': c => {
    c.parcels[0].event = 5;
  },
  'counters нет': c => {
    delete c.counters;
  },
  'счётчик областей мал': c => {
    c.counters.domain = 0;
  },
  'счётчик посылок мал': c => {
    c.counters.parcel = 0;
  },
  'счётчик −1': c => {
    c.counters.channel = -1;
  },
  'счётчик дробный': c => {
    c.counters.parcel = 0.5;
  },
};
test('§14 порча полей cosmos: отказ с путём и без исключений', () => {
  const w = at(world(), 50),
    good = JSON.parse(save(w)),
    find = o => {
      if (!o || typeof o !== 'object') return null;
      if (o.cosmos?.domains) return o;
      for (const v of Object.values(o)) {
        const r = find(v);
        if (r) return r;
      }
      return null;
    };
  assert.ok(w.cosmos.parcels.length && find(good));
  assert.ok(readFile(JSON.stringify(reseal(clone(good)))).world, 'перепечатанный исправный файл читается');
  const thrown = [],
    accepted = [],
    silent = [],
    noPath = [];
  const attempt = (name, g) => {
    let r;
    try {
      r = readFile(JSON.stringify(reseal(g)));
    } catch (e) {
      thrown.push(`${name}: ${e.message}`);
      return;
    }
    if (r.kind === null) {
      if (!r.diagnostics?.length) silent.push(name);
      else if (!r.diagnostics.some(d => d.path?.includes('cosmos')))
        noPath.push(`${name} → ${r.diagnostics[0].code} ${r.diagnostics[0].path}`);
      return;
    }
    let after = '';
    try {
      const q = run(r.world, 60);
      after = q.ok ? 'считается' : `остановка ${q.world.halted?.code}`;
    } catch (e) {
      after = `исключение: ${e.message}`;
    }
    accepted.push(`${name} (${after})`);
  };
  for (const [name, f] of Object.entries(SPOIL)) {
    const g = clone(good);
    f(find(g).cosmos);
    attempt(name, g);
  }
  for (const v of [null, 5, 'x', [], {}]) {
    const g = clone(good);
    find(g).cosmos = v;
    attempt(`cosmos = ${JSON.stringify(v)}`, g);
  }
  {
    const g = clone(good),
      o = find(g);
    delete o.cosmos;
    attempt('cosmos удалён', g);
  }
  assert.deepEqual({ thrown, accepted, silent, noPath }, { thrown: [], accepted: [], silent: [], noPath: [] });
});

test('§14 порча каждого листа cosmos мусором: ни исключения при чтении, ни NaN после', () => {
  const good = JSON.parse(save(at(world(), 120))),
    find = o => {
      if (!o || typeof o !== 'object') return null;
      if (o.cosmos?.domains) return o;
      for (const v of Object.values(o)) {
        const r = find(v);
        if (r) return r;
      }
      return null;
    };
  const paths = (o, p = []) =>
    o && typeof o === 'object'
      ? Object.entries(o)
          .slice(0, 12)
          .flatMap(([k, v]) => [[...p, k], ...paths(v, [...p, k])])
      : [];
  const c = clone(find(good).cosmos);
  const list = paths(c).filter(p => p[0] !== 'domains' || p[1] === '0');
  const bad = [];
  let state = 7;
  const rnd = n => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * n);
  };
  const junk = [null, -1, 1e300, 'x', [], {}, 0.5, true];
  for (let i = 0; i < 260; i++) {
    const p = list[i < list.length ? (i * 37) % list.length : rnd(list.length)],
      v = junk[rnd(junk.length)],
      g = clone(good);
    let o = find(g).cosmos;
    for (const k of p.slice(0, -1)) o = o[k];
    o[p.at(-1)] = v;
    const name = `${p.join('.')} = ${JSON.stringify(v)}`;
    let r;
    try {
      r = readFile(JSON.stringify(reseal(g)));
    } catch (e) {
      bad.push(`чтение ${name}: ${e.message}`);
      continue;
    }
    if (r.world)
      try {
        const q = run(r.world, 8);
        physicalHash(q.world);
        for (const [k, m] of Object.entries(measures(q.world)))
          if (m !== null && !Number.isFinite(m)) bad.push(`${name}: ${k} = ${m}`);
      } catch (e) {
        bad.push(`счёт ${name}: ${e.message}`);
      }
  }
  assert.deepEqual(bad, []);
});

test('§14 у остальных профилей поля cosmos нет, подложенное не принимается', () => {
  const w = createWorld({ profile: 'orbital.dimensionless.v1', seed: 's', params: {}, bodies: [b(1)] }).world;
  assert.ok(!('cosmos' in w));
  assert.ok(
    createWorld({ profile: 'orbital.dimensionless.v1', seed: 's', params: {}, bodies: [], cosmos: {} }).world
      ?.cosmos === undefined
  );
  const r = apply(w, [cmd('domain.add', dom('A', [0, 0, 0], [1, 1]))]);
  assert.ok(r.diagnostics.some(d => d.severity === 'error'));
  const c = world(),
    q = apply(c, [cmd('body.add', b(1))]);
  assert.ok(
    q.diagnostics.some(d => d.severity === 'error'),
    'тело в космосе вне областей принято'
  );
});
