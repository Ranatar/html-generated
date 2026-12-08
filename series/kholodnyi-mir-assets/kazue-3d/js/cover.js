// Швы между частями тела для утапливания под одеждой.
//
// Части тела (Body_*) — отдельные сетки, сшитые по общим вершинам: граница
// Body_Feet совпадает с нижним краем Body_Legs и т. д. Если утопить укрытую часть
// (стопы в туфлях) целиком, а соседнюю открытую (голень под юбкой) оставить
// на месте, по шву появляется ступенька глубиной coverInset: в щель между краями
// видна изнанка соседней сетки, то есть фон («пустота у щиколотки»).
//
// Поэтому у каждой утапливаемой сетки есть вершинный атрибут coverWeight (0…1),
// множитель глубины в шейдере (см. materials.js). Он равен 0 на шве с открытой
// соседней частью и плавно (smoothstep) растёт до 1 на расстоянии fade от шва.
// Шов с соседом, который тоже утоплен (брюки и туфли вместе), не ослабляет
// утапливание: обе стороны уходят внутрь одинаково, и щели нет.
//
// Расстояния до каждого шва считаются один раз, в позе привязки (по исходным
// координатам вершин); при смене одежды пересчитывается только сам множитель.

import { BufferAttribute } from '../vendor/three/build/three.module.js';

/** Ключ точки для сшивания: координаты, округлённые до 0,01 мм. */
function pointKey(x, y, z) {
  return Math.round(x * 1e5) + ',' + Math.round(y * 1e5) + ',' + Math.round(z * 1e5);
}

/** Ключи вершин на открытых рёбрах сетки (ребро принадлежит одному треугольнику). */
function boundaryKeys(geometry) {
  const pos = geometry.attributes.position;
  const keyOf = new Array(pos.count);
  for (let i = 0; i < pos.count; i++) keyOf[i] = pointKey(pos.getX(i), pos.getY(i), pos.getZ(i));

  // Рёбра — по ключам точек, а не по индексам: в сетке бывают дубли вершин на швах UV.
  const edges = new Map();
  const addEdge = (a, b) => {
    const ka = keyOf[a];
    const kb = keyOf[b];
    const key = ka < kb ? ka + '|' + kb : kb + '|' + ka;
    edges.set(key, (edges.get(key) || 0) + 1);
  };
  const index = geometry.index;
  const triangles = index ? index.count / 3 : pos.count / 3;
  for (let t = 0; t < triangles; t++) {
    const a = index ? index.getX(t * 3) : t * 3;
    const b = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const c = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    addEdge(a, b);
    addEdge(b, c);
    addEdge(c, a);
  }
  const result = new Set();
  for (const [key, count] of edges) {
    if (count !== 1) continue;
    const [ka, kb] = key.split('|');
    result.add(ka);
    result.add(kb);
  }
  return result;
}

function smoothstep(edge, x) {
  if (edge <= 0) return 1;
  const t = Math.min(Math.max(x / edge, 0), 1);
  return t * t * (3 - 2 * t);
}

export class CoverSeams {
  /**
   * @param {Mesh[]} coverable  сетки, которые могут утапливаться
   * @param {Mesh[]} others     прочие сетки тела, с которыми бывают швы (голова, шея…)
   * @param {number} fade       ширина перехода от шва до полной глубины, м
   */
  constructor(coverable, others, fade) {
    this.fade = fade;
    /** Сетка → { weights: BufferAttribute, seams: [{ neighbor, dist: Float32Array }] } */
    this.entries = new Map();

    const all = [...new Set([...coverable, ...others])];
    const boundaries = new Map(all.map((mesh) => [mesh, boundaryKeys(mesh.geometry)]));

    for (const mesh of coverable) {
      const geometry = mesh.geometry;
      const pos = geometry.attributes.position;
      const own = boundaries.get(mesh);
      const seams = [];
      for (const neighbor of all) {
        if (neighbor === mesh) continue;
        const theirs = boundaries.get(neighbor);
        // Точки шва — общие граничные вершины двух сеток.
        const points = [];
        for (const key of own) {
          if (theirs.has(key)) points.push(key.split(',').map((v) => Number(v) / 1e5));
        }
        if (points.length === 0) continue;
        seams.push({ neighbor, dist: this.distances(pos, points) });
      }
      const attribute = new BufferAttribute(new Float32Array(pos.count).fill(1), 1);
      geometry.setAttribute('coverWeight', attribute);
      this.entries.set(mesh, { attribute, seams });
    }
  }

  /** Расстояние от каждой вершины до ближайшей точки шва (дальше fade — не важно). */
  distances(pos, points) {
    const fade2 = this.fade * this.fade;
    const dist = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      let best = fade2;
      for (const p of points) {
        const dx = x - p[0];
        const dy = y - p[1];
        const dz = z - p[2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < best) best = d2;
      }
      dist[i] = Math.sqrt(best);
    }
    return dist;
  }

  /**
   * Пересчитывает множители. exposed(mesh) — true, если сетка видна и не утоплена:
   * шов с ней должен остаться на месте.
   */
  update(exposed) {
    for (const entry of this.entries.values()) {
      const active = entry.seams.filter((s) => exposed(s.neighbor));
      const array = entry.attribute.array;
      if (active.length === 0) {
        array.fill(1);
      } else {
        for (let i = 0; i < array.length; i++) {
          let w = 1;
          for (const s of active) w = Math.min(w, smoothstep(this.fade, s.dist[i]));
          array[i] = w;
        }
      }
      entry.attribute.needsUpdate = true;
    }
  }
}
