// Дерево Барнса — Хата: далёкая ячейка заменяется точкой в её центре масс с поправкой на форму (вторые моменты),
// если (размер / расстояние) < θ. Без поправки плоские диски не укладываются в 1 %: силы в них почти гасят друг друга.
// Ячейка, содержащая саму цель, раскрывается всегда. Протяжённые тела считаются напрямую — их немного.
// Тела разложены по порядку ячеек, дерево лежит в плоских массивах: обход идёт по индексу «следующий, если не раскрывать».
import { massParts, pairKernel, SimError } from './gravity.js';

const MAX_DEPTH = 40,
  LEAF = 8;

function build(px, py, pz, pm, list) {
  const n = list.length,
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const i of list) {
    if (px[i] < lo[0]) lo[0] = px[i];
    if (px[i] > hi[0]) hi[0] = px[i];
    if (py[i] < lo[1]) lo[1] = py[i];
    if (py[i] > hi[1]) hi[1] = py[i];
    if (pz[i] < lo[2]) lo[2] = pz[i];
    if (pz[i] > hi[2]) hi[2] = pz[i];
  }
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1.0000001 || 1;
  let cap = Math.max(64, n * 2);
  let cm = new Float64Array(cap * 4),
    form = new Float64Array(cap * 6),
    box = new Float64Array(cap * 4),
    from = new Int32Array(cap),
    to = new Int32Array(cap),
    skip = new Int32Array(cap),
    leaf = new Uint8Array(cap),
    count = 0;
  const order = Int32Array.from(list),
    spare = new Int32Array(n);
  const grow = () => {
    cap *= 2;
    const f = (T, a, k) => {
      const b = new T(cap * k);
      b.set(a);
      return b;
    };
    cm = f(Float64Array, cm, 4);
    form = f(Float64Array, form, 6);
    box = f(Float64Array, box, 4);
    from = f(Int32Array, from, 1);
    to = f(Int32Array, to, 1);
    skip = f(Int32Array, skip, 1);
    leaf = f(Uint8Array, leaf, 1);
  };
  const make = (a, b, x, y, z, s, depth) => {
    if (count === cap) grow();
    const id = count++;
    let m = 0,
      cx = 0,
      cy = 0,
      cz = 0;
    for (let k = a; k < b; k++) {
      const i = order[k],
        w = pm[i];
      m += w;
      cx += px[i] * w;
      cy += py[i] * w;
      cz += pz[i] * w;
    }
    cx /= m;
    cy /= m;
    cz /= m;
    let xx = 0,
      yy = 0,
      zz = 0,
      xy = 0,
      xz = 0,
      yz = 0;
    for (let k = a; k < b; k++) {
      const i = order[k],
        w = pm[i],
        dx = px[i] - cx,
        dy = py[i] - cy,
        dz = pz[i] - cz;
      xx += w * dx * dx;
      yy += w * dy * dy;
      zz += w * dz * dz;
      xy += w * dx * dy;
      xz += w * dx * dz;
      yz += w * dy * dz;
    }
    form.set([xx, yy, zz, xy, xz, yz], id * 6);
    cm.set([cx, cy, cz, m], id * 4);
    box.set([x, y, z, s], id * 4);
    from[id] = a;
    to[id] = b;
    if (b - a <= LEAF || depth >= MAX_DEPTH) leaf[id] = 1;
    else {
      const h = s / 2,
        xm = x + h,
        ym = y + h,
        zm = z + h,
        size8 = [0, 0, 0, 0, 0, 0, 0, 0];
      const cell = i => (px[i] >= xm ? 1 : 0) | (py[i] >= ym ? 2 : 0) | (pz[i] >= zm ? 4 : 0);
      for (let k = a; k < b; k++) size8[cell(order[k])]++;
      const begin = [];
      let at = a;
      for (let c = 0; c < 8; c++) {
        begin[c] = at;
        at += size8[c];
      }
      const put = begin.slice();
      for (let k = a; k < b; k++) spare[put[cell(order[k])]++] = order[k]; // устойчиво: внутри ячейки прежний порядок
      for (let k = a; k < b; k++) order[k] = spare[k];
      for (let c = 0; c < 8; c++)
        if (size8[c]) make(begin[c], begin[c] + size8[c], c & 1 ? xm : x, c & 2 ? ym : y, c & 4 ? zm : z, h, depth + 1);
    }
    skip[id] = count;
  };
  if (n) make(0, n, lo[0], lo[1], lo[2], size, 0);
  return { order, cm, form, box, from, to, skip, leaf, count };
}

