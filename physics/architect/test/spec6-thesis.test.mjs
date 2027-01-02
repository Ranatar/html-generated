// Независимая проверка досье тезисов: §15.4, T34. Тезис — несколько формализаций, опыты, контрпримеры, равносильность, обмен с Philosynth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { createHost } from '../src/runtime/host.js';
import { pairConfig } from '../src/scenarios/catalog.js';
import {
  dossierFile,
  dossierText,
  editDossier,
  equivalence,
  makeDossier,
  readDossier,
  recordExperiment,
  renewDossier,
  runExperiment,
} from '../src/io/thesis.js';
import { attachDossier, detachDossier, isPhilosynth, readPhilosynth } from '../src/io/philosynth.js';
import { packArchive, readArchive } from '../src/io/archive.js';
import { clone, seal } from './spec-kit.mjs';

const text = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'),
  json = p => JSON.parse(text(p)),
  HTML = text('test/fixtures/philosynth-v2.html'),
  STAMP = '2027-01-02T00:00:00.000Z';
const schema = new Ajv({ strict: false }).compile(json('schemas/thesis.schema.json')),
  sample = () => clone(json('examples/fracture.thesis.json').dossier);
const edit = (d, k, q) => {
    const r = editDossier(d, k, q);
    assert.ok(r.dossier && !r.ds, JSON.stringify(r.ds));
    return r.dossier;
  },
  refuse = (d, k, q) => {
    const before = JSON.stringify(d),
      r = editDossier(d, k, q);
    assert.ok(r.ds?.[0]?.message, `${k} ${JSON.stringify(q)?.slice(0, 200)} принято`);
    assert.equal(JSON.stringify(d), before);
  };
const back = d => {
  const f = dossierFile(d, STAMP);
  assert.ok(schema(JSON.parse(JSON.stringify(f))), JSON.stringify(schema.errors?.slice(0, 2)));
  const r = readDossier(JSON.parse(JSON.stringify(f)));
  assert.ok(r.dossier, JSON.stringify(r.diagnostics));
  return r.dossier;
};
const want = (o = {}) => ({ metric: 'e', op: '<=', value: 0.02, at: 2, text: 'почти круг', ...o });
/** Тезис с двумя формализациями по одному правилу и третьей — по другому. */
const fresh = () => {
  let d = makeDossier({ system: 'philosynth', concept: 'PS-1', title: 'К', revision: '2.1' }, [
    {
      id: 'О-1',
      text: 'Тезис',
      interpretation: 'толкование автора',
      limits: ['граница тезиса'],
      comments: ['неформализуемое'],
    },
    { id: 'О-2', text: 'Второй' },
  ]);
  d = edit(d, 'rule.add', { id: 'круг', title: 'Круг', config: pairConfig() });
  d = edit(d, 'rule.add', { id: 'эллипс', title: 'Эллипс', config: pairConfig({ speedFactor: 0.8 }) });
  d = edit(d, 'form.add', {
    thesis: 'О-1',
    rule: 'круг',
    title: 'А',
    interpretation: 'первое толкование',
    assumptions: ['д1'],
    limits: ['л1'],
    expected: want(),
  });
  d = edit(d, 'form.add', {
    thesis: 'О-1',
    rule: 'эллипс',
    title: 'Б',
    interpretation: 'второе толкование',
    assumptions: ['д2'],
    limits: ['л2'],
    expected: want(),
  });
  return edit(d, 'form.add', {
    thesis: 'О-2',
    rule: 'круг',
    title: 'В',
    interpretation: 'то же правило, другой смысл',
    expected: want({ op: '>=', value: 0.5 }),
  });
};
const play = (d, t, f) => {
  const r = runExperiment(d, t, f);
  assert.ok(r.dossier && !r.ds, JSON.stringify(r.ds));
  return r.dossier;
};

