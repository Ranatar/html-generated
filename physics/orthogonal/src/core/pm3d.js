// Трёхмерные структуры: сетка-частицы (PM) в однородном мире. Медленная механика ортогонального мира ньютонова
// (Иган), поэтому в сопутствующих координатах x (ящик [0, 1)³ с периодом):
//   x″ + 2(a′/a)x′ = g,   g = −∇Φ,   ∇²Φ = (3μ/a³)·δ   (3μ/a³ = 4πρ̄);
// различаются только фоны a(τ) у них и у нас (те же rhs, что в cosmos.js).
// Начало — приближение Зельдовича: смещение ψ = ∇⁻²∇δ при aᵢ, растущая мода ψ ∝ a.
import { fft1 } from './waves.js';
import { rhs } from './cosmos.js';

function fft3(re, im, N, inverse) {
  const r = new Float64Array(N), m = new Float64Array(N);
  for (let ax = 0; ax < 3; ax++) {
    const stride = ax === 0 ? 1 : ax === 1 ? N : N * N;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      let base;
      if (ax === 0) base = a * N * N + b * N; else if (ax === 1) base = a * N * N + b; else base = a * N + b;
      for (let i = 0; i < N; i++) { r[i] = re[base + i * stride]; m[i] = im[base + i * stride]; }
      fft1(r, m, inverse);
      for (let i = 0; i < N; i++) { re[base + i * stride] = r[i]; im[base + i * stride] = m[i]; }
    }
  }
}
const kOf = (i, N) => 2 * Math.PI * (i < N / 2 ? i : i - N);

// Плотность по облаку в ячейке (CIC): δ на сетке N³.
function deposit(pos, N, rho) {
  rho.fill(0);
  const n = pos.length / 3, w0 = N * N * N / n;
  for (let p = 0; p < n; p++) {
    const gx = pos[3 * p] * N - 0.5, gy = pos[3 * p + 1] * N - 0.5, gz = pos[3 * p + 2] * N - 0.5;
    const ix = Math.floor(gx), iy = Math.floor(gy), iz = Math.floor(gz), fx = gx - ix, fy = gy - iy, fz = gz - iz;
    for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const w = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
      const X = (ix + dx + N) % N, Y = (iy + dy + N) % N, Z = (iz + dz + N) % N;
      rho[(Z * N + Y) * N + X] += w * w0;
    }
  }
  for (let i = 0; i < rho.length; i++) rho[i] -= 1;
}
function interp(field, N, x, y, z) {
  const gx = x * N - 0.5, gy = y * N - 0.5, gz = z * N - 0.5;
  const ix = Math.floor(gx), iy = Math.floor(gy), iz = Math.floor(gz), fx = gx - ix, fy = gy - iy, fz = gz - iz;
  let s = 0;
  for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
    const w = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
    s += w * field[(((iz + dz + N) % N) * N + ((iy + dy + N) % N)) * N + ((ix + dx + N) % N)];
  }
  return s;
}
// Ускорение g = −∇Φ на сетке: три поля.
function accel(rho, N, G) {
  const re = Float64Array.from(rho), im = new Float64Array(rho.length);
  fft3(re, im, N, false);
  const gs = [0, 1, 2].map(() => ({ re: new Float64Array(rho.length), im: new Float64Array(rho.length) }));
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (z * N + y) * N + x, kx = kOf(x, N), ky = kOf(y, N), kz = kOf(z, N), k2 = kx * kx + ky * ky + kz * kz;
    if (!k2) continue;
    // Φ_k = −G·δ_k/k²; g_k = −i k Φ_k = i k G δ_k / k²
    const ar = -G * re[i] / k2, ai = -G * im[i] / k2; // Φ_k
    const ks = [kx, ky, kz];
    for (let c = 0; c < 3; c++) { gs[c].re[i] = ks[c] * ai; gs[c].im[i] = -ks[c] * ar; }
  }
  for (const g of gs) fft3(g.re, g.im, N, true);
  return gs.map((g) => g.re);
}

