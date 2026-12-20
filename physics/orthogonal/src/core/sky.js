// Небо ортогонального мира: звёзды, ортогональные тела (у Игана Hurtlers), движение наблюдателя.
// Всё изображение — следствие одной задачи (optics.emissionEvents) для каждой длины волны видимой полосы.
// Яркости — модель (спектр излучения × 1/r²); положения и цвета — расчёт.
import { emissionEvents } from './optics.js';
import { band, ray, nmOfPhi, emissionWeight } from './light.js';
import { linearLightOfNm } from './color.js';
import { rotationTN, HALF_PI } from './metric.js';

// Детерминированный генератор (mulberry32): одно зерно — одно небо.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function randUnit(R) {
  const z = 2 * R() - 1, f = 2 * Math.PI * R(), r = Math.sqrt(1 - z * z);
  return [r * Math.cos(f), r * Math.sin(f), z];
}
function perp(n, R) {
  // случайный единичный вектор, перпендикулярный n
  const a = randUnit(R);
  const d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
  const p = [a[0] - d * n[0], a[1] - d * n[1], a[2] - d * n[2]];
  const l = Math.hypot(...p) || 1;
  return [p[0] / l, p[1] / l, p[2] / l];
}

// Параметры неба:
//   stars — число звёзд, rMin/rMax — расстояния, vSpread — разброс поперечных скоростей (в долях синего света),
//   bodies — число ортогональных тел, parallel — летят ли они одним направлением, seed — зерно.
export function makeSky(p) {
  const R = rng(p.seed || 1);
  const sources = [];
  for (let i = 0; i < p.stars; i++) {
    const n = randUnit(R);
    const r = p.rMin + (p.rMax - p.rMin) * Math.pow(R(), 0.6);
    const vt = p.vSpread * Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 0.7; // релеевский разброс
    const m = perp(n, R);
    const vr = p.vSpread * 0.3 * (2 * R() - 1); // небольшая лучевая скорость
    const th = Math.atan(Math.hypot(vt, vr));   // угол мировой линии
    const vx = vt * m[0] + vr * n[0], vy = vt * m[1] + vr * n[1], vz = vt * m[2] + vr * n[2];
    const sp = Math.hypot(vx, vy, vz) || 1;
    const U = [Math.cos(th), Math.sin(th) * vx / sp, Math.sin(th) * vy / sp, Math.sin(th) * vz / sp];
    const lum = 0.4 + 1.6 * Math.pow(R(), 3);
    sources.push({ kind: 'star', id: i, X0: [0, n[0] * r, n[1] * r, n[2] * r], U, lum, vTrue: Math.tan(th), vt, r });
  }
  const dir0 = randUnit(R);
  for (let j = 0; j < (p.bodies || 0); j++) {
    const d = p.parallel ? dir0 : randUnit(R);
    // ближайшая точка прямой — на расстоянии dist, перпендикулярно d; время t₀ < 0 (тело было «в одно наше мгновение»)
    const off = perp(d, R);
    const dist = 2 + 6 * R();
    const t0 = -(dist / 0.6) * (1.2 + 2.5 * R()); // чтобы видимые цвета успевали дойти
    const s0 = (R() - 0.5) * 4;
    const X0 = [t0, off[0] * dist + d[0] * s0, off[1] * dist + d[1] * s0, off[2] * dist + d[2] * s0];
    // Почти ортогональное (угол чуть меньше 90°) — чтобы не было идеальной вырожденности; p.exact даёт ровно 90°.
    const th = p.exact ? HALF_PI : HALF_PI - 0.002;
    const U = [Math.cos(th), Math.sin(th) * d[0], Math.sin(th) * d[1], Math.sin(th) * d[2]];
    sources.push({ kind: 'body', id: 10000 + j, X0, U, lum: 3, dist, t0, dir: d });
  }
  // Обращённые звёзды: та же статистика, но мировая линия ориентирована в наше прошлое (угол > 90°).
  for (let k = 0; k < (p.reversed || 0); k++) {
    const n = randUnit(R);
    const r = p.rMin + (p.rMax - p.rMin) * Math.pow(R(), 0.6);
    const vt = p.vSpread * Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 0.7;
    const m = perp(n, R);
    const th = Math.atan(vt);
    const U = [-Math.cos(th), -Math.sin(th) * m[0], -Math.sin(th) * m[1], -Math.sin(th) * m[2]];
    const lum = 0.6 + 1.6 * Math.pow(R(), 3);
    sources.push({ kind: 'rev', id: 20000 + k, X0: [0, n[0] * r, n[1] * r, n[2] * r], U, lum, vTrue: Math.tan(th), vt, r, moveDir: m });
  }
  return sources;
}

