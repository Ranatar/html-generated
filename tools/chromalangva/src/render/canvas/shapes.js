// Геометрия поля без DOM: силуэты как многоугольники (равномерно по длине контура),
// случайность с зерном, разбиение Вороного для фактуры, проверка «внутри».

// Опорные очертания силуэтов в единичном радиусе (§2.3)
const RAW = {
  cir: () => ring(1, 0.92, 0.92),
  // капля: круглая голова слева, хвост стелется вправо
  drp: () => {
    const p = [];
    for (let i = 0; i <= 60; i++) {
      const a = Math.PI / 2 + (Math.PI * i) / 60;
      p.push([-0.3 + 0.6 * Math.cos(a), 0.6 * Math.sin(a)]);
    }
    p.push(...bez([-0.3, -0.6], [0.25, -0.62], [0.65, -0.25], [0.97, 0], 30));
    p.push(...bez([0.97, 0], [0.65, 0.25], [0.25, 0.62], [-0.3, 0.6], 30));
    return p;
  },
  // столп: высокий, со скруглёнными углами
  col: () => roundRect(0.46, 0.95, 0.16),
  // ветвь: ствол и три побега
  brn: () => [[-0.34, 0.95], [0.34, 0.95], [0.32, 0.3], [0.9, -0.2], [0.6, -0.7], [0.26, -0.2], [0.28, -0.95], [-0.28, -0.95], [-0.26, -0.2], [-0.6, -0.7], [-0.9, -0.2], [-0.32, 0.3]],
  // лучи: восьмилучевая звезда
  ray: () => star(8, 0.96, 0.58),
  // волна: полоса с волнистыми краями
  wav: () => {
    const top = [], bot = [];
    for (let i = 0; i <= 48; i++) {
      const x = -0.94 + (1.88 * i) / 48;
      const s = 0.16 * Math.sin(x * Math.PI * 1.6);
      top.push([x, -0.44 + s]);
      bot.unshift([x, 0.44 + s]);
    }
    return [...top, ...bot];
  },
  // углы: осколок с выемкой
  ang: () => [[-0.08, -0.96], [0.92, -0.36], [0.36, 0.04], [0.78, 0.9], [-0.86, 0.62], [-0.52, -0.22]],
  // прямоугольник
  rct: () => [[-0.86, -0.66], [0.86, -0.66], [0.86, 0.66], [-0.86, 0.66]],
};
// Вторая вкладка — по другую сторону, меньше
export const ACC2_AT = { cir: [-0.36, -0.32, 0.3], drp: [0.32, -0.02, 0.2], col: [0, -0.58, 0.26], brn: [0, -0.62, 0.22], ray: [-0.3, -0.3, 0.26], wav: [-0.48, -0.08, 0.28], ang: [0.32, -0.38, 0.26], rct: [-0.44, -0.28, 0.3] };
// Точка «акцента» внутри силуэта (§2.2: вкладка ≈ треть площади) и её радиус
export const ACC_AT = { cir: [0.3, 0.26, 0.48], drp: [-0.3, 0.12, 0.38], col: [0, 0.6, 0.3], brn: [0, 0.6, 0.3], ray: [0.18, 0.18, 0.38], wav: [0.38, 0.12, 0.4], ang: [-0.05, 0.3, 0.42], rct: [0.38, 0.22, 0.44] };

function ring(n0, rx, ry) { const p = []; for (let i = 0; i < 96; i++) { const a = (2 * Math.PI * i) / 96; p.push([rx * Math.cos(a) * n0, ry * Math.sin(a) * n0]); } return p; }
function star(n, ro, ri) { const p = []; for (let i = 0; i < 2 * n; i++) { const a = -Math.PI / 2 + (Math.PI * i) / n; const r = i % 2 ? ri : ro; p.push([r * Math.cos(a), r * Math.sin(a)]); } return p; }
function bez(a, b, c, d, n) { const p = []; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); } return p; }
function roundRect(hw, hh, rr) {
  const p = [];
  const corner = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + (Math.PI / 2) * (i / 8); p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } };
  corner(hw - rr, -hh + rr, -Math.PI / 2); corner(hw - rr, hh - rr, 0); corner(-hw + rr, hh - rr, Math.PI / 2); corner(-hw + rr, -hh + rr, Math.PI);
  return p;
}

