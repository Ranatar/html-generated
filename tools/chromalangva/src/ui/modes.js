// Режимы (этап 5): Словарь с лексикографом, Словообразование, Образцы, Нейтрализации, Глаза.
// Каждый открывается с любого образца: работает с текущим листом или переносит на холст.
import { processText } from '../core/index.js';
import { ALL, lookup, canon } from '../core/lexicon.js';
import { lemma } from '../core/gloss.js';
import { ROOTS, ROWS, layerLch } from '../data/phonology.js';
import { SILHOUETTES } from '../data/lexicon.js';
import { checkWord, wordFromFormula, applyRule, RULE_NAME, experiments, readabilityMap, EYES, EYE_NAME } from '../core/lexicography.js';
import { eyeReport, tenseUnder } from '../core/eyes.js';
import { tetraTable, tetraReport, screenMetamer, PEAKS } from '../core/tetra.js';
import { layout } from '../core/layout.js';
import { drawSheet, fit, spriteCache } from '../render/canvas/sheet.js';
import { MARK } from '../core/neutralize.js';
import { swatch } from './swatch.js';
import { SAMPLES } from '../data/texts.js';
import { walk } from '../core/edit.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const say = (w) => lemma(w).replace(/\./g, ' ');
const ROW_NAME = { abs: 'отвлечённая (светлая)', neu: 'средняя', con: 'вещественная (тёмная)' };
const RULES = Object.keys(RULE_NAME);
const fmt = (d) => (d == null ? '—' : d.toFixed(3).replace('.', ','));

// Небольшой лист на холсте
export function sheetCanvas(text, W, H, opt = {}) {
  const c = el('canvas', 'thumb');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const P = processText(text);
  const L = P.errors.length ? null : layout(P.realized);
  // высота по пропорции листа, не выше opt.maxH
  if (L && opt.autoH) H = Math.min(opt.maxH || 900, Math.max(160, Math.round((W - 24) * (L.bbox.y1 - L.bbox.y0) / (L.bbox.x1 - L.bbox.x0)) + 24));
  c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
  if (!L) return c;
  const v = fit(L, W, H, opt.margin || 12);
  v.k = Math.min(v.k, opt.maxK || 1);
  const bw = L.bbox.x1 - L.bbox.x0, bh = L.bbox.y1 - L.bbox.y0;
  v.ox = W / 2 - v.k * (L.bbox.x0 + bw / 2); v.oy = H / 2 - v.k * (L.bbox.y0 + bh / 2);
  drawSheet(c.getContext('2d'), P.realized, L, { still: true, view: v, dpr, eye: opt.eye, cache: spriteCache(), theme: opt.theme || document.body.dataset.theme || (document.body.classList.contains('theme-engraving') ? 'engraving' : 'night') });
  // попадание по полю — адрес поля
  const byNode = new Map(walk(P.tree).map((e) => [e.node, e.addr]));
  c.hitAt = (ev) => {
    const rc = c.getBoundingClientRect();
    const x = (ev.clientX - rc.left - v.ox) / v.k, y = (ev.clientY - rc.top - v.oy) / v.k;
    let best = null;
    for (const f of P.realized.fields) { const q = L.fields[f.id]; const d = Math.hypot(x - q.x, y - q.y); if (d <= q.r && (!best || d < best.d)) best = { d, f }; }
    return best ? byNode.get(best.f.node) : null;
  };
  c.fieldScreen = (addr) => { const f = P.realized.fields.find((x) => byNode.get(x.node) === addr); if (!f) return null; const q = L.fields[f.id]; const rc = c.getBoundingClientRect(); return { x: rc.left + q.x * v.k + v.ox, y: rc.top + q.y * v.k + v.oy }; };
  return c;
}

