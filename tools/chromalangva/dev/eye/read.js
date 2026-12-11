// Глаз машины (план §7): чтение каналов поля по пикселям внутри известного очертания.
// Вход — ImageData поля на листе и его маска (силуэт). Без знания дерева.
import { srgbToOklab, deltaE, oklchToOklab, oklabToOklch } from '../../src/core/color.js';
import { ROOTS, ROWS, MOD, bodyLab } from '../../src/data/phonology.js';

const median = (a) => { const b = Float64Array.from(a).sort(); return b.length ? b[b.length >> 1] : 0; };

export function labAt(img, i) { return srgbToOklab([img.data[i] / 255, img.data[i + 1] / 255, img.data[i + 2] / 255]); }

// Кодовая книга тел: корень × строка × модальность
const BOOK = [];
for (const r of ROOTS) for (const row of Object.keys(ROWS)) for (const m of Object.keys(MOD)) BOOK.push({ root: r.id, row, mod: m, lab: bodyLab(r.id, 1, row, m) });

export function readField(img, mask, sheetLab, poly, r) {
  const W = img.width, H = img.height, cx = W / 2, cy = H / 2;
  // пиксели тела: внутри маски, не у самого края, не цвета листа
  const inner = [], all = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (!mask[k]) continue;
    const lab = labAt(img, k * 4);
    all.push({ x, y, lab });
    if (mask[k] >= 2) inner.push({ x, y, lab });
  }
  const body = inner.filter((p) => deltaE(p.lab, sheetLab) > 0.04);
  const med = [median(body.map((p) => p.lab[0])), median(body.map((p) => p.lab[1])), median(body.map((p) => p.lab[2]))];
  // тело: ближайшая клетка кодовой книги
  let best = null;
  for (const b of BOOK) { const d = deltaE(med, b.lab); if (!best || d < best.d) best = { ...b, d }; }
  // только тон: ближайший корень по углу
  const h = oklabToOklch(med)[2];
  let hb = null;
  for (const r of ROOTS) { let d = Math.abs(h - r.h) % 360; d = d > 180 ? 360 - d : d; if (!hb || d < hb.d) hb = { root: r.id, d }; }

  // кромка: покрытие снаружи по поясам расстояния от контура
  const dist = (x, y) => { let m = Infinity; for (const [px, py] of poly) { const d = (x - cx - px) ** 2 + (y - cy - py) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  const bands = [[1, 4], [5, 11], [12, 26]], cov = [0, 0, 0], tot = [0, 0, 0];
  let left = 0, right = 0, crispN = 0, onN = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const k = y * W + x;
    if (mask[k]) continue;
    const d = dist(x, y);
    const lab = labAt(img, k * 4);
    const on = deltaE(lab, sheetLab) > 0.05;
    // чистый цвет тела снаружи — кольца эха; смесь с листом — туман
    if (on && d >= 3 && d <= 20) { onN++; if (deltaE(lab, med) < 0.06) crispN++; }
    bands.forEach(([a, b], j) => { if (d >= a && d <= b) { tot[j]++; if (on) cov[j]++; } });
    if (d >= 6 && d <= 26 && on) { if (x < cx) left++; else right++; }
  }
  const edge = cov.map((c, j) => (tot[j] ? c / tot[j] : 0));
  const crisp = onN ? crispN / onN : 0;
  // кромка изнутри: светлота в поясе у самого контура против тела — перфектив темнее
  const rim = all.filter((p) => mask[p.y * W + p.x] === 1 && deltaE(p.lab, sheetLab) > 0.04);
  const rimDrop = med[0] - median(rim.map((p) => p.lab[0]));
  // спектральная кайма: разброс тона в поясе 3–8 px снаружи
  const ringHues = [];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const k = y * W + x; if (mask[k]) continue;
    const d = dist(x, y); if (d < 3 || d > 8) continue;
    const lab = labAt(img, k * 4); const lch = oklabToOklch(lab);
    if (lch[1] > 0.08) ringHues.push(lch[2]);
  }
  const hueSpread = ringHues.length > 20 ? new Set(ringHues.map((x) => Math.round(x / 45) % 8)).size : 0;
  // внутри: зазоры (лист), тёмные линии, светлые молочные штрихи, разброс светлоты
  const gap = inner.filter((p) => deltaE(p.lab, sheetLab) <= 0.04).length / Math.max(1, inner.length);
  const dark = body.filter((p) => p.lab[0] < med[0] - 0.15).length / Math.max(1, body.length);
  const milky = body.filter((p) => p.lab[0] > 0.85 && Math.hypot(p.lab[1], p.lab[2]) < 0.04).length / Math.max(1, body.length);
  const Ls = body.map((p) => p.lab[0]); const mL = Ls.reduce((s, x) => s + x, 0) / Math.max(1, Ls.length);
  const sdL = Math.sqrt(Ls.reduce((s, x) => s + (x - mL) ** 2, 0) / Math.max(1, Ls.length));
  // связные куски тела без зазоров и линий — доли и ячейки
  const ok = new Uint8Array(W * H);
  for (const p of body) if (p.lab[0] >= med[0] - 0.15) ok[p.y * W + p.x] = 1;
  const seen = new Uint8Array(W * H), sizes = [];
  for (let k = 0; k < W * H; k++) {
    if (!ok[k] || seen[k]) continue;
    let n = 0; const st = [k]; seen[k] = 1;
    while (st.length) { const q = st.pop(); n++; const x = q % W, y = (q / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (ok[j] && !seen[j]) { seen[j] = 1; st.push(j); } } }
    if (n > 25) sizes.push(n);
  }
  const mean = sizes.reduce((s, x) => s + x, 0) / Math.max(1, sizes.length);
  const cv = sizes.length > 1 ? Math.sqrt(sizes.reduce((s, x) => s + (x - mean) ** 2, 0) / sizes.length) / mean : 0;
  // зерно: тёмные пятнышки внутри тела — их число и величина
  const grainDark = body.filter((p) => p.lab[0] < med[0] - 0.05 && p.lab[0] >= med[0] - 0.15).length / Math.max(1, body.length);
  // зерно слитых: величина пятнышек светлоты
  const gr = new Uint8Array(W * H);
  for (const p of body) if (Math.abs(p.lab[0] - med[0]) > 0.045) gr[p.y * W + p.x] = 1;
  const gseen = new Uint8Array(W * H), gsizes = [];
  for (let k = 0; k < W * H; k++) {
    if (!gr[k] || gseen[k]) continue;
    let n = 0; const st = [k]; gseen[k] = 1;
    while (st.length) { const q = st.pop(); n++; const x = q % W, y = (q / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (gr[j] && !gseen[j]) { gseen[j] = 1; st.push(j); } } }
    gsizes.push(n);
  }
  const grain = gsizes.length ? median(gsizes) : 0;
  // плотность зёрен на площадь тела: ∝ 1/крупность², от сходства не зависит
  const density = gsizes.filter((n) => n >= 2).length / Math.max(1, body.length);
  // лицо: хрома по радиусу и сверху/снизу
  const C = (p) => Math.hypot(p.lab[1], p.lab[2]);
  const zone = (f) => { const s = body.filter(f); return s.length ? median(s.map(C)) : 0; };
  const rr = (p) => Math.hypot(p.x - cx, p.y - cy) / r;
  const person = { center: zone((p) => rr(p) < 0.3), mid: zone((p) => rr(p) > 0.4 && rr(p) < 0.6), edge: zone((p) => rr(p) > 0.72), top: zone((p) => p.y < cy - r * 0.45), bottom: zone((p) => p.y > cy + r * 0.45) };
  return { med, book: best, hue: hb, edge, crisp, rimDrop, asym: (left + 1) / (right + 1), hueSpread, gap, dark, milky, sdL, pieces: sizes.length, cv, grainDark, grain, density, person, n: body.length };
}

