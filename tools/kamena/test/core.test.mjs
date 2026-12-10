import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, serialize, processText } from '../src/core/index.js';
import { SAMPLES, IDIOMS, APOPHATIC } from '../src/data/texts.js';
import { LEXICON, LEX } from '../src/data/lexicon.js';
import { CUTS, SETTINGS } from '../src/data/grammar.js';

const strip = (n) => JSON.parse(JSON.stringify(n, (k, v) => (k === 'id' || k === 'span' || k === 'tagged') ? undefined : v));

test('лексикон: 60 видов, у каждого шесть падежей, огранка по умолчанию допустима', () => {
  assert.equal(LEXICON.length, 60);
  for (const e of LEXICON) {
    assert.equal(e.tr.length, 6, e.code);
    assert.ok(e.cuts.includes(e.defaultCut), e.code + ' defaultCut');
    assert.ok(e.mohs[0] <= e.mohs[1], e.code);
    assert.ok(e.render && e.render.base, e.code);
  }
});

test('образцы §11 разбираются без ошибок и без запретов', () => {
  for (const s of SAMPLES) {
    const r = processText(s.text);
    assert.deepEqual(r.errors, [], s.title);
    const bad = r.issues.filter(i => i.level === 'assemble' || i.level === 'grammar' || i.level === 'apophatic');
    assert.deepEqual(bad.map(i => i.code), [], s.title);
  }
});

test('идиомы узнаются', () => {
  for (const i of IDIOMS) {
    const r = processText(i.text);
    assert.equal(r.reading.idiom && r.reading.idiom.id, i.id, i.title);
  }
});

test('глосс образца 11.1', () => {
  const r = processText(SAMPLES[0].text);
  assert.deepEqual(r.reading.gloss.map(g => g.gloss), ['отрицание-СТАТ-ОПРЕД', 'порог-ПРЕД-ОПРЕД=ИНС', 'жизнь-СОБ-ФОК', 'закон-ПРОП-ОПРЕД']);
  assert.equal(r.reading.frameGloss, 'GROUND=gold → ГНОМ ; METAL=Au → ИНД ; читать снизу вверх');
});

test('11.4: повтор граната в кольце — цикл', () => {
  const r = processText(SAMPLES[3].text);
  assert.match(r.reading.gloss[4].gloss, /ЦИКЛ$/);
  assert.match(r.translation, /и вновь память/);
});

const cases = [
  ['⟦GROUND: gold; METAL: Au⟧ PER.cab{bez}[1] - CRY.fac{wir}[2]', 'apophatic', 'D1'],
  ['⟦GROUND: gold; METAL: Au⟧ PER.cab≈{bez}[1] - CRY.fac{wir}[2]', null, 'D1'],
  ['⟦GROUND: gold; METAL: Au⟧ AMB.bea{chn}[2] = PER.cab{bez}[2]', 'assemble', 'heat'],
  ['⟦GROUND: gold; METAL: Au⟧ AMB.bea{chn}[2] ~ PER.cab{bez}[2]', null, 'heat'],
  ['⟦GROUND: gold; METAL: Au⟧ OPA.cab{ten}[2]', 'assemble', 'tension'],
  ['⟦GROUND: gold; METAL: Au⟧ DIA.bri{ten}[1]', null, 'tension'],
  ['⟦GROUND: gold; METAL: Au⟧ PER.bri{pra}[1]', 'assemble', 'cut'],
  ['⟦GROUND: gold; METAL: Au⟧ TOP[yel].stp{pra}[1] !', 'assemble', 'drop-cleavage'],
  ['⟦GROUND: gold; METAL: Au⟧ RUB.cab↺a{bez}[1]', 'grammar', 'axis-nonpleo'],
  ['⟦GROUND: gold; METAL: Au⟧ IOL.fac↺c{bez}[1]', 'grammar', 'axis-missing'],
  ['⟦GROUND: gold; METAL: Au⟧ ONX[red].cab{bez}[1]', 'grammar', 'color-lexicalized'],
  ['⟦GROUND: gold; METAL: Au⟧ TUR.fac{bez}[1]', 'grammar', 'color-missing'],
  ['⟦GROUND: gold; METAL: Au⟧ RUB.cab{bez}[1] - SAP.cab{bez}[1] · DIA.bri{bez}[2]', 'grammar', 'two-heads'],
  ['⟦GROUND: black; METAL: Ni⟧ ONX.cab{bez}[1]', 'marked', 'dissolve'],
  ['⟦GROUND: nacre; METAL: Ag⟧ RUB.bri{bez}[1] - SAP.fac{wir}[2]', 'marked', 'enquerre'],
  ['⟦GROUND: none; METAL: Au; ITEM: ring⟧ ◯[DIA.bri{pra}[1]] +RUB.cab{flu}[2]', null, 'cadence-no-idiom'],
  ['⟦GROUND: none; METAL: Au⟧ SAP.fac{bez}[1] +RUB.cab{flu}[2]', 'marked', 'cadence-no-idiom'],
];
test('отрицательные и пограничные случаи: верный уровень', () => {
  for (const [text, level, code] of cases) {
    const r = processText(text);
    assert.deepEqual(r.errors, [], text);
    const hit = r.issues.find(i => i.code === code);
    if (level) assert.equal(hit && hit.level, level, text + ' → ' + code);
    else assert.equal(hit, undefined, text + ' не должно давать ' + code);
  }
});

