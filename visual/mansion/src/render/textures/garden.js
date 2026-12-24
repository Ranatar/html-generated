// Процедурные текстуры сада, террасы и садовой галереи. H — помощники (noise, fbm, courses, marble, shade, blend, smooth, clamp, mix, hash); функция (u, v, rgb) → [r, g, b, высота].
export default H => ({
  /** Смальта 4 см: светлый шов, тон гуляет от кубика к кубику. */
  mosaic: (u, v, c) => {
    const [m, id] = H.courses(u, v, 24, 24, 0.005, 0);
    return [...H.blend([0.8, 0.85, 0.82], H.shade(c, 0.84 + 0.3 * id), m), m];
  },
  /** Котто 24 см с глазурованными вставками на стыках. */
  cotto: (u, v, c) => {
    const N = 5,
      [m, id, fx, fy] = H.courses(u, v, N, N, 0.0035, 0),
      k = Math.min(fx, 1 - fx) + Math.min(fy, 1 - fy),
      n = H.fbm(u, v, 9, 4, 2);
    if (k < 0.17) return [...H.shade([0.2, 0.36, 0.38], 0.85 + 0.3 * n), 0.9];
    if (k < 0.2) return [0.6, 0.52, 0.42, 0.2];
    return [...H.blend([0.6, 0.52, 0.42], H.shade(H.blend(c, [0.84, 0.66, 0.48], 0.5 * id), 0.82 + 0.3 * n), m), m];
  },
  /** Патина с бурыми потёками вдоль ската. */
  patina: (u, v, c) => {
    const s = H.fbm(u, v, 9, 4, 5, 5),
      n = H.fbm(u, v, 6, 4, 1);
    return [...H.blend(H.shade(c, 0.85 + 0.3 * n), [0.42, 0.36, 0.26], 0.4 * H.smooth(H.clamp((s - 0.5) * 3))), n];
  },
  /** Плетение: прутья через один. */
  wicker: (u, v, c) => {
    const x = u * 6,
      y = v * 6,
      i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j,
      over = (i + j) & 1,
      h = over
        ? Math.sin(a * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(b * 3 * Math.PI)))
        : Math.sin(b * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(a * 3 * Math.PI)));
    return [...H.shade(c, 0.45 + 0.62 * h), h];
  },
  stripe: (u, v, c) => {
    const s = (u * 4) % 1 < 0.5,
      n = H.noise(u, v, 120, 120, 3);
    return [...H.shade(s ? c : [0.95, 0.91, 0.83], 0.88 + 0.16 * n), n];
  },
});
export const SIZE = { mosaic: 512, cotto: 512, wicker: 128, stripe: 128, patina: 256 }; // сторона в пикселях, по умолчанию 384
