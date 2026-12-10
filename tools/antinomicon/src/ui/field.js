// Центральное поле: решётка значений, небо следствий, дерево таблиц, отсеки, свидетели.
import { h, s, clear } from './dom.js';
import { S, emit } from './state.js';
import { glyphSvg, glyphEl, GLYPH_TITLE } from './glyph.js';
import { logicInfo } from '../core/logics.js';
import { modelsFor, userLogicsFrom } from '../core/analyze.js';
import { computeSky } from './compute.js';
import { buildTableau } from '../core/tableau.js';
import { show, key, hasStatus } from '../core/formula.js';
import { dossierAtoms, premisesOf } from '../core/dossier.js';
import { filterLabel } from '../core/chunks.js';
import { logicName } from './right.js';
import { quarantineText } from '../core/explain.js';

const W = 820, H = 520;

function L(id) { return logicInfo(id) || userLogicsFrom(S.userSpecs)[id] || S.userSpecs.find((u) => u.id === id); }

// Положения значений на плоскости: по горизонтали — истинность, по вертикали — информация (Белнап–Гинзберг).
function positions(glyphs) {
  const base = { f: [190, 270], t: [630, 270], b: [410, 110], n: [410, 430], e: [700, 450] };
  const out = [];
  const used = {};
  glyphs.forEach((g, i) => {
    let p = base[g] ? base[g].slice() : [140 + i * 110, 270];
    used[g] = (used[g] || 0) + 1;
    if (used[g] > 1) p = [p[0] + (used[g] - 1) * 60, p[1] + (used[g] - 1) * 50];
    out.push(p);
  });
  return out;
}

function latticeEdges(glyphs) {
  const has = (g) => glyphs.includes(g);
  const idx = (g) => glyphs.indexOf(g);
  const e = [];
  if (has('b')) { e.push([idx('f'), idx('b')], [idx('b'), idx('t')]); }
  if (has('n')) { e.push([idx('f'), idx('n')], [idx('n'), idx('t')]); }
  if (!has('b') && !has('n') && has('f') && has('t')) e.push([idx('f'), idx('t')]);
  return e.filter(([a, b]) => a >= 0 && b >= 0);
}

function drawLattice(svg, logicId, valuation, opts = {}) {
  const info = L(logicId);
  const glyphs = info.glyph;
  const pos = positions(glyphs);
  svg.append(s('defs', null, s('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, s('feGaussianBlur', { stdDeviation: 2.2, result: 'b' }), s('feMerge', null, s('feMergeNode', { in: 'b' }), s('feMergeNode', { in: 'SourceGraphic' })))));
  // оси
  svg.append(s('text', { x: 60, y: 500, class: 'lat-axis', text: 'ложь ← истинность → истина' }));
  svg.append(s('text', { x: 20, y: 30, class: 'lat-axis', text: '↑ информация: больше сказано' }));
  svg.append(s('text', { x: W - 20, y: 30, 'text-anchor': 'end', class: 'lat-cap', text: (info.name || logicId) + (info.designated ? ' · обозначены: ' + info.designated.map((i) => info.values[i]).join(', ') : '') }));
  for (const [a, b] of latticeEdges(glyphs)) svg.append(s('line', { class: 'lat-edge', x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1] }));
  const des = info.designated || [];
  glyphs.forEach((g, i) => {
    const [x, y] = pos[i];
    if (des.includes(i)) svg.append(s('circle', { cx: x, cy: y, r: 30, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.7 }, s('title', { text: 'обозначенное значение' })));
    svg.append(s('circle', { class: 'lat-node', cx: x, cy: y, r: 24 }));
    svg.append(glyphSvg(g, 15, x, y));
    svg.append(s('text', { x, y: y + 44, 'text-anchor': 'middle', class: 'lat-axis', text: info.values[i] + ' — ' + (GLYPH_TITLE[g] || '') }));
  });
  if (!valuation) return;
  // фишки атомов у своих значений
  const groups = {};
  for (const a of Object.keys(valuation).sort()) {
    const v = valuation[a];
    (groups[v] = groups[v] || []).push(a);
  }
  const texts = new Map(S.d.atoms.map((a) => [a.n, a.text]).concat(Object.entries(opts.labels || {})));
  const t0 = (a) => { const t = texts.get(a) || ''; return t.length > 30 ? t.slice(0, 29) + '…' : t; };
  for (const v in groups) {
    const [x, y] = pos[v] || [W / 2, H / 2];
    const list = groups[v];
    const right = x < W / 2 ? 1 : x > W / 2 + 10 ? -1 : 1;
    list.forEach((a, k) => {
      const col = Math.floor(k / 6), row = k % 6;
      const tt = t0(a);
      const wdt = Math.min(230, 22 + a.length * 7.5 + tt.length * 5.6);
      const cx = x + right * (44 + col * 238) + (right < 0 ? -wdt : 0);
      const cy = y - 50 + row * 22 + (y > 300 ? -40 : 0);
      const t = texts.get(a) || '';
      const g = s('g', { class: 'atom-chip' + (opts.focus && opts.focus.includes(a) ? ' focus' : ''), transform: `translate(${cx},${cy})` },
        s('title', { text: a + (t ? ' — ' + t : '') + ' : ' + info.values[v] }),
        s('rect', { x: 0, y: -12, rx: 9, width: wdt, height: 19 }),
        s('text', { x: 8, y: 2, text: a }),
        s('text', { x: 8 + a.length * 7.5 + 6, y: 2, class: 'sub', text: tt }));
      svg.append(g);
    });
  }
}

function svgRoot() { return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'lattice', role: 'img' }); }