// ── Словарь ──
export function renderDict(host, ctx) {
  host.innerHTML = '';
  const wrap = el('div', 'dict');
  const grid = el('div', 'dict-grid');
  const side = el('div', 'dict-side');
  wrap.append(grid, side); host.append(wrap);
  const only = ctx.only ? new Set(ctx.only) : null;
  grid.append(el('h2', null, only ? 'Слова этого листа' : 'Словарь: сектор тона × светлота'));
  grid.append(el('p', 'hint', 'Столбец — корень (категория), строка — светлота тела (абстрактность). В клетке слова различаются силуэтом и слоями; щелчок — статья и соседи. Пустые клетки — свободные места языка.'));
  if (only) { const b = el('button', 'mini', 'весь словарь'); b.onclick = () => renderDict(host, { ...ctx, only: null }); grid.append(b); }
  const t = el('table', 'sector');
  const hr = el('tr'); hr.append(el('th'));
  for (const r of ROOTS) { const th = el('th'); th.append(swatch(`#(${r.id}.cir)`, 18), el('span', null, ' ' + r.cat)); hr.append(th); }
  t.append(hr);
  for (const row of Object.keys(ROWS)) {
    const tr = el('tr'); tr.append(el('th', 'rowh', ROW_NAME[row]));
    for (const r of ROOTS) {
      const td = el('td');
      const ws = ALL.filter((w) => w.body.root === r.id && (w.row || 'neu') === row && !(w.fused && w.fused.length) && (!only || only.has(w.id)));
      for (const w of ws) {
        const b = el('button', 'wbtn'); b.title = `${w.id} · ${w.f}`;
        b.append(swatch(w.id, 26), el('span', null, say(w)));
        b.onclick = () => article(side, w, ctx);
        td.append(b);
      }
      if (!ws.length) td.classList.add('void');
      tr.append(td);
    }
    t.append(tr);
  }
  grid.append(t);
  lexicographer(side, ctx);
}

function article(side, w, ctx) {
  side.innerHTML = '';
  const card = el('div', 'pp-card');
  const h = el('div', 'insp-title'); h.append(swatch(w.id, 72));
  const tt = el('div'); tt.append(el('b', null, say(w)), el('small', null, w.id + ' · ' + w.f)); h.append(tt);
  card.append(h);
  if (w.why) card.append(el('p', 'pp-text', w.why));
  card.append(el('p', 'pp-text mono', 'состав: ' + canon(w)));
  const r = checkWord(w);
  neighbours(card, r);
  const bb = el('div', 'btnrow');
  const b1 = el('button', null, 'на холст'); b1.onclick = () => ctx.toCanvas(w.id); bb.append(b1);
  const b2 = el('button', null, 'в словообразование'); b2.onclick = () => ctx.toDeriv(w.id); bb.append(b2);
  const b3 = el('button', null, 'в лексикограф'); b3.onclick = () => lexicographer(side, ctx, canon(w), w.row); bb.append(b3);
  card.append(bb);
  side.append(card);
}

function neighbours(card, r) {
  if (r.problems.length) { card.append(el('h3', null, 'Нарушения состава')); const ul = el('ul', 'notes'); for (const p of r.problems) { const li = el('li', 'lv-0'); li.append(el('b', null, 'не годится: '), document.createTextNode(p)); ul.append(li); } card.append(ul); }
  card.append(el('h3', null, 'Сливается с'));
  card.append(el('p', 'pp-text', r.merges.length ? r.merges.map((x) => `«${say(x)}» (${x.id})`).join(', ') + ' — то же поле: ступень тела не различает' : 'ни с чем — такого поля в словаре нет'));
  card.append(el('h3', null, 'Соседи — отличие в одном канале'));
  if (!r.near.length) { card.append(el('p', 'pp-text', 'соседей нет')); return; }
  const t = el('table', 'near');
  const hd = el('tr'); for (const x of ['', 'слово', 'чем отличается', 'ΔE', 'прот.', 'дейт.', 'трит.']) hd.append(el('th', null, x)); t.append(hd);
  for (const n of r.near.slice(0, 12)) {
    const tr = el('tr');
    const td0 = el('td'); td0.append(swatch(n.w.id, 22)); tr.append(td0);
    tr.append(el('td', null, say(n.w)), el('td', null, n.by + (n.pair ? ` (${n.pair.join(' ↔ ')})` : '')), el('td', mk(n.d), fmt(n.d)));
    for (const e of EYES) tr.append(el('td', mk(n.eyes && n.eyes[e]), fmt(n.eyes && n.eyes[e])));
    t.append(tr);
  }
  card.append(t);
}
const mk = (d) => (d == null ? '' : d < 0.02 ? 'v-n' : d < 0.04 ? 'v-d' : 'v-ok');

