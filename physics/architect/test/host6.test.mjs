// R6 в исполнителе: вход внутрь потомка, порты, просмотр без модуля, досье, расширения из файла.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHost } from '../src/runtime/host.js';
import { nestedConfig, carriersConfig, pairConfig, innerConfig, multiverseConfig } from '../src/scenarios/catalog.js';
import { exampleDossier, exampleGauge, exampleLaw } from '../dev/examples6.mjs';
import { dossierFile } from '../src/io/thesis.js';

const start = () => {
  let last = null,
    out = null,
    t = 0;
  const h = createHost({
    post: m => {
      if (m.type === 'frame') last = m;
      else out = m;
    },
    now: () => t,
  });
  return {
    ask: (type, q = {}) => {
      h.handle({ type, req: 1, ...q });
      return out;
    },
    get f() {
      return last;
    },
  };
};
const html = fs.readFileSync(new URL('fixtures/philosynth-v2.html', import.meta.url), 'utf8');
test('§9.4 внутрь потомка можно войти: его кадр, его события; правка — только через порт', () => {
  const s = start();
  assert.ok(s.ask('new', { config: { ...nestedConfig(), rules: undefined } }).ok);
  s.ask('command', { kind: 'nest.send', payload: { id: 'n0001', text: 'Раз' } });
  s.ask('step', { n: 240 });
  const q = s.f.nested.sims[0];
  assert.ok(q.ticks > 0 && q.left > 0);
  assert.equal(q.world, undefined, 'мир целиком в кадр не идёт');
  assert.ok(s.ask('enter', { id: 'n0001' }).ok);
  assert.equal(s.f.domain, 'n0001');
  assert.deepEqual(
    s.f.bodies.map(b => b.name),
    ['Малое солнце', 'Малая планета']
  );
  assert.ok(s.f.events.length && s.f.events.every(e => e.id.startsWith('n0001:')));
  assert.equal(s.f.where[0].name, 'Малый мир');
  assert.equal(s.f.outer.level, 1);
  assert.equal(
    s.ask('command', { kind: 'body.edit', payload: { id: 'b0001', set: { m: 2 } } }).diagnostics[0].code,
    'nest.closed'
  );
  assert.equal(s.ask('quote', { kind: 'body.edit', payload: {} }).quote.ok, false);
  assert.ok(s.ask('command', { kind: 'body.impulse', payload: { id: 'b0002', j: [0, 0, 1e-6] } }).ok);
  s.ask('enter', { id: null });
  assert.ok(s.f.events.some(e => e.kind === 'nest.pushed'));
  const rows = s.ask('series').series.main.list;
  assert.ok(rows.at(-1).dom.n0001.own.b0002);
});
test('§9.4 потомок внутри области космоса: путь из двух шагов, команда доходит', () => {
  const c = multiverseConfig();
  c.cosmos.domains = [
    { name: 'Область', x: [0, 0, 0], config: { ...nestedConfig(), rules: undefined, scenario: undefined } },
  ];
  c.cosmos.channels = [];
  const s = start();
  const r = s.ask('new', { config: c });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  s.ask('step', { n: 30 });
  assert.ok(s.ask('enter', { id: 'd1/n0001' }).ok);
  assert.equal(s.f.where.length, 2);
  assert.ok(s.ask('command', { kind: 'body.impulse', payload: { id: 'b0002', j: [0, 0, 1e-6] } }).ok);
  s.ask('enter', { id: 'd1' });
  assert.ok(s.f.events.some(e => e.kind === 'nest.pushed'));
  assert.ok(s.ask('command', { kind: 'nest.send', payload: { id: 'n0001', text: 'Раз' } }).ok);
  assert.ok(!s.ask('enter', { id: 'd1/n0009' }).ok);
});
test('§15.3 файл без модуля: смотреть можно, продолжать нельзя, снимок отдаётся тем же', () => {
  const s = start(),
    t = fs.readFileSync('test/fixtures/alien.universe.json', 'utf8'),
    i = s.ask('inspect', { text: t });
  assert.equal(i.kind, 'snapshot');
  assert.ok(i.missing[0].includes('gravity.pairs@99'));
  assert.ok(s.ask('commit').ok);
  assert.equal(s.f.bodies.length, 2);
  assert.ok(s.f.frozen.length);
  for (const [k, q] of [
    ['play', { on: true }],
    ['step', { n: 1 }],
    ['command', { kind: 'param.set', payload: { name: 'G', value: 2 } }],
    ['fork', { tick: 0 }],
    ['export', { what: 'experiment' }],
  ])
    assert.equal(s.ask(k, q).diagnostics[0].code, 'module.missing', k);
  assert.equal(s.f.tick, 0);
  const back = JSON.parse(s.ask('export', { what: 'universe' }).text);
  assert.equal(back.world.rules['gravity.pairs'], 99);
  assert.equal(back.worldHash, JSON.parse(t).worldHash);
  assert.ok(s.ask('new', { config: pairConfig() }).ok);
  assert.equal(s.f.frozen, null);
  assert.ok(s.ask('step', { n: 1 }).ok);
});
test('§15.3 расширение из файла: сводка до установки; закон — в новой ветви; выключить — вернуть прежнее', () => {
  const s = start();
  s.ask('new', { config: pairConfig() });
  s.ask('step', { n: 100 });
  const i = s.ask('inspect', { text: JSON.stringify(exampleLaw) });
  assert.equal(i.kind, 'extension');
  assert.deepEqual(i.info.writes, [['acceleration', 'L/T²']]);
  assert.ok(!s.ask('command', { kind: 'law.install', payload: { def: exampleLaw } }).ok);
  assert.ok(
    s.ask('fork', { tick: 0, name: 'С трением', commands: [{ kind: 'law.install', payload: { def: exampleLaw } }] }).ok
  );
  assert.equal(s.f.laws[0].id, 'drag.quadratic');
  s.ask('step', { n: 100 });
  assert.ok(s.ask('command', { kind: 'gauge.add', payload: { def: exampleGauge } }).ok);
  s.ask('step', { n: 200 });
  assert.ok(s.f.gauges[0].log.length >= 1);
  assert.equal(s.ask('inspect', { text: JSON.stringify({ ...exampleLaw, script: 'x' }) }).ok, false);
});
test('T34 досье в исполнителе: документ → формализации → опыт с экрана → файл и возврат', () => {
  const s = start();
  s.ask('new', { config: pairConfig() });
  const i = s.ask('inspect', { text: html });
  assert.equal(i.kind, 'thesis');
  assert.equal(i.info.theses, 10);
  s.ask('commit');
  assert.equal(s.f.thesis.concept, 'PS-6933-6RIK');
  const add = (kind, q) => assert.ok(s.ask('thesis.edit', { kind, q }).ok);
  add('rule.add', { id: 'r1', title: 'Пара', config: pairConfig() });
  for (const x of ['Первое', 'Второе'])
    add('form.add', {
      thesis: 'О-1',
      rule: 'r1',
      title: x,
      interpretation: x,
      expected: { metric: 'e', op: '<=', value: 0.02, at: 1 },
    });
  assert.equal(s.ask('thesis.record', {}).diagnostics[0].code, 'thesis.world');
  assert.ok(s.ask('thesis.open', { thesis: 'О-1', form: 'f2' }).ok);
  s.ask('step', { n: 300 });
  const r = s.ask('thesis.record', { note: 'с экрана' });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.equal(r.experiment.verdict, 'fits');
  assert.equal(r.experiment.tick, 240);
  assert.equal(r.experiment.edited, false);
  const text = s.ask('thesis.file').text,
    back = s.ask('thesis.attach', { text: html }).text;
  assert.ok(text.includes('PS-6933-6RIK'));
  s.ask('thesis.drop');
  s.ask('inspect', { text: back });
  s.ask('commit');
  const d = s.ask('thesis.get').dossier;
  assert.deepEqual(
    d.theses[0].forms.map(f => f.interpretation),
    ['Первое', 'Второе']
  );
  assert.equal(d.experiments.length, 1);
  const saved = s.ask('export', { what: 'experiment', title: 'x' }).text;
  s.ask('thesis.drop');
  s.ask('inspect', { text: saved });
  s.ask('commit');
  assert.equal(s.ask('thesis.get').dossier.experiments.length, 1, 'досье лежит в файле опыта');
  assert.equal(
    s.ask('thesis.attach', { text: html.replaceAll('PS-6933-6RIK', 'PS-1') }).diagnostics[0].code,
    'philosynth.other'
  );
  const other = JSON.stringify(dossierFile(exampleDossier()));
  assert.equal(s.ask('inspect', { text: other }).info.experiments, 2);
});
test('§9.4, 10.1 внутренний наблюдатель видит свой вложенный мир и ничего чужого', () => {
  const c = innerConfig();
  c.params = { ...c.params, nesting: 'on' };
  c.society.groups.forEach(g => {
    g.tech = ['writing', 'optics', 'power', 'radio', 'physics', 'computing'];
    g.energy = 200;
  });
  const s = start(),
    r = s.ask('new', { config: c });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.ok(s.f.inner.deeds.includes('nest') && !s.f.inner.deeds.includes('speak'));
  assert.ok(
    s.ask('command', { kind: 'group.order', payload: { id: 'self', deed: 'nest', args: { template: 'people' } } }).ok
  );
  s.ask('step', { n: 200 });
  assert.equal(s.f.inner.nested.sims.length, 1);
  assert.ok(s.f.inner.deeds.includes('speak'));
  assert.ok(s.f.events.some(e => e.kind === 'nest.created'));
  assert.ok(!/[bgn]\d{4}/.test(JSON.stringify({ ...s.f, tasks: [], branches: [] })), 'настоящих ID в кадре нет');
  assert.equal(s.f.nested, undefined);
});
test('§9.4 другие носители в кадре: приход, расход, возраст', () => {
  const s = start();
  s.ask('new', { config: carriersConfig() });
  s.ask('step', { n: 48 });
  assert.equal(s.f.exotic.length, 3);
  for (const q of s.f.exotic) assert.ok(q.income > 0 && q.spend > 0 && Math.abs(q.age - 0.2) < 1e-9);
});