function latticeView(field, note) {
  const id = ['CP', 'DISC', 'BEL'].includes(S.sel.logic) ? 'LP' : S.sel.logic;
  const info = L(id);
  const a = S.analysis;
  const q = a.queries && a.queries.find((x) => x.id === S.sel.query);
  const r = q ? q.verdicts[id] : null;
  const bar = h('div', { class: 'navbar' });
  if (id === 'D2') {
    // миры вместо решётки
    clear(field);
    const worlds = r && r.worlds ? r.worlds : null;
    field.append(h('div', { class: 'field-msg' },
      h('h3', null, 'D2: модели — это дискуссии, наборы миров-участников'),
      worlds ? h('div', null, h('p', null, 'Контрпример к «' + show(q.formula) + '»:'),
        h('table', { class: 'tell', style: { maxWidth: '520px', margin: '0 auto' } },
          h('thead', null, h('tr', null, h('th', null, 'участник'), Object.keys(worlds[0]).sort().map((x) => h('th', null, x)))),
          h('tbody', null, worlds.map((w, i) => h('tr', null, h('td', null, i + 1), Object.keys(w).sort().map((x) => h('td', null, glyphEl(w[x] ? 't' : 'f', 14)))))))) : h('p', null, r && r.valid ? 'Вывод принимается во всякой дискуссии, где приняты посылки.' : 'Выберите вопрос, чтобы увидеть дискуссию-контрпример.')));
    note.textContent = 'Каждый участник рассуждает классически; тезис принят, если его держится хотя бы один.';
    return;
  }
  let list = [], focus = [], caption = '';
  if (S.latticeSource === 'counter' && r && r.counter) {
    const val = {};
    for (const k in r.counter) if (!k.startsWith('__')) val[k] = r.counter[k];
    list = [val];
    caption = 'контрпример: посылки обозначены, «' + show(q.formula) + '» — нет';
  } else {
    const m = modelsFor(S.d, id, { userSpecs: S.userSpecs, max: 300 });
    if (m.na) { clear(field); field.append(h('div', { class: 'field-msg' }, logicName(id) + ': ' + m.na)); note.textContent = ''; return; }
    list = m.list.map((v) => { const o = { ...v }; return o; });
    caption = list.length ? 'модели досье' + (m.truncated ? ' (первые ' + list.length + ')' : '') : 'у досье нет моделей — теория тривиальна';
    if (m.free && m.free.length) caption += '; свободны: ' + m.free.join(', ');
    if (id === 'LPm' && m.quarantine) caption += '. ' + quarantineText(m.quarantine);
  }
  if (S.modelIdx >= list.length) S.modelIdx = 0;
  const val = list[S.modelIdx] || null;
  if (val) focus = Object.keys(val).filter((a) => ['b', 'n', 'e'].includes(info.glyph[val[a]]));
  clear(field);
  const svg = svgRoot();
  drawLattice(svg, id, val, { focus });
  field.append(svg);
  bar.append(
    h('button', { title: 'модели досье', 'aria-pressed': S.latticeSource === 'models', onclick: () => { S.latticeSource = 'models'; S.modelIdx = 0; emit('view'); }, style: { fontWeight: S.latticeSource === 'models' ? '600' : '400' } }, 'модели'),
    r && r.counter ? h('button', { title: 'контрпример к выбранному вопросу', onclick: () => { S.latticeSource = 'counter'; emit('view'); }, style: { fontWeight: S.latticeSource === 'counter' ? '600' : '400' } }, 'контрпример') : null,
    list.length > 1 ? h('span', null, h('button', { 'aria-label': 'предыдущая', onclick: () => { S.modelIdx = (S.modelIdx - 1 + list.length) % list.length; emit('view'); } }, '◀'), (S.modelIdx + 1) + ' / ' + list.length, h('button', { 'aria-label': 'следующая', onclick: () => { S.modelIdx = (S.modelIdx + 1) % list.length; emit('view'); } }, '▶')) : null);
  field.append(bar);
  note.textContent = logicName(id) + ': ' + caption + '.';
}

