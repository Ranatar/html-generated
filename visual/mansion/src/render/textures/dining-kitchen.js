// Процедурные текстуры столовой и кухни. H — помощники (noise, fbm, courses, marble, shade, blend, smooth, clamp, mix, hash); функция (u, v, rgb) → [r, g, b, высота].
export default H => {
  const { noise, fbm, courses, shade, blend, smooth, clamp, hash } = H;
  const st = (a, b, x) => smooth(clamp((x - a) / (b - a)));
  // Панорама 5,4 × 1,95 м: деревья заданы списком — x, основание, высота, вид (0 — кипарис, 1 — пиния, 2 — тополиная роща), план.
  const W = 5.4,
    HH = 1.95,
    TREES = [];
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < [11, 10, 5][k]; i++) {
      const a = hash(i * 7 + 3, k * 31 + 5),
        b = hash(i * 13 + 1, k * 17 + 9),
        c = hash(i * 5 + 11, k * 23 + 2);
      TREES.push([
        ((i + 0.15 + 0.7 * a) / [11, 10, 5][k]) * W,
        k,
        [0.17, 0.34, 0.95][k] * (0.75 + 0.5 * b),
        k === 2 ? (i % 2 ? 1 : 0) : c < 0.45 ? 0 : c < 0.75 ? 1 : 2,
      ]);
    }
  const ridge = (x, k) =>
    [
      1.02 + 0.13 * Math.sin(x * 1.1 + 0.6) + 0.07 * Math.sin(x * 2.7),
      0.72 + 0.07 * Math.sin(x * 1.6 + 2.2) + 0.03 * Math.sin(x * 4.1),
      0.52 + 0.08 * Math.sin(x * 1.25 + 4.0) + 0.02 * Math.sin(x * 5.3),
      0.2 + 0.09 * Math.cos(x * 1.16) + 0.02 * Math.sin(x * 6),
    ][k];
  const INK = [[0.47, 0.57, 0.6], [0.33, 0.44, 0.45], [0.2, 0.3, 0.31]];
  const FRUIT = [
    // натюрморт: cx, cy, rx, ry, цвет
    [0.3, 0.36, 0.105, 0.12, [0.72, 0.5, 0.13]],
    [0.47, 0.33, 0.1, 0.115, [0.66, 0.2, 0.12]],
    [0.385, 0.47, 0.095, 0.11, [0.75, 0.36, 0.14]],
    [0.2, 0.3, 0.075, 0.085, [0.42, 0.45, 0.16]],
    ...Array.from({ length: 13 }, (_, i) => [
      0.56 + 0.032 * (i % 4) + 0.014 * (i >> 2),
      0.265 + 0.044 * (i >> 2) - 0.006 * (i % 4),
      0.024,
      0.031,
      [0.24, 0.12, 0.26],
    ]),
  ];
  return {
    pinstripe: (u, v, c) => {
      const n = fbm(u, v, 24, 3, 3),
        a = Math.abs(((u * 6) % 1) - 0.5) * 2,
        s = st(0.42, 0.5, a),
        l = st(0.05, 0.0, Math.abs(a - 0.62));
      return [...blend(shade(c, (0.95 + 0.08 * s) * (0.96 + 0.07 * n)), shade(c, 1.28), 0.5 * l), 0.5 + 0.3 * s];
    },
    scenic: (u, v) => {
      const x = u * W,
        y = v * HH,
        paper = 0.95 + 0.08 * fbm(u, v, 12, 4, 6),
        cl = fbm(u, v, 5, 5, 3, 7);
      let c = blend([0.9, 0.86, 0.74], [0.5, 0.65, 0.76], st(0.95, 1.95, y));
      c = blend(c, [0.96, 0.92, 0.83], 0.75 * st(0.5, 0.72, cl) * st(0.95, 1.35, y));
      const e = 0.012,
        far = ridge(x, 0) + 0.05 * (fbm(u, 0.3, 12, 4, 5) - 0.5);
      if (y < far) c = blend([0.68, 0.74, 0.74], [0.86, 0.82, 0.7], st(far, 0.6, y));
      const water = y < 0.74 && y > 0.4;
      if (water) c = shade([0.78, 0.8, 0.74], 0.95 + 0.1 * noise(u, v, 20, 200, 2));
      for (let k = 0; k < 3; k++) {
        const wob = 0.02 * (fbm(u, v, 40, 3, k) - 0.5);
        for (const [tx, p, h, t] of TREES) {
          if (p !== k) continue;
          const dx = x - tx;
          if (Math.abs(dx) > h * 0.6) continue;
          const yb = ridge(tx, k + 1) - 0.02,
            q = (y - yb) / h;
          if (q < 0 || q > 1.1) continue;
          let m = 0;
          const jag = 0.35 * (fbm(u, v, 60, 3, p + 4) - 0.5);
          if (t === 0)
            m = st(
              0.004,
              -0.018,
              Math.abs(dx) / h - 0.105 * Math.sin(Math.PI * Math.min(1, q * 0.86 + 0.14)) * (1 + jag)
            ); // кипарис
          else if (t === 1) {
            const e1 = Math.hypot(dx / (h * 0.42), (q - 0.82) / 0.17) + jag,
              e2 = Math.hypot((dx + h * 0.12) / (h * 0.26), (q - 0.68) / 0.1) + jag;
            m = Math.max(
              st(1.02, 0.96, Math.min(e1, e2)),
              Math.abs(dx - 0.03 * h * Math.sin(q * 5)) < h * 0.018 && q < 0.8 ? 1 : 0
            );
          } else {
            const e1 = Math.hypot(dx / (h * 0.36), (q - 0.5) / 0.46) + jag * 1.2;
            m = st(1.02, 0.97, e1);
          }
          if (m > 0)
            c = blend(
              c,
              shade(
                blend(INK[k], [0.72, 0.62, 0.38], 0.42 * st(0.45, 0.7, fbm(u, v, 48, 3, 8)) * (dx < 0 ? 1 : 0.35)),
                0.9 + 0.2 * q
              ),
              m
            );
        }
        if (k === 1) {
          // круглый храм на среднем плане
          const tx = 3.55,
            yb = ridge(tx, 2) - 0.01,
            dx = (x - tx) / 0.24,
            q = (y - yb) / 0.46;
          if (Math.abs(dx) < 1.15 && q > 0 && q < 1.05) {
            let m = 0,
              s = 1;
            if (q < 0.08) m = Math.abs(dx) < 1.1 ? 1 : 0;
            else if (q < 0.56) {
              m = Math.abs(dx) < 0.92 ? 1 : 0;
              const z = Math.sin(Math.asin(clamp(dx, -1, 1)) * 6.2);
              s = z > -0.25 ? 1 : 0.55;
            } else if (q < 0.66) m = Math.abs(dx) < 1.02 ? 1 : 0;
            else m = dx * dx + ((q - 0.66) / 0.33) ** 2 < 0.8 ? 1 : 0;
            if (m) c = shade([0.95, 0.9, 0.78], s * (0.98 - 0.22 * clamp(dx * 0.6 + 0.3)));
          }
        }
        const r = ridge(x, k + 1) + wob;
        if (y < r && !(k === 0 && y < 0.6 && false)) {
          const g = [[0.6, 0.66, 0.58], [0.47, 0.54, 0.45], [0.27, 0.36, 0.33]][k],
            f = fbm(u, v, 30, 4, k + 2, 60);
          const d = clamp((r - y) / 0.3);
          if (k === 0 && y < r - 0.09 - 0.02 * Math.sin(x * 3)) {
            c = shade([0.8, 0.81, 0.73], 0.94 + 0.12 * noise(u, v, 16, 220, 2));
          } else c = blend(shade(g, 0.78 + 0.45 * f), [0.8, 0.7, 0.46], 0.3 * (1 - d) * f + e);
        }
      }
      return [...shade(blend(c, [0.88, 0.8, 0.64], 0.1), paper), 0.5];
    },
    stillLife: (u, v) => {
      let c = blend([0.13, 0.1, 0.08], [0.3, 0.24, 0.17], st(1.0, 0.1, Math.hypot(u - 0.2, v - 0.75)));
      const n = fbm(u, v, 20, 4, 2);
      if (v < 0.26) c = shade(blend([0.38, 0.22, 0.12], [0.52, 0.34, 0.18], st(0.02, 0.24, v)), v < 0.05 ? 0.5 : 1);
      const jug = (x, y) => {
        const h = (y - 0.24) / 0.52;
        if (h < 0 || h > 1) return 9;
        const w =
          h < 0.5
            ? 0.075 + 0.055 * Math.sin(h * 2 * Math.PI * 0.62 + 0.35)
            : 0.045 + 0.05 * Math.cos((h - 0.5) * Math.PI);
        return (x - 0.78) / (h > 0.92 ? w * 1.25 : w);
      };
      const j = jug(u, v);
      if (Math.abs(j) < 1) {
        const l = clamp(0.55 - 0.75 * j) ** 1.3;
        c = shade([0.62, 0.66, 0.68], 0.16 + 0.95 * l);
        if (Math.abs(j + 0.45) < 0.07) c = blend(c, [1, 0.97, 0.9], 0.6);
        if (Math.abs(v - 0.5) < 0.012 || Math.abs(v - 0.47) < 0.005) c = shade([0.16, 0.25, 0.42], 0.4 + l);
      }
      const hx = Math.hypot((u - 0.905) / 0.06, (v - 0.58) / 0.12);
      if (hx > 0.75 && hx < 1.05 && u > 0.88) c = shade([0.62, 0.66, 0.68], 0.3);
      for (const [cx, cy, rx, ry, col] of FRUIT) {
        const sh = Math.hypot((u - cx - rx * 0.5) / (rx * 1.3), (v - (cy - ry * 0.95)) / (ry * 0.24));
        if (sh < 1 && v < 0.27) c = shade(c, 0.45 + 0.55 * sh);
      }
      for (const [cx, cy, rx, ry, col] of FRUIT) {
        const dx = (u - cx) / rx,
          dy = (v - cy) / ry,
          r = dx * dx + dy * dy;
        if (r < 1) {
          const nz = Math.sqrt(1 - r),
            l = clamp(-0.55 * dx + 0.55 * dy + 0.62 * nz);
          c = shade(col, 0.18 + 1.15 * l + 0.12 * (n - 0.5));
          if (l > 0.965) c = blend(c, [1, 0.95, 0.82], (l - 0.965) * 22);
        }
      }
      return [...shade(c, 0.88 + 0.24 * n), n];
    },
    rugDining: (u, v) => {
      // 5,2 × 3,7: светлое поле с решёткой розеток, синяя кайма
      const n = noise(u, v, 256, 256, 2),
        x = u * 5.2,
        y = v * 3.7,
        e = Math.min(x, 5.2 - x, y, 3.7 - y),
        ivory = [0.8, 0.74, 0.61],
        blue = [0.24, 0.34, 0.45],
        pale = [0.54, 0.61, 0.62],
        rust = [0.6, 0.31, 0.18];
      let c;
      const ros = (a, b, k) => {
        a = ((((a / k) % 1) + 1) % 1) - 0.5;
        b = ((((b / k) % 1) + 1) % 1) - 0.5;
        const r = Math.hypot(a, b),
          t = Math.atan2(b, a);
        return r < 0.07 ? 2 : r < 0.15 + 0.1 * Math.abs(Math.cos(3 * t)) ? 1 : 0;
      };
      if (e < 0.05) c = blue;
      else if (e < 0.08) c = ivory;
      else if (e < 0.42) {
        const along = Math.min(x, 5.2 - x) < Math.min(y, 3.7 - y) ? y : x,
          w = Math.abs(e - 0.25 - 0.07 * Math.sin((along * 2 * Math.PI) / 0.37)),
          q = ros(x, y - 0.06, 0.37);
        c = w < 0.012 ? pale : q === 2 ? rust : q ? ivory : blue;
      } else if (e < 0.45) c = ivory;
      else if (e < 0.5) c = rust;
      else if (e < 0.52) c = ivory;
      else {
        const a = (x + y) / 0.52,
          b = (x - y) / 0.52,
          l = Math.min(Math.abs((((a % 1) + 1) % 1) - 0.5), Math.abs((((b % 1) + 1) % 1) - 0.5)),
          q = ros(a + 0.5, b + 0.5, 1);
        c = q === 2 ? rust : q ? pale : l < 0.022 ? pale : ivory;
      }
      return [...shade(c, 0.84 + 0.26 * n), n];
    },
    cabochon: (u, v, c) => {
      // известняк 0,6 м со срезанными углами и тёмными вставками
      const i = Math.floor(u * 2),
        j = Math.floor(v * 2),
        a = Math.abs(u * 2 - i - 0.5),
        b = Math.abs(v * 2 - j - 0.5),
        d = 1 - a - b - 0.13,
        m = clamp(Math.min(d < 0 ? -d / 1.41 : Math.min(0.5 - a, 0.5 - b, d / 1.41)) / 0.006),
        n = fbm(u, v, 8, 5, 3),
        p = noise(u, v, 70, 70, 4) > 0.88 ? 0.94 : 1;
      const q =
        d < 0
          ? shade([0.27, 0.33, 0.38], 0.8 + 0.4 * n)
          : shade(blend(c, [0.76, 0.67, 0.53], 0.45 * hash(i + 3, j + 8)), (0.88 + 0.22 * n) * p);
      return [...blend([0.55, 0.5, 0.42], q, m), m * (0.9 + 0.1 * n)];
    },
    glaze: (u, v, c) => {
      const [m, id] = courses(u, v, 4, 8, 0.006),
        n = fbm(u, v, 10, 3, 5);
      return [
        ...blend(
          [0.74, 0.71, 0.64],
          shade(blend(c, [0.62, 0.73, 0.74], 0.55 * id * id), 0.9 + 0.12 * n + 0.05 * (id - 0.5)),
          m
        ),
        m * (0.8 + 0.2 * n),
      ];
    },
    butcher: (u, v, c) => {
      const N = 14,
        y = v * N,
        r = Math.floor(y),
        f = y - r,
        a = (u * 2 + hash(r, 5)) % 1,
        k = Math.floor(u * 2 + hash(r, 5)) % 2,
        id = hash(r * 3 + k, 21),
        e = Math.min(Math.min(f, 1 - f) * 0.057, Math.min(a, 1 - a) * 0.5),
        m = clamp(e / 0.0016),
        g = fbm(u, v, 4, 4, r % 7, 96);
      return [
        ...shade(blend(c, [0.72, 0.58, 0.41], 0.55 * id), (0.8 + 0.2 * id + 0.3 * (g - 0.5)) * (0.72 + 0.28 * m)),
        m * 0.7 + 0.3 * g,
      ];
    },
    wicker: (u, v, c) => {
      const x = u * 12,
        y = v * 16,
        i = Math.floor(x),
        j = Math.floor(y),
        o = (i + j) & 1,
        fx = x - i,
        fy = y - j,
        h = o ? Math.sin(fx * Math.PI) * Math.sqrt(Math.sin(fy * Math.PI)) : 0.45 * Math.sin(fy * Math.PI);
      return [...shade(c, 0.4 + 0.75 * h + 0.1 * hash(i, j)), h];
    },
  };
};
export const SIZE = {
  scenic: 1024,
  stillLife: 512,
  rugDining: 1024,
  cabochon: 768,
  glaze: 512,
  butcher: 512,
  pinstripe: 256,
  wicker: 256,
}; // сторона в пикселях, по умолчанию 384