// Переход к наблюдателю, движущемуся вдоль направления n с углом a (поворот SO(4) в плоскости (t, n)).
export function boostSources(sources, a, n = [0, 0, 1]) {
  if (!a) return sources;
  const rot = rotationTN(a, n);
  return sources.map((s) => ({ ...s, X0: rot(s.X0), U: rot(s.U) }));
}

// Отсчёты по длинам волн видимой полосы.
export function samples(halfWidth, n) {
  const b = band(halfWidth);
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const phi = b.red + u * (b.violet - b.red);
    const r = ray(phi);
    const nm = nmOfPhi(phi, b);
    out.push({ phi, v: r.v, nm, rgb: linearLightOfNm(nm), w: emissionWeight(phi) });
  }
  return { band: b, list: out };
}

// Проекции неба: равнопромежуточная (всё небо) и перспективная («вперёд» — по +z).
export function project(dir, proj, W, H, fov) {
  const [x, y, z] = dir;
  if (proj === 'persp') {
    if (z <= 1e-6) return null;
    const f = (W / 2) / Math.tan(fov / 2);
    return [W / 2 + f * x / z, H / 2 - f * y / z];
  }
  // равнопромежуточная: центр кадра — направление +z
  const lon = Math.atan2(x, z), lat = Math.asin(Math.max(-1, Math.min(1, y)));
  return [W / 2 + lon / Math.PI * (W / 2), H / 2 - lat / HALF_PI * (H / 2)];
}

// Все изображения: для каждого источника и каждой длины волны — события испускания.
// Возвращает «нити» — последовательности точек одного корня по длинам волн (из них рисуются следы).
export function traceSky(sources, smp, opts = {}) {
  const threads = [];
  for (const src of sources) {
    let branches = [[], []];
    for (let i = 0; i < smp.list.length; i++) {
      const s = smp.list[i];
      const ev = emissionEvents(src.X0, src.U, s.v, src.kind === 'rev');
      const hits = ev.map((e) => ({ e, sm: s, i }));
      // корни упорядочены по s; разносим по двум ветвям
      if (hits.length === 2) { branches[0].push(hits[0]); branches[1].push(hits[1]); }
      else if (hits.length === 1) {
        // одиночный корень: продолжаем ту ветвь, чьё последнее событие ближе
        const h = hits[0];
        const near = (br) => (br.length ? Math.abs(br[br.length - 1].e.s - h.e.s) : Infinity);
        (near(branches[0]) <= near(branches[1]) ? branches[0] : branches[1]).push(h);
      }
    }
    for (const br of branches) if (br.length) threads.push({ src, pts: br });
    if (opts.limit && threads.length > opts.limit) break;
  }
  return threads;
}

// Яркость отсчёта — модель: вес спектра × светимость × якобиан ds/dT (поток собственного времени источника
// в единицу времени наблюдателя) / r². Якобиан ограничен J_MAX, чтобы каустики не выжигали кадр.
export const J_MAX = 30;

