// Возникновение структуры (§7.3): периодическая сетка газа в сопутствующих координатах и параметрическая лестница
// гало → облако → звезда и диск → планеты. Поток через грань считается один раз и с разным знаком входит в соседей.
import { COEFFICIENTS } from '../laws/coefficients.js';
import { normal2 } from '../core/philox.js';

const SOUND = COEFFICIENTS.gas.sound; // квадрат скорости звука на градус
const GAMMA = COEFFICIENTS.gas.gamma; // нагрев сжатием: T ~ ρ^(2/3)
const KEEP = 8; // сколько поколений звёзд гало помнит по отдельности
const idx = (n, i, j) => ((i + n) % n) * n + ((j + n) % n);

/** Флуктуация (§6.3): случайное поле со средним 0 и размахом amplitude. Спектр P(k) ~ k^slope·exp(−k²ℓ²/2): length — корреляционная длина ℓ. */
export function fluctuation({ n, size, amplitude, slope = -2, length = 0 }, seed, lineage = '') {
  const N = n * n,
    field = new Float64Array(N);
  if (amplitude > 0) {
    const top = Math.floor(n / 3);
    for (let a = 0; a <= top; a++)
      for (let b = -top; b <= top; b++) {
        if (a === 0 && b <= 0) continue;
        const k = Math.hypot(a, b),
          [u, v] = normal2({ seed, system: 'setup', lineage: `${lineage}${a},${b}`, kind: 'spectrum', tick: 0 }),
          q = (2 * Math.PI * k * length) / size,
          w = Math.pow(k, slope / 2) * Math.exp((-q * q) / 4);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const f = (2 * Math.PI * ((((a * i + b * j) % n) + n) % n)) / n;
            field[i * n + j] += w * (u * Math.cos(f) + v * Math.sin(f));
          }
      }
    let s2 = 0;
    for (const x of field) s2 += x * x;
    const k = s2 > 0 ? amplitude / Math.sqrt(s2 / N) : 0;
    for (let i = 0; i < N; i++) field[i] *= k;
  }
  return field;
}
/** Мощность неоднородностей по волновым числам: [{k, power}], k — волн на размер области. */
export function spectrum(g) {
  const { n } = g,
    mean = g.gas.reduce((s, x) => s + x, 0) / (n * n),
    top = Math.floor(n / 2),
    sum = new Array(top + 1).fill(0),
    count = new Array(top + 1).fill(0);
  for (let a = 0; a <= top; a++)
    for (let b = -top + 1; b <= top; b++) {
      const k = Math.round(Math.hypot(a, b));
      if (!k || k > top || (a === 0 && b < 0)) continue;
      let re = 0,
        im = 0;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const f = (2 * Math.PI * ((((a * i + b * j) % n) + n) % n)) / n,
            x = g.gas[i * n + j] / mean - 1;
          re += x * Math.cos(f);
          im += x * Math.sin(f);
        }
      sum[k] += (re * re + im * im) / n ** 4;
      count[k]++;
    }
  return sum.flatMap((s, k) => (count[k] ? [{ k, power: s / count[k] }] : []));
}
/** Возмутить газ уже идущего мира: масса прежняя, меняется её распределение. amplitude = 0 — сгладить до ровного. */
export function disturb(g, q, seed) {
  const field = fluctuation({ ...g, ...q }, seed, `правка ${q.tick}:`),
    total = g.gas.reduce((s, x) => s + x, 0),
    raw =
      q.amplitude > 0 ? g.gas.map((x, i) => x * Math.max(0.01, 1 + field[i])) : g.gas.map(() => total / g.gas.length),
    sum = raw.reduce((s, x) => s + x, 0);
  const { origin: _, ...rest } = g;
  return {
    ...rest,
    gas: q.amplitude > 0 ? raw.map(x => (x * total) / sum) : raw,
  };
}
/** Начальное поле: средняя плотность 1, возмущения по спектру либо одно сгущение. */
export function makeGrid(
  {
    n = 24,
    size = 10,
    mass = 1,
    amplitude = 0,
    slope = -2,
    length = 0,
    lump = 0,
    width = 1,
    temperature = 1000,
    metal = 0,
  },
  seed
) {
  const N = n * n,
    field = fluctuation({ n, size, amplitude, slope, length }, seed);
  if (lump > 0)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const c = Math.floor(n / 2),
          dx = ((i - c) * size) / n,
          dy = ((j - c) * size) / n;
        field[i * n + j] += lump * Math.exp(-(dx * dx + dy * dy) / (2 * width * width));
      }
  const gas = Array.from(field, x => Math.max(0.01, 1 + x)),
    sum = gas.reduce((s, x) => s + x, 0);
  const flat = gas.every(x => x === gas[0]);
  return {
    n,
    size,
    gas: gas.map(x => (flat ? mass / N : (x * mass) / sum)),
    temp: new Array(N).fill(temperature),
    metal: new Array(N).fill(metal),
    px: new Array(N).fill(0),
    py: new Array(N).fill(0),
    wait: new Array(N).fill(0),
    halos: [],
    count: 0,
    origin: { mass, amplitude, slope, length, lump, width, temperature, metal }, // по чему собрана: серия до первого такта собирает её заново из своего зерна
  };
}