// ── небо ──
let skyCache = { key: '', data: null };
function skyView(field, note) {
  const ids = S.logics.filter((x) => !['CP', 'DISC', 'BEL'].includes(x));
  const ck = JSON.stringify([S.d.statements.map((x) => x.role + x.src + (x.chunk || '')), S.d.queries.map((x) => x.src), ids, S.d.mode]);
  if (skyCache.key !== ck) {
    skyCache = { key: ck, data: null, err: null };
    const myKey = ck;
    computeSky(S.d, ids, S.userSpecs).then((data) => {
      if (skyCache.key !== myKey) return;
      skyCache.data = data;
      if (S.view === 'sky') emit('view');
    }).catch((e) => { if (skyCache.key === myKey) { skyCache.err = e.message; if (S.view === 'sky') emit('view'); } });
  }
  if (!skyCache.data) {
    clear(field);
    field.append(h('div', { class: 'field-msg' }, skyCache.err ? 'Небо не посчиталось: ' + skyCache.err : 'Небо считается…'));
    note.textContent = '';
    return;
  }
  const data = skyCache.data;
  const id = ids.includes(S.sel.logic) ? S.sel.logic : ids[0];
  const lit = data.lit[id];
  clear(field);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sky', role: 'img' });
  svg.append(s('defs', null, s('filter', { id: 'glow', x: '-80%', y: '-80%', width: '260%', height: '260%' }, s('feGaussianBlur', { stdDeviation: 2.4, result: 'b' }), s('feMerge', null, s('feMergeNode', { in: 'b' }), s('feMergeNode', { in: 'SourceGraphic' })))));
  const atoms = data.atoms;
  const cx = W / 2, cy = H / 2 + 10, R = Math.min(190, 70 + atoms.length * 18);
  const centers = {};
  atoms.forEach((a, i) => {
    const ang = -Math.PI / 2 + (i / Math.max(1, atoms.length)) * Math.PI * 2;
    centers[a] = [cx + R * Math.cos(ang) * 1.45, cy + R * Math.sin(ang)];
  });
  const counts = {};
  const pos = {};
  for (const st of data.stars) {
    const ats = [...new Set((st.k.match(/[a-z][a-z0-9_]*/g) || []))];
    let p;
    if (st.kind === 'pair' && ats.length >= 2) {
      const a = centers[ats[0]], b = centers[ats[1]];
      const k = (counts[st.k.slice(0, 1) + ats.join()] = (counts[st.k.slice(0, 1) + ats.join()] || 0) + 1);
      const t = 0.35 + 0.1 * (k % 4);
      p = [a[0] * (1 - t) + b[0] * t + (k % 2 ? 8 : -8), a[1] * (1 - t) + b[1] * t + (k > 2 ? 8 : -8)];
    } else {
      const c = centers[st.group] || [cx, cy];
      const k = (counts[st.group] = (counts[st.group] || 0) + 1);
      const ang = k * 2.39996, rr = 7 + Math.sqrt(k) * 11;
      p = [c[0] + rr * Math.cos(ang), c[1] + rr * Math.sin(ang)];
    }
    pos[st.k] = p;
  }
  for (const a of atoms) {
    const [x, y] = centers[a];
    const t = (S.d.atoms.find((z) => z.n === a) || {}).text || '';
    svg.append(s('text', { x, y: y - 46, 'text-anchor': 'middle', class: 'const-label', text: a + (t ? ' · ' + (t.length > 22 ? t.slice(0, 21) + '…' : t) : '') }));
  }
  const tip = h('div', { class: 'sky-tip', hidden: true });
  let litCount = 0;
  const contra = data.stars.filter((st) => st.kind === 'contra' && lit && lit.stars && lit.stars[st.k]).map((st) => pos[st.k]);
  const origin = contra[0] || [cx, cy];
  for (const st of data.stars) {
    const [x, y] = pos[st.k];
    const on = lit && lit.stars ? lit.stars[st.k] : null;
    if (on) litCount++;
    const dist = Math.hypot(x - origin[0], y - origin[1]);
    const qf = S.d.queries.find((q) => q.id === S.sel.query);
    const isQ = qf && qf.formula && key(qf.formula) === st.k;
    const c = s('circle', { class: 'star ' + (on ? 'on' : 'off') + (isQ ? ' focus' : ''), cx: x, cy: y, r: st.kind === 'lit' ? 4.2 : st.kind === 'contra' ? 4.6 : 3, style: 'transition-delay:' + (on ? Math.round(dist * 1.6) : 0) + 'ms' });
    const f = data.stars.find((z) => z.k === st.k).f;
    c.addEventListener('mouseenter', () => { tip.hidden = false; tip.textContent = show(f) + (on ? '  — следует' : on === false ? '  — не следует' : ''); tip.style.left = (x / W * field.clientWidth + 10) + 'px'; tip.style.top = (y / H * field.clientHeight + 6) + 'px'; });
    c.addEventListener('mouseleave', () => { tip.hidden = true; });
    svg.append(c);
  }
  svg.append(s('text', { x: 16, y: 26, class: 'lat-cap', text: 'Небо следствий · ' + (L(id) ? L(id).name : id) }));
  svg.append(s('text', { x: 16, y: H - 14, class: 'lat-axis', text: lit && lit.na ? lit.na : 'горит ' + litCount + ' из ' + data.stars.length + (lit && lit.trivial ? ' — моделей нет, взрыв' : '') }));
  field.append(svg, tip);
  const bar = h('div', { class: 'navbar' }, ids.map((x) => h('button', { style: { fontWeight: x === id ? '700' : '400', color: x === id ? 'var(--accent)' : '' }, onclick: () => { S.sel.logic = x; emit('view'); } }, logicName(x))));
  field.append(bar);
  note.textContent = 'Звезда — формула конечного языка-кандидата: атомы и их отрицания, подформулы досье, A ∧ ¬A, пары литералов. Горит — следует из досье в выбранной логике. Замыкание взято в этом конечном языке, не во всём.';
}

