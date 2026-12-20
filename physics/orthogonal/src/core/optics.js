// Оптика неба: пересечение мировой линии источника со световым конусом наблюдателя для данной скорости света.
// Наблюдатель — в начале координат (событие O). Источник — прямая X(s) = X₀ + U·s в ℝ⁴ (t, x, y, z).
// Свет со скоростью v приходит в O из событий, где |x| = v·(−t), t < 0. Это квадратное уравнение по s:
//   A s² + B s + C = 0,  A = |uₓ|² − v² u_t²,  B = 2(x₀·uₓ − v² t₀ u_t),  C = |x₀|² − v² t₀².
// Корней 0, 1 или 2 — отсюда двойные изображения и тёмные провалы.

const EPS = 1e-12;

// future = true — для обращённого источника: его стрела времени противоположна нашей, свет он испускает в своё
// будущее, то есть в наше прошлое. Связанные с нами события лежат на нашем БУДУЩЕМ конусе |x| = v·t, t > 0:
// по нашей стреле это наш приёмник испускает свет, который источник поглотит. Уравнение то же (|x|² = v²t²),
// меняется только отбор корней по знаку t.
export function emissionEvents(X0, U, v, future = false) {
  const [t0, x0, y0, z0] = X0, [ut, ux, uy, uz] = U;
  const v2 = v * v;
  const A = ux * ux + uy * uy + uz * uz - v2 * ut * ut;
  const B = 2 * (x0 * ux + y0 * uy + z0 * uz - v2 * t0 * ut);
  const Cc = x0 * x0 + y0 * y0 + z0 * z0 - v2 * t0 * t0;
  const roots = [];
  if (Math.abs(A) < EPS * (1 + Math.abs(B) + Math.abs(Cc))) {
    if (Math.abs(B) > EPS) roots.push(-Cc / B);
  } else {
    const D = B * B - 4 * A * Cc;
    if (D >= 0) {
      const sq = Math.sqrt(D);
      // Устойчивая формула корней.
      const q = -0.5 * (B + (B >= 0 ? sq : -sq));
      const r1 = q / A, r2 = Math.abs(q) > EPS ? Cc / q : r1;
      roots.push(r1);
      if (D > 0 && Math.abs(r2 - r1) > 1e-12) roots.push(r2);
    }
  }
  const out = [];
  for (const s of roots.sort((a, b) => a - b)) {
    const t = t0 + ut * s;
    if (future ? t <= 1e-12 : t >= -1e-12) continue; // обычный источник — только прошлое, обращённый — только будущее
    const x = x0 + ux * s, y = y0 + uy * s, z = z0 + uz * s;
    const r = Math.hypot(x, y, z);
    if (r < 1e-12) continue;
    // Якобиан ds/dT: сколько собственного времени источника приходится на единицу времени наблюдателя
    // в этом цвете (из неявного дифференцирования |x(s)| = v·(T − t(s)) при T = 0). Неподвижный источник — 1,
    // приближающийся — больше 1 (ярче), удаляющийся — меньше. На слиянии двух изображений растёт (каустика).
    const den = x * ux + y * uy + z * uz + v * r * ut;
    const j = Math.abs(den) > 1e-12 ? Math.abs(v * r / den) : Infinity;
    out.push({ s, t, x, y, z, r, j, dir: [x / r, y / r, z / r] });
  }
  return out;
}

// Медленный эталон для тестов: перебор по s с уточнением бисекцией.
export function emissionEventsBrute(X0, U, v, sMin = -200, sMax = 200, n = 40000) {
  const f = (s) => {
    const t = X0[0] + U[0] * s;
    const r = Math.hypot(X0[1] + U[1] * s, X0[2] + U[2] * s, X0[3] + U[3] * s);
    return r + v * t; // = 0 на конусе при t < 0
  };
  const out = [];
  let prev = f(sMin);
  for (let i = 1; i <= n; i++) {
    const s1 = sMin + (sMax - sMin) * i / n, f1 = f(s1);
    if ((prev <= 0 && f1 > 0) || (prev >= 0 && f1 < 0)) {
      let a = s1 - (sMax - sMin) / n, b = s1;
      for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if ((f(a) <= 0) === (f(m) <= 0)) a = m; else b = m; }
      const s = (a + b) / 2;
      if (X0[0] + U[0] * s < 0) out.push(s);
    }
    prev = f1;
  }
  return out;
}

// Поперечная скорость звезды по угловой длине её цветового следа (малые углы):
// красный испущен при t = −r/v_r, фиолетовый при t = −r/v_v, за это время звезда сместилась на v⊥·r·(1/v_r − 1/v_v),
// и угол между концами α ≈ v⊥·(1/v_r − 1/v_v) — от расстояния не зависит.
export function transverseSpeedFromTrail(alpha, vRed, vViolet) { return alpha / (1 / vRed - 1 / vViolet); }

// Ортогональное тело: прямая постоянного времени t₀ < 0 на расстоянии d от наблюдателя.
// Изображения цвета со скоростью v стоят в x = ±√(v²t₀² − d²); при v < d/|t₀| цвет не доходит — тёмный центр.
export function orthogonalBodyImages(t0, d, v) {
  const q = v * v * t0 * t0 - d * d;
  return q < 0 ? [] : [-Math.sqrt(q), Math.sqrt(q)];
}
