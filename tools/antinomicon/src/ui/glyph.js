// Знаки значений: t — сплошное золото, f — серебряное кольцо, b — две половины, n — пунктир, e — перечёркнутое кольцо.
// Форма различает значения и без цвета; в теме «гравюра» истинная половина b — штриховка.
import { s } from './dom.js';

export const GLYPH_TITLE = { t: 'только истинно', f: 'только ложно', b: 'и истинно, и ложно', n: 'ни истинно, ни ложно', e: 'пусто (ни один из четырёх)' };

export function glyphSvg(g, r = 7, cx = 0, cy = 0) {
  const grp = s('g', { class: 'gl gl-' + g, transform: 'translate(' + cx + ',' + cy + ')' });
  const t = s('title', { text: GLYPH_TITLE[g] || g });
  grp.append(t);
  switch (g) {
    case 't': grp.append(s('circle', { r, fill: 'var(--t)', stroke: 'var(--t)', 'stroke-width': 1.2 })); break;
    case 'f': grp.append(s('circle', { r, fill: 'var(--fdark)', stroke: 'var(--fcol)', 'stroke-width': 2 })); break;
    case 'b':
      grp.append(s('path', { d: `M0,${-r}A${r},${r} 0 0 0 0,${r}Z`, style: 'fill: var(--bhalf)' }));
      grp.append(s('path', { d: `M0,${-r}A${r},${r} 0 0 1 0,${r}Z`, fill: 'var(--fdark)' }));
      grp.append(s('circle', { r, fill: 'none', stroke: 'var(--fcol)', 'stroke-width': 1.4 }));
      grp.append(s('line', { x1: 0, y1: -r, x2: 0, y2: r, stroke: 'var(--t)', 'stroke-width': 1 }));
      break;
    case 'n': grp.append(s('circle', { r, fill: 'none', stroke: 'var(--dim)', 'stroke-width': 1.6, 'stroke-dasharray': '2.6 2.2' })); break;
    case 'e':
      grp.append(s('circle', { r, fill: 'none', stroke: 'var(--dim)', 'stroke-width': 1.4 }));
      grp.append(s('line', { x1: -r * 0.75, y1: r * 0.75, x2: r * 0.75, y2: -r * 0.75, stroke: 'var(--dim)', 'stroke-width': 1.4 }));
      break;
    default: grp.append(s('circle', { r, fill: 'none', stroke: 'var(--warn)' }));
  }
  return grp;
}

export function glyphEl(g, size = 14) {
  const svg = s('svg', { class: 'glyph', width: size, height: size, viewBox: `-${size / 2} -${size / 2} ${size} ${size}` });
  svg.append(glyphSvg(g, size / 2 - 1.5));
  return svg;
}