test('каденция у идиомы: идиома сохраняется и получает владельца', () => {
  const r = processText('⟦GROUND: none; METAL: Au; ITEM: ring⟧ ◯[DIA.bri{pra}[1]] +RUB.cab{flu}[2]');
  assert.equal(r.reading.idiom.id, 'i1');
  assert.equal(r.reading.cadence.owner, 'моя');
});

const parseErrors = [
  'GROUND: gold',
  '⟦GROUND: gold⟧ RUB.cab{bez}',
  '⟦GROUND: gold; METAL: Au⟧ RUB.cab',
  '⟦GROUND: gold; METAL: Au⟧ RUB.xyz{bez}',
  '⟦GROUND: gold; METAL: Au⟧ RUB.cab{bez} · SAP.cab{bez} ⇑ DIA.bri{bez}',
  '⟦GROUND: gold; METAL: Au⟧ ◯[RUB.cab{bez} · __]',
  '⟦GROUND: gold; METAL: Au⟧ RUB.cab{bez} __',
  '⟦GROUND: marble; METAL: Au⟧ RUB.cab{bez}',
];
test('ошибки разбора с позицией', () => {
  for (const t of parseErrors) {
    const { ast, errors } = parse(t);
    assert.equal(ast, null, t);
    assert.equal(errors.length, 1, t);
    assert.ok(errors[0].at >= 0 && errors[0].at <= t.length, t);
  }
});

test('синонимы рамки и кольца', () => {
  const a = parse('⟦GROUND: jet; METAL: Ni⟧ ◯[PER.cab{bez}, PER.cab{bez}]').ast;
  assert.equal(a.frame.ground, 'black');
  assert.equal(serialize(a), '⟦GROUND: black; METAL: Ni⟧ ◯[PER.cab{bez} · PER.cab{bez}]');
});

