// Паспортные опыты восьми парадигм (R5): T28, §8.3, §7.4, §8.4. Инварианты выведены из описаний §8.3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { PARADIGMS, netMeasures } from '../src/paradigms/index.js';
import { registry } from '../src/paradigms/idealism.js';
import { createTimeline, advance, issue, fork, activeBranch } from '../src/history/timeline.js';
import { worldFile, readFile } from '../src/io/files.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { cmd, clone, near } from './spec-kit.mjs';

const conf = (key, params = {}, net = {}) => {
  const c = clone(SCENARIOS[key].config());
  return { ...c, params: { ...c.params, ...params }, net: { ...c.net, ...net } };
};
const bare = (paradigm, params, net, seed = 'сеть') => ({
  profile: 'event.network.v1',
  seed,
  params: { paradigm, ...params },
  net,
});
const make = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const session = c => {
  const s = {
    w: make(c),
    events: [],
    go(n) {
      const r = run(s.w, n);
      assert.ok(r.ok);
      s.w = r.world;
      s.events.push(...r.events);
      return s;
    },
    try: (kind, payload) => apply(s.w, [cmd(kind, payload, { tick: s.w.tick })]),
    do(kind, payload) {
      const r = s.try(kind, payload);
      assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
      s.w = r.world;
      s.events.push(...r.events);
      return s;
    },
    deny(kind, payload) {
      const h = physicalHash(s.w),
        r = s.try(kind, payload);
      assert.equal(r.accepted.length, 0, `${kind} ${JSON.stringify(payload)} принято`);
      assert.equal(physicalHash(r.world), h);
      return s;
    },
    k: kind => s.events.filter(e => e.kind === kind),
    m: () => netMeasures(s.w),
  };
  return s;
};

const people = (n, community, view) =>
  Array.from({ length: n }, (_, i) => ({ name: `${community} ${i + 1}`, community, view }));
const island = (n, params = {}) =>
  bare(
    'idealism',
    { quorum: 3, window: 5, ...params },
    { features: ['Гора'], values: 3, nodes: people(n, 'А', { f1: 2 }), links: [] }
  );
