// Шахматы: правила целиком и небольшой соперник. Доска — 64 клетки, a1 = 0, h8 = 63; белые положительны.
// 1 пешка, 2 конь, 3 слон, 4 ладья, 5 ферзь, 6 король. Ход — { from, to, promo }.
const N = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
  B = [[1, 1], [1, -1], [-1, -1], [-1, 1]],
  R = [[1, 0], [-1, 0], [0, 1], [0, -1]],
  K = [...B, ...R];
const SYM = ' PNBRQK',
  COST = [0, 100, 320, 330, 500, 900, 0],
  on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  square = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1);
export function parse(fen) {
  const [p, s, c, e, h] = fen.split(' '),
    b = new Int8Array(64);
  p.split('/').forEach((row, k) => {
    let f = 0;
    for (const q of row) {
      if (q >= '1' && q <= '8') f += +q;
      else {
        const v = SYM.indexOf(q.toUpperCase());
        b[(7 - k) * 8 + f++] = q === q.toUpperCase() ? v : -v;
      }
    }
  });
  return {
    b,
    side: s === 'w' ? 1 : -1,
    castle:
      (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0),
    ep: e === '-' ? -1 : 'abcdefgh'.indexOf(e[0]) + 8 * (+e[1] - 1),
    half: +h || 0,
  };
}
export function fen(s) {
  let o = '';
  for (let r = 7; r >= 0; r--) {
    let n = 0;
    for (let f = 0; f < 8; f++) {
      const v = s.b[r * 8 + f];
      if (!v) {
        n++;
        continue;
      }
      if (n) o += n;
      n = 0;
      o += v > 0 ? SYM[v] : SYM[-v].toLowerCase();
    }
    if (n) o += n;
    if (r) o += '/';
  }
  const c = 'KQkq'
    .split('')
    .filter((_, i) => (s.castle >> i) & 1)
    .join('');
  return `${o} ${s.side > 0 ? 'w' : 'b'} ${c || '-'} ${s.ep < 0 ? '-' : square(s.ep)} ${s.half} 1`;
}
/** Бьёт ли сторона by клетку i. */
export function attacked(b, i, by) {
  const f = i & 7,
    r = i >> 3;
  for (const d of [-1, 1]) if (on(f + d, r - by) && b[(r - by) * 8 + f + d] === by) return true;
  for (const [x, y] of N) if (on(f + x, r + y) && b[(r + y) * 8 + f + x] === 2 * by) return true;
  for (const [x, y] of K) if (on(f + x, r + y) && b[(r + y) * 8 + f + x] === 6 * by) return true;
  for (const [set, t] of [[B, 3], [R, 4]])
    for (const [x, y] of set)
      for (let a = f + x, c = r + y; on(a, c); a += x, c += y) {
        const v = b[c * 8 + a];
        if (v) {
          if (v === t * by || v === 5 * by) return true;
          break;
        }
      }
  return false;
}
export const inCheck = (s, side = s.side) => attacked(s.b, s.b.indexOf(6 * side), -side);
export function make(s, m) {
  const b = s.b.slice(),
    v = b[m.from],
    t = Math.abs(v),
    cap = b[m.to];
  b[m.to] = m.promo ? m.promo * s.side : v;
  b[m.from] = 0;
  let ep = -1,
    castle = s.castle;
  if (t === 1) {
    if (m.to === s.ep) b[m.to - 8 * s.side] = 0;
    if (Math.abs(m.to - m.from) === 16) ep = (m.from + m.to) / 2;
  }
  if (t === 6 && Math.abs(m.to - m.from) === 2) {
    const k = m.to > m.from;
    b[m.to + (k ? 1 : -2)] = 0;
    b[m.to + (k ? -1 : 1)] = 4 * s.side;
  }
  for (const [q, bit] of [[4, 3], [60, 12], [0, 2], [7, 1], [56, 8], [63, 4]])
    if (m.from === q || m.to === q) castle &= ~bit;
  return { b, side: -s.side, castle, ep, half: t === 1 || cap ? 0 : s.half + 1 };
}
function pseudo(s, caps = false) {
  const b = s.b,
    w = s.side,
    out = [],
    put = (from, to) => {
      const r = to >> 3;
      if (Math.abs(b[from]) === 1 && (r === 0 || r === 7))
        for (const p of caps ? [5] : [5, 4, 3, 2]) out.push({ from, to, promo: p });
      else out.push({ from, to });
    };
  for (let i = 0; i < 64; i++) {
    const v = b[i] * w;
    if (v <= 0) continue;
    const f = i & 7,
      r = i >> 3;
    if (v === 1) {
      const n = i + 8 * w;
      if (!b[n] && (!caps || (n >> 3) % 7 === 0)) {
        put(i, n);
        if (!caps && r === (w > 0 ? 1 : 6) && !b[n + 8 * w]) put(i, n + 8 * w);
      }
      for (const d of [-1, 1])
        if (on(f + d, r + w)) {
          const t = n + d;
          if (b[t] * w < 0 || t === s.ep) put(i, t);
        }
      continue;
    }
    const set = v === 2 ? N : v === 3 ? B : v === 4 ? R : K,
      far = v >= 3 && v <= 5;
    for (const [x, y] of set)
      for (let a = f + x, c = r + y; on(a, c); a += x, c += y) {
        const t = c * 8 + a,
          q = b[t] * w;
        if (q > 0) break;
        if (q < 0 || !caps) put(i, t);
        if (q < 0 || !far) break;
      }
    if (v === 6 && !caps) {
      const h = w > 0 ? 0 : 56,
        bit = w > 0 ? 1 : 4;
      if (i === h + 4 && !attacked(b, i, -w)) {
        if (s.castle & bit && !b[h + 5] && !b[h + 6] && !attacked(b, h + 5, -w)) put(i, h + 6);
        if (s.castle & (bit * 2) && !b[h + 3] && !b[h + 2] && !b[h + 1] && !attacked(b, h + 3, -w)) put(i, h + 2);
      }
    }
  }
  return out;
}
export const moves = s => pseudo(s).filter(m => !inCheck(make(s, m), s.side));
/** Итог позиции: '' — игра идёт, 'mate' — мат стороне хода, 'draw' — пат, 50 ходов или мало фигур. */
export function result(s) {
  if (!moves(s).length) return inCheck(s) ? 'mate' : 'draw';
  if (s.half >= 100) return 'draw';
  const v = [...s.b].map(Math.abs).filter(q => q && q !== 6);
  return v.length === 0 || (v.length === 1 && (v[0] === 2 || v[0] === 3)) ? 'draw' : '';
}
function score(s) {
  let e = 0,
    heavy = 0;
  for (let i = 0; i < 64; i++) heavy += Math.abs(s.b[i]) >= 2 && Math.abs(s.b[i]) < 6 ? COST[Math.abs(s.b[i])] : 0;
  for (let i = 0; i < 64; i++) {
    const v = s.b[i];
    if (!v) continue;
    const w = Math.sign(v),
      t = Math.abs(v),
      f = i & 7,
      r = w > 0 ? i >> 3 : 7 - (i >> 3),
      c = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs((i >> 3) - 3.5));
    let q = COST[t];
    if (t === 1) q += [0, 0, 4, 10, 22, 45, 80, 0][r] + (c > 2 ? 12 : 0);
    else if (t === 2) q += 13 * c - 22;
    else if (t === 3) q += 8 * c - 8 + (r === 0 ? -9 : 0);
    else if (t === 4) q += r === 6 ? 18 : 0;
    else if (t === 5) q += 3 * c;
    else q += heavy > 2600 ? (r === 0 ? (f > 5 || f < 3 ? 32 : 0) : -26 * r) : 12 * c;
    e += w * q;
  }
  return e * s.side;
}
const order = (s, L) =>
  L.map(m => [
    m,
    (s.b[m.to] ? 10 * COST[Math.abs(s.b[m.to])] - COST[Math.abs(s.b[m.from])] + 1e4 : 0) +
      (m.promo ? COST[m.promo] : 0),
  ])
    .sort((a, b) => b[1] - a[1])
    .map(q => q[0]);