// ── таблицы ──
let tabStep = Infinity;
function tableauView(field, note) {
  const id = ['FDE', 'K3', 'LP'].includes(S.tabLogic) ? S.tabLogic : 'LP';
  const q = S.d.queries.find((x) => x.id === S.sel.query);
  clear(field);
  const bar = h('div', { class: 'tab-bar' },
    h('span', null, 'Таблицы Приста:'),
    h('div', { class: 'seg' }, ['FDE', 'K3', 'LP'].map((x) => h('button', { 'aria-pressed': x === id, onclick: () => { S.tabLogic = x; tabStep = Infinity; emit('view'); } }, x))),
    h('button', { class: 'btn small', onclick: () => { tabStep = tabStep === Infinity ? 1 : tabStep + 1; emit('view'); } }, 'шаг ▸'),
    h('button', { class: 'btn small', onclick: () => { tabStep = Infinity; emit('view'); } }, 'всё'));
  field.append(bar);
  if (!q || !q.formula) { field.append(h('div', { class: 'field-msg' }, 'Выберите вопрос справа.')); note.textContent = ''; return; }
  const prem = S.d.mode === 'chunks' ? S.d.statements.filter((x) => x.role === 'axiom' && x.formula).map((x) => x.formula) : premisesOf(S.d);
  if (prem.concat([q.formula]).some(hasCons)) { field.append(h('div', { class: 'field-msg' }, 'В FDE, K3 и LP нет связки ∘.')); return; }
  if (prem.concat([q.formula]).some(hasStatus)) { field.append(h('div', { class: 'field-msg' }, 'Для предикатов статуса таблиц нет: Прист (2010) даёт для них систему правил, а не таблицы. Вердикт — справа, контрпример — на решётке.')); return; }
  const t = buildTableau(id, prem, q.formula, 900);
  field.append(tableauSvg(t.root));
  const info = t.overflow ? 'Дерево слишком велико (больше 900 узлов) — вердикт смотрите справа.' : t.valid ? 'Все ветви закрыты: следует в ' + id + '.' : 'Есть открытая ветвь: не следует в ' + id + '. Контрмодель с ветви: ' + Object.entries(t.model || {}).map(([a, v]) => a + ' = ' + L(id).glyph[v]).join(', ') + '.';
  note.textContent = info + ' Знак «+» — формула истинна, «−» — не истинна. Ветвь закрывается, если на ней A+ и A−' + (id === 'K3' ? ', или A+ и ¬A+' : id === 'LP' ? ', или A− и ¬A−' : '') + '.';
}
// Дерево таблиц в SVG: цепочки узлов, на ветвлениях — поддеревья рядом.
const CH = 7.7, LH = 21, GAP = 26;
function blocks(n) {
  const b = { lines: [], kids: [] };
  let cur = n;
  for (;;) {
    if (cur.f) b.lines.push(cur);
    if (cur.children.length === 1) { cur = cur.children[0]; continue; }
    if (cur.children.length > 1) b.kids = cur.children.map(blocks);
    break;
  }
  return b;
}
const lineText = (n) => show(n.f) + ' , ' + n.s;
function measure(b) {
  const own = Math.max(60, ...b.lines.map((n) => (lineText(n).length + (n.rule && n.rule !== 'посылка' ? n.rule.length + 2 : 0)) * CH + 20));
  const kidsW = b.kids.reduce((a, k) => a + measure(k), 0) + GAP * Math.max(0, b.kids.length - 1);
  b.w = Math.max(own, kidsW);
  b.ownH = b.lines.length * LH + (b.lines.some((n) => n.closed || n.open) ? LH : 0);
  return b.w;
}
function height(b) { return b.ownH + (b.kids.length ? 18 + Math.max(...b.kids.map(height)) : 0); }
function tableauSvg(root) {
  const b = blocks(root);
  measure(b);
  const Wt = b.w + 40, Ht = height(b) + 40;
  const svg = s('svg', { viewBox: `0 0 ${Wt} ${Ht}`, class: 'tableau', role: 'img', style: `width:${Math.max(Wt, 300)}px;height:${Ht}px` });
  let order = 0;
  const draw = (b, x, y) => {
    const cx = x + b.w / 2;
    let yy = y;
    for (const n of b.lines) {
      order++;
      const hide = order > tabStep;
      const g = s('g', { class: 'tn' + (hide ? ' hide' : '') + (n.closed ? ' closed' : '') });
      g.append(s('text', { x: cx, y: yy + 14, 'text-anchor': 'middle', class: 'tn-f', text: lineText(n) }));
      if (n.rule && n.rule !== 'посылка') g.append(s('text', { x: cx + lineText(n).length * CH / 2 + 8, y: yy + 14, class: 'tn-rule', text: n.rule }));
      svg.append(g);
      yy += LH;
      if (!hide && n.closed) { svg.append(s('text', { x: cx, y: yy + 14, 'text-anchor': 'middle', class: 'tn-x', text: '× ' + n.closed })); yy += LH; }
      if (!hide && n.open) { svg.append(s('text', { x: cx, y: yy + 14, 'text-anchor': 'middle', class: 'tn-o', text: '○ открыта' })); yy += LH; }
    }
    if (!b.kids.length) return;
    const top = y + b.ownH + 4;
    const total = b.kids.reduce((a, k) => a + k.w, 0) + GAP * (b.kids.length - 1);
    let kx = cx - total / 2;
    const centers = b.kids.map((k) => { const c = kx + k.w / 2; kx += k.w + GAP; return c; });
    svg.append(s('line', { class: 'tn-edge', x1: centers[0], y1: top + 6, x2: centers[centers.length - 1], y2: top + 6 }));
    svg.append(s('line', { class: 'tn-edge', x1: cx, y1: top - 2, x2: cx, y2: top + 6 }));
    kx = cx - total / 2;
    for (const k of b.kids) { draw(k, kx, top + 14); kx += k.w + GAP; }
  };
  draw(b, 20, 16);
  return svg;
}