// Независимый счёт кворума: разные потоки с одинаковым значением за последнее окно
const votes = (w, names) => {
  const by = new Map(w.net.streams.map(s => [s.id, s.community])),
    last = new Map();
  for (const r of w.net.records)
    if (names.includes(by.get(r.stream)) && r.t >= w.tick / 10 - w.params.window - 1e-9)
      (last.get(r.value) ?? last.set(r.value, new Set()).get(r.value)).add(r.stream);
  return last;
};
test('T28 Идеализм: общая вещь требует q РАЗНЫХ потоков за окно w, источники названы', () => {
  const s = session(island(3)).go(200),
    q = registry(s.w.net, s.w.params);
  assert.equal(q[0].status, 'settled');
  assert.equal(q[0].value, 2);
  const src = new Set(q[0].sources.map(id => s.w.net.records.find(r => r.id === id).stream));
  assert.ok(src.size >= 3, 'источники — не меньше кворума разных потоков');
  assert.ok(votes(s.w, ['А']).get(2).size >= 3);
  const few = session(island(2));
  for (let i = 0; i < 40; i++) {
    few.go(10);
    assert.notEqual(registry(few.w.net, few.w.params)[0].status, 'settled', 'два потока при кворуме 3');
  }
  assert.ok(few.w.net.records.length > 5, 'записей много, но от двух');
  assert.equal(few.m().commonThings, 0);
  assert.equal(few.k('common.settled').length, 0);
  assert.equal(registry(session(island(8, { quorum: 9 })).go(200).w.net, { ...s.w.params, quorum: 9 })[0].value, null);
  assert.equal(
    session(island(1, { quorum: 1 }))
      .go(100)
      .m().commonThings,
    1
  );
  assert.equal(session(island(8, { noticeRate: 0 })).go(200).w.net.records.length, 0);
});
test('§8.3 Идеализм: при недостатке данных статус — «не определён» (open, как в контракте)', () => {
  const s = session(island(2)).go(50);
  assert.equal(registry(s.w.net, s.w.params)[0].status, 'open');
});
test('T28 Идеализм: встреча сообществ — противоречие, согласие или несколько миров; без связи миров два', () => {
  const two = (params, links = [{ a: 'А', b: 'Б' }]) =>
      session(
        bare(
          'idealism',
          { quorum: 3, window: 4, hearRate: 1, ...params },
          { features: ['Гора'], values: 2, nodes: [...people(4, 'А', { f1: 1 }), ...people(4, 'Б', { f1: 0 })], links }
        )
      ).go(600),
    vals = s => s.w.net.streams.map(q => q.view.f1.value),
    stat = s => registry(s.w.net, s.w.params).map(r => r.status);
  const c = two({ meeting: 'conflict' });
  assert.deepEqual(stat(c), ['conflict']);
  assert.deepEqual(vals(c), [1, 1, 1, 1, 0, 0, 0, 0], 'записи частных потоков сохранены');
  const a = two({ meeting: 'agree' });
  assert.equal(new Set(vals(a)).size, 1, 'согласовались');
  assert.deepEqual(stat(a), ['settled']);
  const p = two({ meeting: 'plural' });
  assert.equal(p.m().netWorlds, 2);
  assert.deepEqual(
    registry(p.w.net, p.w.params)
      .map(r => r.value)
      .sort(),
    [0, 1]
  );
  const none = two({ meeting: 'conflict' }, []);
  assert.equal(none.m().netWorlds, 2);
  assert.equal(none.m().conflicts, 0);
});
test('T28 Идеализм: частный опыт без других наблюдателей; первичный поток до всех существ; пустой мир — предупреждение', () => {
  assert.ok(session(island(1, { privateMemory: 'stream' })).go(200).w.net.records.length > 0);
  const t = session(island(1, { privateMemory: 'shared' })).go(200);
  assert.equal(t.w.net.records.length, 0, 'опыт без кворума замер');
  const primal = session(
    bare(
      'idealism',
      { quorum: 1 },
      { features: ['Гора'], values: 2, nodes: [{ name: 'Исток', primal: true, view: { f1: 1 } }], links: [] }
    )
  ).go(100);
  assert.equal(primal.m().commonThings, 1);
  const { world, diagnostics } = createWorld(
    bare('idealism', {}, { features: ['Гора'], values: 2, nodes: [], links: [] })
  );
  assert.ok(world, 'контрольный пустой мир разрешён');
  assert.ok(
    diagnostics.some(d => d.severity === 'warning'),
    '§8.4: предупредить о пустом мире'
  );
});

const pan = (o = {}) => session(conf('panpsychism', o)),
  bridge = (s, ab, ba = ab) => s.do('net.link', { a: 'c0005', b: 'c0006', ab, ba });