// Лексикограф: собрать новое слово и сразу увидеть, с кем оно сливается
function lexicographer(side, ctx, f0 = 'blu.cir +acc:yel', row0 = 'neu') {
  side.innerHTML = '';
  const card = el('div', 'pp-card');
  card.append(el('h2', null, 'Лексикограф'));
  card.append(el('p', 'hint', 'Соберите новое слово: основа, силуэт, до трёх слоёв. Проверка покажет нарушения состава и с кем слово сливается — у себя и в глазах дихроматов.'));
  const st = { root: 'blu', step: 1, sil: 'cir', row: row0, layers: [] };
  const m = /^([a-z]{3})(?:\^(\d))?\.([a-z]{3})(.*)$/.exec(f0);
  if (m) { st.root = m[1]; st.step = +(m[2] || 1); st.sil = m[3]; for (const p of m[4].trim().split(/\s+/).filter(Boolean)) { const q = /^\+([a-z]+):([a-z]{3})(?:\^(\d))?$/.exec(p); if (q) st.layers.push({ kind: q[1], root: q[2], step: +(q[3] || 1) }); } }
  const formula = () => `${st.root}${st.step > 1 ? '^' + st.step : ''}.${st.sil}` + st.layers.map((l) => ` +${l.kind}:${l.root}${l.step > 1 ? '^' + l.step : ''}`).join('');
  const out = el('div');
  const ctl = el('div');
  card.append(ctl, out); side.append(card);
  const seg = (label, opts, cur, set) => {
    const r = el('div', 'row'); r.append(el('span', null, label));
    const o = el('div', 'opts');
    for (const [v, t, sw] of opts) { const b = el('button', v === cur ? 'on' : ''); if (sw) b.append(swatch(sw, 18)); b.append(document.createTextNode(t)); b.onclick = () => { set(v); draw(); }; o.append(b); }
    r.append(o); return r;
  };
  function draw() {
    ctl.innerHTML = '';
    ctl.append(seg('корень', ROOTS.map((r) => [r.id, r.cat, `#(${r.id}.cir)`]), st.root, (v) => { st.root = v; }));
    const range = el('div', 'row'); range.append(el('span', null, 'ступень'));
    const rin = el('input'); rin.type = 'range'; rin.min = 1; rin.max = 3; rin.step = 1; rin.value = st.step;
    rin.oninput = () => { st.step = +rin.value; draw(); };
    range.append(rin); ctl.append(range);
    ctl.append(seg('силуэт', Object.entries(SILHOUETTES).map(([k, v]) => [k, v.name, `#(${st.root}.${k})`]), st.sil, (v) => { st.sil = v; }));
    ctl.append(seg('строка', Object.keys(ROWS).map((k) => [k, ROW_NAME[k].split(' ')[0]]), st.row, (v) => { st.row = v; }));
    st.layers.forEach((l, i) => {
      const r = el('div', 'row'); r.append(el('span', null, 'слой ' + (i + 1)));
      const o = el('div', 'opts');
      for (const k of ['acc', 'spk']) { const b = el('button', l.kind === k ? 'on' : '', k === 'acc' ? 'вкладка' : 'вкрапления'); b.onclick = () => { l.kind = k; draw(); }; o.append(b); }
      for (const rr of ROOTS) { const b = el('button', l.root === rr.id ? 'on' : ''); b.append(swatch(`#(${rr.id}.cir)`, 14)); b.title = rr.cat; b.onclick = () => { l.root = rr.id; draw(); }; o.append(b); }
      const x = el('button', null, '✕'); x.onclick = () => { st.layers.splice(i, 1); draw(); }; o.append(x);
      r.append(o); ctl.append(r);
    });
    if (st.layers.length < 4) { const b = el('button', 'mini', '+ слой'); b.onclick = () => { st.layers.push({ kind: 'acc', root: st.root === 'yel' ? 'red' : 'yel', step: 1 }); draw(); }; ctl.append(b); }
    out.innerHTML = '';
    const f = formula();
    const r = wordFromFormula(f, st.row);
    const prev = el('div', 'lexprev');
    prev.append(swatch(`#(${f}).${st.row}`, 110));
    for (const e of EYES) { const d = el('div', 'eyeprev'); d.append(swatch(`#(${f}).${st.row}`, 48, { eye: e }), el('small', null, EYE_NAME[e])); prev.append(d); }
    out.append(prev, el('p', 'pp-text mono', f));
    if (r.error) { out.append(el('p', 'perr', r.error)); return; }
    neighbours(out, checkWord(r.w));
    const b = el('button', 'mini', 'на холст'); b.onclick = () => ctx.toCanvas(`#(${f}).${st.row}`); out.append(b);
  }
  draw();
}

