// §15.4, T34: досье тезисов, чтение настоящей выгрузки Philosynth, опыты, контрпримеры, сравнение формализаций, возврат.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { attachDossier, detachDossier, isPhilosynth, readPhilosynth } from '../src/io/philosynth.js';
import {
  checkDossier,
  dossierFile,
  dossierText,
  editDossier,
  equivalence,
  makeDossier,
  readDossier,
  recordExperiment,
  runExperiment,
} from '../src/io/thesis.js';
import { pairConfig } from '../src/scenarios/catalog.js';
import { createWorld } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { hashOf } from '../src/core/canon.js';
import { exampleDossier, exampleLaw } from '../dev/examples6.mjs';

const html = fs.readFileSync(new URL('fixtures/philosynth-v2.html', import.meta.url), 'utf8'),
  edit = (d, k, q) => {
    const r = editDossier(d, k, q);
    assert.ok(r.dossier, JSON.stringify(r.ds));
    return r.dossier;
  };
/** Тезис из настоящего документа, два правила и две формализации. */
const two = () => {
  const { source, theses } = readPhilosynth(html).document;
  let d = makeDossier(
    source,
    theses.map(t => (t.id === 'О-4' ? { ...t, limits: ['Своя граница', 'И другая'] } : t))
  );
  d = edit(d, 'rule.add', { id: 'circle', title: 'Пара', config: pairConfig() });
  d = edit(d, 'rule.add', { id: 'drag', title: 'Пара в среде', config: { ...pairConfig(), laws: [exampleLaw] } });
  const expected = { metric: 'distance', op: '=', value: 1, tolerance: 0.01, at: 3, text: '' };
  d = edit(d, 'form.add', {
    thesis: 'О-4',
    rule: 'circle',
    title: 'Без среды',
    interpretation: 'Первое толкование',
    assumptions: ['Среды нет'],
    limits: ['Только два тела'],
    expected,
  });
  return edit(d, 'form.add', {
    thesis: 'О-4',
    rule: 'drag',
    title: 'Со средой',
    interpretation: 'Второе толкование',
    expected,
  });
};