test('T28 Панпсихизм: нужна двусторонняя связь выше порога в течение выдержки; близости и односторонней связи мало', () => {
  const s = pan({ joinTime: 2, partTime: 2 });
  assert.equal(s.m().netSubjects, 2);
  s.do('net.set', { id: 'c0006', set: { x: [3.6, 0.0001] } }).go(100);
  assert.equal(s.m().netSubjects, 2, 'близость не соединяет');
  bridge(s, 1, 0).go(100);
  assert.equal(s.m().netSubjects, 2, 'односторонняя');
  bridge(s, 0.59).go(100);
  assert.equal(s.m().netSubjects, 2, 'ниже порога');
  bridge(s, 0.6).go(18);
  assert.equal(s.m().netSubjects, 2, 'раньше выдержки');
  s.go(4);
  assert.equal(s.m().netSubjects, 1);
  assert.equal(s.k('mind.merged')[0].facts.members.length, 10);
});
test('T26 Панпсихизм: короткое ослабление и связь между порогами не дробят; после выдержки — два преемника с памятью по политике', () => {
  for (const memoryPolicy of ['copy', 'carrier', 'elder']) {
    const s = bridge(pan({ joinTime: 1, partTime: 2, noteRate: 0, memoryPolicy }), 0.9).go(20);
    s.do('net.act', { do: 'record', carrier: 'c0001', text: 'лево' }).do('net.act', {
      do: 'record',
      carrier: 'c0009',
      text: 'право',
    });
    bridge(s, 0).go(15);
    bridge(s, 0.9).go(30);
    assert.equal(s.m().netSubjects, 1, 'колебание');
    bridge(s, 0.4).go(100);
    assert.equal(s.m().netSubjects, 1, 'между порогами');
    bridge(s, 0).go(25);
    assert.equal(s.m().netSubjects, 2);
    const e = s.k('mind.parted');
    assert.equal(e.length, 1);
    const subj = s.w.net.minds.subjects,
      side = c =>
        subj
          .find(q => q.members.includes(c))
          .memory.map(r => r.text)
          .sort();
    if (memoryPolicy === 'copy') {
      assert.deepEqual(side('c0001'), ['лево', 'право']);
      assert.deepEqual(side('c0009'), ['лево', 'право']);
    }
    if (memoryPolicy === 'carrier') {
      assert.deepEqual(side('c0001'), ['лево']);
      assert.deepEqual(side('c0009'), ['право']);
    }
    if (memoryPolicy === 'elder') assert.deepEqual([side('c0001').length, side('c0009').length].sort(), [0, 2]);
    assert.deepEqual(
      subj.map(q => q.members.length),
      [5, 5]
    );
  }
});
test('T28 Панпсихизм: «составляющие сохраняются» меняет происхождение, а не состав; внутреннее состояние отдельно от числа связей', () => {
  const r = keepParts => {
      const s = bridge(pan({ keepParts }), 0.9).go(20);
      bridge(s, 0).go(20);
      return s;
    },
    y = r('yes'),
    n = r('no'),
    e = s => s.k('mind.parted')[0].facts;
  assert.deepEqual(e(y).members, e(n).members);
  assert.equal(Object.keys(e(y).returned ?? {}).length, 2);
  assert.equal(Object.keys(e(n).returned ?? {}).length, 0);
  const z = pan({ innerRate: 0 }),
    i = () => z.w.net.inner ?? z.w.net.minds.carriers.map(c => c.inner),
    before = JSON.stringify(i());
  z.go(100);
  assert.equal(JSON.stringify(i()), before);
});

const proc = (o = {}) => session(conf('process', o)),
  chain = (s, id) => s.w.net.chains.find(c => c.id === id);
