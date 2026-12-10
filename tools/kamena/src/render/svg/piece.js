// Изделие целиком: подложка → силуэт изделия → кольца и группы → соединения → оправы →
// камни → якорь и капля. Возвращает строку SVG; камни помечены data-id для выбора.

import { METALS, GROUNDS, CASES, dissolves } from '../../data/grammar.js';
import { LEX } from '../../data/lexicon.js';
import { analyze } from '../../core/analyze.js';
import { layout, R0 } from '../../core/layout.js';
import { stoneSVG, hatchDefs, mix, outlinePath } from './stone.js';

const f = (n) => Math.round(n * 100) / 100;
const PAD = 34;

// одна краска — одна штриховка: золото = жёлтый (Or), серебро = белый (Argent); прочие металлы различимы
const METAL_HATCH = { Au: 'dots', Ag: 'none', Pt: 'crosses', Cu: 'copper', Ni: 'grid-dots', El: 'dots-sparse' };
const GROUND_HATCH = { gold: 'dots', black: 'grid', nacre: 'nacre', crystal: 'crystal', none: null, wood: 'diag-cross', bone: 'bone', mirror: 'mirror' };

// opts: { light, theme, selectedId, issues, idPrefix, showGuides, interactive }
export function renderPiece(u, opts = {}) {
  const info = opts.info || analyze(u);
  const L = layout(u, info);
  const eng = opts.theme === 'engraving';
  let n = 0;
  const pre = opts.idPrefix || 'k';
  const uid = () => pre + (++n);
  const hp = pre + 'h';  // свои узоры штриховки у каждого рисунка: узоры из скрытого SVG браузер не применяет
  const ro = Object.assign({}, opts, { uid, hatch: hp });
  const M = metalPaint(u.frame.metal, eng, hp);
  const mute = dissolves(u.frame.metal, u.frame.ground);
  const issueIds = { assemble: new Set(), apophatic: new Set() };
  for (const is of opts.issues || []) if (issueIds[is.level]) is.ids.forEach(id => issueIds[is.level].add(id));

  const bb = L.bbox;
  // место под якорь, каплю и силуэт изделия
  const extraTop = (u.anchor === '↥' ? 30 : 0) + (u.frame.item === 'pendant' || u.frame.item === 'necklace' || u.frame.item === 'earrings' || u.frame.item === 'crown' ? 26 : 0);
  const extraBottom = (u.terminator === '!' ? 34 : 0) + (u.frame.motto ? 30 : 0) + (u.frame.case ? (u.frame.motto ? 36 : 14) : 0);
  const extraLeft = u.anchor === '⟐' || u.terminator === '⟐' ? 26 : 0;
  const x0 = bb.x0 - PAD - extraLeft, y0 = bb.y0 - PAD - extraTop, x1 = bb.x1 + PAD + (u.terminator === '⟐' ? 26 : 0), y1 = bb.y1 + PAD + extraBottom;
  const W = x1 - x0, H = y1 - y0;

  const defs = [eng ? hatchDefs(hp) : ''];
  const layers = { ground: [], item: [], guides: [], under: [], joins: [], stones: [], over: [], marks: [] };

  // подложка
  layers.ground.push(groundSVG(u.frame.ground, bb.x0 - PAD * 0.7, bb.y0 - PAD * 0.7, bb.x1 + PAD * 0.7, bb.y1 + PAD * 0.7, eng, defs, uid, hp));

  // силуэт изделия
  // у сочетания высказываний (§5.7) силуэт одного изделия не рисуется: частей несколько
  if (u.body.type !== 'marshal') layers.item.push(itemSVG(u.frame.item, bb, M, eng));

  // кольца и розетки — металлическая основа
  for (const rg of L.rings) {
    if (rg.kind === 'ring') layers.under.push(`<circle cx="${f(rg.x)}" cy="${f(rg.y)}" r="${f(rg.R)}" fill="none" stroke="${M.fill}" stroke-width="3.2"/><circle cx="${f(rg.x)}" cy="${f(rg.y)}" r="${f(rg.R)}" fill="none" stroke="${M.hi}" stroke-width="0.8" stroke-opacity="0.8"/>`);
    else if (rg.kind === 'ringOpen') {
      const a0 = rg.start, a1 = rg.start + rg.span;
      const p0 = [rg.x + Math.cos(a0) * rg.R, rg.y + Math.sin(a0) * rg.R], p1 = [rg.x + Math.cos(a1) * rg.R, rg.y + Math.sin(a1) * rg.R];
      layers.under.push(`<path d="M${f(p0[0])},${f(p0[1])}A${f(rg.R)},${f(rg.R)} 0 1,1 ${f(p1[0])},${f(p1[1])}" fill="none" stroke="${M.fill}" stroke-width="3.2" stroke-linecap="round"/>`);
    } else if (rg.kind === 'rosette' && opts.showGuides !== false) {
      layers.guides.push(`<circle cx="${f(rg.x)}" cy="${f(rg.y)}" r="${f(rg.R)}" fill="none" stroke="${eng ? '#1a1410' : M.hi}" stroke-opacity="${eng ? 0.5 : 0.28}" stroke-width="1" stroke-dasharray="2 5"/>`);
    }
  }
  // уровень текста: линии деления поля (рассечение, четверочастие) и щиток претензии
  for (const d of L.dividers) layers.under.push(`<path d="M${f(d.x1)},${f(d.y1)}L${f(d.x2)},${f(d.y2)}" stroke="${M.fill}" stroke-width="4" stroke-linecap="round"/><path d="M${f(d.x1)},${f(d.y1)}L${f(d.x2)},${f(d.y2)}" stroke="${M.hi}" stroke-width="1" stroke-opacity="0.6"/>`);
  for (const ins of L.insets) {
    const b = ins.bbox, m = 10;
    layers.under.push(`<path d="M${f(b.x0 - m)},${f(b.y0 - m)}H${f(b.x1 + m)}V${f((b.y0 + b.y1) / 2)}Q${f(b.x1 + m)},${f(b.y1 + m)} ${f((b.x0 + b.x1) / 2)},${f(b.y1 + m * 1.6)}Q${f(b.x0 - m)},${f(b.y1 + m)} ${f(b.x0 - m)},${f((b.y0 + b.y1) / 2)}Z" fill="${eng ? '#fbf7ee' : groundTint(u.frame.ground)}" stroke="${M.fill}" stroke-width="3"/>`);
  }
  // перемена цветов: перекрёстная дуга над осью
  for (const k of L.counters) {
    const mx = (k.x1 + k.x2) / 2;
    layers.over.push(`<path d="M${f(k.x1)},${f(k.y1)}Q${f(mx)},${f(k.peak)} ${f(k.x2)},${f(k.y2)}" fill="none" stroke="${eng ? '#1a1410' : M.hi}" stroke-width="1.6" stroke-dasharray="5 3"/><text x="${f(mx)}" y="${f(k.peak + 4)}" text-anchor="middle" font-size="16" fill="${eng ? '#1a1410' : M.hi}">⇄</text>`);
  }
  // паве: металлическая площадка
  for (const p of L.paves) layers.under.push(`<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.r)}" fill="${M.fill}"${mute ? ' fill-opacity="0.45"' : ''}/><circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.r)}" fill="none" stroke="${M.hi}" stroke-width="1"/>`);
  // группы: канал или едва заметная скобка
  for (const g of L.groups) {
    const b = g.bbox, m = 7;
    if (g.node.setting === 'chn') {
      layers.under.push(`<path d="M${f(b.x0 - m)},${f(b.y0 - 3)}H${f(b.x1 + m)}M${f(b.x0 - m)},${f(b.y1 + 3)}H${f(b.x1 + m)}" stroke="${M.fill}" stroke-width="4" stroke-linecap="round"${mute ? ' stroke-opacity="0.45"' : ''}/>`);
    } else if (opts.showGuides !== false) {
      layers.guides.push(`<rect x="${f(b.x0 - m)}" y="${f(b.y0 - m)}" width="${f(b.x1 - b.x0 + 2 * m)}" height="${f(b.y1 - b.y0 + 2 * m)}" rx="12" fill="none" stroke="${eng ? '#1a1410' : '#ffffff'}" stroke-opacity="${eng ? 0.45 : 0.16}" stroke-dasharray="3 5"/>`);
    }
  }

  // соединения
  for (const j of L.joins) {
    const s = joinSVG(j, M, eng, uid, ro);
    if (j.seqId != null) layers.joins.push(`<g class="kn-join" data-seq="${j.seqId}" data-k="${j.k}">${s}<path d="M${f(j.x1)},${f(j.y1)}L${f(j.x2)},${f(j.y2)}" stroke="transparent" stroke-width="12" class="kn-hit"/></g>`);
    else layers.joins.push(s);
  }

  // оправы (под камнем и над ним) и камни
  for (const s of L.stones) {
    const set = settingSVG(s, M, mute, eng);
    layers.under.push(set.under);
    const flags = { assemble: issueIds.assemble.has(s.st.id), apophatic: issueIds.apophatic.has(s.st.id) };
    const r = stoneSVG(s.st, s.x, s.y, s.r * stoneInset(s.st.setting), Object.assign({}, ro, { selected: opts.selectedId === s.st.id, flags, rot: s.rot }));
    defs.push(r.defs);
    layers.stones.push(r.svg);
    layers.over.push(set.over);
    if (flags.assemble) layers.marks.push(crackSVG(s));
    if (opts.selectedId === s.st.id) layers.marks.push(`<path d="${outlinePath(s.st, s.r * 1.28)}" transform="translate(${f(s.x)},${f(s.y)})" fill="none" stroke="${eng ? '#a01010' : '#ffd88a'}" stroke-width="1.6" stroke-dasharray="4 3" class="kn-selring"/>`);
  }
  // лакуны — пустые гнёзда
  for (const g of L.gaps) {
    layers.stones.push(`<g class="kn-gap" data-id="${g.id}" transform="translate(${f(g.x)},${f(g.y)})"><circle r="${f(g.r)}" fill="${eng ? '#fbf7ee' : 'rgba(0,0,0,0.35)'}" stroke="${M.fill}" stroke-width="2" stroke-dasharray="3 3"/>` +
      [0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2; return `<circle cx="${f(Math.cos(a) * g.r)}" cy="${f(Math.sin(a) * g.r)}" r="${f(Math.max(2, g.r * 0.12))}" fill="${M.fill}"/>`; }).join('') +
      `<text y="${f(g.r * 0.3)}" text-anchor="middle" font-size="${f(g.r * 0.9)}" fill="${eng ? '#1a1410' : M.hi}" font-family="serif">?</text></g>`);
  }

  // якорь и капля
  if (u.anchor === '↥') layers.over.push(bailSVG(0, bb.y0 - 6, M));
  if (u.anchor === '⟐') layers.over.push(claspSVG(bb.x0 - 12, (bb.y0 + bb.y1) / 2, M));
  if (u.terminator === '⟐') layers.over.push(claspSVG(bb.x1 + 12, (bb.y0 + bb.y1) / 2, M));
  if (u.terminator === '!') layers.over.push(dropSVG(0, bb.y1 + 4, M, eng));

  // девиз — гравировка на обороте: показан лентой под изделием
  if (u.frame.motto) {
    const y = bb.y1 + PAD * 0.7 + (u.terminator === '!' ? 34 : 0) + 18 + (u.frame.case ? 22 : 0);
    layers.marks.push(`<g class="kn-motto"><path d="M${f(-Math.max(80, u.frame.motto.length * 4.2))},${f(y - 11)}h${f(2 * Math.max(80, u.frame.motto.length * 4.2))}l-8,10l8,10h${f(-2 * Math.max(80, u.frame.motto.length * 4.2))}l8,-10z" fill="${eng ? '#fbf7ee' : '#2a2418'}" stroke="${eng ? '#1a1410' : M.fill}" stroke-width="1"/><text x="0" y="${f(y + 4)}" text-anchor="middle" font-size="12" font-style="italic" font-family="Spectral, Georgia, serif" fill="${eng ? '#1a1410' : M.hi}">на обороте: «${escText(u.frame.motto)}»</text></g>`);
  }
  // футляр — рамка рамки
  if (u.frame.case) {
    const c = u.frame.case, gx0 = bb.x0 - PAD * 0.7 - 10, gy0 = bb.y0 - PAD * 0.7 - 10, gx1 = bb.x1 + PAD * 0.7 + 10, gy1 = bb.y1 + PAD * 0.7 + 10;
    const col = eng ? '#1a1410' : c === 'velvet' ? '#6a1a2a' : c === 'casket' ? '#6b4528' : '#cfe2ef';
    const w = c === 'vitrine' ? 2 : 8;
    layers.ground.unshift(`<rect x="${f(gx0)}" y="${f(gy0)}" width="${f(gx1 - gx0)}" height="${f(gy1 - gy0)}" rx="18" fill="none" stroke="${col}" stroke-width="${w}"${c === 'vitrine' ? ' stroke-opacity="0.7"' : ''}/>` + (c === 'casket' ? `<rect x="${f((gx0 + gx1) / 2 - 10)}" y="${f(gy1 - 4)}" width="20" height="10" rx="2" fill="${eng ? '#fff' : '#c9a24a'}" stroke="${col}"/>` : '') + (c === 'vitrine' ? `<path d="M${f(gx0 + 14)},${f(gy0 + 6)}L${f(gx0 + 60)},${f(gy0 + 6)}" stroke="#fff" stroke-opacity="0.6" stroke-width="2"/>` : ''));
  }
  // свет
  const tint = opts.light === 'candle' ? `<rect x="${f(x0)}" y="${f(y0)}" width="${f(W)}" height="${f(H)}" fill="#ff9a40" fill-opacity="0.09" pointer-events="none"/>`
    : opts.light === 'lamp' ? `<rect x="${f(x0)}" y="${f(y0)}" width="${f(W)}" height="${f(H)}" fill="#ffc070" fill-opacity="0.05" pointer-events="none"/>` : '';

  // зеркальная подложка: в ней отражается само изделие — второе лицо, обращённость (§7)
  let reflection = '';
  if (u.frame.ground === 'mirror' && !eng) {
    const gx0 = bb.x0 - PAD * 0.7, gy0 = bb.y0 - PAD * 0.7, gx1 = bb.x1 + PAD * 0.7, gy1 = bb.y1 + PAD * 0.7;
    const cid = pre + 'mclip';
    defs.push(`<clipPath id="${cid}"><rect x="${f(gx0)}" y="${f(gy0)}" width="${f(gx1 - gx0)}" height="${f(gy1 - gy0)}" rx="14"/></clipPath>`);
    reflection = `<g clip-path="url(#${cid})" opacity="0.22" pointer-events="none"><g transform="translate(${f(R0 * 0.35)},${f(R0 * 0.5)})">${layers.under.join('')}${layers.stones.join('').replace(/data-id="[^"]*"/g, '')}</g></g>`;
  }
  const body = [
    `<defs>${defs.join('')}</defs>`,
    `<g class="kn-ground">${layers.ground.join('')}</g>`,
    reflection,
    `<g class="kn-item">${layers.item.join('')}</g>`,
    `<g class="kn-guides">${layers.guides.join('')}</g>`,
    `<g class="kn-under">${layers.under.join('')}</g>`,
    `<g class="kn-joins">${layers.joins.join('')}</g>`,
    `<g class="kn-stones">${layers.stones.join('')}</g>`,
    `<g class="kn-over">${layers.over.join('')}</g>`,
    `<g class="kn-marks">${layers.marks.join('')}</g>`,
    tint,
  ].join('');
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" class="kn-piece ${eng ? 'kn-eng' : 'kn-night'}" viewBox="${f(x0)} ${f(y0)} ${f(W)} ${f(H)}" width="${f(W)}" height="${f(H)}">${body}</svg>`,
    layout: L, width: W, height: H, viewBox: [x0, y0, W, H],
  };
}

