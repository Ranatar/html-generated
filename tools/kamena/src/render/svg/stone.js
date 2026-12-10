// Отрисовка словокамня в SVG: огранка × оптика × блеск × эффект (план §4.1).
// Стиль — гемологический чертёж, ожививший краску, по образцу герба Mírë Nolmeo:
// чистые тона, два-три уровня глубины, светлые линии фасет, блик формой, а не размытием.
// Тема «гравюра» заменяет краску геральдической штриховкой.

import { LEX } from '../../data/lexicon.js';
import { MELODIES } from '../../data/grammar.js';
import { lexeme, melodyOf } from '../../core/read.js';

const f = (n) => Math.round(n * 100) / 100;
const pt = (x, y) => f(x) + ',' + f(y);
const poly = (pts) => 'M' + pts.map(p => pt(p[0], p[1])).join('L') + 'Z';
const ring = (n, r, off = 0) => Array.from({ length: n }, (_, i) => { const a = off + i * 2 * Math.PI / n; return [Math.cos(a) * r, Math.sin(a) * r]; });

export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rand(seed) { let s = seed || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (p, sh) => (p >> sh) & 255;
  const c = (sh) => Math.round(ch(pa, sh) * (1 - t) + ch(pb, sh) * t);
  return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1);
}

// Цвета камня с учётом света, оси плеохроизма и цвета многоцветных видов.
const COLOR_OF_MELODY = {
  red: '#b3202f', orn: '#e2701e', yel: '#e8b21e', grn: '#23865a', blu: '#2f5aa8', vio: '#8e3a8a',
  wht: '#e9eef2', blk: '#1b1b20', pnk: '#e7a9b6', brn: '#8a5a3a', smk: '#8a7a6a', irid: '#dfe6ea',
};

export function palette(st, opts) {
  const e = LEX[st.mat];
  const lx = lexeme(st, opts);
  let base = e ? e.render.base : '#888888', deep = e ? e.render.deep : '#444444', hi = e ? e.render.hi : '#cccccc';
  const override = (st.color && e && e.colors) ? COLOR_OF_MELODY[st.color] : (lx.color && lx.color !== base ? lx.color : null);
  if (override) { base = override; deep = mix(override, '#000000', 0.45); hi = mix(override, '#ffffff', 0.45); }
  if (opts.light === 'lamp') { base = mix(base, '#ffb060', 0.08); hi = mix(hi, '#ffd8a0', 0.1); }
  if (opts.light === 'candle') { base = mix(base, '#ff9040', 0.16); hi = mix(hi, '#ffc080', 0.2); deep = mix(deep, '#301000', 0.15); }
  return { base, deep, hi };
}

// Контур огранки — для клипа и подсветки выбора.
export function outlinePath(st, r) {
  const e = LEX[st.mat];
  switch (st.cut) {
    case 'fac': return poly(ring(8, r, Math.PI / 8));
    case 'stp': return poly(stepOutline(r, 1));
    case 'int': case 'cam': return ellipsePath(r, r * 0.8);
    case 'raw': return poly(rawShape(e, r, st.id));
    default: return ellipsePath(r, r);
  }
}

function ellipsePath(rx, ry) { return `M${f(-rx)},0A${f(rx)},${f(ry)} 0 1,0 ${f(rx)},0A${f(rx)},${f(ry)} 0 1,0 ${f(-rx)},0Z`; }

function stepOutline(r, k) {
  const w = r * 0.92 * k, h = r * 0.74 * k, c = Math.min(w, h) * 0.3;
  return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
}

const HABIT = { DIA: 'octa', SPL: 'octa', ALM: 'dodeca', PYR: 'dodeca', TSA: 'dodeca', SPE: 'dodeca', DEM: 'dodeca', PYT: 'cube', FLU: 'cube',
  CRY: 'hex', AME: 'hex', CIT: 'hex', SMK: 'hex', MRN: 'hex', RQZ: 'hex', EME: 'hex', AQU: 'hex', MOR: 'hex', HEL: 'hex', GOS: 'hex',
  RUB: 'hex', SAP: 'hex', WSA: 'hex', PAD: 'hex', YSA: 'hex', TUR: 'hex', TUW: 'hex', CAL: 'rhomb' };