// ── Словообразование ──
export function renderDeriv(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page');
  box.append(el('h2', null, 'Словообразование'));
  box.append(el('p', 'hint', 'Правило — функция над формулой, а не таблица готовых слов: возьмите слово и посмотрите, как меняется поле под каждым правилом и совпадает ли результат с готовым словом словаря.'));
  const sel = el('select');
  for (const r of ROOTS) { const g = el('optgroup'); g.label = r.cat; for (const w of ALL.filter((x) => x.body.root === r.id && !x.derived)) { const o = el('option', null, say(w) + ' · ' + w.id); o.value = w.id; g.append(o); } sel.append(g); }
  sel.value = ctx.word && lookup(ctx.word) ? ctx.word : 'friend';
  const out = el('div');
  box.append(el('label', 'pick', 'слово '), sel, out);
  host.append(box);
  function draw() {
    out.innerHTML = '';
    const w = lookup(sel.value);
    const head = el('div', 'insp-title'); head.append(swatch(w.id, 72)); const tt = el('div'); tt.append(el('b', null, say(w)), el('small', null, canon(w))); head.append(tt); out.append(head);
    const t = el('table', 'deriv');
    const hd = el('tr'); for (const x of ['правило', 'поле', 'формула', 'в словаре']) hd.append(el('th', null, x)); t.append(hd);
    for (const rule of RULES) {
      const r = applyRule(w, rule);
      const tr = el('tr');
      tr.append(el('td', null, `${RULE_NAME[rule]} (${rule})`));
      const td = el('td'); td.append(swatch(`${w.id}+${rule.toLowerCase()}`, 46)); tr.append(td);
      tr.append(el('td', 'mono', r.formula));
      const td2 = el('td');
      if (r.same) { const b = el('button', 'mini', `= «${say(r.same)}»`); b.onclick = () => { sel.value = r.same.id; draw(); }; td2.append(b); } else td2.append(el('span', 'hint', 'нового слова в словаре нет'));
      const go = el('button', 'mini', 'на холст'); go.onclick = () => ctx.toCanvas(`${w.id}+${rule.toLowerCase()}`); td2.append(go);
      tr.append(td2); t.append(tr);
    }
    out.append(t);
    // сращение
    out.append(el('h3', null, 'Сращение: два поля с общим контуром'));
    const s2 = el('select'); for (const x of ALL.filter((y) => !y.derived)) { const o = el('option', null, say(x)); o.value = x.id; s2.append(o); }
    s2.value = 'stone';
    const s3 = el('select'); const o0 = el('option', null, '— без отношения на шве'); o0.value = ''; s3.append(o0);
    for (const x of ALL.filter((y) => y.body.root === 'orn')) { const o = el('option', null, say(x)); o.value = x.id; s3.append(o); }
    const res = el('div', 'fuse');
    const upd = () => { res.innerHTML = ''; const txt = `${w.id}&${s3.value ? `[${s3.value}]` : ''}${s2.value}`; res.append(swatch(txt, 90, { zoom: 1.1 }), el('span', 'mono', txt)); const b = el('button', 'mini', 'на холст'); b.onclick = () => ctx.toCanvas(txt); res.append(b); };
    s2.onchange = upd; s3.onchange = upd;
    out.append(el('span', null, `«${say(w)}» & `), s2, s3, res);
    upd();
  }
  sel.onchange = draw;
  draw();
}