test('T34 §15.4 один тезис — два правила, одно правило — два толкования; выгрузка и чтение ничего не теряют', () => {
  let d = fresh();
  d = play(play(play(d, 'О-1', 'f1'), 'О-1', 'f2'), 'О-2', d.theses[1].forms[0].id);
  assert.deepEqual(
    d.experiments.map(e => e.verdict),
    ['fits', 'contradicts', 'contradicts']
  );
  const b = back(d);
  assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(d)));
  const t = b.theses[0];
  assert.deepEqual(
    t.forms.map(f => f.interpretation),
    ['первое толкование', 'второе толкование']
  );
  assert.deepEqual(
    t.forms.map(f => f.limits),
    [['л1'], ['л2']]
  );
  assert.deepEqual(t.limits, ['граница тезиса']);
  assert.deepEqual(t.comments, ['неформализуемое']);
  assert.equal(t.interpretation, 'толкование автора');
  assert.deepEqual([b.source.concept, b.source.revision], ['PS-1', '2.1']);
  for (const e of b.experiments) {
    const th = b.theses.find(x => x.id === e.thesis),
      f = th.forms.find(x => x.id === e.form);
    assert.equal(f.rule, e.rule);
    assert.ok(b.rules.some(r => r.id === e.rule && r.version === e.ruleVersion));
    assert.equal(e.counterexample === null, e.verdict === 'fits');
  }
});
test('T34 опыт в досье воспроизводим: хеши начала и конца — от настоящего мира формализации', () => {
  const d = play(fresh(), 'О-1', 'f2'),
    e = d.experiments[0],
    w0 = createWorld(d.rules.find(r => r.id === e.rule).config).world,
    w = run(w0, e.tick).world;
  assert.equal(e.startHash, physicalHash(w0));
  assert.equal(e.worldHash, physicalHash(w));
  assert.equal(e.tick, 480);
  assert.equal(e.seed, w0.seed);
  assert.ok(Math.abs(e.observed.value - 0.36) < 0.01, 'эксцентриситет 1 − 0,64');
});
test('§15.4 рейтинга истинности нет ни в досье, ни в отчёте; посторонние поля отклоняются', () => {
  let d = fresh();
  d = play(play(d, 'О-1', 'f1'), 'О-1', 'f2');
  const rep = dossierText(d);
  assert.doesNotMatch(rep, /рейтинг|истинн(ость|ость:)\s*\d|\d+\s*%\s*истин/i);
  for (const s of ['первое толкование', 'второе толкование', 'л1', 'л2', 'неформализуемое', 'PS-1'])
    assert.ok(rep.includes(s), `в отчёте нет «${s}»`);
  assert.equal(readDossier(json('examples/bad-rating.thesis.json')).dossier ?? null, null);
  const q = clone(d);
  q.theses[0].truth = 0.9;
  assert.equal(readDossier(seal({ ...dossierFile(d, STAMP), dossier: q })).dossier ?? null, null);
});
test('T34 §15.4 в отчёте для автора тезиса есть и ограничения самого тезиса, и его авторское толкование', () => {
  const rep = dossierText(fresh());
  for (const x of ['граница тезиса', 'толкование автора']) assert.ok(rep.includes(x), `в отчёте нет «${x}»`);
});
test('§15.4 равносильность — условие о двух формализациях, величине, допуске и сроке, а не о тезисе', () => {
  const d = fresh(),
    q = { thesis: 'О-1', a: 'f1', b: 'f2', metric: 'distance', tolerance: 0.01, until: 1 },
    r = equivalence(d, q);
  assert.ok(r.dossier, JSON.stringify(r.ds));
  const e = r.dossier.equivalences.at(-1);
  assert.equal(e.same, false);
  assert.ok(e.at > 0 && e.at <= 1);
  const A = createWorld(pairConfig()).world,
    B = createWorld(pairConfig({ speedFactor: 0.8 })).world,
    gap = t => {
      const p = w => {
        const x = run(w, Math.round(t * 240)).world.entities;
        return Math.hypot(...x[0].x.map((v, i) => v - x[1].x[i]));
      };
      return Math.abs(p(A) - p(B));
    };
  assert.ok(gap(e.at + 0.01) > 0.01 && gap(e.at - 0.01) < 0.01, `расхождение ${gap(e.at - 0.06)} → ${gap(e.at)}`);
  back(r.dossier);
  const same = equivalence(d, { ...q, tolerance: 1 }).dossier.equivalences.at(-1);
  assert.equal(same.same, true);
  assert.equal(same.at, null);
  assert.ok(same.condition.length > 5);
  for (const bad of [
    { a: 'f9' },
    { b: '__proto__' },
    { thesis: 'нет' },
    { metric: 'нет' },
    { metric: 'constructor' },
    { tolerance: -1 },
    { tolerance: NaN },
    { until: -1 },
    { until: Infinity },
    { until: 1e12 },
    { a: 'f1', b: 'f1' },
  ]) {
    const x = equivalence(d, { ...q, ...bad });
    assert.ok(x.ds?.length, JSON.stringify(bad));
  }
});
test('§15.4 две формализации одного правила с собою равносильны на всём сроке', () => {
  let d = fresh();
  d = edit(d, 'form.add', { thesis: 'О-1', rule: 'круг', title: 'Г', interpretation: 'третье' });
  const e = equivalence(d, {
    thesis: 'О-1',
    a: 'f1',
    b: 'f3',
    metric: 'distance',
    tolerance: 0,
    until: 2,
  }).dossier.equivalences.at(-1);
  assert.equal(e.same, true);
});
test('§15.4 «совпадает до t» — правда на всём сроке, а не в двухстах точках: эллипс, снятый раз в оборот, не равен кругу', () => {
  const conf = k => pairConfig({ distance: 0.3, speedFactor: k });
  let d = makeDossier({}, [{ id: 'Т', text: 'т' }]);
  d = edit(d, 'rule.add', { id: 'a', title: 'круг', config: conf(1) });
  d = edit(d, 'rule.add', { id: 'b', title: 'эллипс', config: conf(0.9) });
  for (const rule of ['a', 'b']) d = edit(d, 'form.add', { thesis: 'Т', rule, title: rule });
  const a = 0.3 / (2 - 0.81),
    period = 2 * Math.PI * Math.sqrt(a ** 3 / 1.001),
    q = { thesis: 'Т', a: 'f1', b: 'f2', metric: 'distance', tolerance: 0.02 };
  assert.equal(equivalence(d, { ...q, until: period }).equivalence.same, false);
  const e = equivalence(d, { ...q, until: 200 * period });
  assert.ok(e.equivalence, JSON.stringify(e.ds));
  assert.equal(e.equivalence.same, false, e.equivalence.condition);
});
test('§15.4 правило и формализация, на которые ссылаются опыты, не исчезают и не меняются задним числом', () => {
  let d = play(fresh(), 'О-1', 'f1');
  const r = editDossier(d, 'form.remove', { thesis: 'О-1', form: 'f1' });
  if (r.dossier) {
    const q = r.dossier;
    assert.ok(
      !q.experiments.some(e => e.form === 'f1' && e.thesis === 'О-1'),
      'опыт ссылается на удалённую формализацию'
    );
    back(q);
  }
  const conf = d.rules[0].config,
    x = editDossier(d, 'rule.add', { id: 'круг', title: 'Подмена', config: pairConfig({ speedFactor: 2 }) });
  if (x.dossier) {
    const same = x.dossier.rules.filter(q => q.id === 'круг');
    assert.ok(
      same.some(q => JSON.stringify(q.config) === JSON.stringify(conf)),
      'прежняя версия правила потеряна, а опыт на неё ссылается'
    );
    back(x.dossier);
  }
});
test('§15.4 ID формализаций не переиспользуются: новый опыт не припишут старой', () => {
  let d = play(fresh(), 'О-1', 'f2');
  const r = editDossier(d, 'form.remove', { thesis: 'О-1', form: 'f2' });
  if (!r.dossier) return;
  d = edit(r.dossier, 'form.add', { thesis: 'О-1', rule: 'круг', title: 'Новая', interpretation: 'n' });
  const id = d.theses[0].forms.at(-1).id;
  assert.ok(!d.experiments.some(e => e.form === id));
});
test('§15.4 без ожидания или когда величина не определена — «не решено», а не успех', () => {
  let d = makeDossier({}, [{ id: 'Т', text: 'т' }]);
  d = edit(d, 'rule.add', { id: 'r', title: 'r', config: pairConfig() });
  d = edit(d, 'form.add', { thesis: 'Т', rule: 'r', title: 'без', interpretation: '' });
  d = edit(d, 'form.add', {
    thesis: 'Т',
    rule: 'r',
    title: 'нет величины',
    interpretation: '',
    expected: want({ metric: 'sameBody', op: '<=', value: 1 }),
  });
  for (const f of ['f1', 'f2']) {
    const r = runExperiment(d, 'Т', f);
    if (r.dossier) assert.equal(r.dossier.experiments.at(-1).verdict, 'undecided');
    else assert.ok(r.ds[0].message);
  }
});
test('§15.4 ожидание по любой величине, разрешённой схемой, принимается досье', () => {
  const d = fresh(),
    m = JSON.stringify(json('schemas/thesis.schema.json')).match(/"metric":\{"enum":(\[[^\]]+\])/)[1],
    bad = JSON.parse(m).filter(
      metric =>
        editDossier(d, 'form.add', { thesis: 'О-1', rule: 'круг', title: 'x', expected: want({ metric }) }).ds &&
        editDossier(d, 'form.add', {
          thesis: 'О-1',
          rule: 'круг',
          title: 'x',
          expected: want({ metric, body: 'b0002' }),
        }).ds
    );
  assert.deepEqual(bad, []);
});
test('§15.4 негодные правки — отказ с объяснением, без исключений и загрязнения прототипа', () => {
  const d = fresh(),
    odd = { toString: 1 };
  for (const [k, q] of [
    ['нет', {}],
    ['__proto__', {}],
    ['constructor', {}],
    ['rule.add', {}],
    ['rule.add', { title: 'x', config: null }],
    ['rule.add', { title: 'x', config: { profile: 'x' } }],
    ['rule.add', { id: 'круг', title: '', config: pairConfig() }],
    ['form.add', { thesis: 'нет', rule: 'круг', title: 'x' }],
    ['form.add', { thesis: 'О-1', rule: 'нет', title: 'x' }],
    ['form.add', { thesis: 'О-1', rule: '__proto__', title: 'x' }],
    ['form.add', { thesis: 'О-1', rule: 'круг', title: 'x', expected: want({ metric: '__proto__' }) }],
    ['form.add', { thesis: 'О-1', rule: 'круг', title: 'x', expected: want({ op: '>' }) }],
    ['form.add', { thesis: 'О-1', rule: 'круг', title: 'x', expected: want({ value: NaN }) }],
    ['form.add', { thesis: 'О-1', rule: 'круг', title: 'x', expected: want({ at: -1 }) }],
    ['form.add', { thesis: 'О-1', rule: 'круг', title: 'x', assumptions: [odd] }],
    ['thesis.add', { id: 'О-1', text: 'повтор' }],
    ['thesis.add', { text: '' }],
    ['thesis.add', { id: 'x', text: 'я'.repeat(8001) }],
    ['thesis.comment', { thesis: 'О-1', text: odd }],
    ['thesis.comment', { thesis: 'нет', text: 'x' }],
    ['thesis.comment', {}],
  ])
    refuse(d, k, q);
});
test('§15.4 объект вместо имени тезиса, правила или опыта — отказ, а не исключение', () => {
  const d = fresh(),
    odd = { toString: 1 },
    thrown = [];
  for (const [k, q] of [
    ['form.add', { thesis: odd, rule: 'круг', title: 'x' }],
    ['form.add', { thesis: 'О-1', rule: odd, title: 'x' }],
    ['form.remove', { thesis: odd, form: odd }],
    ['thesis.comment', { thesis: odd, text: 'x' }],
    ['experiment.note', { id: odd, note: 'x' }],
    ['rule.add', { id: odd, title: 'x', config: pairConfig() }],
    ['thesis.add', { id: odd, text: 'x' }],
  ])
    try {
      assert.ok(editDossier(d, k, q).ds, k);
    } catch (e) {
      thrown.push(`${k}: ${e.message}`);
    }
  assert.deepEqual(thrown, []);
});
test('§15.4 правка несуществующего (заметка к опыту, удаление формализации) — отказ, а не молчаливое «готово»', () => {
  refuse(sample(), 'form.remove', { thesis: 'О-1', form: 'нет' });
  refuse(sample(), 'experiment.note', { id: 'нет', text: 'x' });
});
test('§15.4 заметки и комментарии сохраняются; разметка остаётся текстом', () => {
  let d = fresh();
  const evil = '</script><img src=x onerror=alert(1)><!--';
  d = edit(d, 'thesis.comment', { thesis: 'О-1', text: evil });
  const b = back(d);
  assert.ok(b.theses[0].comments.includes(evil));
});
test('§14.1 примеры: годный читается и соответствует схеме, негодный — нет; чужие версии и порча отклоняются', () => {
  const f = json('examples/fracture.thesis.json');
  assert.ok(schema(f));
  assert.ok(readDossier(f).dossier);
  assert.equal(schema(json('examples/bad-rating.thesis.json')), false);
  for (const q of [
    null,
    1,
    [],
    {},
    { ...f, schemaVersion: '2.0' },
    { ...f, contentHash: '0'.repeat(64) },
    { ...f, format: 'x' },
    seal({ ...f, dossier: null }),
    seal({ ...f, dossier: {} }),
  ]) {
    const r = readDossier(q);
    assert.equal(r.dossier ?? null, null);
    assert.ok(r.diagnostics[0].message);
  }
});
test('§15.4 ссылки проверяются: опыт без формализации, повтор ID, вывод вопреки измеренному — отказ', () => {
  const f = json('examples/fracture.thesis.json'),
    broken = g => {
      const q = clone(f);
      g(q.dossier);
      return readDossier(seal(q)).dossier ?? null;
    };
  assert.ok(broken(() => {}));
  for (const [what, g] of [
    [
      'опыт → нет формы',
      d => {
        d.experiments[0].form = 'f9';
      },
    ],
    [
      'опыт → нет тезиса',
      d => {
        d.experiments[0].thesis = 'x';
      },
    ],
    [
      'форма → нет правила',
      d => {
        d.theses[0].forms[0].rule = 'x';
      },
    ],
    [
      'повтор тезиса',
      d => {
        d.theses.push(clone(d.theses[0]));
      },
    ],
    [
      'повтор формы',
      d => {
        d.theses[0].forms.push(clone(d.theses[0].forms[0]));
      },
    ],
    [
      'повтор опыта',
      d => {
        d.experiments.push(clone(d.experiments[0]));
      },
    ],
    [
      'равносильность → нет формы',
      d => {
        d.equivalences[0].a = 'f9';
      },
    ],
    [
      'мир правила испорчен',
      d => {
        d.rules[0].config.bodies[0].m = -1;
      },
    ],
  ])
    assert.equal(broken(g), null, what);
});

