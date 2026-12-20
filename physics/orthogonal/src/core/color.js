// Длина волны (нм нашей шкалы) → цвет sRGB. Одна таблица на всю страницу: цвет на окружности дисперсии,
// на волне, в бассейне и на небе совпадает.
// Функции сложения цветов CIE 1931 (2°) — многолепестковая гауссова аппроксимация
// Wyman, Sloan, Shirley, «Simple Analytic Approximations to the CIE XYZ Color Matching Functions», JCGT 2013.

const g = (x, mu, s1, s2) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };

export function xyzOfNm(nm) {
  const X = 1.056 * g(nm, 599.8, 37.9, 31.0) + 0.362 * g(nm, 442.0, 16.0, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2);
  const Y = 0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1);
  const Z = 1.217 * g(nm, 437.0, 11.8, 36.0) + 0.681 * g(nm, 459.0, 26.0, 13.8);
  return [X, Y, Z];
}

// XYZ → линейный sRGB.
export function linRgbOfXyz([X, Y, Z]) {
  return [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.2040 * Y + 1.0570 * Z,
  ];
}

const gamma = (u) => (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055);

// Спектральный цвет для показа: насыщенный, приведённый к наибольшей компоненте 1 (яркость отдельно).
// Отрицательные компоненты (спектральные цвета вне охвата sRGB) убираются подмешиванием белого.
export function displayRgbOfNm(nm) {
  let [r, gg, b] = linRgbOfXyz(xyzOfNm(nm));
  const m = Math.min(r, gg, b);
  if (m < 0) { r -= m; gg -= m; b -= m; }
  const M = Math.max(r, gg, b) || 1;
  return [r / M, gg / M, b / M];
}

// Линейный цвет «для сложения света» (без нормировки по максимуму, с учётом яркости глаза).
export function linearLightOfNm(nm) {
  let [r, gg, b] = linRgbOfXyz(xyzOfNm(nm));
  const m = Math.min(r, gg, b);
  if (m < 0) { r -= m; gg -= m; b -= m; }
  return [r, gg, b];
}

export function toByte(u) { return Math.max(0, Math.min(255, Math.round(255 * gamma(Math.max(0, Math.min(1, u)))))); }
export function cssOfNm(nm, alpha = 1) {
  const [r, gg, b] = displayRgbOfNm(nm);
  return alpha === 1 ? `rgb(${toByte(r)},${toByte(gg)},${toByte(b)})` : `rgba(${toByte(r)},${toByte(gg)},${toByte(b)},${alpha})`;
}