test('T28 Процесс: полная замена частей — строй и причины те же, вещество другое, вывод — по выбранному критерию; копия после разрыва', () => {
  for (const [identityBy, whole] of [
    ['cause', true],
    ['structure', true],
    ['matter', false],
  ]) {
    const s = proc({ turnover: 1, identityBy }),
      first = chain(s, 'n0001').parts.map(p => p.id);
    s.go(100);
    const c = chain(s, 'n0001'),
      done = s.k('chain.renewed').find(e => e.participants[0] === 'n0001');
    assert.ok(c.parts.every(p => !first.includes(p.id)));
    assert.deepEqual(
      c.parts.map(p => p.role),
      c.form
    );
    assert.ok(done, 'полная замена отмечена');
    assert.deepEqual(
      [done.facts.structure, done.facts.cause, done.facts.matter, done.facts.same],
      [1, true, 0, whole],
      identityBy
    );
    s.do('net.act', { do: 'stop', id: 'n0001' });
    const n = chain(s, 'n0001').n;
    s.go(20);
    assert.equal(chain(s, 'n0001').n, n, 'остановленный не длится');
    s.do('net.act', { do: 'copy', id: 'n0001', name: 'К' }).go(20);
    const k = s.w.net.chains.at(-1);
    assert.equal(k.copyOf, 'n0001');
    assert.ok(
      k.parts.every(p => !c.parts.some(q => q.id === p.id)),
      'части копии новые'
    );
    assert.deepEqual(k.form, c.form);
    s.do('net.act', { do: 'resume', id: 'n0001' }).go(10);
    assert.equal(s.m().sameLine < s.w.net.chains.length, true, 'разрыв виден');
  }
});
test('T28 Процесс: замена всех частей руками игрока тоже отмечена выводом о тождестве (chain.renewed)', () => {
  const s = proc({ turnover: 0 });
  for (const p of chain(s, 'n0001').parts) s.do('net.act', { do: 'replace', id: 'n0001', part: p.id }).go(5);
  s.go(50);
  assert.ok(chain(s, 'n0001').parts.every(p => !chain(s, 'n0001').first.includes(p.id)));
  assert.equal(s.k('chain.renewed').filter(e => e.participants[0] === 'n0001').length, 1);
});
const ancestors = (w, id) => {
  const m = new Map(w.net.events.map(e => [e.id, e])),
    seen = new Set(),
    go = q => {
      if (seen.has(q)) return;
      seen.add(q);
      for (const c of m.get(q)?.causes ?? []) go(c);
    };
  go(id);
  return seen;
};
test('T28 Процесс: причины всегда раньше или рядом, без циклов; свёртка ограничивает объём и не меняет хода; критерий тождества хода не меняет', () => {
  const full = proc({ foldAt: 5000 }).go(400),
    small = proc({ foldAt: 5 }).go(400),
    at = new Map(full.w.net.events.map((e, i) => [e.id, i]));
  full.w.net.events.forEach((e, i) => e.causes.forEach(c => assert.ok(at.get(c) < i, 'причина не раньше следствия')));
  assert.ok(small.w.net.events.length <= 2 * 5 + 2, `развёрнуто ${small.w.net.events.length}`);
  assert.deepEqual(small.w.net.chains, full.w.net.chains);
  assert.equal(small.m().occasions, full.m().occasions);
  assert.ok(ancestors(full.w, full.w.net.events.at(-1).id).size > 100);
  const known = new Set(small.w.net.events.map(e => e.id)),
    text = JSON.stringify(small.w.net.folds);
  for (const e of small.w.net.events)
    for (const c of e.causes)
      assert.ok(
        known.has(c) ||
          text.includes(c) ||
          Number(c.split('.')[1]) <=
            Math.max(
              ...[small.w.net.folds]
                .flat(2)
                .flatMap(f => Object.values(f ?? {}))
                .filter(Number.isFinite),
              0
            ),
        `причина ${c} потеряна`
      );
  const [a, b] = ['structure', 'matter'].map(identityBy => proc({ identityBy }).go(200).w.net);
  assert.deepEqual(a, b);
});

const ring = (n, extra = []) => ({
  nodes: Array.from({ length: n }, (_, i) => ({ name: `У${i}`, bits: '00', rule: 'hold' })),
  links: [
    ...Array.from({ length: n - 1 }, (_, i) => ({ a: `n000${i + 1}`, b: `n000${i + 2}`, delay: 2, capacity: 2 })),
    ...extra,
  ],
});
const send = (s, bits = '10110100', from = 'n0001', to = 'n0006') => s.do('net.act', { do: 'send', from, to, bits }),
  took = (params, net, bits, ticks = 300) => {
    const s = send(session(bare('information', params, net)), bits).go(ticks),
      e = s.k('packet.delivered')[0];
    return e ? e.facts.delay : null;
  };
