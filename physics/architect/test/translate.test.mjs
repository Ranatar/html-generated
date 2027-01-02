// §6.1: перевод профиля — новая конфигурация с таблицей; движение то же в новых единицах.
import test from 'node:test';
import assert from 'node:assert/strict';
import { targetsOf, timePower, translateWorld } from '../src/laws/translate.js';
import { createWorld, physicalHash } from '../src/core/world.js';
import { step } from '../src/core/step.js';
import { elements } from '../src/systems/orbit.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
const make = (c) => { const r = createWorld(c); assert.ok(r.world, JSON.stringify(r.diagnostics)); return r.world; };
test('§6.1 степень времени читается из записи единицы', () => { for (const [u, n] of [['L³/(M·T²)', -2], ['1/T', -1], ['L/T^(3/2)', -1.5], ['T', 1], ['L', 0], ['L/M', 0], ['L³/(M·T)', -1], ['сырья на энергию', 0]]) assert.equal(timePower(u), n, u); });
test('§6.1 орбита переведена в планетный профиль: размеры те же, период в годах, исходный мир цел', () => {
  const w = make(SCENARIOS.orbit.config()), before = physicalHash(w), r = translateWorld(w, 'planetary.v1'); assert.ok(r.config); const q = make(r.config); assert.equal(physicalHash(w), before);
  const a = elements(...w.entities.slice(0, 2), w.params.G), b = elements(...q.entities.slice(0, 2), q.params.G), k = r.table.find((x) => x.what === 'Время').to; assert.ok(Math.abs(k - 1 / (2 * Math.PI)) < 1e-12); assert.ok(Math.abs(b.period - a.period * k) < 1e-9); assert.ok(Math.abs(b.periapsis - a.periapsis) < 1e-9); assert.ok(Math.abs(q.params.c - w.params.c * 2 * Math.PI) < 1e-9);
  let s = q; for (let i = 0; i < 50; i++) { const z = step(s); assert.ok(z.ok); s = z.world; }
});
test('§6.1 туда и обратно — тот же мир до последних знаков', () => { const w = make(SCENARIOS.solar.config()), there = make(translateWorld(w, 'orbital.dimensionless.v1').config), back = translateWorld(there, 'planetary.v1').config; back.bodies.forEach((b, i) => b.v.forEach((c, j) => assert.ok(Math.abs(c - w.entities[i].v[j]) <= 1e-12 * Math.max(1, Math.abs(c)), `${i}`))); });
test('§6.1 чего нельзя перенести — названо; нет отображения — отказ с предложением нового мира', () => {
  const r = translateWorld(make(SCENARIOS.lastlight.config()), 'planetary.v1'); assert.ok(r.lost.some((x) => /группы/.test(x))); assert.ok(make(r.config));
  const c = translateWorld(make(SCENARIOS.bigbang.config()), 'planetary.v1'); assert.equal(c.config, null); assert.match(c.ds[0].fix, /новый мир/); assert.deepEqual(targetsOf('cosmic.v1'), []);
});