const kernels = new Map();
/** Сила от единичной массы на смещении (i, j): решение уравнения Пуассона на торе суммой по гармоникам. */
function kernel(n) {
  if (kernels.has(n)) return kernels.get(n);
  const half = [],
    top = Math.floor((n - 1) / 2);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const back = ((n - i) % n) * n + ((n - j) % n),
        here = i * n + j;
      if (back <= here) continue; // пара смещений (d, −d) берётся один раз
      let fx = 0,
        fy = 0;
      for (let a = -top; a <= top; a++)
        for (let b = -top; b <= top; b++) {
          if (!a && !b) continue;
          const s = Math.sin((2 * Math.PI * ((((a * i + b * j) % n) + n) % n)) / n) / (a * a + b * b);
          fx += a * s;
          fy += b * s;
        }
      half.push([i, j, fx, fy]);
    }
  const k = {
    di: Int32Array.from(half, x => x[0]),
    dj: Int32Array.from(half, x => x[1]),
    fx: Float64Array.from(half, x => x[2]),
    fy: Float64Array.from(half, x => x[3]),
  };
  kernels.set(n, k);
  return k;
}

/** Сетка того же устройства из другого зерна; null — начало уже позади или его меняли руками. */
export const regrow = (g, seed) => (g.origin ? makeGrid({ n: g.n, size: g.size, ...g.origin }, seed) : null);
/** Запомнить, каким событием возникли гало и звёзды: на него сошлются их дальнейшие события. */
export const named = (g, e) => ({
  ...g,
  halos: g.halos.map(q =>
    q.id !== e.participants[0]
      ? q
      : e.kind === 'structure.halo'
        ? { ...q, event: e.id }
        : { ...q, stars: q.stars.map((s, i) => (i === q.stars.length - 1 ? { ...s, event: e.id } : s)) }
  ),
});
export const gridMass = g => {
  let m = 0;
  for (const x of g.gas) m += x;
  for (const q of g.halos) m += haloMass(q);
  return m;
};
export const haloMass = q =>
  q.gas + q.past.m + q.past.disk + q.past.planets + q.stars.reduce((s, x) => s + x.m + x.disk + x.planets, 0);
/** Энтропия распределения вещества по ячейкам: S = −Σ pᵢ ln pᵢ. */
export function entropy(g) {
  const all = Float64Array.from(g.gas);
  for (const q of g.halos) all[q.cell] += haloMass(q);
  const M = all.reduce((s, x) => s + x, 0);
  let S = 0;
  for (const x of all) if (x > 0) S -= (x / M) * Math.log(x / M);
  return S;
}
export const contrast = g => {
  const mean = g.gas.reduce((s, x) => s + x, 0) / g.gas.length;
  return mean > 0 ? Math.max(...g.gas) / mean : 0;
};

/**
 * Один такт. a0, a1 — масштаб в начале и конце, H — темп, t — время мира в конце такта, made — приход от источника.
 * @returns {{grid, events}}
 */