test('§15.4 вывод опыта не может противоречить записанным в нём же ожиданию и наблюдению', () => {
  const q = json('examples/fracture.thesis.json');
  Object.assign(q.dossier.experiments[1], { verdict: 'fits', counterexample: null });
  assert.equal(
    readDossier(seal(q)).dossier ?? null,
    null,
    'наблюдалось 0,44 при ожидании ≤ 0,02, а файл говорит «сбылось»'
  );
  const z = json('examples/fracture.thesis.json');
  z.dossier.equivalences[0].same = true;
  assert.equal(readDossier(seal(z)).dossier ?? null, null, 'равносильны, но с моментом расхождения');
});

// ---------- Philosynth ----------
test('T34 §15.4 настоящий файл Philosynth: концепция, редакция и все тезисы прочитаны дословно', () => {
  assert.equal(isPhilosynth(HTML), true);
  const r = readPhilosynth(HTML);
  assert.ok(r.document, JSON.stringify(r.diagnostics));
  const { source, theses } = r.document;
  assert.equal(source.concept, 'PS-6933-6RIK');
  assert.equal(source.title, 'Вмещающий разлом');
  assert.match(source.revision, /^1/);
  assert.deepEqual(
    source.participants.map(p => p.name),
    ['Юнг', 'Грамматика самоотрицания']
  );
  const plain = HTML.replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ''),
    heads = new Set([...HTML.matchAll(/<h5>Тезис ([^\s(<]+)/g)].map(m => m[1]));
  assert.ok(heads.size > 2);
  assert.deepEqual(new Set(theses.map(t => t.id)), heads, 'число тезисов');
  for (const t of theses)
    for (const s of [t.text, ...t.interpretation.split('\n'), ...t.limits, ...t.related, ...(t.comments ?? [])])
      if (s) assert.ok(plain.includes(s.replace(/\s+/g, '')), `${t.id}: в файле нет такого текста: ${s.slice(0, 80)}`);
  back(makeDossier(source, theses));
});
test('T34 двустороннее преобразование: вложили досье — прочли то же; вынули — файл побайтно прежний; чужие части целы', () => {
  const r = readPhilosynth(HTML).document;
  let d = makeDossier(r.source, r.theses);
  d = edit(d, 'rule.add', { id: 'r', title: 'r', config: pairConfig() });
  d = edit(d, 'form.add', {
    thesis: r.theses[0].id,
    rule: 'r',
    title: 'А',
    interpretation: '</script><!--]]><script>alert(1)</script>',
    expected: want(),
  });
  d = play(d, r.theses[0].id, 'f1');
  const f = dossierFile(d, STAMP),
    out = attachDossier(HTML, f, dossierText(d));
  assert.notEqual(out, HTML);
  assert.equal(detachDossier(out), HTML);
  assert.equal(attachDossier(out, f, dossierText(d)), out, 'повторное вложение дублирует');
  assert.equal(isPhilosynth(out), true);
  const { attached, ...doc } = readPhilosynth(out).document,
    plain = readPhilosynth(HTML).document;
  assert.ok(attached, 'вложенное досье не прочитано');
  assert.deepEqual(clone(attached.dossier ?? attached), clone(d));
  delete plain.attached;
  assert.deepEqual(doc, plain, 'концепция изменилась');
  assert.doesNotMatch(out, /<script>alert/);
  const st = h => h.match(/id="philosynth-state"[^>]*>([\s\S]*?)<\/script>/)[1];
  assert.equal(st(out), st(HTML));
});
test('§15.4 новая редакция концепции: формализации и опыты переносятся на прежние тезисы, ничто не исчезает молча', () => {
  const d = play(fresh(), 'О-1', 'f1');
  const r = renewDossier(d, { ...d.source, revision: '3.0' }, [
      {
        id: 'О-1',
        text: 'Тезис изменён',
        kind: '',
        novelty: '',
        related: [],
        interpretation: 'новое',
        limits: [],
        comments: [],
        forms: [],
      },
    ]),
    q = r.dossier ?? r;
  assert.equal(q.source.revision, '3.0');
  const t = q.theses.find(x => x.id === 'О-1');
  assert.equal(t.text, 'Тезис изменён');
  assert.equal(t.forms.length, 2);
  assert.equal(q.experiments.length, 1);
  assert.ok(
    JSON.stringify(q).includes('то же правило, другой смысл') || r.lost || r.diagnostics?.length,
    'формализация снятого тезиса исчезла молча'
  );
  back(q);
});
test('§14.3 негодные файлы Philosynth — отказ с объяснением, без исключений', () => {
  const r0 = h => {
    const r = readPhilosynth(h);
    assert.ok(r.document || r.diagnostics?.[0]?.message);
    return r;
  };
  for (const h of [
    '',
    '<html>',
    HTML.slice(0, 5000),
    HTML.replace('"version": 2', '"version": 99'),
    HTML.replace('"version": 2', '"version": {"a":1}'),
    HTML.replace(/id="docNum">[^<]*/, 'id="docNum">'),
    HTML.replace(/(id="philosynth-state">)[\s\S]*?(<\/script>)/, '$1null$2'),
    HTML.replace(/(id="philosynth-state">)[\s\S]*?(<\/script>)/, '$1{"version":2,"participants":7,"params":[]}$2'),
    HTML.replace(/<h5>/g, ''),
    '<script id="philosynth-state">{"version":2}</script>',
    '<script id="philosynth-state">',
  ])
    r0(h);
  assert.equal(
    readPhilosynth(HTML.replace('"version": 2', '"version": 99')).document ?? null,
    null,
    'будущая версия прочитана как своя'
  );
  const deep = `<script type="application/json" id="philosynth-state">${'['.repeat(50000)}${']'.repeat(50000)}</script>`;
  r0(deep);
});
test('§14.4 разбор большого враждебного файла не зависает', () => {
  const t = Date.now();
  readPhilosynth(HTML + '<p><strong>'.repeat(60000));
  readPhilosynth(HTML.replace('<h5>Тезис О-1', `${'<h5>Тезис '.repeat(20000)}<h5>Тезис О-1`));
  readPhilosynth(`<script id="philosynth-state">{"version":2}</script><div data-section="${'<'.repeat(200000)}`);
  assert.ok(Date.now() - t < 4000, `${Date.now() - t} мс`);
});
test('§14.1 архив опыта несёт досье и отчёт по тезисам', async () => {
  const d = play(fresh(), 'О-1', 'f1'),
    exp = json('examples/orbit.experiment.json');
  const bytes = await packArchive([
    { name: 'experiment.json', data: JSON.stringify(exp) },
    { name: 'thesis.json', data: JSON.stringify(dossierFile(d, STAMP)) },
    { name: 'theses.md', data: dossierText(d) },
  ]);
  const r = await readArchive(bytes);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.ok(JSON.stringify(r.manifest).includes('thesis.json'));
});