test('T28 Информация: расстояние — наименьшая задержка; одни данные по разной связности идут разное время; пропускная способность и бюджет операций', () => {
  const far = took({}, ring(6)),
    cut = took({}, ring(6, [{ a: 'n0001', b: 'n0005', delay: 1, capacity: 2 }]));
  assert.ok(far >= 1 - 1e-9, 'не быстрее наименьшей задержки 5·2 тактов');
  assert.ok(cut < far);
  assert.ok(took({}, ring(6), '1'.repeat(40)) > far);
  const wide = ring(6);
  wide.links.forEach(l => {
    l.capacity = 8;
  });
  assert.ok(took({}, wide) < far, 'шире — быстрее');
  assert.ok(took({ opsBudget: 1 }, ring(6)) > far, 'мало операций — дольше');
  assert.equal(took({ opsBudget: 0 }, ring(6)), null, 'без операций не идёт');
  const s = session(bare('information', {}, ring(6)));
  s.do('net.unlink', { a: 'n0003', b: 'n0004' }).deny('net.act', { do: 'send', from: 'n0001', to: 'n0006', bits: '1' });
  for (const bits of ['', '12', null, 5]) s.deny('net.act', { do: 'send', from: 'n0001', to: 'n0002', bits });
});
test('T28 Информация: нехватка памяти — очередь или потеря, без молчаливых пропаж; память не выше бюджета', () => {
  for (const overflow of ['queue', 'drop']) {
    const s = session(bare('information', { overflow, memoryBudget: 10 }, ring(6)));
    for (let i = 0; i < 12; i++) {
      const r = s.try('net.act', { do: 'send', from: 'n0001', to: 'n0006', bits: '11110000' });
      if (r.accepted.length) {
        s.w = r.world;
        s.events.push(...r.events);
      }
      s.go(7);
      assert.ok(s.m().memoryUsed <= 60, 'память');
      assert.ok(s.m().memoryFree >= 0, 'перерасход');
    }
    s.go(800);
    const m = s.m(),
      out = s.k('packet.sent').length,
      lost = s.events.filter(e => e.kind === 'packet.dropped' && e.facts.packet).length;
    assert.equal(s.k('packet.delivered').length, m.delivered);
    if (overflow === 'queue') {
      assert.equal(m.delivered + m.waiting, out);
      assert.equal(m.waiting, 0, 'очередь рассосалась');
      assert.equal(m.netDropped, 0);
    } else assert.ok(m.delivered + lost <= out + m.netDropped);
  }
});
test('§7.4 Информация: правила узлов детерминированы, период узора и длина описания видны', () => {
  const s = session(
    bare(
      'information',
      {},
      {
        nodes: [
          { name: 'а', bits: '01', rule: 'copy' },
          { name: 'б', bits: '10', rule: 'copy' },
        ],
        links: [{ a: 'n0001', b: 'n0002', delay: 1, capacity: 2 }],
      }
    )
  ).go(30);
  assert.equal(s.m().patternPeriod, 2, 'два узла перенимают друг у друга');
  assert.ok(s.m().describeLength > 0);
  assert.equal(
    physicalHash(session(conf('information')).go(50).w),
    physicalHash(session(conf('information')).go(50).w)
  );
});

const micro = w => [w.net.nodes, w.net.edges.map(e => e.count)];
test('T28 Эмерджентизм: детектор, его порог и выдержка не меняют хода носителей; обратная связь меняет; нулевая — нет', () => {
  const r = o => session(conf('emergentism', o)).go(400),
    base = r({ feedback: 0 });
  for (const o of [{ detector: 'off' }, { detectAt: 0 }, { detectAt: 10 }, { detectTime: 0 }, { actAt: 0 }])
    assert.deepEqual(micro(r({ feedback: 0, ...o }).w), micro(base.w), JSON.stringify(o));
  const f = r({ feedback: 0.5, actAt: 0.05 });
  assert.notDeepEqual(micro(f.w), micro(base.w));
  assert.ok(f.m().exchanges > base.m().exchanges);
  for (const o of [{ detector: 'off' }, { detectAt: 10 }])
    assert.deepEqual(
      micro(r({ feedback: 0.5, actAt: 0.05, ...o }).w),
      micro(f.w),
      `при обратной связи: ${JSON.stringify(o)}`
    );
  assert.equal(r({ detector: 'off' }).k('group.noticed').length, 0);
});
test('T28 Эмерджентизм: вероятность обмена остаётся в [0,1]', () => {
  const two = o =>
    session(
      bare(
        'emergentism',
        { forgetRate: 0, actAt: 0, flowTime: 1, ...o },
        {
          nodes: [
            { name: 'а', facts: [0, 1] },
            { name: 'б', facts: [0, 1] },
          ],
          links: [{ a: 'n0001', b: 'n0002' }],
        }
      )
    ).go(300);
  assert.ok(two({ exchangeRate: 10, feedback: 1 }).m().exchanges <= 300, 'не больше одного обмена за такт');
  near(two({ exchangeRate: 5, feedback: 0 }).m().exchanges, 150, 5 * Math.sqrt(75), 'вероятность = темп·такт');
  const low = two({ exchangeRate: 0.1, feedback: -1 });
  assert.ok(low.m().exchanges >= 0 && low.m().exchanges <= 30);
});

