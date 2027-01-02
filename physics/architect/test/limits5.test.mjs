// Пределы большой серии во время счёта (§12.3): время устройства и число сбоев.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../src/runtime/host.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';

function open() {
  let clock = 0,
    last = null,
    frame = null;
  const host = createHost({
    post: m => {
      if (m.type === 'reply') last = m;
      else frame = m;
    },
    now: () => (clock += 0.5),
  });
  const ask = (type, data = {}) => {
    host.handle({ type, req: 1, ...data });
    return last;
  };
  return {
    ask,
    pump: ms => {
      clock += ms;
      host.pump();
      frame = host.frame();
      return frame;
    },
  };
}
test('§12.3 предел времени устройства останавливает серию; готовые строки целы, остальные отмечены отдельно и в доли не входят', () => {
  const s = open();
  s.ask('new', { config: SCENARIOS.genesis.config() });
  assert.ok(
    s.ask('batch.start', {
      axes: [{ name: 'lambda0', values: [0, 1] }],
      seeds: 60,
      horizon: 20,
      event: 'life.origin',
      seconds: 1,
    }).ok
  );
  let f;
  for (let i = 0; i < 4000 && !(f = s.pump(1)).batch.closed; i++);
  assert.match(f.batch.closed, /время/i);
  assert.ok(f.batch.finished);
  const sum = f.batch.summary;
  assert.ok(sum.reduce((n, x) => n + x.stopped, 0) > 0);
  assert.equal(
    sum.reduce((n, x) => n + x.n + x.stopped + x.errors, 0),
    120
  );
  for (const x of sum) assert.ok(x.n <= 60 && (x.n || x.share === null));
  const rows = s.ask('batch.rows').rows;
  for (const r of rows.filter(q => q.outcome === 'stopped')) {
    assert.equal(r.t, null);
    assert.equal(r.hash, null);
  }
});
test('§12.3 предел памяти проверяется до запуска: отказ называет оценку', () => {
  const s = open();
  s.ask('new', { config: SCENARIOS.starless.config() });
  const r = s.ask('batch.start', { axes: [], seeds: 2, horizon: 1, event: 'structure.halo', memory: 1, threads: 4 });
  assert.equal(r.ok, false);
  assert.equal(r.diagnostics[0].path, 'memory');
  assert.match(r.diagnostics[0].message, /МиБ/);
});