// ---------- исполнитель ----------
const rig = () => {
  let t = 0,
    req = 0;
  const out = [],
    h = createHost({ post: m => out.push(m), now: () => (t += 1) });
  return {
    h,
    out,
    ask(type, o = {}) {
      const id = ++req;
      h.handle({ type, req: id, ...clone(o) });
      const r = out.find(m => m.type === 'reply' && m.req === id);
      assert.ok(r, type);
      assert.doesNotMatch(JSON.stringify(r.diagnostics ?? ''), /Сбой расчёта/, type);
      return r;
    },
  };
};
test('T34 через исполнителя: импорт, открыть формализацию, сыграть, записать, выгрузить; запись правленого опыта помечена', () => {
  const s = rig(),
    f = json('examples/fracture.thesis.json');
  assert.equal(s.ask('inspect', { text: JSON.stringify(f) }).kind, 'thesis');
  assert.ok(s.ask('commit').ok);
  assert.ok(s.ask('thesis.open', { thesis: 'О-1', form: 'f2' }).ok);
  s.ask('stops', { on: false });
  s.ask('step', { n: 960 });
  assert.ok(s.ask('thesis.record', { note: 'моя' }).ok);
  let d = s.ask('thesis.get').dossier,
    e = d.experiments.at(-1),
    same = d.experiments.find(x => x.id === 'e2');
  assert.deepEqual(
    [e.worldHash, e.startHash, e.verdict, e.edited, e.note],
    [same.worldHash, same.startHash, 'contradicts', false, 'моя']
  );
  s.ask('thesis.open', { thesis: 'О-1', form: 'f1' });
  s.ask('command', { kind: 'body.impulse', payload: { id: 'b0002', j: [0, 1e-4, 0] } });
  s.ask('step', { n: 960 });
  s.ask('thesis.record', { note: 'с правкой' });
  d = s.ask('thesis.get').dossier;
  assert.equal(d.experiments.at(-1).edited, true);
  s.ask('thesis.open', { thesis: 'О-1', form: 'f1' });
  s.ask('step', { n: 10 });
  const early = s.ask('thesis.record', { note: 'рано' });
  if (early.ok)
    assert.equal(s.ask('thesis.get').dossier.experiments.at(-1).verdict, 'undecided', 'вывод до объявленного момента');
  const file = JSON.parse(s.ask('thesis.file').text);
  assert.ok(schema(file), JSON.stringify(schema.errors?.slice(0, 2)));
  assert.ok(readDossier(file).dossier);
  const text1 = s.ask('export', { what: 'experiment', title: 'о' }).text,
    z = rig();
  assert.ok(z.ask('inspect', { text: text1 }).ok);
  assert.ok(z.ask('commit').ok);
  assert.deepEqual(z.ask('thesis.get').dossier, JSON.parse(JSON.stringify(s.ask('thesis.get').dossier)));
});
test('T34 запись опыта не из той формализации: чужой мир и мир из другой истории не запишешь', () => {
  const s = rig();
  s.ask('inspect', { text: JSON.stringify(json('examples/fracture.thesis.json')) });
  s.ask('commit');
  s.ask('new', { config: pairConfig({ speedFactor: 1.4 }) });
  s.ask('step', { n: 960 });
  assert.equal(s.ask('thesis.record', { note: '' }).ok, false);
  s.ask('thesis.open', { thesis: 'О-1', form: 'f1' });
  s.ask('new', { config: pairConfig({ speedFactor: 1.4 }) });
  assert.equal(s.ask('thesis.record', { note: '' }).ok, false);
});
test('T34 recordExperiment не верит чужому началу: мир, начатый не с правила, не засчитан как чистый опыт', () => {
  const d = sample(),
    w = createWorld(pairConfig({ speedFactor: 1.5 })).world,
    r = recordExperiment(d, { thesis: 'О-1', form: 'f1', root: w, head: run(w, 960).world, at: run(w, 960).world });
  if (r.dossier)
    assert.ok(r.dossier.experiments.at(-1).edited, 'опыт над другим миром записан как опыт этой формализации');
  else assert.ok(r.ds[0].message);
});
