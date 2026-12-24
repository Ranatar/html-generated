// Клавиши рояля: 88 брусков одной сеткой; нажатая опускается сдвигом своих вершин.
export const LOW = 21,
  HIGH = 108; // MIDI: ля субконтроктавы … до пятой октавы
const BLACK = [1, 3, 6, 8, 10],
  isBlack = m => BLACK.includes(m % 12);
/** Раскладка клавиш вдоль x: { midi, black, x, w }. width — ширина клавиатуры. */
export function layout(width) {
  const kw = width / 52,
    out = [];
  let i = 0;
  for (let m = LOW; m <= HIGH; m++) {
    if (isBlack(m)) out.push({ midi: m, black: true, x: -width / 2 + i * kw, w: kw * 0.56 });
    else {
      out.push({ midi: m, black: false, x: -width / 2 + (i + 0.5) * kw, w: kw * 0.95 });
      i++;
    }
  }
  return out;
}
/** Клавиша под точкой (x, z) в местных координатах рояля; front — передний край (z). */
export function keyAt(keys, x, z, front) {
  if (z > front + 0.02 || z < front - 0.18) return null;
  if (z < front - 0.075) {
    const b = keys.find(k => k.black && Math.abs(k.x - x) < k.w * 0.62);
    if (b) return b.midi;
  }
  const w = keys.find(k => !k.black && Math.abs(k.x - x) <= k.w * 0.53);
  return w ? w.midi : null;
}
/** Сетка: pos, nor, uv, idx и смещения вершин по клавишам. front — z переднего края, y — верх белых. */
export function keyMesh(keys, y, front) {
  const pos = [],
    nor = [],
    idx = { white: [], black: [] },
    first = new Map();
  for (const k of keys) {
    const h = k.black ? 0.024 : 0.02,
      y1 = k.black ? y + 0.012 : y,
      z1 = k.black ? front - 0.082 : front - 0.03,
      d = k.black ? 0.088 : 0.142,
      X = [k.x - k.w / 2, k.x + k.w / 2],
      Y = [y1 - h, y1],
      Z = [z1 - d, z1],
      L = idx[k.black ? 'black' : 'white'];
    first.set(k.midi, pos.length / 3);
    const f = (a, b, c, e, n) => {
      const q = pos.length / 3;
      for (const p of [a, b, c, e]) {
        pos.push(...p);
        nor.push(...n);
      }
      L.push(q, q + 1, q + 2, q, q + 2, q + 3);
    };
    f([X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]], [0, 1, 0]);
    f([X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], [0, 0, 1]);
    f([X[0], Y[0], Z[0]], [X[0], Y[0], Z[1]], [X[0], Y[1], Z[1]], [X[0], Y[1], Z[0]], [-1, 0, 0]);
    f([X[1], Y[0], Z[1]], [X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [1, 0, 0]);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx, first };
}