function hasCons(f) { return f.t === 'cons' || (f.a && hasCons(f.a)) || (f.b && hasCons(f.b)); }

// ── отсеки ──
let cpRound = Infinity;
function chunksView(field, note) {
  const a = S.analysis;
  clear(field);
  if (!a.chunks || !S.d.chunks.length) { field.append(h('div', { class: 'field-msg' }, 'Заведите отсеки слева.')); return; }
  const st = a.chunks.state;
  const rounds = a.chunks.rounds;
  const arrival = {};
  rounds.forEach((r, i) => r.forEach((fl) => { arrival[fl.to + '|' + key(fl.formula)] = i + 1; }));
  const n = st.length;
  const bw = Math.min(260, (W - 40) / n - 30), gap = (W - n * bw) / (n + 1);
  const lineH = 18;
  const maxLines = Math.max(...st.map((c) => c.formulas.length), 3);
  const bh = 60 + maxLines * lineH;
  const HH = Math.max(H, bh + 180);
  const svg = s('svg', { viewBox: `0 0 ${W} ${HH}`, class: 'chunkmap', role: 'img' });
  svg.append(s('defs', null, s('marker', { id: 'arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0L10,5L0,10Z', fill: 'var(--dim)' }))));
  const X = {};
  st.forEach((c, i) => { X[c.id] = gap + i * (bw + gap); });
  const top = 110;
  // каналы: дуги над отсеками
  S.d.channels.forEach((ch, k) => {
    if (X[ch.from] === undefined || X[ch.to] === undefined) return;
    const x1 = X[ch.from] + bw / 2, x2 = X[ch.to] + bw / 2;
    const lift = 40 + (k % 3) * 18;
    const forward = x2 > x1;
    const y = forward ? top : top + bh;
    const dy = forward ? -lift : lift;
    svg.append(s('path', { class: 'ch', d: `M${x1},${y} C${x1},${y + dy} ${x2},${y + dy} ${x2},${y}`, 'marker-end': 'url(#arr)' }));
    svg.append(s('text', { class: 'ch-label', x: (x1 + x2) / 2, y: y + dy + (forward ? -6 : 16), 'text-anchor': 'middle', text: ch.from + ' → ' + ch.to + ': ' + filterLabel(ch.filter) }));
  });
  st.forEach((c) => {
    const x = X[c.id];
    const out = S.d.output === c.id;
    svg.append(s('rect', { class: 'box' + (out ? ' out' : '') + (c.broken ? ' broken' : ''), x, y: top, width: bw, height: bh, rx: 10 }));
    svg.append(s('text', { class: 'cname', x: x + 12, y: top + 24, text: c.id + ' · ' + (c.name.length > 24 ? c.name.slice(0, 23) + '…' : c.name) }));
    if (out) svg.append(s('text', { class: 'ch-label', x: x + bw - 10, y: top + 24, 'text-anchor': 'end', text: 'выход' }));
    if (c.broken) svg.append(s('text', { class: 'ch-label', x: x + 12, y: top + bh - 10, text: c.initiallyBroken ? 'противоречив сам по себе' : 'прорван: просочилось противоречие', style: 'fill:var(--warn)' }));
    let row = 0;
    c.formulas.forEach((f) => {
      const k = key(f);
      const arr = arrival[c.id + '|' + k];
      if (arr && arr > cpRound) return;
      const from = c.origin[k];
      const t = show(f) + (from && from !== 'своё' ? '   ← ' + from : '');
      svg.append(s('text', { class: 'cf' + (from && from !== 'своё' ? ' in' : ''), x: x + 14, y: top + 48 + row * lineH, text: t.length > 34 ? t.slice(0, 33) + '…' : t }, s('title', { text: show(f) })));
      row++;
    });
  });
  // ответ
  const q = a.queries.find((x) => x.id === S.sel.query);
  if (q) {
    const r = q.verdicts.CP;
    svg.append(s('text', { class: 'lat-cap', x: 16, y: HH - 20, text: 'Вопрос «' + show(q.formula) + '» в выходном отсеке: ' + (r.na ? r.na : r.valid ? 'следует' : 'не следует') + (r.broken ? ' (отсек прорван)' : '') }));
  }
  svg.append(s('text', { class: 'lat-cap', x: 16, y: 28, text: 'Порция и просачивание · ' + (rounds.length ? 'просачиваний: ' + rounds.length + (cpRound !== Infinity ? ' (показано ' + Math.min(cpRound, rounds.length) + ')' : '') : 'ничего не просочилось') }));
  field.append(svg);
  const bar = h('div', { class: 'navbar' },
    h('button', { onclick: () => { cpRound = 0; emit('view'); } }, '⏮'),
    h('button', { onclick: () => { cpRound = Math.min((cpRound === Infinity ? rounds.length : cpRound) + 1, rounds.length); if (cpRound >= rounds.length) cpRound = Infinity; emit('view'); } }, 'шаг ▸'),
    h('button', { onclick: () => { cpRound = Infinity; emit('view'); } }, 'всё'));
  field.append(bar);
  note.textContent = 'Внутри отсека — классическая логика. По каналам переходят только формулы, пропущенные фильтром и выводимые в отсеке-источнике (Brown & Priest 2004). Золотом — просочившееся.';
}