function escText(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); }
function groundTint(g) { return ({ gold: '#c9962e', black: '#141416', nacre: '#eee8e0', crystal: 'rgba(210,232,248,0.25)', wood: '#6b4528', bone: '#ece2c8', mirror: '#c9d0d6', none: 'rgba(0,0,0,0.35)' })[g] || '#141416'; }

function metalPaint(metal, eng, hp) {
  const m = METALS[metal];
  if (eng) return { fill: `url(#${hp}-${METAL_HATCH[metal]})`, hi: '#1a1410', deep: '#1a1410', stroke: '#1a1410', plain: '#1a1410' };
  return { fill: m.color, hi: m.hi, deep: m.deep, stroke: m.deep, plain: m.color };
}

function stoneInset(setting) { return setting === 'flu' ? 0.9 : setting === 'pav' ? 0.86 : setting === 'bez' ? 0.9 : 1; }

function settingSVG(s, M, mute, eng) {
  const { x, y, r } = s;
  const op = mute ? ' opacity="0.38"' : '';
  const T = `transform="translate(${f(x)},${f(y)})${s.rot ? ` rotate(${f(s.rot)})` : ''}"`;
  const line = eng ? ' stroke="#1a1410" stroke-width="0.8"' : '';
  let under = '', over = '';
  switch (s.st.setting) {
    case 'bez': {
      const d = outlinePath(s.st, r * 1.02);
      under = `<g ${T}${op}><path d="${d}" fill="${M.fill}"${line}/><path d="${d}" fill="none" stroke="${M.hi}" stroke-width="${f(r * 0.05)}" stroke-opacity="0.7" transform="scale(0.97)"/></g>`;
      break;
    }
    case 'pra': {
      const k = s.st.cut === 'stp' ? 4 : 6;
      let p = '';
      for (let i = 0; i < k; i++) {
        const a = (k === 4 ? Math.PI / 4 : Math.PI / 6) + i * 2 * Math.PI / k;
        const rr = s.st.cut === 'stp' ? r * 1.08 : r * 0.98;
        p += `<circle cx="${f(Math.cos(a) * rr)}" cy="${f(Math.sin(a) * rr * (s.st.cut === 'stp' ? 0.82 : 1))}" r="${f(r * 0.12)}" fill="${M.fill}"${line}/><circle cx="${f(Math.cos(a) * rr - r * 0.03)}" cy="${f(Math.sin(a) * rr * (s.st.cut === 'stp' ? 0.82 : 1) - r * 0.03)}" r="${f(r * 0.04)}" fill="${M.hi}"/>`;
      }
      under = `<g ${T}${op}><circle r="${f(r * 0.86)}" fill="none" stroke="${M.fill}" stroke-width="${f(r * 0.07)}"/></g>`;
      over = `<g ${T}${op}>${p}</g>`;
      break;
    }
    case 'pav': {
      let p = `<circle r="${f(r * 1.08)}" fill="${M.fill}"${line}/>`;
      const k = Math.max(10, Math.round(r / 3));
      for (let i = 0; i < k; i++) { const a = i * 2 * Math.PI / k; p += `<circle cx="${f(Math.cos(a) * r * 0.98)}" cy="${f(Math.sin(a) * r * 0.98)}" r="${f(r * 0.07)}" fill="${eng ? '#fff' : '#f4f8fc'}"${line}/>`; }
      under = `<g ${T}${op}>${p}</g>`;
      break;
    }
    case 'chn':
      under = `<g ${T}${op}><path d="M${f(-r * 1.15)},${f(-r * 0.9)}H${f(r * 1.15)}M${f(-r * 1.15)},${f(r * 0.9)}H${f(r * 1.15)}" stroke="${M.fill}" stroke-width="${f(r * 0.16)}" stroke-linecap="round"/></g>`;
      break;
    case 'ten':
      under = `<g ${T}${op}><path d="M${f(-r * 1.32)},${f(-r * 0.55)}L${f(-r * 0.78)},${f(-r * 0.55)}A${f(r * 0.9)},${f(r * 0.9)} 0 0,0 ${f(-r * 0.78)},${f(r * 0.55)}L${f(-r * 1.32)},${f(r * 0.55)}Z" fill="${M.fill}"${line}/>` +
        `<path d="M${f(r * 1.32)},${f(-r * 0.55)}L${f(r * 0.78)},${f(-r * 0.55)}A${f(r * 0.9)},${f(r * 0.9)} 0 0,1 ${f(r * 0.78)},${f(r * 0.55)}L${f(r * 1.32)},${f(r * 0.55)}Z" fill="${M.fill}"${line}/></g>`;
      break;
    case 'flu': {
      const d = outlinePath(s.st, r * 1.38);
      under = `<g ${T}${op}><path d="${d}" fill="${M.fill}"${line}/><path d="${outlinePath(s.st, r * 0.95)}" fill="${eng ? '#fff' : 'rgba(0,0,0,0.45)'}"/></g>`;
      break;
    }
    case 'wir':
      over = `<g ${T}${op} fill="none" stroke="${M.fill}" stroke-width="${f(Math.max(1.2, r * 0.07))}" stroke-linecap="round">` +
        [-0.45, 0, 0.45].map(k => `<path d="M${f(-r * 1.05)},${f(r * (k - 0.35))}Q0,${f(r * (k + 0.05))} ${f(r * 1.05)},${f(r * (k + 0.35))}"/>`).join('') +
        `<path d="M${f(r * 1.05)},${f(r * 0.8)}q${f(r * 0.25)},${f(r * 0.05)} ${f(r * 0.12)},${f(r * 0.28)}"/></g>`;
      break;
  }
  return { under, over };
}

