// Плоский план из тех же данных, что и сетка: мини-карта, выбор комнаты и резерв без WebGL.
import { ZONES, WALLS, OPENINGS, STAIR, VOID, COLUMNS, FOUNTAIN, FLOORS, SPIRAL } from '../core/house.js';
const n = v => +v.toFixed(2),
  rect = (x0, z0, x1, z1, c, a = '') =>
    `<rect class="${c}" x="${n(x0)}" y="${n(z0)}" width="${n(x1 - x0)}" height="${n(z1 - z0)}" ${a}/>`;
export function planSvg(floor, { interactive = true, labels = true } = {}) {
  let s = '';
  const zones = ZONES.filter(
    z =>
      z.floor === floor || (floor === 0 && z.floor === null && z.id !== 'garden' && z.id !== 'court' && z.id !== 'side')
  );
  if (floor === 0) {
    s += rect(-9, -12.7, 9, -9.375, 'p-out') + rect(-4.7, 9.375, 4.7, 12.4, 'p-out');
    for (let i = 0; i < 5; i++)
      s += `<path class="p-step" d="M-3.6 ${12.4 + i * 0.34}H3.6M-2.2 ${-12.7 - i * 0.34}H2.2"/>`;
    for (const x of COLUMNS.xs) s += `<circle class="p-ink" cx="${x}" cy="${COLUMNS.z}" r=".34"/>`;
  }
  for (const z of zones) {
    const [x0, z0, x1, z1] = z.rect,
      r = z.id === 'portico' ? [x0, z0, x1, 12.4] : z.id === 'terrace' ? [x0, -12.7, x1, z1] : [x0, z0, x1, z1];
    s += rect(...r, 'p-zone', `data-zone="${z.id}" data-stage="${z.stage}"${interactive ? '' : ''}`);
  }
  if (floor === 1) s += rect(VOID.x0, VOID.z0, VOID.x1, VOID.z1, 'p-void');
  if (floor < 2) {
    const st = STAIR;
    for (let i = 0; i <= 21; i++) {
      const z = i <= 10 ? st.startZ - i * st.tread : st.landingTo - (i - 11) * st.tread;
      s += `<path class="p-step" d="M-1.2 ${n(z)}H1.2"/>`;
    }
    s += `<path class="p-arrow" d="M0 ${st.startZ - 0.2}V${st.endZ + 0.5}m-.35 .5l.35 -.5l.35 .5"/>`;
  }
  if (floor > 0) {
    const p = SPIRAL;
    s += `<circle class="p-void" cx="${p.x}" cy="${p.z}" r="${p.r}"/>`;
    for (let i = 0; i <= 12; i++) {
      const a = ((p.from - (p.turn * i) / 12) * Math.PI) / 180;
      s += `<path class="p-step" d="M${p.x} ${p.z}L${n(p.x + Math.cos(a) * p.r)} ${n(p.z + Math.sin(a) * p.r)}"/>`;
    }
  }
  for (const w of WALLS.filter(q => q.floor === floor)) {
    const seg = (a, b, c, t = w.t) =>
      w.axis === 'x' ? rect(a, w.at - t / 2, b, w.at + t / 2, c) : rect(w.at - t / 2, a, w.at + t / 2, b, c);
    let c = w.from;
    for (const o of OPENINGS.filter(q => q.wall === w.id).sort((a, b) => a.at - b.at)) {
      if (o.at - o.w / 2 > c) s += seg(c, o.at - o.w / 2, 'p-ink');
      if (o.type === 'window') s += seg(o.at - o.w / 2, o.at + o.w / 2, 'p-win', 0.12);
      c = o.at + o.w / 2;
    }
    s += seg(c, w.to, 'p-ink');
  }
  if (labels)
    for (const z of zones) {
      if (z.id === 'portico' || z.id === 'terrace' || z.out) continue;
      const [x0, z0, x1, z1] = z.rect;
      const y = z.id === 'landing' ? -6.4 : z.id === 'foyer' ? 7.6 : (z0 + z1) / 2;
      s += `<text x="${(x0 + x1) / 2}" y="${y}">${z.title
        .split(' ')
        .map((w, i, a) => (a.length > 1 ? `<tspan x="${(x0 + x1) / 2}" dy="${i ? 1.1 : -0.3}">${w}</tspan>` : w))
        .join('')}</text>`;
    }
  return `<svg class="plan" data-floor="${floor}" viewBox="-13.4 -15 26.8 30" role="img" aria-label="План: ${FLOORS[floor].title}">${s}<g class="p-you" hidden><path d="M0 0L-1.6 -3.4A3.8 3.8 0 0 1 1.6 -3.4Z"/><circle r=".55"/></g></svg>`;
}
export function placeYou(svg, pos, yaw, on) {
  const g = svg.querySelector('.p-you');
  if (!g) return;
  g.toggleAttribute('hidden', !on);
  if (on)
    g.setAttribute(
      'transform',
      `translate(${n(Math.max(-13, Math.min(13, pos[0])))} ${n(Math.max(-14.5, Math.min(14.5, pos[2])))}) rotate(${n((-yaw * 180) / Math.PI)})`
    );
}
void FOUNTAIN;
