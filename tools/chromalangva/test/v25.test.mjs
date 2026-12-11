import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processText } from '../src/core/index.js';
import { layout, checkLayout } from '../src/core/layout.js';
import { SAMPLES } from '../src/data/texts.js';
import { toneMark, modMark, ROW_STROKES, MOD_DASH, inkOf, HAND_INK, pencil } from '../src/render/canvas/hand.js';
import { HATCH } from '../src/render/canvas/engrave.js';
import T from '../dev/spec/tables.mjs';

const real = SAMPLES.map((s) => ({ id: s.id, P: processText(s.text) })).filter((x) => !x.P.errors.length);
const overlaps = (R, L) => checkLayout(R, L).filter((t) => t.startsWith('наложение') || t.startsWith('оператор'));

test('лента строками: стороны прижаты к осям — агенс перед головой, пациенс после, модификатор над, обстоятельство под', () => {
  for (const { id, P } of real) {
    const R = P.realized, L = layout(R, { ribbon: true, dir: 'h', width: 1400 });
    for (const l of R.links) {
      if (l.type === 'contact' || l.role === 'alt') continue;
      const a = L.fields[l.from], fr = L.frames.find((f) => f.core === l.to && f.head === l.from);
      const b = fr ? { x: (fr.x0 + fr.x1) / 2, y: (fr.y0 + fr.y1) / 2 } : L.fields[l.to];
      if (l.role === 'ag') assert.ok(b.x < a.x, `${id}: агенс ${l.to} не перед головой`);
      if (l.role === 'pt' || l.role === 'caus' || l.role === 'rel') assert.ok(b.x > a.x, `${id}: ${l.role} ${l.to} не после головы`);
      if (l.role === 'mod') assert.ok(b.y < a.y, `${id}: модификатор ${l.to} не над головой`);
      if (l.role === 'circ') assert.ok(b.y > a.y, `${id}: обстоятельство ${l.to} не под головой`);
    }
    assert.deepEqual(overlaps(R, L), [], `${id}: наложения на ленте`);
  }
});

test('лента столбцами: поворот по часовой стрелке, знаки не наезжают, нечётный столбец сверху вниз', () => {
  for (const { id, P } of real) {
    const R = P.realized, L = layout(R, { ribbon: true, dir: 'v', width: 1e6 });
    assert.equal(L.ribbon.dir, 'v');
    assert.equal(L.ribbon.rows, 1, `${id}: при бесконечной длине столбец один`);
    assert.deepEqual(overlaps(R, L), [], `${id}: наложения в столбце`);
    for (const l of R.links) {
      if (l.type === 'contact' || l.role === 'alt' || L.frames.some((f) => f.core === l.to)) continue;
      const a = L.fields[l.from], b = L.fields[l.to];
      if (l.role === 'ag') assert.ok(b.y < a.y, `${id}: агенс не над головой`);
      if (l.role === 'mod') assert.ok(b.x > a.x, `${id}: модификатор не справа`);
      if (l.role === 'circ') assert.ok(b.x < a.x, `${id}: обстоятельство не слева`);
    }
  }
});

test('бустрофедон: чётный столбец читается снизу вверх, перенос — между высказываниями', () => {
  const P = processText(SAMPLES.find((s) => s.id === 'forest-morning').text);
  const R = P.realized, L = layout(R, { ribbon: true, dir: 'v', width: 700 });
  assert.ok(L.ribbon.rows >= 2);
  const bars = L.seams.filter((s) => s.kind === 'bar');
  assert.equal(bars.length, R.lines.length - 1, 'черта между каждыми двумя высказываниями');
  // в каждом высказывании агенс ядра — над ядром в нечётных столбцах и под ним в чётных
  const cols = [...new Set(L.lines.map((ln) => Math.round(ln.x0)))].sort((a, b) => a - b);
  let up = 0, down = 0;
  for (const ln of R.lines) {
    const core = ln.cores[0], ag = R.links.find((l) => l.from === core && l.role === 'ag' && l.type !== 'contact');
    if (!ag) continue;
    const box = L.lines.find((x) => x.index === ln.index);
    const k = cols.findIndex((c) => Math.abs(c - Math.round(box.x0)) < 1);
    const above = L.fields[ag.to].y < L.fields[core].y;
    if (k % 2 === 0) { assert.ok(above, `строка ${ln.index}: в нечётном столбце агенс должен быть сверху`); up++; }
    else { assert.ok(!above, `строка ${ln.index}: в чётном столбце агенс должен быть снизу`); down++; }
  }
  assert.ok(up && down, 'есть столбцы обоих направлений');
});