function joinSVG(j, M, eng, uid, ro) {
  const { x1, y1, x2, y2 } = j;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const op = j.op || {};
  if (op.kind === 'geo' || op.kind === 'axis') {
    return `<path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${eng ? '#1a1410' : M.hi}" stroke-opacity="${eng ? 0.5 : 0.3}" stroke-width="1" stroke-dasharray="1.5 4"/>`;
  }
  if (op.kind === 'ringclose') return '';
  switch (op.join) {
    case '=':
      return `<path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${M.fill}" stroke-width="7" stroke-linecap="round"/><path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${M.hi}" stroke-width="1.4" stroke-opacity="0.8" transform="translate(-1,-1.5)"/>`;
    case '=med': {
      const bead = stoneSVG({ id: 'med' + uid(), mat: op.via, color: null, cut: 'bea', orient: { flip: '↑', axis: null, tremble: false }, setting: 'bez' }, mx, my, 7, ro);
      // бусина-медиум — часть соединения, а не словокамень: её нельзя выбрать как камень
      return `<path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${M.fill}" stroke-width="7" stroke-linecap="round"/>` + `<defs>${bead.defs}</defs>` + bead.svg.replace(/class="kn-stone[^"]*"/, 'class="kn-medbead"').replace(/data-id="[^"]*"/, '');
    }
    case '~': {
      const k = Math.max(2, Math.floor(len / 8));
      let s = '';
      for (let i = 0; i < k; i++) {
        const t = (i + 0.5) / k;
        s += `<ellipse cx="${f(x1 + (x2 - x1) * t)}" cy="${f(y1 + (y2 - y1) * t)}" rx="${f(len / k * 0.62)}" ry="${i % 2 ? 1.6 : 3.2}" transform="rotate(${f(ang)} ${f(x1 + (x2 - x1) * t)} ${f(y1 + (y2 - y1) * t)})" fill="none" stroke="${M.fill}" stroke-width="1.8"/>`;
      }
      return s;
    }
    case '-':
      return `<path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${M.fill}" stroke-width="1.8"/><circle cx="${f(x2)}" cy="${f(y2)}" r="3" fill="none" stroke="${M.fill}" stroke-width="1.6"/>`;
    case '⋈':
      return `<path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${M.fill}" stroke-width="3"/><rect x="${f(mx - 6)}" y="${f(my - 4)}" width="12" height="8" rx="2" fill="${M.fill}" transform="rotate(${f(ang)} ${f(mx)} ${f(my)})"/><circle cx="${f(mx)}" cy="${f(my)}" r="1.8" fill="${M.hi}"/>`;
  }
  return '';
}