export function runGrid(g0, p, { a0, a1, H, h, t, made = 0, floor }) {
  const n = g0.n,
    N = n * n,
    dx = g0.size / n,
    a = a1,
    gas = Float64Array.from(g0.gas),
    temp = Float64Array.from(g0.temp),
    metal = Float64Array.from(g0.metal),
    px = Float64Array.from(g0.px),
    py = Float64Array.from(g0.py),
    wait = g0.wait.slice(),
    events = [];
  let halos = g0.halos,
    count = g0.count;
  for (let i = 0; i < N; i++) {
    if (made > 0) {
      const d = made / N;
      metal[i] = (metal[i] * gas[i]) / (gas[i] + d);
      gas[i] += d;
    }
    temp[i] *= a0 / a1;
  }
  // притяжение: сумма по парам смещений d и −d — у однородного поля она равна нулю точно
  const all = Float64Array.from(gas);
  for (const q of halos) all[q.cell] += haloMass(q);
  const ax = new Float64Array(N),
    ay = new Float64Array(N);
  if (p.G > 0) {
    const K = kernel(n),
      k = (2 * p.G) / (g0.size * a * a); // 4πG·ρ/a² в гармониках тора
    for (let q = 0; q < K.di.length; q++) {
      const di = K.di[q],
        dj = K.dj[q],
        fx = K.fx[q] * k,
        fy = K.fy[q] * k;
      for (let i = 0; i < n; i++) {
        const ip = ((i + di) % n) * n,
          im = ((i - di + n) % n) * n,
          row = i * n;
        for (let j = 0; j < n; j++) {
          const d = all[ip + ((j + dj) % n)] - all[im + ((j - dj + n) % n)];
          ax[row + j] += d * fx;
          ay[row + j] += d * fy;
        }
      }
    }
  }
  const P = new Float64Array(N);
  for (let i = 0; i < N; i++) P[i] = SOUND * gas[i] * temp[i];
  const drag = Math.exp(-H * h),
    cap = (0.4 * dx * a) / h; // за такт вещество не уходит дальше соседней ячейки
  const vx = new Float64Array(N),
    vy = new Float64Array(N);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = i * n + j,
        e = idx(n, i + 1, j),
        w = idx(n, i - 1, j),
        u = idx(n, i, j + 1),
        d = idx(n, i, j - 1);
      px[c] = px[c] * drag + (gas[c] * ax[c] - (P[e] - P[w]) / (2 * dx * a)) * h + 0;
      py[c] = py[c] * drag + (gas[c] * ay[c] - (P[u] - P[d]) / (2 * dx * a)) * h + 0;
      if (gas[c] > 0) {
        vx[c] = Math.max(-cap, Math.min(cap, px[c] / gas[c]));
        vy[c] = Math.max(-cap, Math.min(cap, py[c] / gas[c]));
      } // ограничен лишь перенос за такт, импульс остаётся за газом
    }
  // гало закреплено за ячейкой: само оно не движется, но импульс, полученный с газом и от тяготения, за ним числится
  halos = halos.map(q => {
    const M = haloMass(q);
    return { ...q, px: (q.px ?? 0) * drag + M * ax[q.cell] * h + 0, py: (q.py ?? 0) * drag + M * ay[q.cell] * h + 0 };
  });
  // потоки: сначала все грани, затем ограничение расхода запасом ячейки
  const fx = new Float64Array(N),
    fy = new Float64Array(N),
    out = new Float64Array(N),
    k = h / (dx * a);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = i * n + j,
        e = idx(n, i + 1, j),
        u = idx(n, i, j + 1),
        ux = (vx[c] + vx[e]) / 2,
        uy = (vy[c] + vy[u]) / 2;
      fx[c] = ux > 0 ? gas[c] * ux * k : gas[e] * ux * k;
      fy[c] = uy > 0 ? gas[c] * uy * k : gas[u] * uy * k;
      if (fx[c] > 0) out[c] += fx[c];
      else out[e] -= fx[c];
      if (fy[c] > 0) out[c] += fy[c];
      else out[u] -= fy[c];
    }
  const keep = new Float64Array(N);
  for (let i = 0; i < N; i++) keep[i] = out[i] > 0.9 * gas[i] ? (0.9 * gas[i]) / out[i] : 1;
  const old = Float64Array.from(gas),
    E = new Float64Array(N),
    Z = new Float64Array(N),
    qx = Float64Array.from(px),
    qy = Float64Array.from(py);
  // переносится не температура, а T/ρ^γ: сжатие и обратное расширение тогда возвращают прежнее тепло, а не копят его
  for (let i = 0; i < N; i++) {
    E[i] = old[i] > 0 ? (old[i] * temp[i]) / Math.pow(old[i], GAMMA) : 0;
    Z[i] = old[i] * metal[i];
  }
  const e0 = Float64Array.from(E);
  const move = (from, to, m) => {
    if (!(m > 0)) return;
    m *= keep[from];
    const s = m / old[from],
      q = [s * e0[from], m * metal[from], s * qx[from], s * qy[from]];
    gas[from] -= m;
    gas[to] += m;
    E[from] -= q[0];
    E[to] += q[0];
    Z[from] -= q[1];
    Z[to] += q[1];
    px[from] -= q[2];
    px[to] += q[2];
    py[from] -= q[3];
    py[to] += q[3];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = i * n + j,
        e = idx(n, i + 1, j),
        u = idx(n, i, j + 1);
      if (fx[c] > 0) move(c, e, fx[c]);
      else move(e, c, -fx[c]);
      if (fy[c] > 0) move(c, u, fy[c]);
      else move(u, c, -fy[c]);
    }
  for (let i = 0; i < N; i++) {
    if (!(gas[i] > 0)) {
      gas[i] = 0;
      temp[i] = floor;
      metal[i] = 0;
      continue;
    }
    temp[i] = gas[i] === old[i] && E[i] === e0[i] ? temp[i] : (E[i] / gas[i]) * Math.pow(gas[i], GAMMA);
    metal[i] = Z[i] / gas[i]; // сжатие греет, разрежение холодит
    const rho = gas[i] / (dx * dx * a * a * a);
    temp[i] = temp[i] > floor ? floor + (temp[i] - floor) * Math.exp(-p.coolRate * rho * h) : floor; // плотный газ остывает быстрее, холоднее фона не бывает
  }
  // гало: плотно и холодно дольше положенного
  let total = 0;
  for (const x of gas) total += x;
  const mean = total / N,
    taken = new Map(halos.map(q => [q.cell, q]));
  for (let c = 0; c < N; c++) {
    if (!(gas[c] >= p.haloDense * mean && temp[c] <= p.haloCold)) {
      wait[c] = 0;
      continue;
    }
    wait[c] += h;
    if (wait[c] < p.haloTime) continue;
    const i = Math.floor(c / n),
      j = c % n,
      q = taken.get(c),
      from = q ? [c] : [c, idx(n, i + 1, j), idx(n, i - 1, j), idx(n, i, j + 1), idx(n, i, j - 1)];
    let m = 0,
      z = 0,
      jx = 0,
      jy = 0;
    for (const s of from) {
      const d = gas[s] * (q ? -Math.expm1((-p.haloShare * h) / Math.max(p.haloTime, h)) : p.haloShare);
      m += d;
      z += d * metal[s];
      jx += (px[s] * d) / gas[s];
      jy += (py[s] * d) / gas[s];
      px[s] *= 1 - d / gas[s];
      py[s] *= 1 - d / gas[s];
      temp[s] = Math.max(floor, temp[s] * Math.pow(1 - d / gas[s], GAMMA));
      gas[s] -= d;
    }
    if (q) {
      const k1 = { ...q, px: q.px + jx, py: q.py + jy, gas: q.gas + m, metal: (q.metal * q.gas + z) / (q.gas + m) };
      halos = halos.map(o => (o === q ? k1 : o));
      taken.set(c, k1);
    } else {
      const made1 = {
        id: 'h' + String(++count).padStart(4, '0'),
        cell: c,
        sources: from,
        event: null,
        born: t,
        px: jx + 0,
        py: jy + 0,
        gas: m,
        metal: z / m,
        next: t + p.cloudTime,
        stars: [],
        past: { count: 0, m: 0, disk: 0, planets: 0, heavy: 0 },
      };
      halos = [...halos, made1];
      taken.set(c, made1);
      events.push({
        kind: 'structure.halo',
        participants: [made1.id],
        ruleId: 'structure.halo',
        facts: {
          mass: m,
          density: gas[c] / mean,
          temperature: temp[c],
          cells: from,
          waited: wait[c],
          first: count === 1,
        },
      });
      wait[c] = 0;
    }
  }
  halos = halos.map(q => {
    const M = haloMass(q);
    let back = 0;
    const k1 = ladder(q, p, t, events, (m, z) => {
      const c = q.cell;
      back += m;
      temp[c] = (temp[c] * gas[c] + 10 * p.haloCold * m) / (gas[c] + m);
      metal[c] = (metal[c] * gas[c] + z) / (gas[c] + m);
      gas[c] += m;
    });
    if (!back) return k1;
    const jx = (q.px * back) / M,
      jy = (q.py * back) / M;
    px[q.cell] += jx;
    py[q.cell] += jy;
    return { ...k1, px: q.px - jx + 0, py: q.py - jy + 0 };
  });
  return {
    grid: {
      ...g0,
      gas: Array.from(gas),
      temp: Array.from(temp),
      metal: Array.from(metal),
      px: Array.from(px, x => x + 0),
      py: Array.from(py, x => x + 0),
      wait,
      halos,
      count,
    },
    events,
  };
}

