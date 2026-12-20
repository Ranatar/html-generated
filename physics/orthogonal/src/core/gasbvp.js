// Газ с двумя стрелами: две системы частиц в хаотическом бильярде (квадрат с круглым препятствием — бильярд Синая),
// слабо отталкивающие друг друга. Медленная механика ортогонального мира ньютонова (Иган), поэтому движение — по Ньютону.
// Условия: газ A собран в углу в начале (t = 0), газ B — в противоположном углу в конце (t = T).
// Поиск истории — последовательными приближениями (как в самосогласованных задачах Уилера — Фейнмана):
//   A считается вперёд от своего условия в поле B из прошлого приближения, B — назад от своего в поле нового A,
//   пока траектории не перестанут меняться. Сходимость — согласованная история найдена; расходимость — её нет
//   или она не единственна. Хаос раздувает влияние партнёра как e^{λt}, и при длинной истории поиск ломается
//   даже при слабой связи.

const OB = { x: 0.5, y: 0.5, r: 0.2 }, S = 0.06;

function reflect(px, py, vx, vy) {
  // стенки
  if (px < 0) { px = -px; vx = -vx; } else if (px > 1) { px = 2 - px; vx = -vx; }
  if (py < 0) { py = -py; vy = -vy; } else if (py > 1) { py = 2 - py; vy = -vy; }
  // препятствие
  const dx = px - OB.x, dy = py - OB.y, d = Math.hypot(dx, dy);
  if (d < OB.r) {
    const nx = dx / d, ny = dy / d, vn = vx * nx + vy * ny;
    if (vn < 0) { vx -= 2 * vn * nx; vy -= 2 * vn * ny; }
    const dd = 2 * OB.r - d; px = OB.x + nx * dd; py = OB.y + ny * dd;
  }
  return [px, py, vx, vy];
}

// Шаг всех частиц системы на dt под силой от другой системы (её положения other — Float64Array 2n или null).
function step(st, other, eps, dt) {
  const n = st.x.length / 2;
  for (let i = 0; i < n; i++) {
    let fx = 0, fy = 0;
    if (other && eps) for (let j = 0; j < other.length / 2; j++) {
      const dx = st.x[2 * i] - other[2 * j], dy = st.x[2 * i + 1] - other[2 * j + 1], r2 = dx * dx + dy * dy;
      if (r2 > 9 * S * S) continue;
      const w = eps * Math.exp(-r2 / (2 * S * S)) / (S * S);
      fx += w * dx; fy += w * dy;
    }
    st.v[2 * i] += dt * fx; st.v[2 * i + 1] += dt * fy;
    const r = reflect(st.x[2 * i] + dt * st.v[2 * i], st.x[2 * i + 1] + dt * st.v[2 * i + 1], st.v[2 * i], st.v[2 * i + 1]);
    st.x[2 * i] = r[0]; st.x[2 * i + 1] = r[1]; st.v[2 * i] = r[2]; st.v[2 * i + 1] = r[3];
  }
}
// Траектория положений на nT шагов (nT + 1 снимков). dir = +1 — вперёд от начала, −1 — назад от конца
// (скорости обращаются; на выходе снимки упорядочены по времени t = 0…T). partner[t] — положения партнёра в момент t.
function run(init, partner, eps, dt, nT, dir) {
  const st = { x: Float64Array.from(init.x), v: Float64Array.from(init.v) };
  if (dir < 0) for (let i = 0; i < st.v.length; i++) st.v[i] = -st.v[i];
  const out = new Array(nT + 1);
  out[dir > 0 ? 0 : nT] = Float64Array.from(st.x);
  for (let s = 1; s <= nT; s++) {
    const tIdx = dir > 0 ? s - 1 : nT - s + 1;
    step(st, partner ? partner[tIdx] : null, eps, dt);
    out[dir > 0 ? s : nT - s] = Float64Array.from(st.x);
  }
  return out;
}

export function corner(n, cx, cy, size, speed, R) {
  const x = new Float64Array(2 * n), v = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) {
    x[2 * i] = cx + size * (R() - 0.5); x[2 * i + 1] = cy + size * (R() - 0.5);
    const a = 2 * Math.PI * R(); v[2 * i] = speed * Math.cos(a); v[2 * i + 1] = speed * Math.sin(a);
  }
  return { x, v };
}

// Грубая энтропия: заселённость клеток 4 × 4, нормирована на log 16 (0 — все в одной клетке, 1 — равномерно).
export function cgEntropy(pos) {
  const c = new Float64Array(16), n = pos.length / 2;
  for (let i = 0; i < n; i++) c[Math.min(3, Math.floor(pos[2 * i] * 4)) * 4 + Math.min(3, Math.floor(pos[2 * i + 1] * 4))]++;
  let H = 0; for (const k of c) if (k) { const p = k / n; H -= p * Math.log(p); }
  return H / Math.log(16);
}

// Самосогласованный поиск. Возвращает траектории, невязки по итерациям, энтропии и показатель раздувания.
// relax — доля нового приближения (1 — без смягчения); смягчение расширяет область сходимости при умеренной связи.
export function solveTwoArrows({ n = 40, eps = 1e-3, T = 3, dt = 0.005, iters = 40, relax = 1, R }) {
  const nT = Math.round(T / dt);
  const A0 = corner(n, 0.12, 0.12, 0.16, 1, R), BT = corner(n, 0.88, 0.88, 0.16, 1, R);
  let A = run(A0, null, 0, dt, nT, 1), B = run(BT, null, 0, dt, nT, -1);
  // раздувание малого возмущения без связи: два прогона A с сдвигом 1e-9
  const A0p = { x: Float64Array.from(A0.x), v: A0.v }; A0p.x[0] += 1e-9;
  const Ap = run(A0p, null, 0, dt, nT, 1);
  let grow = 0; for (let i = 0; i < 2 * n; i++) grow = Math.max(grow, Math.abs(Ap[nT][i] - A[nT][i]));
  const res = [];
  let converged = false;
  for (let k = 0; k < iters; k++) {
    const mix = (old, nw) => (relax >= 1 ? nw : nw.map((row, t) => row.map((v, i) => old[t][i] + relax * (v - old[t][i]))));
    const An = run(A0, B, eps, dt, nT, 1);
    const Am = mix(A, An);
    const Bn = run(BT, Am, eps, dt, nT, -1);
    let d = 0; for (let t = 0; t <= nT; t += 4) for (let i = 0; i < 2 * n; i++) d = Math.max(d, Math.abs(An[t][i] - A[t][i]), Math.abs(Bn[t][i] - B[t][i]));
    A = Am; B = mix(B, Bn); res.push(d);
    if (d < 1e-9) { converged = true; break; }
  }
  const HA = A.map(cgEntropy), HB = B.map(cgEntropy);
  return { A, B, res, converged, HA, HB, nT, dt, lyap: grow / 1e-9 };
}

// Карта сходимости по связи ε и длине истории T (генератор: по одной клетке за вызов next()).
export function* convergenceMap({ epsList, TList, n = 24, iters = 25, relax = 1, seed = 1, rngOf }) {
  for (let j = 0; j < TList.length; j++) for (let i = 0; i < epsList.length; i++) {
    const r = solveTwoArrows({ n, eps: epsList[i], T: TList[j], iters, relax, R: rngOf(seed) });
    yield { i, j, converged: r.converged, iters: r.res.length, last: r.res[r.res.length - 1], grow: r.lyap };
  }
}
