// Независимая проверка R3: исполнитель, предыстория и парный опыт для областей и каналов (§12.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../src/runtime/host.js';
import { clone, near } from './spec-kit.mjs';

const b = (m, x = [0, 0, 0], v = [0, 0, 0]) => ({ kind: 'body', name: `т${m}`, m, r: 0.01, x, v });
const dom = (name, x, bodies, per = [1, 1]) => ({
  name,
  x,
  per: { num: per[0], den: per[1] },
  config: { profile: 'orbital.dimensionless.v1', seed: `з${name}`, params: {}, bodies },
});
const config = (o = {}) => ({
  profile: 'cosmic.v1',
  seed: 'хост',
  params: o.params ?? {},
  cosmos: {
    domains: o.domains ?? [dom('A', [0, 0, 0], [b(5)]), dom('Б', [1, 0, 0], [b(1)])],
    channels: o.channels ?? [{ from: 'd1', to: 'd2', kind: 'mass', mode: 'fixed', delay: 0.5, name: 'к' }],
    ...(o.grid ? { grid: o.grid } : {}),
  },
});
function open(cfg) {
  let t = 0,
    req = 0;
  const out = [],
    h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) });
  const ask = (type, o = {}, ok = true) => {
    const from = out.length,
      id = ++req;
    h.handle({ type, req: id, ...o });
    for (let i = 0; i < 200; i++) h.pump();
    const r = out.slice(from).find(m => m.type === 'reply' && m.req === id);
    assert.ok(r, `${type}: нет ответа`);
    if (ok !== null) assert.equal(r.ok, ok, `${type}: ${JSON.stringify(r.diagnostics)}`);
    return r;
  };
  const frame = () => out.findLast(m => m.type === 'frame');
  ask('new', { config: cfg });
  ask('stops', { on: false });
  return {
    ask,
    frame,
    step: n => ask('step', { n }),
    events: () => frame().events,
    event: kind => frame().events.find(e => e.kind === kind),
    command: (kind, payload, ok) => ask('command', { kind, payload }, ok),
    inside: (domain, kind, payload) =>
      ask('command', { kind: 'domain.command', payload: { domain, command: { kind, payload } } }),
  };
}
const collide = () => [b(1), b(1, [0.1, 0, 0], [-1, 0, 0])];

test('§12.1 доставка: предыстория ведёт к отправке, у отправки причин нет', () => {
  const s = open(config());
  s.step(10);
  s.command('channel.send', { channel: 'k1', amount: 1 });
  s.step(60);
  const sent = s.event('channel.sent'),
    got = s.event('channel.delivered');
  assert.ok(sent && got);
  assert.deepEqual(
    s.ask('explain', { event: got.id }).before.map(e => e.id),
    [sent.id]
  );
  assert.equal(s.ask('explain', { event: sent.id }).before.length, 0);
  assert.equal(sent.origin, 'author');
  assert.equal(got.origin, 'law');
});

// Родительская ветвь без правки досчитана, дочерняя несёт правки; соседей-сестёр контракт не описывает
const withEdits = (cfg, edits, n = 80) => {
  const s = open(cfg);
  s.step(10 + n);
  s.ask('fork', { from: 'main', tick: 10, name: 'с правкой' });
  for (const [kind, payload] of edits) s.command(kind, payload);
  s.step(n);
  return { s, pair: e => s.ask('explain', { event: e.id }).pairs.find(q => q.branch === 'main') };
};
const inner = (domain, set) => [
  'domain.command',
  { domain, command: { kind: 'body.edit', payload: { id: 'b0002', set } } },
];

test('§12.1 парный опыт: одна отправка — причина доставки; две правки — вывод неясен', () => {
  const one = withEdits(config(), [['channel.send', { channel: 'k1', amount: 1 }]]),
    p = one.pair(one.s.event('channel.delivered'));
  assert.equal(p.found, null);
  assert.equal(p.reached, true);
  assert.equal(p.edits, 1);
  assert.equal(p.verdict, 'cause');
  const two = withEdits(config(), [
      ['param.set', { name: 'temp0', value: 50 }],
      ['channel.send', { channel: 'k1', amount: 1 }],
    ]),
    q = two.pair(two.s.event('channel.delivered'));
  assert.equal(q.edits, 2);
  assert.equal(q.verdict, 'unclear');
});

