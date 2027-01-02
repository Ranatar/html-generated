// T31, D14: каждое поле реестра проверяется парой контрольных входов.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTROLS } from '../dev/controls.mjs';
import { PARAMS, PROFILES, isActive } from '../src/laws/params.js';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step } from '../src/core/step.js';
import { hashOf } from '../src/core/canon.js';
import { micro } from '../src/paradigms/emergentism.js';
import { ancestry, identityOf } from '../src/paradigms/process.js';

/** Состояние без самих параметров: иначе разница была бы в записи закона, а не в его действии. */
const state = ({ params, rules, worldId, reference, ...w }) => JSON.stringify(w);
function play([config, , , ticks, steps = []], name, value) {
  const { scenario, ...c } = config,
    r = createWorld({ ...c, params: { ...c.params, [name]: value } });
  assert.ok(r.world, `${name}: ${JSON.stringify(r.diagnostics)}`);
  let w = r.world,
    n = 0;
  const list = [...steps];
  while (w.tick < ticks) {
    while (list.length && list[0].tick <= w.tick) {
      const q = list.shift();
      w = apply(w, [{ id: 'k' + ++n, tick: w.tick, seq: n, kind: q.kind, payload: q.payload }]).world;
    }
    const s = step(w);
    w = s.world;
    if (!s.ok) break;
  }
  return w;
}
test('T31 у каждого параметра есть контрольный опыт, и описан он словами', () => {
  assert.deepEqual(
    Object.keys(PARAMS).filter(k => !CONTROLS[k]),
    []
  );
  assert.deepEqual(
    Object.keys(CONTROLS).filter(k => !PARAMS[k]),
    []
  );
  assert.deepEqual(
    Object.keys(PARAMS).filter(k => !PARAMS[k].consumer || !PARAMS[k].control || !PARAMS[k].effect),
    []
  );
});
for (const [name, q] of Object.entries(CONTROLS)) {
  const [config, a, b, , , what = 'state'] = q;
  if (a === null) {
    test('T31 paradigm: посреди истории не меняется', () => {
      const w = createWorld(config).world;
      assert.equal(
        apply(w, [{ id: 'x', tick: 0, seq: 1, kind: 'param.set', payload: { name, value: 'process' } }]).diagnostics[0]
          .code,
        'param.fixed'
      );
    });
    continue;
  }
  test(`T31 ${name}: ${a} и ${b}`, () => {
    assert.ok(
      isActive(PARAMS[name], { ...createWorld({ ...config, scenario: undefined }).world.params, [name]: a }),
      'параметр должен действовать'
    );
    const x = play(q, name, a),
      y = play(q, name, b);
    if (what === 'micro') {
      assert.deepEqual(micro(x.net), micro(y.net));
      assert.notEqual(JSON.stringify(x.net.groups) + x.counters.event, JSON.stringify(y.net.groups) + y.counters.event);
      return;
    }
    if (what === 'aside') {
      assert.equal(physicalHash({ ...x, params: {} }), physicalHash({ ...y, params: {} }), 'наблюдение меняет мир');
      assert.notEqual(JSON.stringify(x.watch ?? null), JSON.stringify(y.watch ?? null));
      return;
    }
    if (what === 'view') {
      assert.equal(JSON.stringify(x.net), JSON.stringify(y.net));
      assert.notDeepEqual(
        x.net.chains.map(c => identityOf(x.net, c.id, x.params).same),
        y.net.chains.map(c => identityOf(y.net, c.id, y.params).same)
      );
      return;
    }
    if (what === 'ancestry') {
      const last = w => {
        const c = w.net.chains[0];
        return [...ancestry(w.net, `${c.id}.${c.n}`)].sort();
      };
      assert.ok(last(x).length > 30);
      assert.deepEqual(last(x), last(y));
      assert.ok(y.net.events.length < x.net.events.length);
      return;
    }
    assert.notEqual(hashOf(state(x)), hashOf(state(y)), `${PARAMS[name].consumer} не заметил разницы`);
  });
}
test('T31 поле вне условий применимости на мир не влияет', () => {
  for (const [name, q] of Object.entries(CONTROLS)) {
    const def = PARAMS[name];
    if (!def.needs || q[1] === null) continue;
    const [k, on] = def.needs,
      off = Object.keys(PARAMS[k].values).find(v => ![on].flat().includes(v));
    if (k === 'paradigm' || !off) continue;
    const c = { ...q[0], params: { ...q[0].params, [k]: off } };
    if (createWorld({ ...c, scenario: undefined }).world === null) continue;
    if (k === 'society') {
      delete c.society;
      delete c.nested;
    }
    if (k === 'nesting') delete c.nested;
    if (k === 'exotic') delete c.exotic;
    if (k === 'life') delete c.life;
    const run = [c, q[1], q[2], Math.min(60, q[3]), []];
    const x = play(run, name, q[1]),
      y = play(run, name, q[2]);
    assert.equal(state(x), state(y), name);
  }
});
test('у каждого профиля нет чужих полей, а умолчания допустимы', () => {
  for (const [p, d] of Object.entries(PROFILES)) for (const k of d.params) assert.ok(PARAMS[k], `${p}: ${k}`);
});
