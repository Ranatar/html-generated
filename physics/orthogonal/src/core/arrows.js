// Две стрелы времени в веществе: модель колец Каца с двувременными граничными условиями (Шульман).
// Два кольца A и B по N ячеек. За такт каждый шар сдвигается на ячейку по часовой; на «метках» (доля μ рёбер)
// шар меняет цвет; на «мостах» (доля g рёбер, общих для колец) шар переходит на другое кольцо.
// Динамика обратима и детерминирована: перестановка шаров с переворотом цвета.
// Граничные условия: A упорядочено (все шары белые) в начале t = 0, B — в конце t = T.
// Так как траектория шара не зависит от цветов, цвет каждого шара — один бит c₀, а условия — уравнения на этот бит:
//   шар начинает в A  → c₀ = 0;   шар кончает в B → c₀ ⊕ p = 0 (p — чётность пройденных меток).
// Если на один бит приходятся оба условия и p = 1 — конфликт: обе стрелы сразу не выполнимы.

export function makeRings(N, mu, g, R) {
  const mA = new Uint8Array(N), mB = new Uint8Array(N), br = new Uint8Array(N);
  for (let i = 0; i < N; i++) { mA[i] = R() < mu ? 1 : 0; mB[i] = R() < mu ? 1 : 0; br[i] = R() < g ? 1 : 0; }
  return { N, mA, mB, br };
}

// Один такт для шара (ring 0/1, site): метка своего кольца на ребре site→site+1, затем мост.
export function stepBall(rg, ring, site) {
  const flip = (ring ? rg.mB : rg.mA)[site];
  const r2 = rg.br[site] ? 1 - ring : ring;
  return { ring: r2, site: (site + 1) % rg.N, flip };
}

// Траектории всех 2N шаров на T тактов: ring[t][b], site[t][b], parity[t][b] (чётность меток к моменту t).
export function trajectories(rg, T) {
  const n = 2 * rg.N, ring = [], site = [], par = [];
  let r = new Uint8Array(n), s = new Int32Array(n), p = new Uint8Array(n);
  for (let b = 0; b < n; b++) { r[b] = b < rg.N ? 0 : 1; s[b] = b % rg.N; }
  ring.push(r); site.push(s); par.push(p);
  for (let t = 0; t < T; t++) {
    const r2 = new Uint8Array(n), s2 = new Int32Array(n), p2 = new Uint8Array(n);
    for (let b = 0; b < n; b++) { const o = stepBall(rg, r[b], s[b]); r2[b] = o.ring; s2[b] = o.site; p2[b] = p[b] ^ o.flip; }
    ring.push(r2); site.push(s2); par.push(p2); r = r2; s = s2; p = p2;
  }
  return { ring, site, par, T };
}

// Начальные цвета по условиям. cond: 'A' — только A в начале, 'B' — только B в конце, 'AB' — оба.
// Неопределённые биты — случайны (равновероятный выбор среди всех историй, совместимых с условиями).
// Конфликтный бит выбирается случайно — выполняется одно из двух условий.
export function solve(tr, N, cond, R) {
  const n = 2 * N, c0 = new Uint8Array(n), T = tr.T;
  let conflicts = 0, both = 0;
  for (let b = 0; b < n; b++) {
    const wantA = (cond === 'A' || cond === 'AB') && tr.ring[0][b] === 0;
    const wantB = (cond === 'B' || cond === 'AB') && tr.ring[T][b] === 1;
    const pB = tr.par[T][b];
    if (wantA && wantB) { both++; if (pB) { conflicts++; c0[b] = R() < 0.5 ? 0 : 1; } else c0[b] = 0; }
    else if (wantA) c0[b] = 0;
    else if (wantB) c0[b] = pB;
    else c0[b] = R() < 0.5 ? 1 : 0;
  }
  return { c0, conflicts, both };
}

// Доля белых шаров на каждом кольце в каждый момент и энтропия (бит на шар) H(w).
export const H2 = (w) => (w <= 0 || w >= 1 ? 0 : -(w * Math.log2(w) + (1 - w) * Math.log2(1 - w)));
export function series(tr, c0, N) {
  const out = [];
  for (let t = 0; t <= tr.T; t++) {
    let wa = 0, na = 0, wb = 0, nb = 0;
    const r = tr.ring[t], p = tr.par[t];
    for (let b = 0; b < 2 * N; b++) { const white = (c0[b] ^ p[b]) === 0; if (r[b]) { nb++; if (white) wb++; } else { na++; if (white) wa++; } }
    const A = na ? wa / na : 0.5, B = nb ? wb / nb : 0.5;
    out.push({ t, A, B, HA: H2(A), HB: H2(B), nA: na });
  }
  return out;
}
// Ожидаемая доля белых у кольца без мостов через t тактов после полного порядка: (1 + (1 − 2μ)^t)/2.
export const kacWhite = (mu, t) => (1 + Math.pow(1 - 2 * mu, t)) / 2;
// Ожидаемая доля конфликтных шаров среди шаров A: нечётное число мостов за T и p = 1 ⇒ ≈ ½·½(1 − (1 − 2g)^T).
export const expectedConflicts = (g, T) => 0.25 * (1 - Math.pow(1 - 2 * g, T));
