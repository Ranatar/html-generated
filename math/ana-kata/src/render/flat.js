// Плоские двойники «ступенью ниже»: муравей на поверхности куба (вид его плоского мира — экспоненциальное
// отображение: каждая точка картинки — конец прямой из муравья), общие помощники рисования.
import { polytope } from '../core/polytope.js';
import { buildManifold, geodesicEnd, toGlobal, crossFace, exitFace } from '../core/manifold.js';
import { fitCanvas, cssVar } from './project.js';

export const CUBE_COLORS = { 'x+': '#c8963e', 'x-': '#4a5aa8', 'z+': '#7f9a84', 'z-': '#b8613f', 'y+': '#bcd8e2', 'y-': '#5a524c' };
export const CUBE_NAMES = { 'x+': 'Восток', 'x-': 'Запад', 'z+': 'Север', 'z-': 'Юг', 'y+': 'Верх', 'y-': 'Низ' };
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

let CUBE = null;
export function cubeWorld() {
  if (CUBE) return CUBE;
  const M = buildManifold(polytope('cube'), { size: 4 });
  const faces = M.cells.map((c) => {
    const i = c.normal.findIndex((x) => Math.abs(x) > 0.5);
    const key = 'xyz'[i] + (c.normal[i] > 0 ? '+' : '-');
    return { key, name: CUBE_NAMES[key], color: CUBE_COLORS[key], rgb: rgb(CUBE_COLORS[key]) };
  });
  CUBE = { M, faces };
  return CUBE;
}

export function createAnt(face = 0) { return { face, p: [0, 0], heading: [1, 0], T: [[1, 0], [0, 1]], ref: face }; }
// Шаг муравья вперёд/вбок по прямым поверхности куба.
export function stepAnt(A, fwd, side, turn, dt) {
  const { M } = cubeWorld();
  if (turn) { const c = Math.cos(turn), s = Math.sin(turn); A.heading = [c * A.heading[0] - s * A.heading[1], s * A.heading[0] + c * A.heading[1]]; }
  const left = [-A.heading[1], A.heading[0]];
  let d = [(A.heading[0] * fwd + left[0] * side) * dt * 2, (A.heading[1] * fwd + left[1] * side) * dt * 2];
  let len = Math.hypot(d[0], d[1]);
  if (len < 1e-9) return;
  let v = [d[0] / len, d[1] / len], entry = -1;
  for (let guard = 0; guard < 8 && len > 1e-12; guard++) {
    const { t, face } = exitFace(M.cells[A.face], A.p, v, entry);
    if (t >= len || face < 0) { A.p = [A.p[0] + v[0] * len, A.p[1] + v[1] * len]; return; }
    const q = [A.p[0] + v[0] * t, A.p[1] + v[1] * t];
    const x = crossFace(M, A.face, face, q, [v, A.heading, ...A.T]);
    A.face = x.cell; A.p = x.p; v = x.vecs[0]; A.heading = x.vecs[1]; A.T = [x.vecs[2], x.vecs[3]]; entry = x.entry;
    len -= t;
  }
}

// Картинка плоского мира муравья: экспоненциальное отображение радиусом R (м).
export function drawAntWorld(canvas, A, R = 9, res = 150) {
  const { M, faces } = cubeWorld();
  const { w, h } = fitCanvas(canvas);
  const g = canvas.getContext('2d');
  const W = res, Hh = Math.max(2, Math.round(res * h / w));
  const off = drawAntWorld.off || (drawAntWorld.off = document.createElement('canvas'));
  off.width = W; off.height = Hh;
  const og = off.getContext('2d');
  const img = og.createImageData(W, Hh);
  const left = [-A.heading[1], A.heading[0]];
  const night = document.body.classList.contains('theme-night');
  const bg = night ? [7, 9, 20] : [251, 249, 242];
  const k = (2 * R) / W;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const fx = (Hh / 2 - j) * k, sx = (i - W / 2) * k; // вперёд — вверх картинки
    const r = Math.hypot(fx, sx);
    let col = bg;
    if (r <= R) {
      const dir = [A.heading[0] * fx - left[0] * sx, A.heading[1] * fx - left[1] * sx];
      const e = r < 1e-9 ? { cell: A.face, p: A.p } : geodesicEnd(M, A.face, A.p, dir, r);
      const X = toGlobal(M, e.cell, e.p);
      const base = faces[e.cell].rgb;
      let line = 0;
      for (const c of X) { const d = Math.abs(c - Math.round(c)); if (d < 0.05) line = Math.max(line, 1 - d / 0.05); }
      const edge = Math.max(...e.p.map((x) => Math.abs(x))) > 1.95 ? 0.5 : 0;
      const fade = 1 - 0.35 * (r / R);
      col = base.map((c, n) => Math.round((c * (1 - 0.6 * line) + 255 * 0.6 * line * (n === 2 ? 0.9 : 1)) * fade * (1 - edge * 0.5)));
    }
    const o = (j * W + i) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(off, 0, 0, w, h);
  // муравей
  g.save(); g.translate(w / 2, h / 2);
  const s = Math.min(w, h) / 40;
  g.fillStyle = cssVar('--accent'); g.strokeStyle = '#000'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, -1.6 * s); g.lineTo(0.9 * s, 0.9 * s); g.lineTo(-0.9 * s, 0.9 * s); g.closePath(); g.fill(); g.stroke();
  g.restore();
  return { faceName: faces[A.face].name };
}
