// Живой образчик поля: маленький холст с полем по записи (лоток, инспектор, паспорт).
import { parse, realize } from '../core/index.js';
import { fieldBox } from '../core/layout.js';
import { drawField, spriteSize } from '../render/canvas/field.js';

const memo = new Map();
// text — запись одного поля; px — сторона образчика в CSS-пикселях
export function swatch(text, px = 24, opt = {}) {
  const theme = opt.theme || document.body.dataset.theme || (document.body.classList.contains('theme-engraving') ? 'engraving' : 'night');
  const key = text + '|' + px + '|' + (opt.still === false ? 'm' : 's') + '|' + (opt.eye || '') + '|' + theme;
  let src = memo.get(key);
  if (!src) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    src = document.createElement('canvas');
    src.width = src.height = Math.round(px * dpr);
    try {
      const fd = realize(parse(text)).fields[0];
      const box = fieldBox(fd);
      const { w, h } = spriteSize(fd, box);
      const k = (px * dpr) / Math.max(w, h) * (opt.zoom || 1.25);
      const g = src.getContext('2d');
      g.setTransform(k, 0, 0, k, src.width / 2, src.height / 2);
      drawField(g, fd, box, { still: true, eye: opt.eye, theme });
    } catch (e) { /* пустой образчик */ }
    memo.set(key, src);
  }
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.style.width = c.style.height = px + 'px';
  c.getContext('2d').drawImage(src, 0, 0);
  c.className = 'sw';
  return c;
}