function rawShape(e, r, id) {
  const habit = e ? HABIT[e.code] : null;
  if (habit === 'octa') return [[0, -r], [r * 0.82, 0], [0, r], [-r * 0.82, 0]];
  if (habit === 'cube') return [[-r * 0.72, -r * 0.72], [r * 0.72, -r * 0.72], [r * 0.72, r * 0.72], [-r * 0.72, r * 0.72]];
  if (habit === 'dodeca') return ring(6, r * 0.95, 0);
  if (habit === 'hex') return [[-r * 0.42, r * 0.95], [-r * 0.42, -r * 0.35], [0, -r], [r * 0.42, -r * 0.35], [r * 0.42, r * 0.95]];
  if (habit === 'rhomb') return [[-r * 0.9, -r * 0.3], [r * 0.3, -r * 0.8], [r * 0.9, r * 0.3], [-r * 0.3, r * 0.8]];
  const rnd = rand(hash(id || 'x'));
  return ring(7, r, 0).map(([x, y]) => { const k = 0.72 + rnd() * 0.28; return [x * k, y * k]; });
}

// ─────────── основная функция ───────────
// opts: { light, theme:'night'|'engraving', uid:()=>string, selected, flags:{assemble,apophatic} }
export function stoneSVG(st, x, y, r, opts) {
  const e = LEX[st.mat];
  const P = palette(st, opts);
  const uid = opts.uid();
  const eng = opts.theme === 'engraving';
  // без лексикализованной мелодии: александрит штрихуется по свету, полихромный турмалин — двойной штриховкой
  const mel = melodyOf(st) || (st.mat === 'ALX' ? ((opts.light === 'lamp' || opts.light === 'candle') ? 'red' : 'grn') : st.mat === 'TUW' ? 'tuw' : 'irid');
  const fill = (c) => eng ? `url(#${opts.hatch || 'kn-h'}-${MELODIES[mel] ? MELODIES[mel].hatch : mel === 'tuw' ? 'split' : 'none'})` : c;
  const line = eng ? '#1a1410' : (e && e.optic === 'opaque' && P.base < '#606060' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.82)');
  const lw = f(Math.max(0.6, r * 0.035));
  const flip = st.orient.flip === '↓';
  const opa = eng ? 1 : (e && e.optic === 'transparent' ? 0.84 : e && e.optic === 'translucent' ? 0.94 : 1);
  const clip = `kn-c${uid}`;
  const out = [];
  const defs = [];
  const cls = ['kn-stone'];
  if (st.orient.tremble) cls.push('kn-tremble');
  if (opts.flags && opts.flags.assemble) cls.push('kn-broken');
  if (opts.flags && opts.flags.apophatic) cls.push('kn-sag');
  if (opts.selected) cls.push('kn-sel');

  out.push(`<g class="${cls.join(' ')}" data-id="${st.id}" transform="translate(${f(x)},${f(y)})${opts.rot ? ` rotate(${f(opts.rot)})` : ''}">`);
  out.push(`<g class="kn-body">`);
  const outline = outlinePath(st, r);
  defs.push(`<clipPath id="${clip}"><path d="${outline}"/></clipPath>`);
  // тень под камнем
  if (!eng) out.push(`<path d="${outline}" transform="translate(${f(r * 0.06)},${f(r * 0.09)})" fill="rgba(0,0,0,0.35)"/>`);

  const g = [];
  const L = (d) => g.push(`<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`);
  const F = (d, c, o = 1) => g.push(`<path d="${d}" fill="${fill(c)}"${o < 1 ? ` fill-opacity="${o}"` : ''}/>`);

  const faceted = ['fac', 'bri', 'stp', 'ros'].includes(st.cut);
  if (faceted && flip) {
    // вид со стороны павильона: грани сходятся в калетту
    const out8 = st.cut === 'stp' ? stepOutline(r, 1) : ring(st.cut === 'fac' ? 8 : 16, r, st.cut === 'fac' ? Math.PI / 8 : 0);
    out8.forEach((p, i) => {
      const q = out8[(i + 1) % out8.length];
      F(poly([[0, 0], p, q]), i % 2 ? P.deep : mix(P.base, P.deep, 0.35), opa);
    });
    F(outline, P.base, 0.0001);
    out8.forEach(p => L(`M0,0L${pt(p[0], p[1])}`));
    L(outline);
  } else if (st.cut === 'fac') {
    const O = ring(8, r, Math.PI / 8), T = ring(8, r * 0.56, Math.PI / 8);
    O.forEach((p, i) => { const q = O[(i + 1) % 8]; F(poly([p, q, T[(i + 1) % 8], T[i]]), i % 2 ? mix(P.base, P.deep, 0.22) : P.base, opa); });
    F(poly(T), mix(P.base, P.hi, 0.55), opa);
    L(poly(O)); L(poly(T));
    O.forEach((p, i) => L(`M${pt(p[0], p[1])}L${pt(T[i][0], T[i][1])}`));
  } else if (st.cut === 'bri') {
    const T = ring(8, r * 0.5, Math.PI / 8), S = ring(8, r * 0.76, 0), G = ring(8, r, Math.PI / 8), H = ring(8, r, 0);
    F(ellipsePath(r, r), P.deep, opa);
    for (let i = 0; i < 8; i++) {
      const s = S[(i + 1) % 8];
      F(poly([T[i], T[(i + 1) % 8], s]), mix(P.base, P.hi, 0.3), opa);                    // звёздные
      F(poly([T[i], S[i], G[i], s]), i % 2 ? P.base : mix(P.base, P.deep, 0.18), opa);      // клинья
      F(poly([s, G[i], H[(i + 1) % 8]]), mix(P.deep, P.base, 0.3), opa);                    // верхние поясные
      F(poly([s, H[(i + 1) % 8], G[(i + 1) % 8]]), mix(P.deep, P.base, 0.5), opa);
    }
    F(poly(T), mix(P.base, P.hi, 0.6), opa);
    L(ellipsePath(r, r)); L(poly(T));
    for (let i = 0; i < 8; i++) {
      const s = S[(i + 1) % 8];
      L(`M${pt(T[i][0], T[i][1])}L${pt(s[0], s[1])}L${pt(T[(i + 1) % 8][0], T[(i + 1) % 8][1])}`);
      L(`M${pt(S[i][0], S[i][1])}L${pt(G[i][0], G[i][1])}L${pt(s[0], s[1])}`);
      L(`M${pt(s[0], s[1])}L${pt(H[(i + 1) % 8][0], H[(i + 1) % 8][1])}`);
    }
  } else if (st.cut === 'stp') {
    const A = stepOutline(r, 1), B = stepOutline(r, 0.78), C = stepOutline(r, 0.56);
    F(poly(A), P.deep, opa); F(poly(B), P.base, opa); F(poly(C), mix(P.base, P.hi, 0.5), opa);
    L(poly(A)); L(poly(B)); L(poly(C));
    A.forEach((p, i) => L(`M${pt(p[0], p[1])}L${pt(C[i][0], C[i][1])}`));
  } else if (st.cut === 'ros') {
    const Hx = ring(6, r * 0.55, -Math.PI / 2), Ox = ring(12, r, -Math.PI / 2);
    F(ellipsePath(r, r), P.deep, opa);
    Hx.forEach((p, i) => F(poly([[0, 0], p, Hx[(i + 1) % 6]]), i % 2 ? mix(P.base, P.hi, 0.45) : P.base, opa));
    Hx.forEach((p, i) => F(poly([p, Ox[i * 2 + 1], Hx[(i + 1) % 6]]), mix(P.base, P.deep, 0.3), opa));
    L(ellipsePath(r, r)); L(poly(Hx));
    Hx.forEach((p, i) => { L(`M0,0L${pt(p[0], p[1])}`); L(`M${pt(p[0], p[1])}L${pt(Ox[i * 2 + 1][0], Ox[i * 2 + 1][1])}L${pt(Hx[(i + 1) % 6][0], Hx[(i + 1) % 6][1])}`); L(`M${pt(p[0], p[1])}L${pt(Ox[i * 2][0], Ox[i * 2][1])}`); });
  } else if (st.cut === 'cab' || st.cut === 'bea') {
    const gid = `kn-g${uid}`;
    if (!eng) defs.push(`<radialGradient id="${gid}" cx="0.38" cy="0.34" r="0.72"><stop offset="0" stop-color="${P.hi}"/><stop offset="0.55" stop-color="${P.base}"/><stop offset="1" stop-color="${P.deep}"/></radialGradient>`);
    if (flip && st.cut === 'cab') {
      F(ellipsePath(r, r), mix(P.base, P.deep, 0.3), opa); L(ellipsePath(r * 0.82, r * 0.82));
    } else {
      g.push(`<path d="${ellipsePath(r, r)}" fill="${eng ? fill(P.base) : 'url(#' + gid + ')'}"${opa < 1 ? ` fill-opacity="${opa}"` : ''}/>`);
    }
    if (st.cut === 'bea') {
      g.push(`<circle r="${f(r * 0.13)}" fill="${eng ? '#fff' : 'rgba(0,0,0,0.55)'}" stroke="${eng ? '#1a1410' : 'none'}" stroke-width="${lw}"/>`);
    }
    if (eng) L(ellipsePath(r, r));
  } else if (st.cut === 'raw') {
    const pts = rawShape(e, r, st.id);
    F(poly(pts), P.base, opa);
    F(poly([pts[0], pts[1], [0, 0]]), mix(P.base, P.hi, 0.4), opa);
    F(poly([pts[pts.length - 1], pts[0], [0, 0]]), mix(P.base, P.deep, 0.3), opa);
    L(poly(pts)); pts.forEach(p => L(`M0,0L${pt(p[0] * 0.55, p[1] * 0.55)}`));
  } else if (st.cut === 'int' || st.cut === 'cam') {
    F(ellipsePath(r, r * 0.8), P.base, opa);
    if (!eng) F(ellipsePath(r * 0.86, r * 0.68), mix(P.base, P.hi, 0.15), opa);
    const gl = glyph(e, r * 0.55);
    if (st.cut === 'int') {
      g.push(`<path d="${gl}" fill="none" stroke="${eng ? '#1a1410' : mix(P.deep, '#000000', 0.3)}" stroke-width="${f(r * 0.13)}" stroke-linecap="round" stroke-linejoin="round"/>`);
      if (!eng) g.push(`<path d="${gl}" transform="translate(${f(-r * 0.03)},${f(-r * 0.03)})" fill="none" stroke="${mix(P.deep, '#000', 0.55)}" stroke-width="${f(r * 0.06)}" stroke-linecap="round"/>`);
    } else {
      if (!eng) g.push(`<path d="${gl}" transform="translate(${f(r * 0.04)},${f(r * 0.05)})" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="${f(r * 0.14)}" stroke-linecap="round" stroke-linejoin="round"/>`);
      g.push(`<path d="${gl}" fill="none" stroke="${eng ? '#1a1410' : mix(P.hi, '#ffffff', 0.4)}" stroke-width="${f(r * 0.13)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    L(ellipsePath(r, r * 0.8));
  }
  out.push(`<g clip-path="url(#${clip})">`);
  out.push(...g);
  if (!eng) {
    out.push(effectSVG(st, e, r, P, opts));
    out.push(lusterSVG(e, r, flip, st.cut));
  }
  out.push('</g>');
  if (!eng) out.push(sparkSVG(st, e, r));
  out.push('</g>');
  out.push(`<path class="kn-hit" d="${outline}" fill="transparent"/>`);
  out.push('</g>');
  return { svg: out.join(''), defs: defs.join('') };
}

// Знак вида для инталий и камей (план §4.4): простые геральдические фигуры по семье.
function glyph(e, s) {
  const fam = e ? e.family : '';
  switch (fam) {
    case 'corundum': return `M0,${f(-s)}L0,${f(s)}M${f(-s * 0.5)},${f(-s * 0.2)}L0,${f(-s * 0.7)}L${f(s * 0.5)},${f(-s * 0.2)}`;
    case 'beryl': return poly(ring(6, s * 0.8, -Math.PI / 2));
    case 'quartz': return `M0,${f(s)}L0,${f(-s)}M0,${f(-s * 0.4)}L${f(-s * 0.5)},${f(-s * 0.8)}M0,${f(-s * 0.4)}L${f(s * 0.5)},${f(-s * 0.8)}M0,${f(s * 0.1)}L${f(-s * 0.5)},${f(-s * 0.3)}M0,${f(s * 0.1)}L${f(s * 0.5)},${f(-s * 0.3)}`;
    case 'chalcedony': return `M${f(-s * 0.7)},${f(s * 0.5)}Q0,${f(-s * 1.2)} ${f(s * 0.7)},${f(s * 0.5)}M${f(-s * 0.35)},${f(s * 0.5)}L${f(-s * 0.35)},${f(s * 0.05)}M${f(s * 0.35)},${f(s * 0.5)}L${f(s * 0.35)},${f(s * 0.05)}`;
    case 'garnet': return `M${f(-s * 0.7)},0A${f(s * 0.7)},${f(s * 0.7)} 0 1,0 ${f(s * 0.7)},0A${f(s * 0.7)},${f(s * 0.7)} 0 1,0 ${f(-s * 0.7)},0M0,${f(-s * 0.7)}L0,${f(s * 0.7)}`;
    case 'pearl': case 'opal': case 'feldspar': return `M${f(s * 0.3)},${f(-s * 0.8)}A${f(s * 0.8)},${f(s * 0.8)} 0 1,0 ${f(s * 0.3)},${f(s * 0.8)}A${f(s * 0.55)},${f(s * 0.55)} 0 1,1 ${f(s * 0.3)},${f(-s * 0.8)}`;
    case 'jet': case 'obsidian': case 'bone': return `M${f(-s * 0.7)},${f(-s * 0.7)}L${f(s * 0.7)},${f(s * 0.7)}M${f(s * 0.7)},${f(-s * 0.7)}L${f(-s * 0.7)},${f(s * 0.7)}`;
    default: return ring(8, s * 0.85, -Math.PI / 2).map((p, i) => (i ? 'L' : 'M') + pt(p[0] * (i % 2 ? 0.45 : 1), p[1] * (i % 2 ? 0.45 : 1))).join('') + 'Z';
  }
}

function lusterSVG(e, r, flip, cut) {
  if (!e) return '';
  const k = flip ? 0.6 : 1;
  switch (e.luster) {
    case 'adamantine':
      return star(-r * 0.3, -r * 0.34, r * 0.24 * k) + star(r * 0.26, r * 0.12, r * 0.12 * k);
    case 'vitreous':
      return `<path d="${poly([[-r * 0.44, -r * 0.5], [-r * 0.08, -r * 0.56], [-r * 0.18, -r * 0.3], [-r * 0.5, -r * 0.25]].map(([x, y]) => [x * k, y * k]))}" fill="#fff" fill-opacity="0.42"/>`;
    case 'silky':
      return `<ellipse rx="${f(r * 0.95)}" ry="${f(r * 0.09)}" transform="rotate(-28)" fill="#fff" fill-opacity="0.38"/>`;
    case 'waxy': case 'resinous':
      return `<ellipse cx="${f(-r * 0.12)}" cy="${f(-r * 0.42)}" rx="${f(r * 0.5)}" ry="${f(r * 0.2)}" fill="#fff" fill-opacity="0.24"/>`;
    case 'pearly':
      return `<ellipse cx="${f(-r * 0.22)}" cy="${f(-r * 0.3)}" rx="${f(r * 0.3)}" ry="${f(r * 0.2)}" fill="#fff" fill-opacity="0.55"/>` +
        `<path d="M${f(-r * 0.85)},${f(r * 0.35)}A${f(r * 0.92)},${f(r * 0.92)} 0 0,0 ${f(r * 0.35)},${f(r * 0.85)}" fill="none" stroke="#f4b8d0" stroke-opacity="0.6" stroke-width="${f(r * 0.08)}"/>` +
        `<path d="M${f(r * 0.85)},${f(-r * 0.35)}A${f(r * 0.92)},${f(r * 0.92)} 0 0,0 ${f(-r * 0.35)},${f(-r * 0.85)}" fill="none" stroke="#b8f0dc" stroke-opacity="0.5" stroke-width="${f(r * 0.07)}"/>`;
    case 'metallic':
      return `<path d="M${f(-r * 0.9)},${f(-r * 0.1)}A${f(r * 0.92)},${f(r * 0.92)} 0 0,1 ${f(-r * 0.1)},${f(-r * 0.9)}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="${f(r * 0.1)}" stroke-linecap="round"/>`;
    default: return '';
  }
}

function star(x, y, s) {
  const p = [[0, -s], [s * 0.22, -s * 0.22], [s, 0], [s * 0.22, s * 0.22], [0, s], [-s * 0.22, s * 0.22], [-s, 0], [-s * 0.22, -s * 0.22]];
  return `<path d="${poly(p.map(([a, b]) => [a + x, b + y]))}" fill="#fff" fill-opacity="0.92"/>`;
}

const SPECTRUM = ['#ff4a4a', '#ffb02a', '#f6f04a', '#4ae07a', '#4ab0ff', '#9a6aff'];
function sparkSVG(st, e, r) {
  if (!e || !e.dispersion || e.optic === 'opaque' || !['fac', 'bri', 'stp', 'ros'].includes(st.cut)) return '';
  const n = Math.round(e.dispersion * 190);
  if (n < 1) return '';
  const rnd = rand(hash(st.id + 's'));
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r * 0.8;
    s += `<circle class="kn-spark" style="animation-delay:${f(rnd() * 3)}s" cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(Math.max(0.8, r * 0.045))}" fill="${SPECTRUM[i % SPECTRUM.length]}"/>`;
  }
  return s;
}

function effectSVG(st, e, r, P, opts) {
  if (!e) return '';
  const rnd = rand(hash(st.id + 'e'));
  switch (e.effect) {
    case 'play': {
      const cols = ['#4ad6a0', '#5aa0ff', '#ff6a8a', '#ffd24a', '#b07aff'];
      let s = '';
      for (let i = 0; i < 5; i++) s += `<ellipse class="kn-drift" style="animation-delay:${f(-i * 1.7)}s" cx="${f((rnd() - 0.5) * r)}" cy="${f((rnd() - 0.5) * r)}" rx="${f(r * (0.22 + rnd() * 0.2))}" ry="${f(r * (0.12 + rnd() * 0.12))}" transform="rotate(${Math.round(rnd() * 180)})" fill="${cols[i]}" fill-opacity="0.55"/>`;
      return s;
    }
    case 'adularescence': return `<ellipse class="kn-drift" cx="${f(-r * 0.1)}" cy="${f(-r * 0.15)}" rx="${f(r * 0.55)}" ry="${f(r * 0.32)}" fill="#a8ccff" fill-opacity="0.55"/>`;
    case 'labradorescence': return `<path class="kn-drift" d="M${f(-r * 0.7)},${f(-r * 0.1)}Q${f(-r * 0.1)},${f(-r * 0.7)} ${f(r * 0.6)},${f(-r * 0.2)}Q${f(r * 0.2)},${f(r * 0.4)} ${f(-r * 0.7)},${f(-r * 0.1)}Z" fill="#38a8f0" fill-opacity="0.7"/><path class="kn-drift" style="animation-delay:-2s" d="M${f(-r * 0.4)},${f(r * 0.3)}Q${f(r * 0.1)},${f(r * 0.05)} ${f(r * 0.5)},${f(r * 0.4)}" fill="none" stroke="#5ae0a0" stroke-opacity="0.7" stroke-width="${f(r * 0.14)}"/>`;
    case 'aventurescence': {
      let s = '';
      for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r * 0.85; s += `<rect x="${f(Math.cos(a) * d)}" y="${f(Math.sin(a) * d)}" width="${f(r * 0.06)}" height="${f(r * 0.03)}" transform="rotate(${Math.round(rnd() * 180)} ${f(Math.cos(a) * d)} ${f(Math.sin(a) * d)})" fill="#ffe0b0" fill-opacity="0.9"/>`; }
      return s;
    }
    default: return '';
  }
}

