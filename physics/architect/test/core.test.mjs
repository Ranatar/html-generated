// Внутренние проверки реализации — в дополнение к независимым spec-*.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256 } from '../src/core/sha256.js';
import { philox } from '../src/core/philox.js';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run, step } from '../src/core/step.js';
import { pairConfig } from '../src/scenarios/catalog.js';
import { elements } from '../src/systems/orbit.js';
import { drift, createRecorder } from '../src/history/recorder.js';
import { createTimeline, advance, fork, worldAt } from '../src/history/timeline.js';
import { num, parseNum } from '../src/ui/dom.js';
import { createHost } from '../src/runtime/host.js';
import { experimentFile, readFile } from '../src/io/files.js';
import { hashOf } from '../src/core/canon.js';

test('SHA-256 совпадает с системной на строках всех длин до 200', () => {
  for (let n = 0; n < 200; n++) {
    const s = 'я'.repeat(n % 7) + 'a'.repeat(n);
    assert.equal(sha256(s), createHash('sha256').update(s).digest('hex'));
  }
});
test('Philox4x32-10: три эталона Random123', () => {
  const hex = a => a.map(x => x.toString(16).padStart(8, '0')).join(' ');
  const F = 0xffffffff;
  assert.equal(hex(philox(0, 0, 0, 0, 0, 0)), '6627e8d5 e169c58d bc57ac4c 9b00dbd8');
  assert.equal(hex(philox(F, F, F, F, F, F)), '408f276d 41c83b0e a20bc7c6 6d5451fd');
  assert.equal(
    hex(philox(0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344, 0xa4093822, 0x299f31d0)),
    'd16cfe09 94fdcceb 5001e420 24126ea1'
  );
});
test('сближение: вытянутая орбита e = 0,99 сохраняет энергию и большую полуось', () => {
  const c = pairConfig({ speedFactor: 0.1, radii: [0, 0] });
  const w = createWorld(c).world,
    a0 = elements(w.entities[0], w.entities[1], 1).semiMajor;
  const r = run(w, 2400);
  assert.ok(r.ok, r.diagnostics[0]?.message);
  assert.ok(Math.abs(drift(r.world).energyError) < 1e-2, String(drift(r.world).energyError));
  assert.ok(Math.abs(elements(r.world.entities[0], r.world.entities[1], 1).semiMajor / a0 - 1) < 1e-2);
});
test('удар в лоб двух точечных масс останавливает мир, а не портит энергию молча', () => {
  const w = createWorld(pairConfig({ speedFactor: 0, radii: [0, 0] })).world,
    r = run(w, 2400);
  if (r.ok) assert.ok(Math.abs(drift(r.world).energyError) < 0.1);
  else assert.match(r.diagnostics[0].code, /balance|coincident|range/);
});
test('ряды: добавка к уже полученному равна полному ряду', () => {
  let w = createWorld(pairConfig()).world;
  const rec = createRecorder(w);
  let have,
    list = [];
  for (let i = 0; i < 20000; i++) {
    w = step(w).world;
    rec.sample(w);
    if (i % 777 === 0 || i === 19999) {
      const s = rec.since(have);
      list = s.full ? [...s.list] : list.filter(x => x.tick < have.tick).concat(s.list);
      have = { stride: s.stride, tick: list[list.length - 1].tick };
    }
  }
  assert.deepEqual(
    list.map(s => s.tick),
    rec.list().map(s => s.tick)
  );
  assert.ok(list.length <= 2049);
});
test('ветвь ветви: точка до развилки принадлежит предку, прошлое совпадает', () => {
  const tl = createTimeline(createWorld(pairConfig()).world);
  advance(tl, 3000);
  fork(tl, { tick: 2000 });
  advance(tl, 500);
  const b = fork(tl, { tick: 1000 });
  assert.equal(b.parent, 'main');
  assert.equal(physicalHash(worldAt(tl, 'v01', 700)), physicalHash(worldAt(tl, 'main', 700)));
});
test('длинный опыт открывается со снимка с пометкой «не проверен»', () => {
  const tl = createTimeline(createWorld(pairConfig()).world);
  advance(tl, 100);
  const f = JSON.parse(JSON.stringify(experimentFile(tl)));
  f.branches[0].head.tick = f.branches[0].head.world.tick = 1e12;
  f.branches[0].head.hash = physicalHash(f.branches[0].head.world);
  const { contentHash, createdAt, ...body } = f;
  const text = JSON.stringify({ ...body, contentHash: hashOf(body), createdAt });
  assert.ok(contentHash);
  assert.equal(readFile(text).kind, 'experiment');
  let clock = 0,
    last;
  const host = createHost({
    post: m => {
      if (m.type === 'reply') last = m;
    },
    now: () => (clock += 1),
  });
  host.handle({ type: 'inspect', text });
  assert.equal(last.pending, true);
  host.pump();
  host.handle({ type: 'inspection' });
  assert.ok(last.pending && last.progress.total >= 1e12);
  host.handle({ type: 'commit' });
  assert.equal(last.report[0].match, null);
  host.handle({ type: 'step', n: 1 });
  assert.equal(last.ok, true);
  assert.equal(host.frame().tick, 1e12 + 1);
  host.handle({ type: 'seek', tick: 5 });
  assert.equal(last.ok, false);
});
test('числа интерфейса: запись и чтение взаимны', () => {
  for (const x of [0, 0.8, -1.5, 1e-9, -2.5e-12, 3.25e9, 123456])
    assert.ok(Math.abs(parseNum(num(x, 6)) - x) <= Math.abs(x) * 5e-3, num(x, 6));
  assert.ok(Number.isNaN(parseNum('абв')));
  assert.ok(Number.isNaN(parseNum('')));
});
