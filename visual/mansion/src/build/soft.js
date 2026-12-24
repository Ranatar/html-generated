// Мягкая мебель: подушки и обивка как «мягкие ящики» (сверхэллипсоид с выпуклым верхом, заломами и кантом),
// валики подлокотников, стёжка с пуговицами. Всё лицом наружу: угол обхода идёт по убыванию (см. Mesher.surface).
import { seeded } from './mesher.js';
const PI = Math.PI,
  T = 2 * PI;
const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

/**
 * Мягкий ящик w × h × d с центром низа в (x, y, z). o:
 *  round — скругление рёбер (0.15 — почти коробка, 0.6 — подушка), crown — выпуклость верха, belly — бока,
 *  arch(xn) — подъём верха по x ∈ [−1, 1] (спинка-верблюд), sag — продавленность сиденья, wrinkle — заломы,
 *  pipe — материал канта по верхнему (и нижнему, если pipeLow) ребру, tuft — стёжка лицевой (+z) грани: [столбцы, ряды, глубина, материал пуговиц].
 */
export function softBox(M, w, h, d, x = 0, y = 0, z = 0, o = {}) {
  const e = o.round == null ? 0.3 : o.round,
    crown = o.crown || 0,
    belly = o.belly || 0,
    sag = o.sag || 0,
    wr = o.wrinkle == null ? 0.004 : o.wrinkle,
    r = seeded(o.seed || 1),
    ph = [r() * T, r() * T, r() * T],
    tuft = o.tuft,
    arch = o.arch || (() => 0);
  const P = (u, v) => {
    // u — обход (0 — середина фасада +z), v — снизу вверх от −π/2 до π/2
    const cu = Math.sin(u),
      su = Math.cos(u),
      cv = Math.cos(v),
      sv = Math.sin(v),
      ex = sp(cu, e) * sp(cv, e),
      ez = sp(su, e) * sp(cv, e),
      ey = sp(sv, e),
      top = Math.max(0, ey),
      mid = 1 - Math.abs(ey);
    let X = (ex * w) / 2,
      Z = (ez * d) / 2,
      Y = ((ey + 1) / 2) * h;
    const xn = clamp((2 * X) / w),
      zn = clamp((2 * Z) / d),
      dome = Math.max(0, (1 - xn * xn) * (1 - zn * zn));
    Y += top * (crown * dome - sag * dome * dome + arch(xn));
    X *= 1 + belly * mid * (1 - zn * zn);
    Z *= 1 + belly * mid * (1 - xn * xn);
    // мелкие заломы ткани
    const n = wr * (Math.sin(xn * 9 + ph[0]) * Math.sin(zn * 7 + ph[1]) + 0.6 * Math.sin((xn + zn) * 13 + ph[2]));
    Y += top * n;
    Z += Math.max(0, ez) * mid * n;
    // стёжка: ромбическая сетка ямок на лицевой грани
    if (tuft && ez > 0.3 && Math.abs(ey) < 0.92) {
      const [cols, rows, depth] = tuft,
        gx = ((xn + 1) / 2) * cols,
        gy = ((Y / h) * rows) % 1,
        row = Math.floor((Y / h) * rows),
        off = row & 1 ? 0.5 : 0,
        fx = (gx + off) % 1,
        dd = Math.hypot((fx - 0.5) * 1.2, gy - 0.5);
      Z -= depth * Math.exp(-dd * dd * 28) * smooth(clamp((ez - 0.3) / 0.4));
    }
    return [x + X, y + Y, z + Z];
  };
  // по углу вершины сбились бы на рёбра; берём параметр по длине дуги сечения — грани получают свою долю сетки
  const U = arcTable(u => [sp(Math.sin(u), e) * w, sp(Math.cos(u), e) * d], 0, T),
    V = arcTable(v => [sp(Math.cos(v), e) * Math.min(w, d), sp(Math.sin(v), e) * h], -PI / 2, PI / 2);
  // v растёт вверх — обход по возрастанию u, чтобы лицо смотрело наружу
  // полюса не стягиваются в точку (вырожденные треугольники): колечко меньше миллиметра
  const pole = PI / 2 - 1e-9;
  M.surface(
    (s, t) => P(U(s), Math.max(-pole, Math.min(pole, V(t)))),
    tuft ? 60 : 30,
    tuft ? 30 : 14,
    2 * (w + d),
    h + 0.2
  );
  if (o.pipe) {
    const ring = (yy, k) =>
      Array.from({ length: 32 }, (_, i) => {
        // замкнутое кольцо — без повтора первой точки (нулевой отрезок перекрутил бы трубку)
        const u = U((i / 32) % 1),
          v = Math.asin(Math.pow(Math.abs(yy), 1 / e)) * Math.sign(yy),
          p = P(u, v),
          q = [p[0] - x, p[2] - z],
          l = Math.hypot(q[0], q[1]) || 1;
        return [p[0] + (q[0] / l) * k, p[1], p[2] + (q[1] / l) * k];
      });
    M.mat(o.pipe).tube(ring(0.72, 0.004), o.pipeR || 0.008, 4, true);
    if (o.pipeLow) M.tube(ring(-0.72, 0.004), o.pipeR || 0.008, 4, true);
  }
  if (tuft && tuft[3]) {
    const [cols, rows] = tuft;
    M.mat(tuft[3]);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const xn = ((i + 0.5 - (j & 1 ? 0.5 : 0)) / cols) * 2 - 1,
          yy = ((j + 0.5) / rows) * h;
        if (Math.abs(xn) > 0.88 || yy > h * 0.9 || yy < h * 0.1) continue;
        M.ball(0.011, 6, x + (xn * w) / 2, y + yy, z + d / 2 - tuft[2] * 0.85, 0.6);
      }
  }
}
/** Обратная длина дуги: s ∈ [0, 1] → параметр кривой f на [a, b], равномерно по длине (за пределами — продолжение). */
function arcTable(f, a, b, n = 720) {
  const L = [0];
  let prev = f(a);
  for (let i = 1; i <= n; i++) {
    const q = f(a + ((b - a) * i) / n);
    L.push(L[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
    prev = q;
  }
  const tot = L[n];
  return s => {
    if (s <= 0) return a + s * (b - a);
    if (s >= 1) return b + (s - 1) * (b - a);
    const x = s * tot;
    let lo = 0,
      hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (L[m] < x) lo = m;
      else hi = m;
    }
    const k = (x - L[lo]) / (L[hi] - L[lo] || 1);
    return a + ((b - a) * (lo + k)) / n;
  };
}
const clamp = (v, a = -1, b = 1) => (v < a ? a : v > b ? b : v),
  smooth = t => t * t * (3 - 2 * t);

/** Валик подлокотника вдоль z (длина len) с завитком на переднем торце; центр — (x, y, z), радиус rad. */
export function rollArm(M, x, y, z, len, rad, face = null, side = 1) {
  M.surface(
    (s, t) => {
      const a = T * (1 - s),
        zz = z - len / 2 + t * len,
        end = Math.min(t, 1 - t) * len,
        k = end < rad * 0.5 ? Math.sqrt(Math.max(0.0004, 1 - Math.pow(1 - end / (rad * 0.5), 2))) * 0.25 + 0.75 : 1,
        rr = rad * k * (1 + 0.04 * Math.cos(a * 2));
      return [x + Math.sin(a) * rr, y + Math.cos(a) * rr, zz];
    },
    14,
    10,
    T * rad,
    len
  );
  // торец: складки ткани к середине и деревянная (или в тон) розетка
  for (const zz of [z + len / 2 - rad * 0.06, z - len / 2 + rad * 0.06]) {
    const fwd = zz > z ? 1 : -1;
    M.surface(
      (s, t) => {
        const a = T * (fwd > 0 ? 1 - s : s),
          rr = rad * 0.84 * Math.max(0.004, 1 - t) * (1 + 0.06 * Math.sin(a * 10) * (1 - t));
        return [x + Math.sin(a) * rr, y + Math.cos(a) * rr, zz + fwd * (0.012 * (1 - t) * t * 4)];
      },
      20,
      3
    );
    if (face && fwd > 0) {
      M.mat(face);
      M.at(x, y, zz + 0.012, 0, () =>
        M.tilt(0, PI / 2, () =>
          M.lathe([[0, -0.005], [rad * 0.3, -0.005], [rad * 0.32, 0.004], [rad * 0.18, 0.012], [0, 0.014]], 14)
        )
      );
    }
  }
  void side;
}

/** Точёная ножка с латунным колпачком; основание на y = 0. */
export function turnedLeg(M, x, z, h, wood = 'woodDark', cap = 'gold') {
  M.mat(cap).cyl(0.02, 0.022, 0.025, 10, x, 0, z);
  M.mat(wood).lathe(
    [
      [0.02, 0.025], [0.024, 0.04], [0.018, h * 0.45], [0.03, h * 0.7], [0.034, h * 0.85], [0.028, h * 0.95],
      [0.036, h],
    ],
    10,
    x,
    0,
    z
  );
}