function crackSVG(s) {
  const r = s.r;
  return `<path class="kn-crack" transform="translate(${f(s.x)},${f(s.y)})" d="M${f(-r * 0.7)},${f(-r * 0.5)}L${f(-r * 0.2)},${f(-r * 0.15)}L${f(-r * 0.32)},${f(r * 0.1)}L${f(r * 0.15)},${f(r * 0.25)}L${f(r * 0.05)},${f(r * 0.5)}L${f(r * 0.6)},${f(r * 0.75)}" fill="none" stroke="#0a0a0a" stroke-width="${f(Math.max(1.5, r * 0.07))}" stroke-linejoin="round"/>` +
    `<path transform="translate(${f(s.x)},${f(s.y)})" d="M${f(-r * 0.7)},${f(-r * 0.5)}L${f(-r * 0.2)},${f(-r * 0.15)}L${f(-r * 0.32)},${f(r * 0.1)}L${f(r * 0.15)},${f(r * 0.25)}L${f(r * 0.05)},${f(r * 0.5)}L${f(r * 0.6)},${f(r * 0.75)}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="${f(Math.max(0.6, r * 0.02))}" transform-origin="0 0"/>`;
}

function bailSVG(x, y, M) {
  return `<g transform="translate(${f(x)},${f(y)})"><path d="M0,0L0,-8" stroke="${M.fill}" stroke-width="3"/><ellipse cy="-17" rx="7" ry="10" fill="none" stroke="${M.fill}" stroke-width="3.4"/><ellipse cy="-17" rx="7" ry="10" fill="none" stroke="${M.hi}" stroke-width="0.8" stroke-opacity="0.7"/></g>`;
}
function claspSVG(x, y, M) {
  return `<g transform="translate(${f(x)},${f(y)})"><path d="M0,-9L7,0L0,9L-7,0Z" fill="${M.fill}" stroke="${M.hi}" stroke-width="0.8"/><circle r="2" fill="${M.hi}"/></g>`;
}
function dropSVG(x, y, M, eng) {
  return `<g transform="translate(${f(x)},${f(y)})"><path d="M0,0L0,6" stroke="${M.fill}" stroke-width="2"/><path d="M0,6C7,16 8,24 0,28C-8,24 -7,16 0,6Z" fill="${eng ? '#fff' : '#cfe2ef'}" stroke="${eng ? '#1a1410' : M.fill}" stroke-width="1.6"/><path d="M-2,14Q-4,19 -2,23" stroke="#fff" stroke-opacity="0.8" fill="none"/></g>`;
}

