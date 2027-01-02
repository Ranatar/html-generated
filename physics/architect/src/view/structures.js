// Червоточины, струны и местные законы на сцене.
import { add, cross, scale, unit } from '../core/vec.js';

const basis = n => {
  const u = unit(cross(Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], n));
  return [u, cross(n, u)];
};
const disc = (e, R = e.r, k = 48) => {
  const [u, w] = basis(unit(e.n));
  return Array.from({ length: k + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / k;
    return add(e.x, add(scale(u, R * Math.cos(a)), scale(w, R * Math.sin(a))));
  });
};
/** @param line функция сцены: (точки, стиль, толщина, штрих) */
export function drawStructures(g, camera, line, d) {
  const s = d.structures,
    unit_ = camera.state.distance * 0.05,
    note = (x, t, color) => {
      const p = camera.project(x);
      if (p) {
        g.fillStyle = color;
        g.font = '12px "Segoe UI",system-ui,sans-serif';
        g.textAlign = 'center';
        g.fillText(t, p.x, p.y - 10);
      }
    };
  if (d.map)
    for (const c of d.map.cells) {
      const p = camera.project(c.x);
      if (!p || c.share < 0.01) continue;
      const k = ((2 * d.map.half) / d.map.n) * p.k;
      g.fillStyle = `rgba(229,122,98,${(0.55 * c.share).toFixed(3)})`;
      g.fillRect(p.x - k / 2, p.y - k / 2, k, k);
    }
  for (const q of s?.gates ?? [])
    for (const k of ['a', 'b']) {
      const e = q[k],
        on = e.open,
        color = k === 'a' ? '150,220,210' : '200,170,240';
      line(disc(e), `rgba(${color},${on ? 0.95 : 0.35})`, 2, on ? null : [3, 4]);
      line(disc(e, e.r * 0.6), `rgba(${color},${on ? 0.5 : 0.15})`, 1);
      line([e.x, add(e.x, scale(e.n, Math.max(e.r * 0.6, unit_)))], `rgba(${color},.8)`, 1.4);
      if (d.labels)
        note(e.x, `${q.name}: ${k === 'a' ? 'вход А' : 'вход Б'}${on ? '' : ', закрыт'}`, `rgba(${color},1)`);
    }
  for (const q of s?.strings ?? []) {
    line(
      [q.a, q.b],
      q.mode === 'active' ? 'rgba(240,160,140,.95)' : 'rgba(190,200,220,.5)',
      q.mode === 'active' ? 3 : 1.4,
      q.mode === 'active' ? null : [6, 5]
    );
    if (d.labels) note(scale(add(q.a, q.b), 0.5), q.name, '#f0a08c');
  }
  for (const z of s?.zones ?? []) {
    const live = d.t >= z.from && (z.until === null || d.t < z.until);
    line(disc({ x: z.x, n: [0, 0, 1], r: z.r }), `rgba(240,220,160,${live ? 0.8 : 0.25})`, 1.4, [2, 5]);
    if (z.push.some(c => c)) line([z.x, add(z.x, scale(unit(z.push), z.r * 0.7))], 'rgba(240,220,160,.8)', 1.6);
    if (d.labels) note(add(z.x, [0, z.r, 0]), z.name, '#f0dca0');
  }
  if (d.gateDraft?.a) {
    const q = d.gateDraft;
    line(disc(q.a), 'rgba(150,220,210,.9)', 1.6, [4, 4]);
    note(q.a.x, 'вход А', 'rgba(150,220,210,1)');
    if (q.b) {
      line(disc(q.b), 'rgba(200,170,240,.9)', 1.6, [4, 4]);
      note(q.b.x, 'вход Б', 'rgba(200,170,240,1)');
    }
  }
}