/** Лестница внутри гало: у каждой ступени порог, задержка, доля и источник массы. */
function ladder(q0, p, t, events, back) {
  let q = q0;
  const alive = (q.stars.length ? q.stars : []).map(s => {
    if (s.alive && !s.planets && s.disk > 0 && t >= s.born + p.planetTime && !s.tried) {
      const m = s.disk * p.planetShare * Math.min(1, s.metal / COEFFICIENTS.gas.planetMetal); // планетам нужны тяжёлые элементы: у первых звёзд их нет
      events.push(
        m > 0
          ? {
              kind: 'structure.planets',
              participants: [q.id],
              causes: [s.event],
              ruleId: 'structure.planets',
              facts: { mass: m, metal: s.metal, disk: s.disk },
            }
          : {
              kind: 'structure.barren',
              participants: [q.id],
              causes: [s.event],
              ruleId: 'structure.planets',
              facts: { metal: s.metal, disk: s.disk },
            }
      );
      s = { ...s, planets: m, disk: s.disk - m, tried: true };
    }
    if (s.alive && t >= s.born + p.starLife) {
      const m = s.m * p.starEject,
        z = m * Math.min(1, s.metal + COEFFICIENTS.gas.yield);
      back(m, z);
      events.push({
        kind: 'structure.died',
        participants: [q.id],
        causes: [s.event],
        ruleId: 'structure.star',
        facts: { mass: s.m, ejected: m, metal: z / m },
      });
      s = { ...s, m: s.m - m, alive: false };
    }
    return s;
  });
  if (alive.some((s, i) => s !== q.stars[i])) q = { ...q, stars: alive };
  if (q.stars.length > KEEP) {
    // погасшие поколения складываются в одну запись: масса и счёт остаются
    const old = q.stars.find(s => !s.alive && (s.tried || !(s.disk > 0)));
    if (old)
      q = {
        ...q,
        stars: q.stars.filter(s => s !== old),
        past: {
          count: q.past.count + 1,
          m: q.past.m + old.m,
          disk: q.past.disk + old.disk,
          planets: q.past.planets + old.planets,
          heavy: q.past.heavy + old.metal * (old.m + old.disk + old.planets),
        },
      };
  }
  if (t >= q.next && q.gas > p.cloudMass) {
    const m = q.gas * p.starPart,
      disk = m * COEFFICIENTS.gas.diskShare;
    events.push({
      kind: 'structure.star',
      participants: [q.id],
      causes: [q.event],
      ruleId: 'structure.star',
      facts: { mass: m - disk, disk, metal: q.metal, halo: haloMass(q), first: !q.stars.length },
    });
    q = {
      ...q,
      gas: q.gas - m,
      next: t + p.cloudTime,
      stars: [
        ...q.stars,
        { m: m - disk, disk, planets: 0, metal: q.metal, born: t, event: null, alive: true, tried: false },
      ],
    };
  }
  return q;
}