test('лента: касание — лигатурной дугой, операторы — в начале высказывания', () => {
  const P = processText(SAMPLES.find((s) => s.id === 'ex33').text);
  const L = layout(P.realized, { ribbon: true, dir: 'h' });
  const c = L.links.filter((l) => l.type === 'contact');
  assert.ok(c.length && c.every((l) => l.arc || l.touching));
  const Q = processText('?W2 G3 run.now { ag: bird }');
  const LQ = layout(Q.realized, { ribbon: true });
  const core = LQ.fields[Q.realized.lines[0].cores[0]];
  assert.ok(LQ.ops.length === 2 && LQ.ops.every((o) => o.x < core.x - core.r && Math.abs(o.y - core.y) < 1));
  const ord = [...LQ.ops].sort((a, b) => a.order - b.order);
  assert.ok(ord[0].x < ord[1].x, 'операторы слева направо по области действия');
});

// Счётчик штрихов: подделка холста, которая считает проведённые линии и точки
function mockCtx() {
  const c = { strokes: 0, dots: 0, dash: [] };
  return Object.assign(c, {
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {},
    stroke() { c.strokes++; }, fill() { c.dots++; }, setLineDash(d) { c.dash = d; },
  });
}

test('скоропись: знак тона — штриховка корня в 1/2/3 штриха по строке', () => {
  for (const root of Object.keys(HATCH)) for (const row of ['abs', 'neu', 'con']) {
    const c = mockCtx();
    toneMark(c, root, { row });
    const n = ROW_STROKES[row], h = HATCH[root];
    assert.equal(c.strokes, (h.lines || []).length * n, `${root} ${row}: штрихов`);
    assert.equal(c.dots, h.dots === 'only' ? 2 * n : h.dots ? n : 0, `${root} ${row}: точек`);
  }
  const c = mockCtx(); modMark(c, 're', 0, 0); assert.equal(c.strokes, 0, 'у реалиса пробы нет');
  for (const m of Object.keys(MOD_DASH)) { const d = mockCtx(); modMark(d, m, 0, 0); assert.equal(d.strokes, 1); }
  assert.equal(inkOf('ink')('red'), HAND_INK);
  assert.equal(inkOf('pencil')('red'), pencil('red'));
  assert.notEqual(pencil('red'), pencil('blu'));
});

test('спецификация 2.5: таблицы скорописи считаются из данных пера', () => {
  assert.equal(T.handTone.split('\n').length, 2 + 8);
  assert.equal(T.handMod.split('\n').length, 2 + 5);
});

test('режим «Грамматика»: все примеры разбираются чисто, все запреты ловятся проверкой', async () => {
  const { FIELD_PART, SENTENCE_PART, LADDER, LIMITS } = await import('../src/data/grammar.js');
  const { TAGS } = await import('../src/core/parse.js');
  const clean = (t) => { const P = processText(t); assert.deepEqual([P.errors, P.problems], [[], []], t); };
  for (const s of FIELD_PART) for (const v of s.values) clean(v.field);
  for (const s of SENTENCE_PART) for (const v of s.pairs) clean(v.text);
  for (const v of LADDER) clean(v.field);
  for (const v of LIMITS) { const P = processText(v.text); assert.ok(P.errors.length + P.problems.length > 0, 'запрет не пойман: ' + v.text); }
  // каждая грамматическая категория поля показана хотя бы одним значением
  const shown = new Set(FIELD_PART.flatMap((s) => s.values.map((v) => v.field)).flatMap((f) => f.split(/[.+]/)));
  for (const c of ['row', 'mod', 'tense', 'aspect', 'phase', 'num', 'sep', 'sim', 'def', 'person', 'evid', 'spec', 'ext', 'ess']) {
    assert.ok(TAGS[c].some((t) => shown.has(t)) || c === 'person', 'не показана категория ' + c);
  }
});
