// §17.2: попарное покрытие — любые два значения любых двух параметров профиля хотя бы раз встречаются в одном мире.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARAMS, PROFILES, checkParam, defaultsOf } from '../src/laws/params.js';
import { createWorld, physicalHash } from '../src/core/world.js';
import { step } from '../src/core/step.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';

/** Значения параметра: варианты либо обычное, малое и большое число. */
function levels(profile, id) {
  const p = PARAMS[id],
    d = defaultsOf(profile)[id];
  if (p.fixed) return [d];
  if (p.values) return Object.keys(p.values).slice(0, 4);
  const near = x => {
    const v = p.int ? Math.round(x) : x;
    return Math.min(p.max, Math.max(p.min, v));
  };
  return [...new Set([d, near(d ? d * 0.3 : p.min), near(d ? d * 2 : Math.min(1, p.max))])].filter(
    v => !checkParam(profile, id, v)
  );
}
/** Жадное построение: каждая строка берёт значения, закрывающие больше всего ещё не встречавшихся пар. */
export function pairs(factors) {
  const ids = Object.keys(factors),
    left = new Set();
  ids.forEach((a, i) =>
    ids.slice(i + 1).forEach(b => factors[a].forEach(x => factors[b].forEach(y => left.add(`${a}=${x}|${b}=${y}`))))
  );
  const key = (a, x, b, y) => (ids.indexOf(a) < ids.indexOf(b) ? `${a}=${x}|${b}=${y}` : `${b}=${y}|${a}=${x}`),
    rows = [];
  let all = left.size;
  while (left.size) {
    const [first] = left,
      row = {};
    for (const part of first.split('|')) {
      const i = part.indexOf('='),
        id = part.slice(0, i);
      row[id] = factors[id].find(v => String(v) === part.slice(i + 1));
    }
    for (const id of ids) {
      if (id in row) continue;
      let best = null,
        most = -1;
      for (const v of factors[id]) {
        let n = 0;
        for (const o in row) if (left.has(key(id, v, o, row[o]))) n++;
        if (n > most) {
          most = n;
          best = v;
        }
      }
      row[id] = best;
    }
    const seen = Object.keys(row);
    seen.forEach((a, i) => seen.slice(i + 1).forEach(b => left.delete(key(a, row[a], b, row[b]))));
    rows.push(row);
  }
  return { rows, all };
}
const BASE = {
  'orbital.dimensionless.v1': 'binary',
  'planetary.v1': 'solar',
  'galactic.v1': 'galaxies',
  'cosmic.v1': 'bigbang',
};
for (const [profile, key] of Object.entries(BASE))
  test(`§17.2 попарное покрытие параметров: ${PROFILES[profile].label}`, () => {
    const { scenario: _, role: _r, rules: _q, step: _s, ...base } = SCENARIOS[key].config(),
      lean = { ...base, bodies: base.bodies?.filter(b => !b.tracer) };
    if (!base.bodies) delete lean.bodies;
    const factors = Object.fromEntries(
        PROFILES[profile].params.map(id => [id, levels(profile, id)]).filter(([, l]) => l.length > 1)
      ),
      { rows, all } = pairs(factors);
    assert.ok(all > 300 && rows.length < 400, `${rows.length} миров на ${all} пар`);
    let made = 0;
    const why = new Map();
    for (const row of rows) {
      const params = row.partAt > row.joinAt ? { ...row, partAt: row.joinAt, joinAt: row.partAt } : { ...row };
      if (params.omegaM + params.omegaR > 1) params.omegaR = 1 - params.omegaM; // порог распада выше порога объединения запрещён — меняем местами
      const r = createWorld({ ...lean, params });
      if (!r.world) {
        assert.ok(
          r.diagnostics.every(d => d.message && d.path !== undefined),
          'отказ без объяснения'
        );
        for (const d of r.diagnostics) why.set(d.code, (why.get(d.code) ?? 0) + 1);
        continue;
      }
      made++;
      let w = r.world;
      for (let i = 0; i < 12; i++) {
        const s = step(w);
        if (!s.ok) {
          assert.ok(s.diagnostics[0]?.message, 'остановка без причины');
          break;
        }
        w = s.world;
      }
      const text = JSON.stringify(w);
      assert.equal(physicalHash(JSON.parse(text)), physicalHash(w), JSON.stringify(params));
    }
    assert.ok(made > rows.length * 0.99, `создано миров: ${made} из ${rows.length}: ${JSON.stringify([...why])}`);
  });

test('§8.4 у каждого закона названы требования, несовместимости, входы, выходы и проверка, которая есть среди тестов', async () => {
  const { MODULES } = await import('../src/laws/modules.js'),
    { default: fs } = await import('node:fs'),
    names = fs
      .readdirSync(new URL('./', import.meta.url))
      .filter(f => f.endsWith('.test.mjs'))
      .map(f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'))
      .join('\n');
  for (const m of MODULES) {
    for (const k of ['requires', 'provides', 'conflicts', 'parameters', 'observables', 'tests'])
      assert.ok(Array.isArray(m[k]), `${m.id}.${k}`);
    assert.ok(m.reads && m.writes && m.phase, m.id);
    assert.ok(m.tests.length, m.id);
    for (const t of m.tests) assert.ok(names.includes(t), `${m.id}: «${t}»`);
  }
});
test('§8.4 мир с негодным составом законов не создаётся', () => {
  const law = id => ({ format: 'architect.extension', id });
  const r = createWorld({ ...SCENARIOS.orbit.config(), laws: [law('x')] });
  assert.equal(r.world, null);
  assert.ok(r.diagnostics.length);
});