// ── свидетели ──
function witnessView(field, note) {
  const a = S.analysis;
  clear(field);
  if (!a.belnap) return;
  const val = {}, labels = {};
  for (const k in a.belnap) val[k] = a.belnap[k].value;
  // вопросы тоже ставятся на ромб — по ответу Белнапа
  a.queries.forEach((q, i) => {
    const r = a.belnapQ[i];
    if (!r || r.na || (q.formula.t === 'atom' && val[q.formula.n] !== undefined)) return;
    const name = '? ' + show(q.formula);
    val[name] = r.value;
    labels[name] = q.text || 'вопрос';
  });
  const svg = svgRoot();
  drawLattice(svg, 'FDE', val, { focus: Object.keys(val).filter((k) => val[k] === 2), labels });
  field.append(svg);
  const fmt = (sets) => sets && sets.length ? sets.map((x) => x.join(' и ')).join(', или ') : '';
  const lines = a.culprits.map((c) => c.atom + ' — не слушать ' + (fmt(c.sets) || (c.yes.join(', ') + ' или ' + c.no.join(', '))));
  const silent = Object.keys(a.belnap).filter((k) => a.belnap[k].value === 1);
  note.textContent = 'Белнап: атомы и вопросы стоят у ответа компьютера — «да» (t), «нет» (f), «да и нет» (b), «не знаю» (n); учитываются и составные сообщения. ' + (lines.length ? 'Противоречие уходит, если ' + lines.join('; ') + '. ' : 'Противоречий нет. ') + (silent.length ? 'Ничего не сказано о: ' + silent.join(', ') + '.' : '');
}