function itemSVG(item, bb, M, eng) {
  if (!item) return '';
  const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
  const w = bb.x1 - bb.x0, h = bb.y1 - bb.y0;
  const st = `stroke="${eng ? '#1a1410' : M.fill}" fill="none" stroke-opacity="${eng ? 0.7 : 0.55}"`;
  switch (item) {
    case 'ring': { const R = Math.max(w, h) / 2 + 18; return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" ${st} stroke-width="9"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" stroke="${M.hi}" stroke-opacity="0.35" fill="none" stroke-width="1.4"/>`; }
    case 'signet': return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(w / 2 + 20)}" ry="${f(h / 2 + 16)}" fill="${eng ? 'none' : M.deep}" fill-opacity="0.35" ${st.replace('fill="none" ', '')} stroke-width="3"/>`;
    case 'pendant': return `<path d="M${f(cx - 40)},${f(bb.y0 - 62)}L${f(cx)},${f(bb.y0 - 34)}L${f(cx + 40)},${f(bb.y0 - 62)}" ${st} stroke-width="1.6" stroke-dasharray="3 2"/>`;
    case 'necklace': return `<path d="M${f(bb.x0 - 24)},${f(bb.y0 - 30)}Q${f(cx)},${f(bb.y0 + 10)} ${f(bb.x1 + 24)},${f(bb.y0 - 30)}" ${st} stroke-width="1.6" stroke-dasharray="3 2"/>`;
    case 'brooch': return `<path d="M${f(bb.x0 - 14)},${f(cy + h * 0.18)}L${f(bb.x1 + 14)},${f(cy + h * 0.18)}" ${st} stroke-width="3"/><circle cx="${f(bb.x1 + 14)}" cy="${f(cy + h * 0.18)}" r="3" fill="${eng ? '#1a1410' : M.fill}"/>`;
    case 'crown': { let p = `M${f(bb.x0 - 10)},${f(bb.y0 - 8)}`; const k = 5; for (let i = 0; i <= k; i++) { const xx = bb.x0 - 10 + (w + 20) * i / k; p += `L${f(xx)},${f(bb.y0 - (i % 2 ? 8 : 30))}`; } return `<path d="${p}" ${st} stroke-width="2.4"/>`; }
    case 'earrings': return `<path d="M${f(cx)},${f(bb.y0 - 4)}C${f(cx)},${f(bb.y0 - 30)} ${f(cx + 20)},${f(bb.y0 - 30)} ${f(cx + 16)},${f(bb.y0 - 14)}" ${st} stroke-width="2.4"/>`;
    case 'fibula': return `<path d="M${f(bb.x0 - 18)},${f(bb.y1 + 8)}Q${f(cx)},${f(bb.y1 + 26)} ${f(bb.x1 + 18)},${f(bb.y1 + 8)}" ${st} stroke-width="3"/>`;
    case 'reliquary': return `<path d="M${f(bb.x0 - 16)},${f(bb.y1 + 14)}V${f(cy)}A${f(w / 2 + 16)},${f(w / 2 + 16)} 0 0,1 ${f(bb.x1 + 16)},${f(cy)}V${f(bb.y1 + 14)}Z" ${st} stroke-width="3"/>`;
  }
  return '';
}

function groundSVG(g, x0, y0, x1, y1, eng, defs, uid, hp) {
  if (g === 'none') return '';
  const w = x1 - x0, h = y1 - y0, rx = 14;
  const R = (fill, extra = '') => `<rect x="${f(x0)}" y="${f(y0)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
  if (eng) {
    const hatch = GROUND_HATCH[g];
    return R(hatch ? `url(#${hp}-${hatch})` : '#fbf7ee', 'stroke="#1a1410" stroke-width="1.2"');
  }
  const id = 'kn-gr' + uid();
  switch (g) {
    case 'gold':
      defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8892a"/><stop offset="0.45" stop-color="#e6c066"/><stop offset="1" stop-color="#a87a1e"/></linearGradient>`);
      defs.push(`<pattern id="${id}p" patternUnits="userSpaceOnUse" width="9" height="9"><path d="M0,9L9,0" stroke="#7a5a10" stroke-opacity="0.18" stroke-width="0.8"/></pattern>`);
      return R(`url(#${id})`) + R(`url(#${id}p)`);
    case 'black':
      defs.push(`<radialGradient id="${id}" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stop-color="#26262c"/><stop offset="1" stop-color="#0c0c0e"/></radialGradient>`);
      return R(`url(#${id})`, 'stroke="#000" stroke-width="1"');
    case 'nacre':
      defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="#f4eee6"/><stop offset="0.35" stop-color="#e4eef4"/><stop offset="0.7" stop-color="#f3e4ee"/><stop offset="1" stop-color="#eaf2e6"/></linearGradient>`);
      return R(`url(#${id})`, 'stroke="#d8d0c4" stroke-width="1"');
    case 'crystal':
      defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="16" height="16"><path d="M16,0H0V16" fill="none" stroke="#9fc4dc" stroke-opacity="0.35" stroke-width="0.6"/></pattern>`);
      return R(`url(#${id})`) + R('rgba(210,232,248,0.16)', 'stroke="rgba(255,255,255,0.65)" stroke-width="1.4"') + `<path d="M${f(x0 + 10)},${f(y0 + 8)}L${f(x0 + w * 0.4)},${f(y0 + 8)}" stroke="#fff" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>`;
    case 'wood': {
      let s = R('#6b4528');
      for (let i = 0; i < 9; i++) s += `<path d="M${f(x0)},${f(y0 + h * (i + 0.5) / 9)}Q${f(x0 + w / 2)},${f(y0 + h * (i + 0.5) / 9 + (i % 2 ? 6 : -6))} ${f(x1)},${f(y0 + h * (i + 0.5) / 9)}" stroke="#4a2e18" stroke-opacity="0.5" fill="none"/>`;
      return s;
    }
    case 'bone': {
      let s = R('#ece2c8', 'stroke="#c8bb98" stroke-width="1"');
      for (let i = 0; i < 6; i++) s += `<path d="M${f(x0 + 6)},${f(y0 + h * (i + 0.5) / 6)}H${f(x1 - 6)}" stroke="#d6caa8" stroke-opacity="0.6"/>`;
      return s;
    }
    case 'mirror':
      defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#aeb6bd"/><stop offset="0.5" stop-color="#eef2f5"/><stop offset="1" stop-color="#9aa3ab"/></linearGradient>`);
      return R(`url(#${id})`, 'stroke="#7a838a" stroke-width="1.5"') + `<path d="M${f(x0 + w * 0.15)},${f(y1 - 8)}L${f(x0 + w * 0.45)},${f(y0 + 8)}M${f(x0 + w * 0.3)},${f(y1 - 8)}L${f(x0 + w * 0.55)},${f(y0 + 8)}" stroke="#fff" stroke-opacity="0.55" stroke-width="5"/>`;
  }
  return '';
}

export { R0 };