// ── Образцы ──
export function renderSamples(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page');
  box.append(el('h2', null, 'Образцы спецификации'));
  const fm = SAMPLES.find((s) => s.id === 'forest-morning');
  if (fm) {
    box.append(el('h3', null, 'Связный текст «Утро в лесу» и его дуга'));
    box.append(el('p', 'hint', 'Дуга — по строкам: средняя «теплота» тел (тёплые тона — процесс, отношение, аффект; холодные — сущность, коммуникация) и средняя насыщенность. Словами её описывает §9.6.'));
    box.append(arc(fm.text));
  }
  const grid = el('div', 'samples');
  for (const s of SAMPLES) {
    const card = el('div', 'scard');
    card.append(el('b', null, s.title || s.id));
    card.append(sheetCanvas(s.text, 300, 170, { maxK: 0.75 }));
    card.append(el('p', 'mono small', s.text.length > 160 ? s.text.slice(0, 160) + '…' : s.text));
    const P = processText(s.text);
    card.append(el('p', 'tr small', P.interlinear && P.interlinear.length > 200 ? P.interlinear.slice(0, 200) + '…' : P.interlinear));
    const bb = el('div', 'btnrow');
    for (const [t, f] of [['на холст', () => ctx.toCanvas(s.text, true)], ['глазами', () => ctx.toEyes(s.text)], ['слова', () => ctx.toDict(P.realized.fields.filter((x) => x.word).map((x) => x.word.id))]]) { const b = el('button', null, t); b.onclick = f; bb.append(b); }
    card.append(bb);
    grid.append(card);
  }
  box.append(grid);
  host.append(box);
}

// Дуга связного текста: теплота и насыщенность по строкам
export function arcData(text) {
  const P = processText(text);
  const rows = new Map();
  for (const f of P.realized.fields) {
    if (!f.body) continue;
    if (!rows.has(f.line)) rows.set(f.line, []);
    rows.get(f.line).push(f.body);
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([line, bs]) => ({
    line,
    warmth: bs.reduce((s, [, , h]) => s + Math.cos(((h - 40) * Math.PI) / 180), 0) / bs.length,
    chroma: bs.reduce((s, [, C]) => s + C, 0) / bs.length,
  }));
}
function arc(text) {
  const d = arcData(text);
  const W = 520, H = 170, c = el('canvas', 'arc');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const x = (i) => 40 + (i * (W - 70)) / Math.max(1, d.length - 1);
  const yW = (v) => H - 28 - ((v + 1) / 2) * (H - 50);
  const yC = (v) => H - 28 - (v / 0.2) * (H - 50);
  g.strokeStyle = '#3a3f50'; g.lineWidth = 1;
  for (let i = 0; i < d.length; i++) { g.beginPath(); g.moveTo(x(i), 12); g.lineTo(x(i), H - 28); g.stroke(); }
  g.fillStyle = '#9a98aa'; g.font = '11px sans-serif'; g.textAlign = 'center';
  d.forEach((p, i) => g.fillText('строка ' + (i + 1), x(i), H - 10));
  const line = (key, y, col, label) => {
    g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath();
    d.forEach((p, i) => (i ? g.lineTo(x(i), y(p[key])) : g.moveTo(x(i), y(p[key]))));
    g.stroke();
    d.forEach((p, i) => { g.fillStyle = col; g.beginPath(); g.arc(x(i), y(p[key]), 3.5, 0, Math.PI * 2); g.fill(); });
    g.textAlign = 'left'; g.fillText(label, x(0) + 6, y(d[0][key]) - 8);
  };
  line('warmth', yW, '#e5703f', 'теплота');
  line('chroma', yC, '#6fa6e8', 'насыщенность');
  return c;
}

