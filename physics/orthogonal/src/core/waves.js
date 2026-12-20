// Волновой бассейн: двумерное поле A(x, y, t) на торе N×N, эволюция в спектре.
// Ортогональный мир: из ∂²ₓA + ∂²ᵧA + ∂²ₜA + ω²ₘA = 0 следует ∂²ₜA = −∇²A − ω²ₘA, то есть для гармоники k
//   ä = (k² − ω²ₘ)·a:  при k < ωₘ — колебание с частотой ω = √(ω²ₘ − k²) (это свет),
//                       при k > ωₘ — экспоненциальный рост с показателем √(k² − ω²ₘ) (некорректность задачи Коши).
// Наш мир для сравнения — обычная волна ä = −k²a (ω = |k|, скорость 1 для всех длин).
// Каждая гармоника эволюционирует точно (поворот фазы), поэтому ошибки шага нет; высокие частоты в
// ортогональном мире по умолчанию отсекаются — без отсечки поле взрывается от шума округления.

// ── БПФ (radix-2, на месте) ──
export function fft1(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inverse ? 2 : -2) * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export function fft2(re, im, N, inverse, rowRe, rowIm) {
  const r = rowRe || new Float64Array(N), m = rowIm || new Float64Array(N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) { r[x] = re[y * N + x]; m[x] = im[y * N + x]; }
    fft1(r, m, inverse);
    for (let x = 0; x < N; x++) { re[y * N + x] = r[x]; im[y * N + x] = m[x]; }
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) { r[y] = re[y * N + x]; m[y] = im[y * N + x]; }
    fft1(r, m, inverse);
    for (let y = 0; y < N; y++) { re[y * N + x] = r[y]; im[y * N + x] = m[y]; }
  }
}

// Бассейн. L — размер области (шаг сетки L/N), wm — ω_m (в ортогональном мире).
export function makePool(N, L, wm, world = 'ortho') {
  const M = N * N;
  const pool = {
    N, L, wm, world, cutoff: true, t: 0,
    aRe: new Float64Array(M), aIm: new Float64Array(M),   // гармоники поля
    bRe: new Float64Array(M), bIm: new Float64Array(M),   // гармоники ∂A/∂t
    k: new Float64Array(M), omega: new Float64Array(M), grow: new Uint8Array(M),
    phi: new Float64Array(M), // угол на окружности дисперсии (для окраски): sin φ = k/ω_m
    rowRe: new Float64Array(N), rowIm: new Float64Array(N),
  };
  setWorld(pool, world, wm);
  return pool;
}
export function kOfIndex(i, N, L) { const n = i < N / 2 ? i : i - N; return 2 * Math.PI * n / L; }
export function setWorld(pool, world, wm = pool.wm) {
  const { N, L } = pool;
  pool.world = world; pool.wm = wm;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const kk = Math.hypot(kOfIndex(x, N, L), kOfIndex(y, N, L));
    pool.k[i] = kk;
    if (world === 'ortho') {
      if (kk < wm) { pool.omega[i] = Math.sqrt(wm * wm - kk * kk); pool.grow[i] = 0; pool.phi[i] = Math.asin(kk / wm); }
      else { pool.omega[i] = Math.sqrt(kk * kk - wm * wm); pool.grow[i] = 1; pool.phi[i] = Math.PI / 2; }
    } else {
      // наш мир: обычная волна, все длины волн с одной скоростью; φ — та же привязка цвета к длине волны
      pool.omega[i] = kk; pool.grow[i] = 0; pool.phi[i] = kk < wm ? Math.asin(kk / wm) : Math.PI / 2;
    }
  }
}
export function clear(pool) { for (const a of [pool.aRe, pool.aIm, pool.bRe, pool.bIm]) a.fill(0); pool.t = 0; }

// Точный шаг по времени dt для всех гармоник.
export function step(pool, dt) {
  const { aRe, aIm, bRe, bIm, omega, grow } = pool;
  const ortho = pool.world === 'ortho';
  for (let i = 0; i < aRe.length; i++) {
    const w = omega[i];
    if (ortho && grow[i]) {
      if (pool.cutoff) { aRe[i] = aIm[i] = bRe[i] = bIm[i] = 0; continue; }
      // рост: a(t) = a ch γt + ȧ/γ sh γt
      const ch = Math.cosh(w * dt), sh = Math.sinh(w * dt);
      const ar = aRe[i], ai = aIm[i], br = bRe[i], bi = bIm[i];
      aRe[i] = ar * ch + br * sh / w; aIm[i] = ai * ch + bi * sh / w;
      bRe[i] = ar * w * sh + br * ch; bIm[i] = ai * w * sh + bi * ch;
      continue;
    }
    if (w < 1e-12) { aRe[i] += bRe[i] * dt; aIm[i] += bIm[i] * dt; continue; }
    const c = Math.cos(w * dt), s = Math.sin(w * dt);
    const ar = aRe[i], ai = aIm[i], br = bRe[i], bi = bIm[i];
    aRe[i] = ar * c + br * s / w; aIm[i] = ai * c + bi * s / w;
    bRe[i] = -ar * w * s + br * c; bIm[i] = -ai * w * s + bi * c;
  }
  pool.t += dt;
}