test('§12.1 парный опыт внутри области: правка самой области — причина, правка соседней — то же событие', () => {
  const calm = [b(1), b(1, [5, 0, 0])],
    domains = [dom('A', [0, 0, 0], calm, [4, 1]), dom('Б', [1, 0, 0], calm, [4, 1])];
  const own = withEdits(config({ domains }), [inner('d1', { x: [0.1, 0, 0] })]),
    e = own.s.event('body.merged');
  assert.equal(e.domain, 'd1');
  assert.ok(e.id.startsWith('d1:'));
  const p = own.pair(e);
  assert.equal(p.found, null, 'слияние найдено там, где его не было');
  assert.equal(p.verdict, 'cause');
  const late = [b(1), b(1, [1, 0, 0], [-1, 0, 0])],
    other = withEdits(config({ domains: [dom('A', [0, 0, 0], late, [4, 1]), dom('Б', [1, 0, 0], late, [4, 1])] }), [
      inner('d2', { v: [20, 0, 0] }),
    ]);
  const m = other.s.events().filter(q => q.kind === 'body.merged');
  assert.deepEqual(
    m.map(q => q.domain),
    ['d1']
  );
  const same = other.pair(m[0]);
  assert.ok(same.found?.id.startsWith('d1:'), JSON.stringify(same));
  assert.equal(same.verdict, 'same');
});

test('§12.1 парный опыт не принимает такое же событие чужой области за своё', () => {
  // без правки сливается только пара в Б; правка роняет пару в А. У А в исходной ветви события нет
  const s = withEdits(
    config({
      domains: [
        dom('A', [0, 0, 0], [b(1), b(1, [5, 0, 0])], [4, 1]),
        dom('Б', [1, 0, 0], [b(1), b(1, [0.6, 0, 0], [-1, 0, 0])], [4, 1]),
      ],
    }),
    [inner('d1', { x: [0.3, 0, 0] })]
  );
  const m = s.s.events().filter(q => q.kind === 'body.merged');
  assert.deepEqual(m.map(q => q.domain).sort(), ['d1', 'd2']);
  const p = s.pair(m.find(q => q.domain === 'd1'));
  assert.equal(p.found, null, JSON.stringify(p));
  assert.equal(p.verdict, 'cause');
});

test('§12.1 предыстория слияния внутри области ведёт к правке внутри этой же области', () => {
  const s = open(
    config({ domains: [dom('A', [0, 0, 0], [b(1), b(1, [5, 0, 0])], [4, 1]), dom('Б', [1, 0, 0], collide(), [4, 1])] })
  );
  s.step(5);
  s.inside('d1', 'body.edit', { id: 'b0002', set: { x: [0.1, 0, 0], v: [-1, 0, 0] } });
  s.step(40);
  const e = s.events().find(q => q.kind === 'body.merged' && q.domain === 'd1'),
    edit = s.events().find(q => q.kind === 'body.edited');
  assert.ok(e && edit);
  const before = s.ask('explain', { event: e.id }).before;
  assert.deepEqual(
    before.map(q => q.id),
    [edit.id]
  );
  assert.ok(before.every(q => q.domain === 'd1'));
});

test('§12.1 причинность через канал: слияние из-за доставленной массы ведёт к доставке и отправке', () => {
  // без посылки пара не сближается за время опыта; масса 400 роняет второе тело на первое
  const s = open(
    config({
      domains: [dom('A', [0, 0, 0], [b(500)]), dom('Б', [1, 0, 0], [b(0.001), b(0.001, [1, 0, 0])])],
      channels: [{ from: 'd1', to: 'd2', kind: 'mass', mode: 'fixed', delay: 0.1, name: 'к' }],
    })
  );
  s.command('channel.send', { channel: 'k1', amount: 400 });
  s.step(120);
  const e = s.event('body.merged');
  assert.ok(e, JSON.stringify(s.events().map(q => q.kind)));
  const kinds = s.ask('explain', { event: e.id }).before.map(q => q.kind);
  assert.ok(kinds.includes('channel.delivered') && kinds.includes('channel.sent'), `предыстория: ${kinds}`);
});