export function treeField(bodies, G, epsilon, theta, sum) {
  const n = bodies.length,
    a = new Float64Array(n * 3);
  if (G === 0) return a;
  const px = new Float64Array(n),
    py = new Float64Array(n),
    pz = new Float64Array(n),
    pm = new Float64Array(n),
    points = [],
    wide = [];
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    px[i] = b.x[0];
    py[i] = b.x[1];
    pz[i] = b.x[2];
    pm[i] = b.m;
    if (b.m > 0) {
      const p = massParts(b);
      if (p) wide.push([i, p]);
      else points.push(i);
    }
  }
  const { order, cm, form, box, from, to, skip, leaf, count } = build(px, py, pz, pm, points);
  const e2 = epsilon * epsilon,
    t2 = theta * theta,
    wideOf = new Map(wide);
  const dust = new Float64Array(n);
  let potential = 0,
    stiffness = 0;
  for (let i = 0; i < n; i++) {
    const X = px[i],
      Y = py[i],
      Z = pz[i],
      mi = pm[i],
      own = wide.length ? wideOf.get(i) : undefined,
      pieces = own ? own.length : 1;
    let ax = 0,
      ay = 0,
      az = 0,
      u = 0,
      q = 0,
      stiff = 0;
    while (q < count) {
      const o = q * 4;
      if (leaf[q]) {
        for (let k = from[q], end = to[q]; k < end; k++) {
          const j = order[k];
          if (j === i) continue;
          const dx = px[j] - X,
            dy = py[j] - Y,
            dz = pz[j] - Z,
            d2 = dx * dx + dy * dy + dz * dz + e2;
          if (own) {
            const k = pairKernel(own, mi, null, pm[j], d2 - e2, e2),
              f = k.f / mi;
            ax += dx * f;
            ay += dy * f;
            az += dz * f;
            u += k.u / mi;
            continue;
          }
          if (d2 === 0 && mi === 0) continue;
          if (d2 === 0)
            throw new SimError('gravity.coincident', `Центры тел ${bodies[i].id} и ${bodies[j].id} совпали.`, {
              a: bodies[i].id,
              b: bodies[j].id,
            });
          const d = Math.sqrt(d2),
            inv = 1 / (d2 * d),
            f = pm[j] * inv,
            s = (pm[j] + mi) * inv;
          ax += dx * f;
          ay += dy * f;
          az += dz * f;
          u += pm[j] / d;
          if (s > stiff) stiff = s;
        }
        q = skip[q];
        continue;
      }
      const dx = cm[o] - X,
        dy = cm[o + 1] - Y,
        dz = cm[o + 2] - Z,
        r2 = dx * dx + dy * dy + dz * dz,
        s = box[o + 3];
      if (
        s * s < t2 * r2 &&
        !(
          X >= box[o] &&
          X <= box[o] + s &&
          Y >= box[o + 1] &&
          Y <= box[o + 1] + s &&
          Z >= box[o + 2] &&
          Z <= box[o + 2] + s
        )
      ) {
        // ячейка как точка с формой; протяжённая цель складывается из своих частей
        const g = q * 6,
          xx = form[g],
          yy = form[g + 1],
          zz = form[g + 2],
          xy = form[g + 3],
          xz = form[g + 4],
          yz = form[g + 5],
          M = cm[o + 3];
        const sx = xx * dx + xy * dy + xz * dz,
          sy = xy * dx + yy * dy + yz * dz,
          sz = xz * dx + yz * dy + zz * dz,
          tr = xx + yy + zz,
          qq = sx * dx + sy * dy + sz * dz;
        for (let p = 0; p < pieces; p++) {
          const w = own ? own[p][0] / mi : 1,
            d2 = r2 + e2 + (own ? own[p][1] * own[p][1] : 0),
            i1 = 1 / Math.sqrt(d2),
            i2 = i1 * i1,
            i3 = i2 * i1,
            i5 = i3 * i2;
          const k = w * (M * i3 + (7.5 * qq * i2 - 1.5 * tr) * i5),
            s3 = 3 * i5 * w;
          ax += dx * k - sx * s3;
          ay += dy * k - sy * s3;
          az += dz * k - sz * s3;
          u += w * (M * i1 + 1.5 * qq * i5 - 0.5 * tr * i3);
        }
        q = skip[q];
      } else q++;
    }
    for (const [j, parts] of wide) {
      if (j === i) continue;
      const dx = px[j] - X,
        dy = py[j] - Y,
        dz = pz[j] - Z,
        w = mi || 1,
        k = pairKernel(own ?? null, w, parts, pm[j], dx * dx + dy * dy + dz * dz, e2),
        f = k.f / w;
      ax += dx * f;
      ay += dy * f;
      az += dz * f;
      u += k.u / w;
      if (f > stiff) stiff = f;
    }
    if (mi === 0) dust[i] = stiff * G;
    else if (stiff > stiffness) stiffness = stiff;
    a[i * 3] = ax * G;
    a[i * 3 + 1] = ay * G;
    a[i * 3 + 2] = az * G;
    potential -= 0.5 * G * mi * u;
  }
  if (sum) {
    sum.potential = potential + 0;
    sum.stiffness = stiffness * G;
    sum.dust = dust;
  }
  return a;
}