export function renderField() {
  const bar = document.getElementById('viewBar');
  const field = document.getElementById('field');
  const note = document.getElementById('fieldNote');
  const views = [['lattice', 'Решётка'], ['sky', 'Небо следствий'], ['tableau', 'Дерево таблиц']];
  if (S.d.mode === 'witnesses') views.unshift(['witness', 'Свидетели']);
  if (S.d.mode === 'chunks') views.unshift(['chunks', 'Отсеки']);
  if (!views.some(([v]) => v === S.view)) S.view = views[0][0];
  clear(bar);
  bar.append(h('div', { class: 'seg', role: 'tablist' }, views.map(([v, l]) => h('button', { 'aria-pressed': S.view === v, onclick: () => { S.view = v; emit('view'); } }, l))));
  if (S.view === 'lattice') {
    const ids = S.logics.filter((x) => L(x));
    const sel = h('select', { class: 'tool', 'aria-label': 'логика решётки' }, ids.map((x) => h('option', { value: x, selected: x === S.sel.logic }, logicName(x))));
    sel.addEventListener('change', () => { S.sel.logic = sel.value; S.modelIdx = 0; emit('select'); });
    bar.append(sel);
  }
  try {
    if (S.view === 'lattice') latticeView(field, note);
    else if (S.view === 'sky') skyView(field, note);
    else if (S.view === 'tableau') tableauView(field, note);
    else if (S.view === 'chunks') chunksView(field, note);
    else if (S.view === 'witness') witnessView(field, note);
  } catch (e) {
    clear(field);
    field.append(h('div', { class: 'field-msg' }, 'Не удалось нарисовать: ' + e.message));
    console.error(e);
  }
}

export function resetFieldCaches() { skyCache = { key: '', data: null }; cpRound = Infinity; tabStep = Infinity; }
export { dossierAtoms };