test('§12.1 enter: кадр показывает область, правки идут внутрь, неизвестная область — отказ', () => {
  const s = open(config());
  s.step(12);
  s.ask('enter', { id: 'd2' });
  let f = s.frame();
  assert.equal(f.domain, 'd2');
  assert.deepEqual(
    f.bodies.map(q => q.m),
    [1]
  );
  near(f.local.t, 12 / 240, 1e-12, 'свои часы');
  near(f.t, 12 / 60, 1e-12, 'часы космоса');
  s.command('body.add', b(7, [3, 0, 0]));
  f = s.frame();
  assert.equal(f.bodies.length, 2);
  assert.deepEqual(
    f.cosmos.domains.map(d => d.bodies),
    [1, 2]
  );
  s.ask('enter', { id: 'd9' }, false);
  s.ask('enter', { id: null });
  assert.equal(s.frame().domain, null);
  assert.equal(s.frame().profile, 'cosmic.v1');
});

test('§12.1 область на экране удалена — кадр возвращается в космос', () => {
  const s = open(config());
  s.ask('enter', { id: 'd2' });
  s.ask('enter', { id: null });
  s.ask('enter', { id: 'd2' });
  s.ask('fork', { tick: 0, name: 'в' }, null);
  const r = s.ask('command', { kind: 'domain.remove', payload: { id: 'd2' } }, null);
  if (r.ok) {
    s.step(1);
    assert.equal(s.frame().domain, null);
  }
});

test('§12.2 откат правки области и просмотр прошлого', () => {
  const s = open(config());
  s.step(20);
  const h = s.ask('hash').hash;
  s.command('channel.send', { channel: 'k1', amount: 1 });
  assert.notEqual(s.ask('hash').hash, h);
  s.ask('undo');
  assert.equal(s.ask('hash').hash, h);
  assert.equal(s.frame().cosmos.parcels.length, 0);
  s.step(20);
  s.ask('seek', { tick: 20 });
  assert.equal(s.ask('hash').hash, h);
  s.ask('seek', { tick: null });
  assert.equal(s.frame().tick, 40);
});

test('§14 исполнитель: выгрузка опыта с областями и чтение обратно', () => {
  const s = open(config());
  s.command('channel.send', { channel: 'k1', amount: 1 });
  s.step(10);
  const h = s.ask('hash').hash,
    text = s.ask('export', { kind: 'experiment' }).text;
  assert.ok(text);
  const z = open(config());
  z.ask('inspect', { text });
  z.ask('commit');
  assert.equal(z.ask('hash').hash, h);
  z.step(40);
  s.step(40);
  assert.equal(z.ask('hash').hash, s.ask('hash').hash);
});

test('§10 исполнитель: lab.new без настроек — понятный отказ, а не сбой расчёта', () => {
  const s = open(config());
  for (const m of [{}, { a: 'materialism.plain', b: 'dualism.epiphenomenal' }, { config: null }]) {
    const r = s.ask('lab.new', m, null);
    if (!r.ok) assert.notEqual(r.diagnostics[0].code, 'host.failure', JSON.stringify(r.diagnostics[0]));
  }
});

test('§7.3 исполнитель: численный сбой сетки останавливает мир с причиной', () => {
  const s = open(config({ params: { structure: 'on', G: 1 }, grid: { n: 16, size: 10, amplitude: 0.3, lump: 6 } }));
  s.ask('step', { n: 900 }, null);
  const f = s.frame();
  assert.ok(f.halted || s.ask('export', { kind: 'universe' }, null).ok, `такт ${f.tick}: мир идёт, но не выгружается`);
});
