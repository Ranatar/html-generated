// Сенсорное управление: на телефоне нет клавиш и колеса мыши.
//   orbitControls — вращение одним пальцем, масштаб двумя (щипок) и колесом; отмена касания системой не залипает;
//   touchPad      — экранный джойстик (идти) и кнопки, которые держат «клавиши» режима, пока на них нажато.
// Наэкранные органы видны, когда устройство сенсорное (pointer: coarse) или после первого касания.
import { h } from './dom.js';

export const touch = { on: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches };
const mark = () => document.body.classList.toggle('touch', touch.on);
if (typeof document !== 'undefined') {
  if (document.body) mark(); else document.addEventListener('DOMContentLoaded', mark);
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !touch.on) { touch.on = true; mark(); } }, true);
}

// Вращение и масштаб на холсте. rotate(dx, dy) — в пикселях; zoom(k) — множитель (>1 — ближе); tap(e) — касание без сдвига.
export function orbitControls(canvas, { rotate, zoom, tap, end }) {
  const pts = new Map();
  let pinch = 0, moved = 0;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* нечего захватывать */ }
    if (pts.size === 1) moved = 0;
    if (pts.size === 2) pinch = dist();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); rotate && rotate(dx, dy); }
    else if (pts.size === 2 && zoom) { const d = dist(); if (pinch > 0 && d > 0) zoom(d / pinch); pinch = d; moved += 10; }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    const single = pts.size === 1;
    pts.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* уже отпущен */ }
    if (pts.size < 2) pinch = 0;
    if (single && e.type === 'pointerup' && moved < 6 && tap) tap(e);
    if (!pts.size && end) end();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  if (zoom) canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.001)); }, { passive: false });
}

// Джойстик и кнопки поверх сцены. buttons: [{label, keys: ['KeyR'] | onTap: fn, title}], keys — Set режима.
// pad.x, pad.y — отклонение джойстика (−1…1; y > 0 — вперёд).
export function touchPad(stage, keys, buttons = []) {
  const pad = { x: 0, y: 0 };
  const knob = h('div', { class: 'joy-knob' });
  const joy = h('div', { class: 'touch-ctl joy', title: 'идти' }, knob);
  const R = 46;
  let id = null, c0 = null;
  const set = (e) => {
    let dx = e.clientX - c0.x, dy = e.clientY - c0.y;
    const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    pad.x = dx / R; pad.y = -dy / R;
  };
  joy.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); e.preventDefault();
    id = e.pointerId; joy.setPointerCapture(id);
    const r = joy.getBoundingClientRect(); c0 = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    set(e);
  });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
  const rel = (e) => { if (e.pointerId !== id) return; id = null; pad.x = pad.y = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', rel); joy.addEventListener('pointercancel', rel);
  const col = h('div', { class: 'touch-ctl tbtns' });
  for (const b of buttons) {
    const el = h('button', { title: b.title || '' }, b.label);
    const on = (e) => { e.stopPropagation(); e.preventDefault(); if (b.keys) for (const k of b.keys) keys.add(k); else if (b.onTap) b.onTap(); if (b.onDown) b.onDown(); el.classList.add('on'); };
    const off = (e) => { if (b.keys) for (const k of b.keys) keys.delete(k); el.classList.remove('on'); if (e) e.stopPropagation(); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    col.append(el);
  }
  stage.append(joy, col);
  pad.el = [joy, col];
  return pad;
}