// ── круговой тест: случайные изделия ──
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function randomUtterance(r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const mats = LEXICON.map(e => e.code);
  const stone = () => {
    const e = LEX[pick(mats)];
    const st = e.code + (e.colors ? '[' + pick(e.colors) + ']' : '') + '.' + pick(Object.keys(CUTS));
    let o = '';
    if (r() < 0.15) o += '↓';
    if (r() < 0.1) o += '↺' + pick(['a', 'b']);
    if (r() < 0.15) o += '≈';
    return st + o + '{' + pick(Object.keys(SETTINGS)) + '}' + (r() < 0.6 ? '[' + (1 + Math.floor(r() * 3)) + ']' : '');
  };
  const node = (d) => {
    const k = d > 2 ? 0 : Math.floor(r() * 7);
    if (k <= 1) return stone() + (r() < 0.15 ? ' ⊚(' + [stone(), stone()].slice(0, 1 + Math.floor(r() * 2)).join(', ') + ')' : '');
    if (k === 2) return '(' + seq(d + 1) + ')' + (r() < 0.5 ? '{chn}' : '') + (r() < 0.5 ? '[2]' : '');
    if (k === 3) return stone() + ' ⊙ {' + [node(d + 1), node(d + 1)].join(', ') + '}';
    if (k === 4) return '[' + node(d + 1) + ' ∣ ' + node(d + 1) + ' ∣ ' + node(d + 1) + ']' + (r() < 0.4 ? '⇄' : '');
    if (k === 5) { const open = r() < 0.5; return (open ? '◡[' : '◯[') + seq(d + 1, open) + ']'; }
    return '▦(' + stone() + '×' + (2 + Math.floor(r() * 9)) + ')';
  };
  const seq = (d, ring) => {
    const n = 1 + Math.floor(r() * 3);
    const g = pick(['·', '⇑', '↝']);
    const parts = [node(d)];
    for (let k = 1; k < n; k++) parts.push(pick([g, g, '=', '~', '-', '⋈', '=·CRY·']), ring && r() < 0.2 ? '__' : node(d));
    return parts.join(' ');
  };
  const frame = `⟦GROUND: ${pick(['gold', 'black', 'nacre', 'crystal', 'none', 'wood', 'bone', 'mirror', 'enamel[blu]', 'enamel[red]', 'enamel[irid]'])}; METAL: ${pick(['Au', 'Ag', 'Pt', 'Cu', 'Ni', 'El'])}` +
    (r() < 0.15 ? '; MOTTO: "Всё течёт"' : '') + (r() < 0.15 ? '; CASE: ' + pick(['velvet', 'casket', 'vitrine']) : '') + '⟧';
  const m = r();
  const text = m < 0.08 ? seq(0) + ' ‖ ' + seq(1) : m < 0.14 ? '⊞{' + [seq(1), seq(1), seq(1), seq(1)].join(' ; ') + '}' : m < 0.2 ? seq(0) + ' ⊡(' + seq(1) + ')' : seq(0);
  return frame + (r() < 0.3 ? ' ↥' : '') + ' ' + text + (r() < 0.2 ? ' !' : '');
}

test('круговой тест: parse(serialize(x)) ≡ x на 500 случайных изделиях', () => {
  const r = rng(20261210);
  let ok = 0;
  for (let k = 0; k < 500; k++) {
    const text = randomUtterance(r);
    const p1 = parse(text);
    assert.deepEqual(p1.errors, [], text);
    const s1 = serialize(p1.ast);
    const p2 = parse(s1);
    assert.deepEqual(p2.errors, [], s1);
    assert.deepEqual(strip(p2.ast), strip(p1.ast), text);
    assert.equal(serialize(p2.ast), s1);
    const full = processText(text);
    assert.ok(full.translation.length > 0 && full.description.length > 0);
    ok++;
  }
  assert.equal(ok, 500);
});

test('Камена 1.2: хиазм, сочетание высказываний, девиз и футляр', () => {
  const a = processText('⟦GROUND: nacre; METAL: Au; MOTTO: "Всё течёт"; CASE: velvet⟧ [SAP.fac{bez}[2] ∣ DIA.bri{bez}[1] ∣ RUB.fac{bez}[2]]⇄');
  assert.deepEqual(a.errors, []);
  assert.equal(a.reading.gloss[0].gloss, 'закон.vita-ПРЕД-ОПРЕД-ХИАЗМ');
  assert.match(a.translation, /На обороте: «Всё течёт»/);
  assert.equal(a.reading.pragmatics.keeping, 'сокровенное: для одного, хранимое');
  const same = processText('⟦GROUND: nacre; METAL: Au⟧ [SAP.fac{bez}[2] ∣ DIA.bri{bez}[1] ∣ AQU.fac{bez}[2]]⇄');
  assert.ok(same.issues.some(i => i.code === 'counter-same'));
  const imp = processText('⟦GROUND: gold; METAL: Au⟧ ◯[DIA.bri{pra}[1]] ‖ ◯[RUB.bri{pra}[1]]');
  assert.equal(imp.ast.body.type, 'marshal'); assert.match(imp.translation, /в союзе с этим/);
  const q = processText('⟦GROUND: black; METAL: Ag⟧ ⊞{ONX.cab{bez}[1] ; PER.cab{bez}[1] ; AMB.cab{bez}[1] ; JET.cab{bez}[1]}');
  assert.match(q.translation, /наследуя/);
  const p = processText('⟦GROUND: gold; METAL: Au⟧ SAP.stp{bez}[1] ⊙ {RUB.fac{pra}[2], EME.fac{pra}[2]} ⊡(CAR.int{flu}[1])');
  assert.match(p.translation, /притязая на «слово»/);
});