// Равномерная передискретизация замкнутого контура: n точек на равных расстояниях
export function resample(pts, n) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push(l); total += l;
  }
  const out = [];
  let i = 0, acc = 0;
  for (let k = 0; k < n; k++) {
    const s = (total * k) / n;
    while (acc + seg[i] < s) { acc += seg[i]; i++; }
    const t = seg[i] ? (s - acc) / seg[i] : 0;
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

const cache = new Map();
// Силуэт «представляемого» (2.4): у несимметричных — переворот (капля — по горизонтали,
// ветвь и углы — по вертикали); у симметричных (круг, столп, лучи, волна, прямоугольник) — выемка снизу
export const ESS_FLIP = { drp: [-1, 1], brn: [1, -1], ang: [1, -1] };
function notch(p) {
  const yb = Math.max(...p.filter(([x]) => Math.abs(x) < 0.06).map(([, y]) => y));
  const apex = yb - 0.34, hw = 0.24;
  return p.map(([x, y]) => {
    const ax = Math.abs(x);
    if (ax >= hw) return [x, y];
    const vy = apex + (ax / hw) * (yb - apex);
    return y > vy ? [x, vy] : [x, y];
  });
}
// Силуэт радиуса r: 160 точек по контуру; style — стилизация диалекта (§10); rpv — представляемое
export function silhouette(sil, r, style, rpv) {
  const key = sil + ':' + (style || '') + (rpv ? ':rpv' : '');
  if (!cache.has(key)) {
    let p = (RAW[sil] || RAW.cir)();
    if (style === 'hard' && sil === 'col') p = [[-0.46, -0.95], [0.46, -0.95], [0.46, 0.95], [-0.46, 0.95]];
    if (style === 'hard' && sil === 'ray') p = star(8, 1, 0.5);
    if (style === 'round') p = chaikin(chaikin(p));
    if (style === 'round' && sil === 'wav') p = wave(1.1);
    if (style === 'tall') p = p.map(([x, y]) => [x * 0.84, y * 1.12]);
    if (rpv) {
      if (ESS_FLIP[sil]) { const [sx, sy] = ESS_FLIP[sil]; p = p.map(([x, y]) => [x * sx, y * sy]); if (sx * sy < 0) p.reverse(); }
      else p = notch(resample(p, 320));
    }
    cache.set(key, resample(p, 160));
  }
  return cache.get(key).map(([x, y]) => [x * r, y * r]);
}
function chaikin(p) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]); } return o; }
function wave(f) {
  const top = [], bot = [];
  for (let i = 0; i <= 48; i++) { const x = -0.94 + (1.88 * i) / 48, s = 0.16 * Math.sin(x * Math.PI * f); top.push([x, -0.44 + s]); bot.unshift([x, 0.44 + s]); }
  return [...top, ...bot];
}
export const SIL_IDS = Object.keys(RAW);

// Бесформенное пятно сути (§3.13): круг с плавными неровностями, по зерну
export function blob(r, seed) {
  const rnd = rng(seed);
  const k = [1, 2, 3, 4].map(() => [rnd() * 0.12, rnd() * Math.PI * 2]);
  const p = [];
  for (let i = 0; i < 160; i++) {
    const a = (2 * Math.PI * i) / 160;
    let rr = 0.84;
    k.forEach(([amp, ph], j) => { rr += amp * Math.sin((j + 2) * a + ph); });
    p.push([r * rr * Math.cos(a), r * rr * Math.sin(a)]);
  }
  return p;
}

// Нормали контура (наружу) — для лучей, волнистой кромки, перелива
export function normals(poly) {
  const n = poly.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = area > 0 ? 1 : -1;
  return poly.map((_, i) => {
    const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [(sgn * dy) / l, (-sgn * dx) / l];
  });
}

