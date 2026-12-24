// Процедурные текстуры спальни и ванной. H — помощники (noise, fbm, courses, marble, shade, blend, smooth, clamp, mix, hash); функция (u, v, rgb) → [r, g, b, высота].
export default ({ noise, fbm, courses, marble, shade, blend, smooth, clamp, mix, hash }) => ({
  // обои в тихую полосу двух тонов с тонкой светлой нитью
  stripe: (u, v, c) => {
    const x = (u * 2) % 1,
      wide = smooth(clamp((0.25 - Math.abs(x - 0.5)) * 60)),
      line = smooth(clamp((0.007 - Math.abs(Math.abs(x - 0.5) - 0.3)) * 260)),
      n = fbm(u, v, 24, 3, 3);
    return [...blend(shade(c, 0.96 + 0.05 * n + 0.055 * wide), [0.8, 0.79, 0.74], 0.3 * line), 0.5 + 0.3 * wide];
  },
  quilt: (u, v, c) => {
    const N = 4,
      a = Math.abs(Math.sin((u + v) * N * Math.PI)),
      b = Math.abs(Math.sin((u - v) * N * Math.PI)),
      h = Math.sqrt(Math.min(a, b));
    return [...shade(c, 0.86 + 0.13 * h + 0.05 * (noise(u, v, 90, 90, 2) - 0.5)), h];
  },
  rugBedroom: (u, v) => {
    // спокойный ковёр: кайма в ромбах, мелкая решётка
    const W = 4.2,
      Hh = 3.6,
      x = u * W,
      y = v * Hh,
      e = Math.min(x, W - x, y, Hh - y),
      n = noise(u, v, 256, 256, 2),
      blue = [0.5, 0.58, 0.65],
      ivory = [0.84, 0.8, 0.71],
      grey = [0.72, 0.71, 0.67],
      rose = [0.72, 0.55, 0.52];
    let c = ivory;
    const cell = (k, r) => {
      const a = ((((x / k) % 1) + 1) % 1) - 0.5,
        b = ((((y / k) % 1) + 1) % 1) - 0.5;
      return Math.abs(a) + Math.abs(b) < r;
    };
    if (e < 0.05) c = ivory;
    else if (e < 0.36) c = cell(0.18, 0.16) ? ivory : cell(0.18, 0.24) ? rose : blue;
    else if (e < 0.4) c = ivory;
    else if (e < 0.425) c = blue;
    else
      c = blend(
        grey,
        ivory,
        cell(0.3, 0.13)
          ? 0.9
          : Math.abs((((((x + y) / 0.3) % 1) + 1) % 1) - 0.5) > 0.47 ||
              Math.abs((((((x - y) / 0.3) % 1) + 1) % 1) - 0.5) > 0.47
            ? 0.75
            : 0.15
      );
    return [...shade(c, 0.84 + 0.26 * n), n];
  },
  rugRound: (u, v) => {
    const X = u - 0.5,
      Y = v - 0.5,
      r = Math.hypot(X, Y) * 2,
      t = Math.atan2(Y, X),
      n = noise(u, v, 200, 200, 4),
      blue = [0.54, 0.62, 0.68],
      ivory = [0.85, 0.81, 0.73];
    const c =
      r > 0.94
        ? ivory
        : r > 0.8
          ? blue
          : r > 0.76
            ? ivory
            : r < 0.5 + 0.07 * Math.cos(t * 16)
              ? blend(blue, ivory, 0.55 + 0.25 * Math.cos(r * 50))
              : [0.74, 0.73, 0.69];
    return [...shade(c, 0.84 + 0.26 * n), n];
  },
  artSea: (u, v) => {
    // море после дождя: небо, полоса света, вода мазками
    const n = fbm(u, v, 4, 5, 3, 10),
      hz = 0.4,
      s = Math.exp(-(((u - 0.62) / 0.22) ** 2));
    let c;
    if (v > hz) {
      const t = (v - hz) / (1 - hz),
        cl = smooth(clamp((fbm(u, v, 3, 5, 8, 7) - 0.42) * 5));
      c = blend(blend([0.9, 0.83, 0.7], [0.42, 0.52, 0.62], smooth(clamp(t * 1.5))), [0.78, 0.76, 0.75], cl * 0.75);
      c = blend(c, [0.98, 0.9, 0.74], 0.5 * s * Math.exp(-t * 5));
    } else {
      const t = (hz - v) / hz,
        w = noise(u, v, 12, 150, 5);
      c = blend([0.45, 0.55, 0.6], [0.16, 0.26, 0.33], smooth(clamp(t * 1.3)));
      c = shade(c, 0.8 + 0.42 * w);
      c = blend(c, [0.95, 0.88, 0.74], s * clamp((w - 0.52) * 3) * (1 - 0.6 * t));
      if (t > 0.86 + 0.08 * n) c = shade([0.56, 0.5, 0.42], 0.8 + 0.4 * n);
    }
    const sail = Math.abs(u - 0.33) < 0.018 * (1 - (v - 0.4) / 0.13) && v > 0.4 && v < 0.53;
    if (sail) c = [0.9, 0.87, 0.8];
    if (Math.abs(u - 0.333) < 0.024 && Math.abs(v - 0.396) < 0.008) c = [0.2, 0.17, 0.16];
    return [...shade(c, 0.92 + 0.16 * n), 0.5];
  },
  artFern: (u, v) => {
    // лист папоротника на бумаге, широкое паспарту
    const n = fbm(u, v, 6, 4, 6);
    let c = shade([0.9, 0.86, 0.76], 0.95 + 0.08 * n);
    const m = Math.min(u, 1 - u, v, 1 - v);
    if (m < 0.11) return [0.94, 0.92, 0.86, 0.5];
    if (m < 0.116) return [0.62, 0.55, 0.42, 0.5];
    const t = (v - 0.18) / 0.66,
      x = u - 0.5 - 0.05 * Math.sin(t * 2.6),
      a = Math.abs(x),
      L = t > 0 && t < 1 ? 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.7 : 0,
      q = t * 15 - a * 14,
      f = Math.abs(q - Math.floor(q) - 0.5);
    if ((t > -0.06 && t < 0.99 && a < 0.005) || (a < L && f < 0.36 * Math.sqrt(1 - a / L)))
      c = shade([0.29, 0.41, 0.3], 0.75 + 0.5 * n + 0.3 * f);
    return [...c, 0.5];
  },
  octagon: (u, v) => {
    // восьмигранник со вставкой: мрамор и тёмные ромбы
    const N = 4,
      x = u * N,
      y = v * N,
      i = Math.floor(x),
      j = Math.floor(y),
      fx = x - i,
      fy = y - j,
      ax = Math.min(fx, 1 - fx),
      ay = Math.min(fy, 1 - fy),
      k = 0.2,
      dd = ax + ay - k,
      dot = dd < 0,
      d = dot ? -dd * 0.7 : Math.min(ax, ay, dd * 0.7),
      m = smooth(clamp(d / 0.009)),
      id = hash(i + 3, j * 5 + 1);
    const c = dot
      ? shade([0.15, 0.29, 0.3], 0.9 + 0.3 * fbm(u, v, 16, 3, 2))
      : shade(marble(u + id * 0.37, v + id * 0.61, [0.92, 0.92, 0.9], [0.6, 0.63, 0.63], 2), 0.96 + 0.05 * id);
    return [...blend([0.62, 0.6, 0.55], c, m), m];
  },
  marbleTiles: (u, v, c) => {
    const [m, id] = courses(u, v, 2, 4, 0.0035, 0.5),
      q = marble(u + id * 0.43, v + id * 0.71, c, [0.62, 0.65, 0.66], 5);
    return [...blend([0.66, 0.64, 0.59], shade(q, 0.95 + 0.06 * id), m), m];
  },
  zellige: (u, v, c) => {
    const [m, id] = courses(u, v, 8, 8, 0.006, 0),
      n = fbm(u, v, 14, 3, 4);
    return [
      ...blend([0.72, 0.71, 0.66], shade(blend(c, [0.3, 0.52, 0.5], 0.5 * id), 0.72 + 0.4 * id + 0.3 * (n - 0.5)), m),
      m * (0.75 + 0.25 * n),
    ];
  },
  terry: (u, v, c) => {
    const a = noise(u, v, 70, 70, 1),
      b = noise(u, v, 120, 120, 2),
      h = 0.6 * a + 0.4 * b;
    return [...shade(c, 0.8 + 0.26 * h), h];
  },
  wicker: (u, v, c) => {
    const N = 14,
      x = u * N,
      y = v * N,
      i = Math.floor(x),
      j = Math.floor(y),
      over = (i + j) & 1,
      h = Math.abs(Math.sin(Math.PI * (over ? y : x))) * (0.55 + 0.45 * Math.abs(Math.sin(Math.PI * (over ? x : y))));
    void mix;
    return [...shade(c, 0.5 + 0.6 * h + 0.14 * (hash(i, j) - 0.5)), h];
  },
});
export const SIZE = {
  rugBedroom: 1024,
  rugRound: 512,
  artSea: 768,
  artFern: 512,
  octagon: 1024,
  marbleTiles: 768,
  stripe: 256,
  quilt: 512,
  terry: 256,
  wicker: 256,
}; // сторона в пикселях, по умолчанию 384