export const GRAIN = [0.0078, 0.0208];
// Классификаторы по признакам (пороги подобраны один раз и записаны в отчёт)
export function classify(f) {
  const out = { root: f.book.root, row: f.book.row, mod: f.book.mod, hueRoot: f.hue.root };
  const [e1, e2, e3] = f.edge;
  out.aspect = f.asym > 2.2 && e2 + e3 > 0.05 ? 'prog' : e1 + e2 > 0.3 ? (f.crisp > 0.2 ? 'hab' : 'ipf') : f.rimDrop > 0.08 ? 'pf' : '—';
  out.evid = f.hueSpread >= 5 ? 'inf' : f.gap > 0.06 && f.pieces <= 1 ? 'rep' : f.milky > 0.03 ? 'prsm' : 'dir';
  if (f.gap > 0.015 && f.pieces >= 2) { out.sep = 'apart'; }
  else if (f.dark > 0.012 && f.pieces >= 2) out.sep = 'joint';
  else if (f.sdL > 0.02) out.sep = 'fused';   // у цельного тела разброс светлоты ≈ 0
  else out.sep = 'sg';
  out.num = out.sep === 'sg' ? 'sg' : out.sep === 'fused' ? (f.density < GRAIN[0] ? 'du' : f.density < GRAIN[1] ? 'pc' : 'pl') : f.pieces <= 2 ? 'du' : f.pieces <= 5 ? 'pc' : 'pl';
  const P = f.person;
  out.person = P.bottom > P.top * 1.6 ? (P.center > P.mid * 1.3 ? 'incl' : 'p2') : P.center > P.edge * 1.6 ? 'p1' : 'p3';
  return out;
}