// Энергия гармоник (сохраняется при точной эволюции колеблющихся мод): Σ |ȧ|² + ω²|a|².
export function energy(pool) {
  let e = 0;
  for (let i = 0; i < pool.aRe.length; i++) {
    if (pool.world === 'ortho' && pool.grow[i]) continue;
    const w = pool.omega[i];
    e += pool.bRe[i] ** 2 + pool.bIm[i] ** 2 + w * w * (pool.aRe[i] ** 2 + pool.aIm[i] ** 2);
  }
  return e;
}
export function growingNorm(pool) {
  let e = 0;
  for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) e += pool.aRe[i] ** 2 + pool.aIm[i] ** 2;
  return Math.sqrt(e);
}

// Мгновенный толчок (импульс) в точке (x0, y0): ȧ += amp·W(φ)·g(k)·e^{−ik·x₀}.
// W — спектральный состав (функция угла φ), g — гладкое ядро, чтобы не возбуждать сетку.
export function kick(pool, x0, y0, amp, weightOfPhi) {
  const { N, L } = pool;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (pool.world === 'ortho' && pool.grow[i]) continue;
    const kx = kOfIndex(x, N, L), ky = kOfIndex(y, N, L);
    const w = weightOfPhi ? weightOfPhi(pool.phi[i], pool.k[i]) : 1;
    if (!w) continue;
    const ph = -(kx * x0 + ky * y0);
    pool.bRe[i] += amp * w * Math.cos(ph);
    pool.bIm[i] += amp * w * Math.sin(ph);
  }
}

// Непрерывный излучатель: за шаг dt добавляет силу F·cos(ω₀t) в точке (x0, y0) с узкой полосой вокруг ω₀.
export function drive(pool, x0, y0, amp, w0, bandWidth, dt) {
  const { N, L } = pool;
  const f = amp * Math.cos(w0 * pool.t) * dt;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (pool.world === 'ortho' && pool.grow[i]) continue;
    const dw = (pool.omega[i] - w0) / bandWidth;
    if (dw * dw > 16) continue;
    const g = Math.exp(-0.5 * dw * dw);
    const kx = kOfIndex(x, N, L), ky = kOfIndex(y, N, L);
    const ph = -(kx * x0 + ky * y0);
    pool.bRe[i] += f * g * Math.cos(ph);
    pool.bIm[i] += f * g * Math.sin(ph);
  }
}

// Шум на уровне округления (для показа взрыва без отсечки).
export function seedNoise(pool, level = 1e-12, seed = 7) {
  let s = seed >>> 0;
  const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 - 0.5; };
  for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) { pool.aRe[i] += level * R(); pool.aIm[i] += level * R(); }
}

// Огибающая поля, разложенная на окраски: веса по углу φ каждой гармоники.
// Берётся «положительно-частотная» часть c_k = a_k − i·ȧ_k/ω_k: её обратное преобразование равно A − iB,
// где B — поле, сдвинутое на четверть периода, и |A − iB| — гладкая огибающая без мелькания гребней.
// Цена та же — одно обратное БПФ на окраску. out — Float64Array N×N модулей для каждой окраски.
export function fieldChannels(pool, weights, out, scratchRe, scratchIm) {
  const { N } = pool;
  const M = N * N;
  for (let c = 0; c < weights.length; c++) {
    const w = weights[c];
    for (let i = 0; i < M; i++) {
      const om = pool.omega[i], wi = w[i];
      if (!wi) { scratchRe[i] = 0; scratchIm[i] = 0; continue; }
      const q = om > 1e-9 ? 1 / om : 0;
      scratchRe[i] = (pool.aRe[i] + pool.bIm[i] * q) * wi;
      scratchIm[i] = (pool.aIm[i] - pool.bRe[i] * q) * wi;
    }
    fft2(scratchRe, scratchIm, N, true, pool.rowRe, pool.rowIm);
    const o = out[c];
    for (let i = 0; i < M; i++) o[i] = Math.hypot(scratchRe[i], scratchIm[i]);
  }
  return out;
}
