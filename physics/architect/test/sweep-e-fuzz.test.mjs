// Случайный прогон, в котором смешаны команды всех выпусков. FUZZ=30 — длиннее.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step } from '../src/core/step.js';
import { clone, dirty, make, mixedCosmos, order, reload, rich, rng } from './sweep-e-kit.mjs';
import { command, tools } from './sweep-e-commands.mjs';

const RUNS = Number(process.env.FUZZ ?? 3),
  FROM = Number(process.env.SEED ?? 1);
const names = c =>
  c.kind === 'batch'
    ? c.payload.commands.flatMap(names)
    : c.kind === 'domain.command'
      ? ['domain.command', ...names(c.payload.command)]
      : [c.kind];
function attack(config, seed, rounds, tally) {
  const t = tools(rng(seed * 7919)),
    log = [];
  let a = make(config),
    b = a,
    last = '';
  const same = at => {
    assert.equal(physicalHash(b), physicalHash(a), `${at}: мир после файла разошёлся`);
    const d = dirty(a);
    assert.equal(d, null, `${at}: ${d}`);
  };
  for (let i = 0; i < rounds && !a.halted; i++) {
    const todo = t.int(1, 3);
    for (let k = 0; k < todo; k++) {
      const c = command(t, a),
        cmd = order(a, c.kind, c.payload, a.tick + (t.yes(0.2) ? t.int(1, 6) : 0)),
        at = `зерно ${seed}, такт ${a.tick}: ${names(c)} ${JSON.stringify(c.payload).slice(0, 160)}`,
        h = physicalHash(a);
      last = at;
      let r, q;
      try {
        r = apply(a, [cmd]);
        q = apply(b, [clone(cmd)]);
      } catch (e) {
        assert.fail(`${at} — исключение ${e.stack.split('\n').slice(0, 3).join(' ')}`);
      }
      assert.equal(physicalHash(a), h, `${at}: исходный мир изменён`);
      assert.deepEqual(q.accepted, r.accepted, `${at}: после файла другой ответ`);
      if (!r.accepted.length) assert.equal(physicalHash(r.world), h, `${at}: отказ изменил мир`);
      else {
        log.push({ issued: a.tick, cmd });
        for (const n of names(c)) tally.set(n, (tally.get(n) ?? 0) + 1);
      }
      a = r.world;
      b = q.world;
      same(at);
    }
    const n = t.int(1, 10);
    for (let k = 0; k < n && !a.halted; k++) {
      const at = `зерно ${seed}, такт ${a.tick}, после «${last}»`;
      let p, q;
      try {
        p = step(a);
        q = step(b);
      } catch (e) {
        assert.fail(`${at}: шаг — исключение ${e.stack.split('\n').slice(0, 4).join(' ')}`);
      }
      assert.deepEqual(clone(q.events), clone(p.events), `${at}: события после файла другие`);
      a = p.world;
      b = q.world;
      for (const e of p.events) tally.set('!' + e.kind, (tally.get('!' + e.kind) ?? 0) + 1);
      same(at);
    }
    try {
      b = reload(a, i % 3 === 0 && 'кроме сетки'); /* сетка без origin после grid.disturb — отдельный тест */
    } catch (e) {
      assert.fail(`зерно ${seed}, такт ${a.tick}, после «${last}»: ${e.message}`);
    }
  }
  let z = make(config);
  for (const c of log) {
    while (z.tick < c.issued && !z.halted) z = step(z).world;
    z = apply(z, [clone(c.cmd)]).world;
  }
  while (z.tick < a.tick && !z.halted) z = step(z).world;
  assert.equal(physicalHash(z), physicalHash(a), `зерно ${seed}: повтор журнала с начала разошёлся`);
  return { a, log };
}
const report = fails => `провалов ${fails.length}:\n${fails.slice(0, 8).join('\n')}`;
for (const [name, config, rounds, need] of [
  ['мир с телами', () => rich(), 30, 45],
  ['космос с областями', () => mixedCosmos(), 16, 25],
])
  test(`§14.2 случайные команды R1–R6 вместе: ${name} — без исключений, NaN, −0; файл по схеме и с тем же будущим`, () => {
    const fails = [],
      tally = new Map();
    for (let s = FROM; s < FROM + RUNS; s++)
      try {
        attack(config(), s, rounds, tally);
      } catch (e) {
        fails.push(e.message.split('\n')[0].slice(0, 700));
      }
    if (process.env.TALLY)
      console.log(
        [...tally]
          .sort()
          .map(x => x.join(':'))
          .join(' ')
      );
    assert.deepEqual(fails, [], report(fails));
    assert.ok(
      [...tally.keys()].filter(k => k[0] !== '!').length >= need * Math.min(1, RUNS / 3),
      `видов команд принято ${tally.size}`
    );
  });
export { attack };