const bits = (cells, n) => {
  let c = 1n,
    sum = 1n;
  for (let k = 1n; k <= BigInt(n); k++) {
    c = (c * (BigInt(cells) - k + 1n)) / k;
    sum += c;
  }
  let b = 0;
  while (1n << BigInt(b) < sum) b++;
  return b;
};
test('T28 Голография: ёмкость — граница × b, нужное число бит — словарь конфигураций; при нехватке отказ', () => {
  for (const [width, height, cellBits] of [[6, 6, 1], [8, 5, 2], [4, 4, 3], [3, 7, 1]])
    for (const storage of ['boundary', 'volume', 'equal']) {
      const edge = 2 * (width + height) - 4,
        cap = (storage === 'volume' ? width * height : edge) * cellBits,
        s = session(conf('holography', { cellBits, storage, moveRate: 0 }, { width, height, marks: [] }));
      let n = 0;
      for (let c = 0; c < width * height; c++) {
        const r = s.try('net.add', { cell: c });
        if (bits(width * height, n + 1) <= cap) {
          assert.ok(r.accepted.length, `метка ${n + 1} при ${cap} битах не принята: ${JSON.stringify(r.diagnostics)}`);
          s.w = r.world;
          n++;
        } else {
          assert.equal(r.accepted.length, 0, `метка ${n + 1} сверх ${cap} бит принята`);
          break;
        }
      }
      assert.equal(s.m().boundaryBits, cap);
      assert.equal(s.m().neededBits, bits(width * height, n));
      assert.equal(s.m().recovered, 1);
      assert.equal(s.m().twins, 1);
    }
});
test('T28 Голография: потери делают состояния неразличимыми; равная ёмкость в объёме — те же потери; граница на объём не действует', () => {
  const r = (storage, holoOverflow = 'lose') => {
      const s = session(conf('holography', { storage, holoOverflow }));
      for (const cell of [0, 35, 34, 1]) s.do('net.add', { cell });
      return s.go(100);
    },
    b = r('boundary'),
    e = r('equal'),
    v = r('volume');
  assert.ok(b.m().twins > 1);
  assert.ok(b.m().recovered < 1);
  assert.deepEqual({ ...b.m() }, { ...e.m() });
  assert.equal(v.m().twins, 1);
  assert.equal(v.m().recovered, 1);
  assert.deepEqual(b.w.net.marks, v.w.net.marks, 'способ записи не меняет хода в объёме');
  assert.equal(new Set(b.w.net.marks).size, 8);
});

