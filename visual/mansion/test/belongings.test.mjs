import test from 'node:test';
import assert from 'node:assert/strict';
import { BELONGINGS, FIXTURES, KEEPERS_COUNT } from '../src/story/belongings.js';
import { HANDS, DOCS } from '../src/story/texts.js';
import { belongingMesh, BELONGING_KINDS, FIXTURE_KINDS } from '../src/build/belongings.js';
import { placeBelongings, fixtures } from '../src/rooms/belongings-place.js';
import { zoneById } from '../src/core/house.js';
import { MATERIALS } from '../src/core/materials.js';

const OWNERS = new Set([...Object.keys(HANDS), 'colonel', 'visitor', null, undefined]);
const DOC_IDS = new Set(DOCS.map(d => d.id));
const until = o => {
  const y = HANDS[o] && HANDS[o].years.match(/(\d{4})\s*$/);
  return y ? +y[1] : 2100;
};
const conds = b => [b.hidden, ...(b.extra || []).map(e => e.when)].filter(Boolean);

test('вещи хранителей: уникальные id, известные владельцы, годы не позже срока хранителя', () => {
  const ids = new Set();
  for (const b of BELONGINGS) {
    assert.ok(!ids.has(b.id), 'повтор ' + b.id);
    ids.add(b.id);
    assert.ok(OWNERS.has(b.owner), b.id + ': владелец ' + b.owner);
    assert.ok(zoneById[b.zone], b.id + ': зона ' + b.zone);
    assert.ok(BELONGING_KINDS.includes(b.kind), b.id + ': вид ' + b.kind);
    assert.ok(b.title && b.text, b.id + ': нет названия или текста');
    if (b.year && b.owner) assert.ok(b.year <= until(b.owner), `${b.id}: ${b.year} позже срока ${b.owner}`);
  }
  assert.equal(BELONGINGS.length, 59);
  assert.equal(KEEPERS_COUNT, 7);
});

test('условия вещей ссылаются на существующие записи и вещи', () => {
  const ids = new Set(BELONGINGS.map(b => b.id));
  for (const b of BELONGINGS)
    for (const c of conds(b)) {
      const [k, v] = c.split(':');
      assert.ok(['doc', 'seen', 'palace', 'rows', 'done', 'visits'].includes(k), `${b.id}: условие ${c}`);
      if (k === 'doc') assert.ok(DOC_IDS.has(v), `${b.id}: нет записи ${v}`);
      if (k === 'seen') assert.ok(ids.has(v), `${b.id}: нет вещи ${v}`);
      if (k === 'visits') assert.ok(+v > 0, `${b.id}: ${c}`);
    }
  assert.equal(BELONGINGS.filter(b => b.gives === 'clock-key').length, 1, 'ключ от часов — ровно один');
});

test('все вещи и подставки собираются без вырожденных нормалей и с известными материалами', () => {
  for (const kind of [...BELONGING_KINDS, ...FIXTURE_KINDS]) {
    const sample = BELONGINGS.find(b => b.kind === kind);
    const bs = belongingMesh(kind, (sample && sample.opt) || {});
    assert.ok(bs.length, kind + ': пусто');
    for (const b of bs) {
      assert.ok(MATERIALS[b.mat], `${kind}: материал ${b.mat}`);
      for (let i = 0; i < b.nor.length; i += 3) {
        const l = Math.hypot(b.nor[i], b.nor[i + 1], b.nor[i + 2]);
        assert.ok(Math.abs(l - 1) < 0.02, `${kind}: нормаль ${l}`);
      }
      for (const x of b.pos) assert.ok(Number.isFinite(x), kind + ': NaN в вершинах');
    }
  }
});

test('вещи стоят в своих зонах, подставки на месте', () => {
  const placed = placeBelongings();
  assert.equal(placed.length, BELONGINGS.length);
  for (const b of placed) {
    const z = zoneById[b.zone],
      [x0, z0, x1, z1] = z.rect;
    assert.ok(b.pos.every(Number.isFinite) && Number.isFinite(b.yaw), b.id + ': нет места');
    assert.ok(
      b.pos[0] > x0 - 0.05 && b.pos[0] < x1 + 0.05 && b.pos[2] > z0 - 0.05 && b.pos[2] < z1 + 0.05,
      `${b.id} вне зоны ${b.zone}: ${b.pos}`
    );
  }
  assert.equal(fixtures().length, Object.keys(FIXTURES).length);
});
