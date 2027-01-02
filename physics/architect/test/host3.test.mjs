import test from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../src/runtime/host.js';
import { pairConfig } from '../src/scenarios/catalog.js';
export function host() {
  let clock = 0,
    last;
  const h = createHost({
    post: m => {
      if (m.type === 'reply') last = m;
    },
    now: () => (clock += 1),
  });
  return {
    h,
    ask: (type, q = {}) => {
      h.handle({ type, ...q });
      return last;
    },
  };
}
const config = {
  profile: 'cosmic.v1',
  seed: 'h',
  cosmos: {
    domains: [
      { name: 'A', config: pairConfig() },
      { name: 'B', x: [10, 0, 0], config: pairConfig() },
    ],
    channels: [{ from: 'd1', to: 'd2', kind: 'mass' }],
  },
};
test('исполнитель: область открывается, правки идут внутрь, отмена и счёт правок их видят', () => {
  const { h, ask } = host();
  assert.ok(ask('new', { config }).ok);
  let f = h.frame();
  assert.equal(f.bodies.length, 0);
  assert.equal(f.cosmos.domains.length, 2);
  assert.ok(ask('enter', { id: 'd2' }).ok);
  f = h.frame();
  assert.equal(f.domain, 'd2');
  assert.equal(f.bodies.length, 2);
  assert.ok(f.orbit);
  ask('step', { n: 30 });
  assert.ok(
    ask('command', {
      kind: 'task.start',
      payload: { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } },
    }).ok
  );
  assert.ok(ask('pairSpeed', { factor: 0.8, inCopy: true, tick: 0 }).ok);
  f = h.frame();
  assert.equal(f.branches.length, 2);
  assert.equal(f.branches[1].changes, 1);
  assert.ok(Math.abs(f.orbit.e - 0.36) < 1e-3);
  assert.ok(f.events.every(e => e.domain === 'd2'));
  assert.equal(ask('undo').ok, true);
  ask('enter');
  assert.equal(h.frame().domain, null);
  assert.ok(ask('command', { kind: 'channel.send', payload: { channel: 'k1', amount: 0.1 } }).ok);
  ask('until', { kinds: ['channel.delivered'] });
  for (let i = 0; i < 500 && h.frame().running; i++) h.pump();
  f = h.frame();
  const e = f.events.find(x => x.kind === 'channel.delivered');
  assert.ok(e, f.notice?.message);
  assert.deepEqual(
    ask('explain', { event: e.id }).before.map(x => x.kind),
    ['channel.sent']
  );
  assert.ok(JSON.stringify(ask('series').series).includes('"dom"'));
});
test('T23 исполнитель отдаёт только проекцию опыта', () => {
  const { ask } = host();
  const out = b =>
    [
      ask('lab.new', { config: { a: 'materialism.plain', b, role: 'explorer', seed: '1' } }),
      ask('lab.do', { what: 'act', action: 1 }),
      ask('lab.do', { what: 'probe' }),
      ask('lab.do', { what: 'claim', claim: 'distinguished' }),
    ].map(m => JSON.stringify(m));
  assert.deepEqual(out('dualism.epiphenomenal'), out('dualism.parallel'));
  assert.ok(ask('lab.do', { what: 'claim', claim: 'equivalent' }).lab.claim.right);
  const t = JSON.parse(ask('lab.export').text);
  t.createdAt = '';
  assert.equal(t.format, 'architect.lab');
  assert.equal(ask('inspect', { text: JSON.stringify(t) }).kind, 'lab');
});