// Начальные условия Зельдовича. Спектр P(k) ∝ k^n·e^{−(k/kc)²}, нормировка: rms δ при a = 1 (линейно, δ ∝ a) = amp.
export function initial(N, amp, seed, n = -1, aI = 0.03) {
  let s = seed >>> 0; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
  const M = N * N * N, dre = new Float64Array(M), dim = new Float64Array(M);
  const kc = 2 * Math.PI * N / 8; // срез вдали от масштаба сетки: там сила сглажена облаком
  for (let i = 0; i < M; i++) dre[i] = gauss();
  fft3(dre, dim, N, false);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (z * N + y) * N + x, k = Math.hypot(kOf(x, N), kOf(y, N), kOf(z, N));
    const f = k ? Math.sqrt(Math.pow(k, n) * Math.exp(-(k / kc) * (k / kc))) : 0;
    dre[i] *= f; dim[i] *= f;
  }
  // нормировка rms
  const tr = Float64Array.from(dre), ti = Float64Array.from(dim); fft3(tr, ti, N, true);
  let ss = 0; for (let i = 0; i < M; i++) ss += tr[i] * tr[i]; const norm = amp / Math.sqrt(ss / M);
  // смещение ψ_k = i k δ_k / k² (тогда −∇·ψ = δ)
  const ps = [0, 1, 2].map(() => ({ re: new Float64Array(M), im: new Float64Array(M) }));
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (z * N + y) * N + x, ks = [kOf(x, N), kOf(y, N), kOf(z, N)], k2 = ks[0] ** 2 + ks[1] ** 2 + ks[2] ** 2;
    if (!k2) continue;
    for (let c = 0; c < 3; c++) { ps[c].re[i] = -ks[c] * dim[i] * norm / k2; ps[c].im[i] = ks[c] * dre[i] * norm / k2; }
  }
  for (const p of ps) fft3(p.re, p.im, N, true);
  const pos = new Float64Array(3 * M), psi = new Float64Array(3 * M);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (z * N + y) * N + x;
    const q = [(x + 0.5) / N, (y + 0.5) / N, (z + 0.5) / N];
    for (let c = 0; c < 3; c++) { psi[3 * i + c] = ps[c].re[i]; pos[3 * i + c] = q[c] + aI * ps[c].re[i]; }
  }
  return { pos, psi, aI };
}

// Прогон: возвращает снимки проекции плотности на плоскость (x, y) (сетка img × img) и rms δ на сетке.
export function* runPM(sigma, p, opts) {
  const N = opts.N || 32, img = opts.img || 96, mu = p.mu;
  const ini = initial(N, opts.amp || 1, opts.seed || 1, opts.n ?? -1);
  const pos = ini.pos, M = pos.length / 3, vel = new Float64Array(3 * M), rho = new Float64Array(N * N * N);
  let a = ini.aI, va = Math.sqrt(rhs(sigma, p, a));
  for (let i = 0; i < 3 * M; i++) vel[i] = ini.psi[i] * va;
  const acc = (x) => { const h = 1e-6 * Math.max(1e-3, x); return (rhs(sigma, p, x + h) - rhs(sigma, p, x - h)) / (4 * h); };
  let tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu)), apex = false, step = 0;
  const snap = () => {
    const im = new Float32Array(img * img);
    for (let q = 0; q < M; q++) { const ix = Math.floor(pos[3 * q] * img) % img, iy = Math.floor(pos[3 * q + 1] * img) % img; im[iy * img + ix]++; }
    let s2 = 0; for (let i = 0; i < rho.length; i++) s2 += rho[i] * rho[i];
    return { tau, a, img: im, rms: Math.sqrt(s2 / rho.length), size: img, perCell: M / (img * img) };
  };
  while (step < (opts.maxSteps || 600)) {
    const dt = Math.min(opts.dtMax || 0.05, 0.03 * a / Math.abs(va || 1e-9));
    deposit(pos, N, rho);
    const g = accel(rho, N, 3 * mu / (a * a * a));
    const H = va / a;
    for (let q = 0; q < M; q++) for (let c = 0; c < 3; c++) {
      const gi = interp(g[c], N, pos[3 * q], pos[3 * q + 1], pos[3 * q + 2]);
      const k = 3 * q + c; vel[k] += dt * (gi - 2 * H * vel[k]);
    }
    for (let k = 0; k < 3 * M; k++) { pos[k] += dt * vel[k]; pos[k] -= Math.floor(pos[k]); }
    const am = a + 0.5 * dt * va, vm = va + 0.5 * dt * acc(a);
    a += dt * vm; va += dt * acc(am); tau += dt; step++;
    if (va < 0) apex = true;
    if (step % (opts.every || 4) === 0) yield snap();
    if ((apex && a < (opts.aStop || 0.12)) || a > (opts.aCap || 4) || tau > (opts.tauMax || 14)) break;
  }
  yield snap();
}