// Узоры штриховки для темы «гравюра» (система Петра Санты, §7 плана) — вставляются в <defs> один раз.
export function hatchDefs(prefix = 'kn-h') {
  const P = (id, body, w = 6, h = 6) => `<pattern id="${prefix}-${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fbf7ee"/>${body}</pattern>`;
  const s = 'stroke="#1a1410" stroke-width="0.7"';
  return [
    P('vertical', `<path d="M3,0V6" ${s}/>`),
    P('horizontal', `<path d="M0,3H6" ${s}/>`),
    P('diag-dexter', `<path d="M0,0L6,6M-3,3L3,9M3,-3L9,3" ${s}/>`),
    P('diag-sinister', `<path d="M6,0L0,6M3,-3L-3,3M9,3L3,9" ${s}/>`),
    P('grid', `<path d="M3,0V6M0,3H6" ${s}/>`),
    P('dots', `<circle cx="3" cy="3" r="0.8" fill="#1a1410"/>`),
    P('none', ''),
    P('vertical-dots', `<path d="M1.5,0V6" ${s}/><circle cx="4.5" cy="3" r="0.7" fill="#1a1410"/>`),
    P('vertical-dashed', `<path d="M3,0V2.2M3,3.6V6" ${s}/>`),
    P('split', `<path d="M0,0L6,6M-3,3L3,9M3,-3L9,3" ${s}/><path d="M1.5,0V1.5M4.5,3V4.5" ${s}/>`),
    P('crosses', `<path d="M2,3H4M3,2V4" stroke="#1a1410" stroke-width="0.6"/>`),
    P('dots-sparse', `<circle cx="5" cy="5" r="0.8" fill="#1a1410"/>`, 10, 10),
    P('copper', `<path d="M1.5,0V2M4.5,3V5" ${s}/><circle cx="1.5" cy="4.2" r="0.55" fill="#1a1410"/><circle cx="4.5" cy="1.2" r="0.55" fill="#1a1410"/>`),
    P('grid-dots', `<path d="M3,0V6M0,3H6" ${s}/><circle cx="0.8" cy="0.8" r="0.55" fill="#1a1410"/>`),
    P('nacre', `<path d="M0,5Q2.5,3 5,5T10,5" fill="none" ${s}/>`, 10, 10),
    P('crystal', `<path d="M0,0L2,2M5,5L7,7" ${s}/>`, 10, 10),
    P('bone', `<path d="M1,5H4" ${s}/>`, 10, 10),
    P('mirror', `<path d="M0,3H10M0,4.4H10" stroke="#1a1410" stroke-width="0.45"/>`, 10, 10),
    P('diag-cross', `<path d="M0,0L6,6M6,0L0,6" ${s}/>`),
    P('horizontal-dots', `<path d="M0,1.5H6" ${s}/><circle cx="3" cy="4.5" r="0.7" fill="#1a1410"/>`),
    P('wavy', `<path d="M0,3Q1.5,1 3,3T6,3" fill="none" ${s}/>`),
  ].join('');
}
