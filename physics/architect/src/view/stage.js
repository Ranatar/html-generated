// Сцена: пространственная картина на обычном холсте — без видеокарты и без потери контекста.
// Тела крупнее настоящих помечаются; настоящий радиус виден при масштабе «1:1».
import { add, scale, sub, norm, cross } from '../core/vec.js';

const INK = '#e8ebf2', GRID = '120,146,190', FONT = '"Segoe UI",system-ui,sans-serif';
const TONES = { star: ['#fff6dd', '#f6c765', '#c9822c'], planet: ['#dcefff', '#6fa9d6', '#1d3c5f'], body: ['#f0eee8', '#a8a397', '#45423b'] };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

export function createStage(canvas, camera) {
  const g = canvas.getContext('2d');
  let W = 1, H = 1, hits = [];
  // неподвижный фон из редких звёзд — оформление, с миром не связан
  const sky = Array.from({ length: 260 }, (_, i) => { const a = i * 2.399963, z = 1 - (2 * i + 1) / 260, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z, 0.25 + ((i * 7919) % 97) / 140]; });

  function resize() {
    const r = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    g.setTransform(k, 0, 0, k, 0, 0);
    camera.size(W, H);
  }

  function line(points, style, width, dash) {
    g.beginPath();
    let pen = false;
    for (const p of points) { const s = p && camera.project(p); if (!s) { pen = false; continue; } if (pen) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y); pen = true; }
    g.strokeStyle = style; g.lineWidth = width; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]);
  }

  /** След с затуханием к прошлому. */
  function trail(points, color, width, alpha) {
    const n = points.length, parts = 24, c = rgb(color);
    for (let i = 0; i < parts; i++) {
      const a = Math.floor(i * (n - 1) / parts), b = Math.floor((i + 1) * (n - 1) / parts);
      if (b > a) line(points.slice(a, b + 1), `rgba(${c},${(alpha * (0.12 + 0.88 * (i + 1) / parts)).toFixed(3)})`, width);
    }
  }

  const niceStep = (x) => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p; };

  function plate() {
    const unit = niceStep(camera.state.distance / 5), c = camera.state.target, o = [0, 0, 0];
    const far = norm(c) > camera.state.distance * 3 ? [c[0], c[1], 0] : o;
    for (let i = 1; i <= 6; i++) {
      const R = unit * i, pts = [];
      for (let k = 0; k <= 96; k++) pts.push([far[0] + R * Math.cos(k * Math.PI / 48), far[1] + R * Math.sin(k * Math.PI / 48), 0]);
      line(pts, `rgba(${GRID},${0.26 - i * 0.03})`, 1);
      const s = camera.project([far[0] + R * Math.SQRT1_2, far[1] - R * Math.SQRT1_2, 0]);
      if (s) { g.fillStyle = `rgba(${GRID},.75)`; g.font = `11px ${FONT}`; g.textAlign = 'left'; g.fillText(String(Number(R.toPrecision(3))).replace('.', ',') + (i === 1 ? ' L' : ''), s.x + 4, s.y + 11); }
    }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, d = [Math.cos(a), Math.sin(a), 0]; line([add(far, scale(d, unit * (k % 3 ? 5.85 : 0))), add(far, scale(d, unit * 6))], `rgba(${GRID},${k % 3 ? 0.4 : 0.14})`, 1); }
  }

  function arrow(from, vec, color, label) {
    const a = camera.project(from), b = camera.project(add(from, vec));
    if (!a || !b) return;
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
    if (l < 6) return;
    const ux = dx / l, uy = dy / l;
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x - ux * 7, b.y - uy * 7); g.stroke();
    g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - ux * 9 - uy * 3.6, b.y - uy * 9 + ux * 3.6); g.lineTo(b.x - ux * 9 + uy * 3.6, b.y - uy * 9 - ux * 3.6); g.fill();
    if (label) { g.font = `12px ${FONT}`; g.textAlign = 'left'; g.fillText(label, b.x + 6, b.y - 4); }
  }

  /** Экранный радиус: настоящий, но не меньше заметного. */
  function radius(b, k, trueScale) {
    const real = b.r * k;
    if (trueScale) return Math.max(real, 1.2);
    return Math.max(real, b.kind === 'star' ? 13 : b.tracer ? 2.5 : 6);
  }

  function ball(b, s, R, light, mode, color) {
    const [hi, mid, lo] = TONES[b.kind] ?? TONES.body;
    if (mode === 'ghost') { g.beginPath(); g.arc(s.x, s.y, R, 0, 7); g.strokeStyle = color; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); return; }
    if (b.kind === 'star') {
      const glow = g.createRadialGradient(s.x, s.y, R * 0.6, s.x, s.y, R * 4.2);
      glow.addColorStop(0, 'rgba(246,199,101,.42)'); glow.addColorStop(0.35, 'rgba(226,140,60,.12)'); glow.addColorStop(1, 'rgba(226,140,60,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(s.x, s.y, R * 4.2, 0, 7); g.fill();
    }
    let lx = -0.35, ly = -0.35;
    if (light && b.kind !== 'star') { const d = Math.hypot(light.x - s.x, light.y - s.y) || 1; lx = (light.x - s.x) / d * 0.55; ly = (light.y - s.y) / d * 0.55; }
    const q = b.kind === 'star' ? g.createRadialGradient(s.x, s.y, 0, s.x, s.y, R) : g.createRadialGradient(s.x + lx * R, s.y + ly * R, R * 0.1, s.x, s.y, R * 1.25);
    q.addColorStop(0, hi); q.addColorStop(0.5, mid); q.addColorStop(1, lo);
    g.fillStyle = q; g.beginPath(); g.arc(s.x, s.y, R, 0, 7); g.fill();
  }

  /**
   * @param d {{bodies, trails:[{points,color,width,alpha}], forecast:[points], ghosts:[{bodies,color,label}], selected, arrows, center, draft, layers, trueScale}}
   */
  function draw(d) {
    g.clearRect(0, 0, W, H);
    for (const [x, y, z, a] of sky) { const s = camera.project(add(camera.state.target, scale([x, y, z], camera.state.distance * 40))); if (s) { g.fillStyle = `rgba(200,214,240,${a})`; g.fillRect(s.x, s.y, 1.2, 1.2); } }
    if (d.layers.grid) plate();
    if (d.layers.forecast) for (const p of d.forecast) line(p, 'rgba(232,235,242,.55)', 1, [5, 6]);
    if (d.layers.trails) for (const t of d.trails) trail(t.points, t.color, t.width, t.alpha);
    if (d.center && d.layers.vectors) { const s = camera.project(d.center); if (s) { g.strokeStyle = 'rgba(232,235,242,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(s.x - 5, s.y); g.lineTo(s.x + 5, s.y); g.moveTo(s.x, s.y - 5); g.lineTo(s.x, s.y + 5); g.stroke(); } }
    hits = [];
    const star = d.bodies.filter((b) => b.kind === 'star').sort((a, b) => b.m - a.m)[0], light = star && camera.project(star.x);
    const items = [];
    for (const ghost of d.ghosts) for (const b of ghost.bodies) { const s = camera.project(b.x); if (s) items.push({ b, s, ghost }); }
    for (const b of d.bodies) { const s = camera.project(b.x); if (s) items.push({ b, s }); }
    items.sort((p, q) => q.s.z - p.s.z);
    let enlarged = false;
    for (const { b, s, ghost } of items) {
      const R = radius(b, s.k, d.trueScale);
      if (!ghost && R > b.r * s.k * 1.05) enlarged = true;
      ball(b, s, R, light, ghost ? 'ghost' : 'solid', ghost?.color);
      if (ghost) continue;
      hits.push({ id: b.id, x: s.x, y: s.y, R, z: s.z });
      if (b.id === d.selected) { g.strokeStyle = INK; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(s.x, s.y, R + 6, i * Math.PI / 2 + 0.35, (i + 1) * Math.PI / 2 - 0.35); g.stroke(); } }
      if (d.layers.labels && !b.tracer) { g.fillStyle = b.id === d.selected ? INK : 'rgba(215,221,234,.82)'; g.font = `13px ${FONT}`; g.textAlign = 'center'; g.fillText(b.name.slice(0, 28), s.x, s.y + R + 18); }
    }
    if (d.layers.vectors) for (const a of d.arrows) arrow(a.from, a.vec, a.color, a.label);
    if (d.draft) { const s = camera.project(d.draft.x); if (s) { ball(d.draft, s, 9, null, 'ghost', INK); if (d.draft.path) line(d.draft.path, 'rgba(232,235,242,.7)', 1.2, [2, 5]); arrow(d.draft.x, d.draft.arrow, INK, ''); } }
    return { enlarged };
  }

  return {
    resize, draw,
    /** Все тела под курсором, ближайшие к камере первыми. */
    pick(x, y, slack = 8) { return hits.filter((p) => Math.hypot(p.x - x, p.y - y) <= Math.max(p.R + slack, 14)).sort((a, b) => a.z - b.z).map((p) => p.id); },
  };
}

/** Прогноз двухтельной орбиты: путь второго тела относительно первого — коническое сечение. */
export function conic(orbit, points = 160) {
  const { eVec, e, normal, periapsis } = orbit;
  if (!eVec || !(norm(normal) > 0) || !(periapsis > 0)) return [];
  const p = periapsis * (1 + e);
  const X = e > 1e-9 ? scale(eVec, 1 / e) : (() => { const t = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], u = cross(normal, t); return scale(u, 1 / norm(u)); })();
  const Y = cross(normal, X);
  const limit = e < 1 ? Math.PI : Math.acos(-1 / e) * 0.97;
  const out = [];
  for (let i = 0; i <= points; i++) { const a = -limit + 2 * limit * i / points, r = p / (1 + e * Math.cos(a)); out.push(add(scale(X, r * Math.cos(a)), scale(Y, r * Math.sin(a)))); }
  return out;
}