// Растеризация нитей в буфер линейного света W×H×3 (Float32Array): отрезки между соседними отсчётами,
// яркость модели — вес спектра × светимость / r². exposure — общий множитель.
export function rasterize(threads, W, H, proj, fov, exposure = 1, buf = null, only = null) {
  const img = buf || new Float32Array(W * H * 3);
  img.fill(0);
  const splat = (x, y, r, g, b) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const put = (X, Y, w) => {
      if (X < 0 || Y < 0 || X >= W || Y >= H || w <= 0) return;
      const k = (Y * W + X) * 3;
      img[k] += r * w; img[k + 1] += g * w; img[k + 2] += b * w;
    };
    put(xi, yi, (1 - fx) * (1 - fy)); put(xi + 1, yi, fx * (1 - fy)); put(xi, yi + 1, (1 - fx) * fy); put(xi + 1, yi + 1, fx * fy);
  };
  for (const th of threads) {
    if (only && !only(th.src)) continue;
    let prev = null;
    for (const h of th.pts) {
      const P = project(h.e.dir, proj, W, H, fov);
      const amp = exposure * th.src.lum * h.sm.w * Math.min(J_MAX, h.e.j) / (h.e.r * h.e.r);
      const col = [h.sm.rgb[0] * amp, h.sm.rgb[1] * amp, h.sm.rgb[2] * amp];
      if (!P) { prev = null; continue; }
      if (prev && Math.abs(prev.P[0] - P[0]) < W / 3 && Math.abs(prev.P[1] - P[1]) < H / 3) {
        const dx = P[0] - prev.P[0], dy = P[1] - prev.P[1];
        const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
        // Свет одного отсчёта распределяется вдоль отрезка до следующего: следы с яркостью на длину.
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n;
          splat(prev.P[0] + dx * u, prev.P[1] + dy * u,
            (prev.col[0] * (1 - u) + col[0] * u) / n, (prev.col[1] * (1 - u) + col[1] * u) / n, (prev.col[2] * (1 - u) + col[2] * u) / n);
        }
      } else splat(P[0], P[1], col[0], col[1], col[2]);
      prev = { P, col };
    }
  }
  return img;
}

// Тонмэппинг буфера линейного света в RGBA-байты. neg — буфер «поглощения» обращённых источников:
// он вычитается из подсветки фона bg, так что обращённая звезда видна провалом на засвеченном небе.
export function tonemap(img, out, gain = 1, neg = null, bg = 0) {
  const n = img.length / 3;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      let L = gain * img[i * 3 + c];
      if (neg) L += bg * Math.exp(-20 * gain * neg[i * 3 + c]); // подсветка, съеденная поглощением в своём цвете
      const u = 1 - Math.exp(-L);
      out[i * 4 + c] = u <= 0.0031308 ? 255 * 12.92 * u : 255 * (1.055 * Math.pow(u, 1 / 2.4) - 0.055);
    }
    out[i * 4 + 3] = 255;
  }
  return out;
}

// Полный проход неба для рабочего потока (и для запасного пути без него):
// параметры → буфер линейного света, точки для выбора щелчком и сводка.
// cache — объект, в котором между вызовами хранится сгенерированное небо.
export function renderSky(p, cache = {}) {
  const key = [p.n, p.vs, p.hb, p.par, p.seed, p.rev || 0].join('|');
  if (cache.key !== key) {
    cache.sources = makeSky({ stars: p.n, rMin: 3, rMax: 60, vSpread: p.vs, bodies: p.hb, parallel: p.par, seed: p.seed, reversed: p.rev || 0 });
    cache.key = key;
  }
  const smp = samples(p.halfWidth, p.fast ? 20 : 48);
  const boosted = boostSources(cache.sources, p.a, [0, 0, 1]);
  const threads = traceSky(boosted, smp);
  const img = rasterize(threads, p.w, p.h, p.pj, p.fov, 40, null, (s) => s.kind !== 'rev');
  const neg = p.rev ? rasterize(threads, p.w, p.h, p.pj, p.fov, 40, null, (s) => s.kind === 'rev') : null;
  // точки для щелчка: каждая пятая точка нити и её концы
  const xy = [], ids = [];
  const seen = new Map();
  for (const th of threads) {
    seen.set(th.src.id, (seen.get(th.src.id) || 0) + 1);
    const n = th.pts.length;
    for (let i = 0; i < n; i++) {
      if (i % 5 && i !== n - 1) continue;
      const P = project(th.pts[i].e.dir, p.pj, p.w, p.h, p.fov);
      if (!P) continue;
      xy.push(P[0], P[1]); ids.push(th.src.id);
    }
  }
  let doubles = 0; for (const c of seen.values()) if (c > 1) doubles++;
  return {
    img, neg, pickXY: new Float32Array(xy), pickId: new Int32Array(ids),
    stats: { sources: cache.sources.length, threads: threads.length, doubles, reversed: threads.filter((t) => t.src.kind === 'rev').length, vRed: smp.list[0].v, vViolet: smp.list[smp.list.length - 1].v },
  };
}
