// T28: паспортный опыт каждой из восьми космологий и восьми парадигм — без графики.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCENARIOS,
  idealismConfig,
  panpsychismConfig,
  processConfig,
  informationConfig,
  emergentismConfig,
  holographyConfig,
  twolevelConfig,
  agentConfig,
} from '../src/scenarios/catalog.js';
import { createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { measures } from '../src/core/cosmos.js';
import { compile } from '../src/observation/rules.js';
import { compareWorlds } from '../src/observation/automata.js';
import { worldDef } from '../src/observation/ontologies.js';
import { MODELS, checkAxes, nearest } from '../src/observation/axes.js';
import { convert, PARADIGMS, checkNet, netMeasures } from '../src/paradigms/index.js';
import { registry } from '../src/paradigms/idealism.js';
import { ancestry, identityOf } from '../src/paradigms/process.js';
import { describe } from '../src/paradigms/information.js';
import { decode, encode, dictionary, stored } from '../src/paradigms/holography.js';
import { upChance } from '../src/paradigms/twolevel.js';
import { checkWorld } from '../src/io/files.js';

const make = c => {
    const r = createWorld(c);
    assert.ok(r.world, JSON.stringify(r.diagnostics));
    return r.world;
  },
  after = (w, T) => run(w, Math.round((T * w.step.den) / w.step.num));
let n = 0;
const give = (w, kind, payload) => {
    const r = apply(w, [{ id: 'g' + ++n, tick: w.tick, seq: n, kind, payload }]);
    assert.ok(r.accepted.length, JSON.stringify(r.diagnostics));
    return r.world;
  },
  refuse = (w, kind, payload) => {
    const r = apply(w, [{ id: 'g' + ++n, tick: w.tick, seq: n, kind, payload }]);
    assert.ok(!r.accepted.length);
    return r.diagnostics[0].code;
  };
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`),
  scen = (k, params = {}) => {
    const c = SCENARIOS[k].config();
    return make({ ...c, params: { ...c.params, ...params } });
  };

test('Большой взрыв: масса в сопутствующем объёме постоянна, плотность ~ a⁻³, фон ~ a⁻¹', () => {
  const w = scen('bigbang', { structure: 'off' }),
    a = measures(w),
    b = measures(after(w, 3).world),
    k = Math.exp(b.lnScale - a.lnScale);
  near(b.comoving, a.comoving);
  near(b.density * k ** 3, a.density, 1e-9);
  near(b.background * k, a.background, 1e-9);
  near(k, (1 + 3 / 2) ** 0.5);
});
test('Стационарная: плотность держится источником, без него падает', () => {
  const go = source => measures(after(scen('steady', { source }), 5).world).density;
  near(go('on'), 1, 1e-6);
  near(go('off'), Math.exp(-3 * 0.15 * 5), 1e-9);
});
test('Циклическая: расстояние возвращается через период, мир — не обязательно', () => {
  const w = scen('cyclic'),
    P = w.params.cycP;
  near(measures(after(w, P).world).separation, measures(w).separation, 1e-9);
  assert.ok(Math.abs(measures(after(w, P / 4).world).separation / measures(w).separation - 1.5) < 1e-6);
});
test('Мультивселенная: правка в A не видна в B до сигнала', () => {
  const w = scen('multiverse'),
    B = x => JSON.stringify(x.cosmos.domains[1].world.entities),
    other = give(w, 'domain.command', {
      domain: 'd1',
      command: { kind: 'body.edit', payload: { id: 'b0001', set: { m: 2 } } },
    });
  assert.equal(B(after(w, 1).world), B(after(other, 1).world));
});
test('Инфляционная: отношение масштабов exp(N), выход один, масштаб непрерывен', () => {
  const w = scen('inflation'),
    r = after(w, 2),
    end = w.params.inflN / w.params.inflH;
  assert.equal(r.events.filter(e => e.kind === 'space.exit').length, 1);
  near(r.events.find(e => e.kind === 'space.exit').facts.lnA, w.params.inflN, 1e-6);
  near(measures(after(w, end).world).lnScale, w.params.inflN, 1e-9);
});
test('Тёмная энергия: одна Λ — экспонента, одна материя — степень 2/3', () => {
  const H = 0.3,
    go = omegaM => measures(after(scen('lambda', { omegaM, hubble: H }), 4).world).lnScale;
  near(go(0), H * 4, 1e-7);
  near(go(1), (2 / 3) * Math.log(1 + 1.5 * H * 4), 1e-7);
});
test('Браны и квантовая космология: паспортные опыты сценариев', () => {
  const w = scen('branes'),
    r = after(w, 30),
    e = r.events.filter(x => x.kind === 'brane.touched');
  assert.ok(e.length > 1);
  for (const x of e) near(x.facts.after[0] + x.facts.after[1], 12);
  assert.deepEqual(after(w, 1).world.cosmos.branes.given, [0, 0]);
  const q = after(scen('quantum'), 20).world.cosmos.quantum;
  near(
    q.expect.reduce((a, b) => a + b, 0),
    1
  );
  near(q.expect[0], 0.25, 0.01);
  near(q.expect[1], 0.5, 0.01);
});

const lab = k => compile(worldDef(k)).world,
  play = (w, acts) => acts.reduce((s, a) => w.next(s, a), w.init);
test('Материализм: уничтожение единственного носителя прекращает процесс, запись порождает потомка', () => {
  const w = lab('materialism.record');
  assert.equal(play(w, [1, 3, 4]).alive, 0);
  const s = play(w, [1, 2, 3, 4]);
  assert.deepEqual([s.alive, s.x, s.n], [1, 1, 2]);
});
test('Дуализм: эпифеноменальный мир неотличим от материального, взаимодействие отличимо; плата закрывает счёт', () => {
  const all = (a, b) => compareWorlds(lab(a), lab(b), { maxPairs: 10000 }).verdict;
  assert.equal(all('materialism.plain', 'dualism.epiphenomenal'), 'equivalent');
  assert.equal(all('materialism.plain', 'dualism.interactive'), 'distinguished');
  const w = lab('dualism.paid');
  let s = w.init,
    spent = 0;
  for (let i = 0; i < 40; i++) {
    const k = w.next(s, 0);
    if (k.r !== s.r) spent++;
    s = k;
  }
  assert.ok(spent <= 3);
});
test('Идеализм: кворум, окно, противоречие, согласование и несколько миров', () => {
  const go = (c, T = 20) => after(make(idealismConfig(c)), T).world,
    rows = w => registry(w.net, w.params);
  const a = go({});
  assert.deepEqual(
    rows(a).map(c => c.status),
    ['conflict', 'settled']
  );
  assert.ok(rows(a)[1].sources.length >= 3);
  assert.ok(rows(a)[1].sources.every(id => a.net.records.some(r => r.id === id)));
  assert.equal(rows(go({ quorum: 9 })).filter(c => c.status === 'open').length, 2);
  const b = go({ meeting: 'plural' });
  assert.equal(rows(b).length, 4);
  assert.ok(rows(b).every(c => c.status === 'settled'));
  const c = go({ meeting: 'agree', hearRate: 2 }, 200);
  assert.ok(
    rows(c).every(x => x.status === 'settled'),
    JSON.stringify(rows(c))
  );
  const empty = createWorld({ ...idealismConfig(), net: {} });
  assert.equal(empty.diagnostics[0].severity, 'warning');
  assert.equal(netMeasures(after(empty.world, 5).world).netRecords, 0);
  const source = make({ ...idealismConfig(), net: { nodes: [{ primal: true, view: { f1: 1 } }] } });
  assert.equal(registry(after(source, 5).world.net, source.params)[0].status, 'settled');
});
test('Панпсихизм: десять элементов, соединение, разрыв моста, близость ничего не соединяет', () => {
  const one = make({ ...panpsychismConfig(), net: { nodes: Array.from({ length: 10 }, () => ({ x: [0, 0] })) } });
  assert.equal(netMeasures(after(one, 10).world).netSubjects, 10);
  let w = make(panpsychismConfig());
  assert.equal(netMeasures(w).netSubjects, 2);
  w = give(w, 'net.act', { do: 'record', carrier: 'c0001', text: 'До моста' });
  w = give(w, 'net.link', { a: 'c0005', b: 'c0006', ab: 0.9, ba: 0.1 });
  assert.equal(netMeasures(after(w, 3).world).netSubjects, 2, 'односторонняя связь не объединяет');
  w = after(give(w, 'net.link', { a: 'c0005', b: 'c0006', ab: 0.9 }), 3).world;
  assert.equal(netMeasures(w).largest, 10);
  assert.ok(w.net.minds.subjects[0].memory.some(r => r.text === 'До моста'));
  assert.equal(Object.values(w.net.inside)[0].length, 2);
  const r = after(give(w, 'net.link', { a: 'c0005', b: 'c0006', ab: 0 }), 3),
    e = r.events.find(x => x.kind === 'mind.parted');
  assert.equal(netMeasures(r.world).netSubjects, 2);
  assert.equal(Object.keys(e.facts.returned).length, 2);
  assert.ok(r.world.net.minds.subjects.every(s => s.parents.length === 1));
});
test('Процесс: все части заменены — причины те же; копия — строй тот же, причины новые; свёртка причин не теряет', () => {
  const w = after(make(processConfig({ foldAt: 10 })), 40),
    c = (x, id) => identityOf(x.net, id, x.params);
  assert.ok(w.events.some(e => e.kind === 'chain.renewed'));
  assert.deepEqual(
    [c(w.world, 'n0001').structure, c(w.world, 'n0001').cause, c(w.world, 'n0001').matter],
    [1, true, 0]
  );
  const all = ancestry(w.world.net, 'n0001.' + w.world.net.chains[0].n);
  assert.ok(all.has('n0001.1') && all.has('n0002.1'));
  assert.ok(w.world.net.events.length <= 2 * 10);
  let x = give(w.world, 'net.act', { do: 'stop', id: 'n0001' });
  x = give(x, 'net.act', { do: 'copy', id: 'n0001' });
  assert.deepEqual([c(x, 'n0003').structure, c(x, 'n0003').cause, c(x, 'n0003').same], [1, false, false]);
  assert.equal(c(x, 'n0001').cause, false);
});
test('Информация: те же данные по сетям разной связности приходят с разной задержкой; бюджет и память', () => {
  const go = (shape, params = {}) => {
    const w = give(make(informationConfig({ shape, ...params })), 'net.act', {
      do: 'send',
      from: 'n0002',
      to: 'n0008',
      bits: '11010010',
    });
    return after(w, 30).world;
  };
  const a = go('chain').net.done[0],
    b = go('star').net.done[0];
  assert.ok(a.got - a.sent > 2 * (b.got - b.sent));
  assert.ok(go('chain', { opsBudget: 1 }).net.done[0].got > a.got);
  assert.equal(go('chain', { memoryBudget: 13 }).net.done.length, 1);
  assert.equal(
    refuse(make(informationConfig({ memoryBudget: 11 })), 'net.act', {
      do: 'send',
      from: 'n0001',
      to: 'n0002',
      bits: '111111111',
    }),
    'net.memory'
  );
  assert.equal(describe('0'.repeat(64)), 9);
  assert.ok(describe('0110100110010110') === 17);
  const r = after(make(informationConfig({ shape: 'ring' })), 20).world;
  assert.ok(netMeasures(r).patternPeriod >= 1);
});
test('Эмерджентизм: слабый детектор траекторий не меняет, обратное действие меняет', () => {
  const go = p => after(make(emergentismConfig(p)), 30).world.net,
    micro = x => JSON.stringify([x.nodes, x.edges.map(e => [e.count, e.flow])]);
  assert.equal(micro(go({ detector: 'on' })), micro(go({ detector: 'off' })));
  assert.notEqual(micro(go({ feedback: 0.5 })), micro(go({})));
  assert.ok(go({ detector: 'on' }).groups.length);
});
test('Голография: словарь обратим, запрет сверх ёмкости, потери неразличимы, равная ёмкость — те же потери', () => {
  for (const m of [[], [0], [35], [0, 1], [3, 9, 20], [30, 31, 32, 33, 34, 35]])
    assert.deepEqual(decode(36, encode(36, m)), m);
  assert.equal(dictionary(36, 1), 37n);
  let w = make(holographyConfig());
  w = give(w, 'net.add', { cell: 0 });
  assert.equal(refuse(w, 'net.add', { cell: 1 }), 'holo.full');
  const lose = storage => {
    let x = make(holographyConfig({ holoOverflow: 'lose', moveRate: 0, storage }));
    for (const cell of [0, 1, 2, 3]) x = give(x, 'net.add', { cell });
    return stored(x.net, x.params);
  };
  const a = lose('boundary');
  assert.ok(a.need > a.capacity && Number(a.twins) > 1);
  assert.deepEqual(lose('equal'), a);
  assert.equal(lose('volume').same, true);
  for (const m of a.examples) assert.equal(encode(36, m) % (1n << 20n), encode(36, a.restored));
});
test('ℏ: вероятность sin²(ΔE·t/2ℏ), ℏ ≤ 0 отклоняется; агент: горизонт решает, будущее не читается', () => {
  near(upChance(1, Math.PI, 1), 1);
  near(upChance(2, 1, 0.5), Math.sin(2) ** 2);
  for (const hbar of [0, -1]) assert.equal(createWorld(twolevelConfig({ hbar })).world, null);
  const w = after(make(twolevelConfig({ copies: 2000 })), 10).world;
  for (const c of w.net.curve) assert.ok(Math.abs(c.share - c.chance) < 5 * Math.sqrt(0.25 / 2000));
  const go = planHorizon => after(make(agentConfig({ planHorizon })), 20);
  assert.ok(go(2).events.some(e => e.kind === 'agent.stuck'));
  assert.ok(go(9).events.some(e => e.kind === 'agent.arrived'));
  const plain = make(agentConfig({ planHorizon: 9 })),
    doomed = apply(plain, [
      { id: 'later', tick: 20, seq: 1, kind: 'net.link', payload: { a: 'n0009', b: 'n0010', open: false } },
    ]).world;
  assert.deepEqual(run(plain, 15).world.net.agents, run(doomed, 15).world.net.agents);
  assert.ok(run(doomed, 200).events.some(e => e.kind === 'agent.replanned'));
});
test('§8.4 смена парадигмы: любая пара, отчёт о потерях, мир проверяется', () => {
  const src = {
    idealism: idealismConfig(),
    panpsychism: panpsychismConfig(),
    process: processConfig(),
    information: informationConfig(),
    emergentism: emergentismConfig(),
    holography: holographyConfig(),
    twolevel: twolevelConfig(),
    agent: agentConfig(),
  };
  for (const a of Object.keys(PARADIGMS))
    for (const b of Object.keys(PARADIGMS)) {
      if (a === b) continue;
      const r = convert(after(make(src[a]), 5).world, b);
      assert.ok(r.w, `${a} → ${b}: ${JSON.stringify(r.ds)}`);
      assert.ok(r.report.lost.length && r.report.lost.every(x => typeof x === 'string'));
      assert.equal(checkNet(r.w), null, `${a} → ${b}`);
      const x = after(r.w, 5);
      assert.ok(x.ok);
      assert.deepEqual(checkWorld(JSON.parse(JSON.stringify(x.world))), [], `${a} → ${b}`);
    }
});
test('§8.4 таблица сочетаний осей', () => {
  const a = (k, more) =>
    checkAxes({ ...MODELS[k].axes, ...more })
      .filter(d => d.severity !== 'info')
      .map(d => d.code);
  for (const k of Object.keys(MODELS)) {
    assert.deepEqual(a(k), [], k);
    assert.equal(nearest(MODELS[k].axes)[0].key, k);
  }
  assert.deepEqual(a('materialism', { emergence: 'macro' }), []);
  assert.deepEqual(a('idealism', { source: 'none' }), ['axes.void']);
  assert.deepEqual(a('dualism', { balance: 'closed' }), ['axes.balance']);
  assert.deepEqual(a('information', { space: 'graph', solver: 'newton' }), ['axes.metric']);
  assert.deepEqual(a('dualism', { count: 'one' }).includes('axes.count'), true);
});