// ── Нейтрализации ──
export function renderNeutral(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page');
  box.append(el('h2', null, 'Нейтрализации: сказать неразличимое'));
  box.append(el('p', 'hint', 'Каждый опыт — две записи, разные по смыслу, на экране совпадающие или почти совпадающие. ΔE — расстояние в OKLab; меньше 0,02 — неразличимо («—»), до 0,04 — спорно («±»).'));
  let group = null, list = null;
  for (const x of experiments()) {
    if (x.group !== group) { group = x.group; box.append(el('h3', null, group)); list = el('div', 'pairs'); box.append(list); }
    const p = el('div', 'pair');
    const a = el('div', 'pcell'); a.append(swatch(x.a, 70, { eye: x.eye, zoom: 1.0 }), el('span', 'mono small', x.a));
    const b = el('div', 'pcell'); b.append(swatch(x.b, 70, { eye: x.eye, zoom: 1.0 }), el('span', 'mono small', x.b));
    const m = el('div', 'pmeas');
    m.append(el('b', 'v-' + (x.verdict === 'neutralized' ? 'n' : x.verdict === 'disputed' ? 'd' : 'ok'), `${MARK[x.verdict]} ΔE ${fmt(x.measure)}`), el('p', 'small', x.note));
    const go = el('button', 'mini', 'на холст'); go.onclick = () => ctx.toCanvas(`${x.a}\n/\n${x.b}`, true); m.append(go);
    p.append(a, b, m); list.append(p);
  }
  box.append(el('h3', null, 'Карта «тон × светлота»: где категория ещё различима'));
  box.append(el('p', 'hint', 'В клетке — пять ступеней модальности слева направо (реалис → ирреалис): различима ли категория от соседних корней.'));
  const t = el('table', 'rmap');
  const hd = el('tr'); hd.append(el('th')); for (const row of Object.keys(ROWS)) hd.append(el('th', null, ROW_NAME[row])); t.append(hd);
  for (const r of readabilityMap()) {
    const tr = el('tr'); const th = el('th'); th.append(swatch(`#(${r.root}.cir)`, 16), document.createTextNode(' ' + r.cat)); tr.append(th);
    for (const row of r.rows) { const td = el('td'); for (const v of row.cat) td.append(el('span', 'cell v-' + (v === 'neutralized' ? 'n' : v === 'disputed' ? 'd' : 'ok'), MARK[v])); tr.append(td); }
    t.append(tr);
  }
  box.append(t);
  host.append(box);
}