test('T34 выгрузка Philosynth v2: номер, редакция, тезисы, толкования, ограничения', () => {
  const r = readPhilosynth(html),
    { source, theses } = r.document;
  assert.deepEqual(r.diagnostics, []);
  assert.equal(source.concept, 'PS-6933-6RIK');
  assert.equal(source.title, 'Вмещающий разлом');
  assert.equal(source.revision, '1.0.0.0');
  assert.deepEqual(
    source.participants.map(p => p.kind),
    ['philosopher', 'concept']
  );
  assert.deepEqual(
    theses.map(t => t.id),
    ['О-1', 'О-2', 'О-3', 'О-4', 'Э-1', 'Э-2', 'Э-3', 'Э-4', 'А-1', 'А-2']
  );
  for (const t of theses) {
    assert.ok(
      t.text.length > 50 &&
        t.interpretation.length > 500 &&
        t.limits.length === 0 &&
        /\nОграничения, преодолеваемые тезисом\n/.test(t.interpretation) &&
        t.related.length >= 5,
      t.id
    );
    assert.ok(!/[<>]/.test(t.text));
  }
});
test('T34 тезис с двумя формализациями: опыт и выгрузка сохраняют ссылки, ограничения и обе интерпретации', () => {
  let d = two();
  for (const f of ['f1', 'f2']) {
    const r = runExperiment(d, 'О-4', f);
    assert.ok(r.dossier, JSON.stringify(r.ds));
    d = r.dossier;
  }
  assert.deepEqual(
    d.experiments.map(x => x.verdict),
    ['fits', 'contradicts']
  );
  assert.match(d.experiments[1].counterexample, /ожидалось/);
  assert.ok(d.experiments.every(x => x.ruleVersion === 1 && x.engine && x.seed && x.worldHash !== x.startHash));
  const back = readDossier(JSON.parse(JSON.stringify(dossierFile(d))));
  assert.deepEqual(back.diagnostics, []);
  assert.deepEqual(back.dossier, d);
  const t = back.dossier.theses.find(x => x.id === 'О-4');
  assert.deepEqual(
    t.forms.map(f => f.interpretation),
    ['Первое толкование', 'Второе толкование']
  );
  assert.deepEqual(t.limits, ['Своя граница', 'И другая']);
  assert.equal(back.dossier.source.concept, 'PS-6933-6RIK');
  assert.equal(back.dossier.source.revision, '1.0.0.0');
  const text = dossierText(d);
  for (const s of [
    'PS-6933-6RIK',
    'Первое толкование',
    'Второе толкование',
    'контрпример',
    'Об истинности самих тезисов они не судят',
  ])
    assert.ok(text.includes(s), s);
});
test('§15.4 туда и обратно: вставка в документ Philosynth обратима до байта, повторная заменяет прежнюю', () => {
  const f = dossierFile(two()),
    a = attachDossier(html, f, 'отчёт <script>'),
    b = attachDossier(a, f, 'другой отчёт');
  assert.equal(detachDossier(a), html);
  assert.equal(detachDossier(b), html);
  assert.ok(isPhilosynth(a));
  const r = readPhilosynth(b).document;
  assert.deepEqual(r.theses, readPhilosynth(html).document.theses);
  assert.deepEqual(readDossier(r.attached).diagnostics, []);
  assert.equal((b.match(/architect:begin/g) ?? []).length, 1);
  assert.ok(!a.includes('отчёт <script>'));
});
test('§15.4 одно правило — несколько толкований; правка правила по ссылке не ломает досье', () => {
  let d = two();
  d = edit(d, 'form.add', { thesis: 'Э-1', rule: 'circle', title: 'То же правило', interpretation: 'Иной смысл' });
  assert.equal(d.theses.flatMap(t => t.forms).filter(f => f.rule === 'circle').length, 2);
  assert.equal(runExperiment(d, 'Э-1', 'f1').ds[0].code, 'thesis.expected');
});
test('§15.4 условия совпадения двух формализаций: величина, допуск, срок', () => {
  let d = two();
  const r = equivalence(d, { thesis: 'О-4', a: 'f1', b: 'f2', metric: 'distance', tolerance: 0.02, until: 3 });
  assert.equal(r.equivalence.same, false);
  assert.ok(r.equivalence.at > 0 && r.equivalence.at < 3);
  const s = equivalence(r.dossier, { thesis: 'О-4', a: 'f1', b: 'f2', metric: 'distance', tolerance: 0.5, until: 1 });
  assert.equal(s.equivalence.same, true);
  assert.match(s.equivalence.condition, /ничего не утверждается/);
  assert.equal(s.dossier.equivalences.length, 2);
  assert.deepEqual(checkDossier(s.dossier), []);
});
test('§15.4 запись сыгранного опыта: чужой мир не принимается, вмешательство отмечено', () => {
  const d = two(),
    root = createWorld(pairConfig()).world,
    at = run(root, 720).world,
    r = recordExperiment(d, { thesis: 'О-4', form: 'f1', root, head: at, at, edits: 2 });
  assert.equal(r.experiment.verdict, 'fits');
  assert.equal(r.experiment.edited, true);
  assert.match(r.experiment.note, /Правок/);
  const other = createWorld(pairConfig({ seed: 'иное' })).world;
  assert.equal(
    recordExperiment(d, { thesis: 'О-4', form: 'f1', root: other, head: other, at: other }).ds[0].code,
    'thesis.world'
  );
});
test('§15.4 рейтинга истинности нет; негодные ссылки, версии и суммы отвергаются', () => {
  const seal = d => {
      const b = JSON.parse(
        JSON.stringify({ format: 'architect.thesis', schemaVersion: '1.0', engineVersion: 'x', dossier: d })
      );
      return { ...b, contentHash: hashOf(b) };
    },
    bad = f => {
      const d = structuredClone(exampleDossier());
      f(d);
      return readDossier(seal(d)).diagnostics[0];
    };
  assert.match(
    bad(d => {
      d.theses[0].truth = 1;
    }).message,
    /истинности/
  );
  assert.match(
    bad(d => {
      d.experiments[0].score = 0.5;
    }).message,
    /истинности/
  );
  assert.ok(
    bad(d => {
      d.theses[0].forms[0].rule = 'нет';
    })
  );
  assert.ok(
    bad(d => {
      d.rules[0].config.bodies[0].m = -1;
    })
  );
  assert.ok(
    bad(d => {
      d.experiments[0].form = 'f9';
    })
  );
  assert.ok(
    bad(d => {
      d.experiments[0].verdict = 'true';
    })
  );
  assert.equal(
    bad(() => {}),
    undefined
  );
  const f = dossierFile(exampleDossier());
  assert.equal(readDossier({ ...f, contentHash: '0'.repeat(64) }).diagnostics[0].code, 'file.hash');
  assert.equal(readDossier({ ...f, schemaVersion: '2.0' }).diagnostics[0].code, 'file.version');
  assert.equal(editDossier(exampleDossier(), 'form.add', { thesis: 'О-9' }).ds[0].code, 'thesis.missing');
});
test('§15.4 чужие и повреждённые документы: отказ словами, разметка не исполняется', () => {
  assert.equal(readPhilosynth('<html><body>текст</body></html>').diagnostics[0].code, 'philosynth.format');
  assert.equal(readPhilosynth(html.replace('"version": 2', '"version": 3')).diagnostics[0].code, 'philosynth.version');
  assert.equal(readPhilosynth(html.replace('"version": 2', '"version": ')).diagnostics[0].code, 'philosynth.state');
  assert.equal(readPhilosynth(html.replaceAll('PS-6933-6RIK', '')).diagnostics[0].code, 'philosynth.id');
  const none = readPhilosynth(html.replace('data-section="Сводная таблица тезисов"', 'data-section="Иное"'));
  assert.equal(none.diagnostics[0].severity, 'warning');
  assert.equal(none.document.theses.length, 0);
  for (let i = 0; i < 300; i++) {
    const at = (i * 7919) % html.length;
    readPhilosynth(html.slice(0, at) + '<"' + html.slice(at + 3));
  }
  assert.ok(
    readPhilosynth('<script id="philosynth-state">{"version":2}</script>' + '<div>'.repeat(5000)).diagnostics.length
  );
});
