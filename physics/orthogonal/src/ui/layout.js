// Каркас прибора: пульт слева, сцена в центре, паспорт справа.
import { h } from './dom.js';
export function instrument(id) {
  const left = h('aside', { class: 'left' });
  const right = h('aside', { class: 'right' });
  const bar = h('div', { class: 'stage-bar' });
  const stage = h('div', { class: 'stage' });
  const note = h('p', { class: 'stage-note' });
  const center = h('section', { class: 'center' }, bar, stage, note);
  const el = h('main', { class: 'mode instrument', id: 'mode-' + id }, left, center, right);
  return { el, left, right, bar, stage, note, center };
}
export function canvasIn(parent) {
  const c = h('canvas');
  parent.append(c);
  return c;
}
// Перерисовка не чаще кадра.
export function rafThrottle(fn) {
  let q = false;
  return () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fn(); }); };
}