// ── Глаза ──
// Тетрахромат (2.7): RNL-модель, трихромат против тетрахромата
function tetraCard(R) {
  const tc = el('div', 'eyecard tetra');
  tc.append(el('b', null, 'тетрахромат: четвёртая колбочка'));
  tc.append(el('p', 'small', `Модель шума рецепторов (Vorobyev–Osorio, 1998): колбочки — номограмма Говардовского, S ${PEAKS.S}, M ${PEAKS.M}, M′ ${PEAKS.Mp}, L ${PEAKS.L} нм; доли L:M:S = 10:5:1 у трихромата и L:M′:M:S = 6:4:5:1 у тетрахромата. ΔS — в порогах: 1 — едва различимо.`));
  const f2 = (x) => x.toFixed(2).replace('.', ',');
  const tbl = (head, rows) => { const t = el('table', 'tetra-t'); const h = el('tr'); for (const c of head) h.append(el('th', null, c)); t.append(h); for (const r of rows) { const tr = el('tr'); for (const c of r) tr.append(el('td', null, c)); t.append(tr); } return t; };
  const sheet = tetraReport(R).slice(0, 3);
  if (sheet.length) {
    tc.append(el('p', 'small', 'На этом листе — самые близкие пары тел разных категорий:'));
    tc.append(tbl(['пара', 'три', 'четыре'], sheet.map((p) => [`«${lemma(p.a.word)}» — «${lemma(p.b.word)}»`, f2(p.tri), f2(p.tetra)])));
  }
  tc.append(el('p', 'small', 'Ближайшие корни по строкам:'));
  tc.append(tbl(['пара', 'три', 'четыре'], tetraTable().filter((_, i) => i % 3 === 0).map((p) => [p.text, f2(p.tri), f2(p.tetra)])));
  tc.append(el('p', 'small', 'На экране тетрахромат различает язык не лучше трихромата: у экрана три первичных, и четвёртое измерение схлопывается, а доля L, отданная M′, добавляет шума. Зато живой свет и его экранная копия для него не одно и то же:'));
  tc.append(tbl(['свет, нм', 'три', 'четыре'], [470, 530, 560, 580, 600].map((l) => { const m = screenMetamer(l); return [String(l), f2(m.tri), f2(m.tetra)]; })));
  tc.append(el('p', 'small', 'Сильнее всего — в жёлто-оранжевой части, у тел качества и отношения. Хромалангва, написанная красками, может нести для тетрахромата оттенок, которого нет на экране; язык этот запас не использует (§A.6, п. 10).'));
  return tc;
}

export function renderEyes(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page');
  box.append(el('h2', null, 'Глаза: тот же лист глазами дихроматов'));
  box.append(el('p', 'hint', 'Протаноп и дейтераноп — матрицы Machado–Oliveira–Fernandes (2009), тританоп — Brettel–Viénot–Mollon (1997); полная выраженность. Под каждым листом — что этот глаз прочтёт иначе. Последним — гравюра, бесцветное письмо: её читают все глаза одинаково.'));
  const P = processText(ctx.text);
  if (P.errors.length) { box.append(el('p', 'perr', P.errors.join('; '))); host.append(box); return; }
  const g = el('div', 'eyes');
  for (const eye of [null, ...EYES]) {
    const c = el('div', 'eyecard');
    c.append(el('b', null, eye ? EYE_NAME[eye] : 'обычное зрение'));
    c.append(sheetCanvas(ctx.text, 460, 300, { eye, maxK: 1, autoH: true, maxH: 820 }));
    if (eye) {
      const items = eyeReport(P.realized, eye);
      const ul = el('ul', 'notes');
      if (!items.length) ul.append(el('li', 'ok', 'Читает этот лист так же.'));
      for (const it of items) { const li = el('li', it.d1 < 0.02 ? 'lv-1' : 'lv-2'); li.append(el('b', null, (it.d1 < 0.02 ? 'не читает' : 'спорно') + ` (ΔE ${fmt(it.d1)}): `), document.createTextNode(it.text)); ul.append(li); }
      const tu = tenseUnder(eye, { pst: layerLch('vio', 2), now: layerLch('vio', 1), fut: layerLch('vio', 3) });
      ul.append(el('li', 'lv-3', `время: прошедшее ↔ настоящее ${fmt(tu.pst_now)}, настоящее ↔ будущее ${fmt(tu.now_fut)}`));
      c.append(ul);
    }
    g.append(c);
  }
  // гравюра рядом: тон — штриховкой
  const ec = el('div', 'eyecard');
  ec.append(el('b', null, 'гравюра — бесцветное письмо'));
  ec.append(sheetCanvas(ctx.text, 460, 300, { maxK: 1, autoH: true, maxH: 820, theme: 'engraving' }));
  ec.append(el('p', 'small', 'Тон — штриховка, светлота строки — шаг штриха, модальность — его непрерывность, ступень — наклон (§1.9).'));
  g.append(ec);
  g.append(tetraCard(P.realized));
  box.append(g);
  host.append(box);
}