test('Камена 1.3: гнездо ⊚ — вставки внутри носителя', () => {
  const h = processText('⟦GROUND: black; METAL: Ag⟧ OPA.cab≈{bez}[1] ⊚(DIA.bri{bez}[3], TUW.fac{flu}[4], TUW.fac{flu}[4], TUW.fac{flu}[4])');
  assert.deepEqual(h.errors, []);
  assert.deepEqual(h.issues, []);
  assert.equal(h.canonical, '⟦GROUND: black; METAL: Ag⟧ OPA.cab≈{bez}[1] ⊚(DIA.bri{bez}[3], TUW.fac{flu}[4], TUW.fac{flu}[4], TUW.fac{flu}[4])');
  assert.match(h.reading.gloss[1].gloss, /-ВНУТР$/);
  assert.match(h.translation, /а внутри — бытие и трижды переключаемая полярность/);
  // мягкий носитель без ≈ — апофатика D1; спайность — не собирается; старшая вставка — не читается
  assert.ok(processText('⟦GROUND: black; METAL: Ag⟧ OPA.cab{bez}[1] ⊚(DIA.bri{flu})').issues.some(i => i.code === 'D1'));
  assert.ok(processText('⟦GROUND: gold; METAL: Au⟧ TOP[blu].fac{bez}[1] ⊚(RUB.bri{flu})').issues.some(i => i.code === 'inlay-cleavage'));
  assert.ok(processText('⟦GROUND: gold; METAL: Au⟧ SAP.fac{bez}[2] ⊚(RUB.bri{flu}[1])').issues.some(i => i.code === 'inlay-rank'));
  assert.ok(processText('⟦GROUND: gold; METAL: Au⟧ SAP.fac{bez}[1] ⊚(RUB.bri{ten})').issues.some(i => i.code === 'inlay-setting'));
});

test('Камена 1.4: эмалевое поле enamel[цвет]', () => {
  const r = processText('⟦GROUND: enamel[blu]; METAL: Ag⟧ SAP.fac{bez}[1] ⊙ {RUB.fac{bez}[2], EME.fac{bez}[2]}');
  assert.deepEqual(r.errors, []);
  assert.equal(r.canonical, '⟦GROUND: enamel[blu]; METAL: Ag⟧ SAP.fac{bez}[1] ⊙ {RUB.fac{bez}[2], EME.fac{bez}[2]}');
  assert.match(r.translation, /^Как должно: было бы так:/);
  assert.match(r.description, /^На поле синей эмали, в серебре/);
  assert.match(r.reading.frameGloss, /GROUND=enamel\[blu\] → ДОЛЖ/);
  // цвет обязателен и только у эмали
  assert.ok(processText('⟦GROUND: enamel; METAL: Au⟧ SAP.fac{bez}').errors.length);
  assert.ok(processText('⟦GROUND: gold[blu]; METAL: Au⟧ SAP.fac{bez}').errors.length);
  // контраст: серебро на белой эмали и золото на жёлтой растворяются; на синей — нет
  assert.ok(processText('⟦GROUND: enamel[wht]; METAL: Ag⟧ SAP.fac{bez}').issues.some(i => i.code === 'dissolve'));
  assert.ok(processText('⟦GROUND: enamel[yel]; METAL: Au⟧ SAP.fac{bez}').issues.some(i => i.code === 'dissolve'));
  assert.ok(!processText('⟦GROUND: enamel[blu]; METAL: Ag⟧ SAP.fac{bez}').issues.some(i => i.code === 'dissolve'));
});