/** Лучший ход: углубление до depth, не дольше ms. rnd — датчик для выбора между почти равными. */
export function think(s, { depth = 3, ms = 900, slack = 12, rnd = Math.random } = {}) {
  const t0 = Date.now();
  let nodes = 0,
    stop = false;
  const calm = (q, a, b, d) => {
    const e = score(q);
    if (e >= b || d === 0) return e;
    a = Math.max(a, e);
    for (const m of order(q, pseudo(q, true))) {
      if (q.b[m.to] * q.side === -6) return 9e5;
      const n = make(q, m);
      if (inCheck(n, q.side)) continue;
      const v = -calm(n, -b, -a, d - 1);
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return a;
  };
  const dive = (q, d, a, b, ply) => {
    if ((++nodes & 511) === 0 && Date.now() - t0 > ms) stop = true;
    if (stop) return 0;
    if (d === 0) return calm(q, a, b, 6);
    let any = false;
    for (const m of order(q, pseudo(q))) {
      const n = make(q, m);
      if (inCheck(n, q.side)) continue;
      any = true;
      const v = -dive(n, d - 1, -b, -a, ply + 1);
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return any ? a : inCheck(q) ? -1e6 + ply : 0;
  };
  let L = order(s, moves(s)).map(m => ({ m, v: 0 })),
    best = L[0];
  if (!best) return null;
  for (let d = 1; d <= depth; d++) {
    const got = [];
    let a = -1e9;
    for (const q of L) {
      const v = -dive(make(s, q.m), d - 1, -1e9, -(a - slack - 1), 1);
      if (stop) break;
      got.push({ m: q.m, v });
      if (v > a) a = v;
    }
    if (stop) break;
    L = got.sort((x, y) => y.v - x.v);
    best = L[0];
    if (best.v > 9e5) break;
  }
  const near = L.filter(q => q.v >= L[0].v - slack);
  return stop || best.v > 9e5 ? best.m : near[Math.floor(rnd() * near.length)].m;
}
/** Число листьев дерева ходов — проверка правил. */
export function perft(s, d) {
  if (d === 0) return 1;
  let n = 0;
  for (const m of moves(s)) n += perft(make(s, m), d - 1);
  return n;
}