export function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Случайность с зерном (mulberry32) и зерно из строки
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// Ячейки Вороного в квадрате [-r, r]²: отсечение полуплоскостями
export function voronoi(seeds, r) {
  return seeds.map((p, i) => {
    let poly = [[-r, -r], [r, -r], [r, r], [-r, r]];
    seeds.forEach((q, j) => {
      if (i === j) return;
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[0] - p[0], ny = q[1] - p[1];
      poly = clipHalf(poly, (x, y) => (x - mx) * nx + (y - my) * ny);
    });
    return poly;
  });
}
function clipHalf(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const fa = f(a[0], a[1]), fb = f(b[0], b[1]);
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

// Зёрна фактуры (§3.6): сколько × насколько похожи
export function textureSeeds(num, sim, r, seed) {
  const rnd = rng(seed);
  if (num === 'du') {
    if (sim === 'diff') return [[-0.55 * r, 0.05 * r], [0.42 * r, -0.05 * r]];
    if (sim === 'fuzzy') return [[-0.4 * r, 0.25 * r], [0.35 * r, -0.3 * r]];
    return [[-0.5 * r, 0], [0.5 * r, 0]];
  }
  if (num === 'pc') {
    if (sim === 'same') return [0, 1, 2, 3].map((k) => [0.5 * r * Math.cos(Math.PI / 4 + (k * Math.PI) / 2), 0.5 * r * Math.sin(Math.PI / 4 + (k * Math.PI) / 2)]);
    if (sim === 'diff') return [[-0.55 * r, -0.4 * r], [0.5 * r, -0.55 * r], [0.2 * r, 0.1 * r], [-0.2 * r, 0.62 * r]];
    return [0, 1, 2, 3].map(() => [(rnd() * 1.5 - 0.75) * r, (rnd() * 1.5 - 0.75) * r]);
  }
  // pl: мозаика
  const pts = [];
  if (sim === 'same') {
    const s = 0.34 * r;
    for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) pts.push([(col + (row % 2 ? 0.5 : 0)) * s, row * s * 0.866]);
    return pts.filter(([x, y]) => Math.abs(x) < 1.2 * r && Math.abs(y) < 1.2 * r);
  }
  if (sim === 'diff') {
    // крупные и мелкие ячейки вперемежку
    for (let k = 0; k < 7; k++) pts.push([(rnd() * 2 - 1) * r, (rnd() * 2 - 1) * r]);
    const c = [(rnd() - 0.5) * r, (rnd() - 0.5) * r];
    for (let k = 0; k < 16; k++) pts.push([c[0] + (rnd() - 0.5) * 0.7 * r, c[1] + (rnd() - 0.5) * 0.7 * r]);
    return pts;
  }
  for (let k = 0; k < 26; k++) pts.push([(rnd() * 2.2 - 1.1) * r, (rnd() * 2.2 - 1.1) * r]);
  return pts;
}

// Зёрна слитых членов (§3.6): крупность — число, правильность — сходство; без наложений,
// чтобы плотность зёрен честно говорила о крупности
export function grains(num, sim, r, seed) {
  const g = { du: 0.16, pc: 0.105, pl: 0.06 }[num] * r;
  const out = [];
  if (sim === 'same' || !sim) {
    let k = 0;
    for (let y = -r; y <= r; y += g * 1.9) for (let x = -r; x <= r; x += g * 1.9) out.push({ x: x + ((Math.round(y / (g * 1.9)) & 1) ? g * 0.95 : 0), y, s: g, dark: (k++ & 1) === 1 });
    return out;
  }
  const rnd = rng(seed);
  const n = Math.round((4 * r * r) / (g * g * 3.6));
  for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
    const s = sim === 'diff' ? g * (rnd() < 0.3 ? 1.7 : 0.6) : g * (0.5 + rnd() * 0.9) * (0.6 + rnd() * 0.6);
    const x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < (o.s + s) * 0.5 + 1)) continue;
    out.push({ x, y, s, dark: rnd() < 0.5 });
    k++;
  }
  return out;
}

// Неровная граница ячейки (расплывчатые): дробим рёбра и сдвигаем по зерну
export function roughen(poly, amp) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    out.push(a);
    for (let k = 1; k < 4; k++) {
      const t = k / 4, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      // сдвиг зависит только от точки, поэтому общая граница соседей совпадает
      const key = `${Math.round(x * 4)}:${Math.round(y * 4)}`;
      out.push([x + (hash(key) / 4294967296 - 0.5) * amp, y + (hash(key + 'y') / 4294967296 - 0.5) * amp]);
    }
  }
  return out;
}