test('§7.4 Два уровня: вероятность sin²(ΔE·t/2ℏ), доля ансамбля около неё, ℏ ≤ 0 отклонено', () => {
  for (const [hbar, gap] of [[1, 1], [2, 1], [0.25, 3], [1e9, 5], [1, 0]]) {
    const s = session(bare('twolevel', { hbar, copies: 2000 }, { nodes: [{ name: 'а', gap }] })).go(100),
      c = s.w.net.curve;
    assert.ok(c.length >= 49);
    let z = 0;
    for (const q of c) {
      const p = Math.sin((gap * q.t) / (2 * hbar)) ** 2;
      near(q.chance, p, 1e-9, `ℏ=${hbar}, ΔE=${gap}, t=${q.t}`);
      z = Math.max(z, Math.abs(q.share - p) / Math.sqrt((p * (1 - p)) / 2000 + 1e-6));
    }
    assert.ok(z < 5, `доля ансамбля уходит на ${z}σ`);
  }
  for (const hbar of [0, -1, NaN]) {
    assert.equal(createWorld(bare('twolevel', { hbar }, { nodes: [{ name: 'а', gap: 1 }] })).world, null);
    session(conf('twolevel')).deny('param.set', { name: 'hbar', value: hbar });
  }
});
test('§8.4 Агент: выбирает по прогнозу и не знает будущего; дальность решает; закрытый ход узнаёт, подойдя', () => {
  const a = (planHorizon, close) => {
      const s = session(conf('agent', { planHorizon })).go(close ? 1 : 0);
      if (close) s.do('net.link', { a: 'n0009', b: 'n0010', open: false });
      return s.go(150);
    },
    pos = s => s.w.net.agents[0];
  assert.equal(pos(a(2)).done, false);
  assert.equal(pos(a(20)).at, 'n0010');
  assert.equal(pos(a(20)).steps, 7);
  assert.equal(pos(a(0)).steps, 0);
  const u = session(conf('agent', { planHorizon: 20 })),
    v = session(conf('agent', { planHorizon: 20 }));
  v.do('net.link', { a: 'n0009', b: 'n0010', open: false });
  const trail = s => {
    const q = [];
    for (let i = 0; i < 31; i++) {
      s.go(1);
      q.push(s.w.net.agents[0].at);
    }
    return q;
  };
  const tu = trail(u),
    tv = trail(v),
    k = tu.findIndex(at => at === 'n0009');
  assert.ok(k > 0);
  assert.deepEqual(tv.slice(0, k + 1), tu.slice(0, k + 1), 'до встречи с закрытым ходом путь тот же');
  v.go(100);
  assert.equal(v.w.net.agents[0].wrong >= 1, true);
});

test('§8.4 Смена онтологии: только начало ветви, с перечнем потерь; родитель не тронут; все пары', () => {
  const keys = Object.keys(PARADIGMS);
  assert.equal(keys.length, 8);
  for (const a of keys)
    for (const b of keys)
      if (a !== b) {
        const tl = createTimeline(make(conf(a)));
        advance(tl, 20);
        const h = physicalHash(activeBranch(tl).head);
        fork(tl, { from: 'main', tick: 10 });
        const w = activeBranch(tl).head,
          r = issue(tl, cmd('net.reform', { paradigm: b }, { tick: 10 }));
        assert.ok(r.accepted.length, `${a}→${b}: ${JSON.stringify(r.diagnostics)}`);
        const e = r.events.find(q => q.kind === 'net.reformed');
        assert.ok(
          Array.isArray(e.facts.lost) &&
            Array.isArray(e.facts.invented) &&
            e.facts.lost.length + e.facts.invented.length > 0,
          `${a}→${b}: нет отчёта`
        );
        assert.ok(w);
        advance(tl, 20);
        const head = activeBranch(tl).head;
        assert.equal(head.params.paradigm, b);
        assert.ok(!head.halted);
        const f = readFile(JSON.stringify(worldFile(head)));
        assert.ok(f.world, `${a}→${b}: ${JSON.stringify(f.diagnostics)}`);
        assert.equal(
          physicalHash(
            tl.branches.get?.('main')?.head ?? tl.branches.main?.head ?? tl.branches.find(q => q.id === 'main').head
          ),
          h,
          'родитель изменён'
        );
      }
  const tl = createTimeline(make(conf('process')));
  advance(tl, 5);
  for (const [kind, payload] of [
    ['net.reform', { paradigm: 'agent' }],
    ['param.set', { name: 'paradigm', value: 'agent' }],
    ['batch', { commands: [{ kind: 'net.reform', payload: { paradigm: 'agent' } }] }],
  ])
    assert.equal(issue(tl, cmd(kind, payload, { tick: 5 })).accepted.length, 0, `${kind} в середине истории`);
});

test('T28 Все парадигмы: сохранение посередине и продолжение дают тот же хеш и те же события', () => {
  for (const k of Object.keys(PARADIGMS)) {
    const a = session(conf(k)).go(77).w,
      f = readFile(JSON.stringify(worldFile(a)));
    assert.ok(f.world, `${k}: ${JSON.stringify(f.diagnostics)}`);
    const x = run(f.world, 90),
      y = run(a, 90);
    assert.equal(physicalHash(x.world), physicalHash(y.world), k);
    assert.deepEqual(x.events, y.events);
  }
});
