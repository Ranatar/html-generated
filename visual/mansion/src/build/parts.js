// Архитектурные детали, общие для оболочки и комнат. Локальная система «at стены»: x — вдоль стены, y — вверх, z — от стены в комнату.

/** Балясина высотой h. */
export function baluster(M, h, k = 1, seg = 7) {
  const p = [
    [0.022, 0], [0.022, 0.08], [0.012, 0.11], [0.02, 0.2], [0.027, 0.32], [0.016, 0.55], [0.011, 0.8], [0.018, 0.86],
    [0.018, 1],
  ];
  M.lathe(
    p.map(([r, y]) => [r * k, y * h]),
    seg
  );
}
/** Поручень вдоль ломаной точек (низ поручня — точки). */
export function handrail(M, pts) {
  M.mat('woodDark').tube(
    pts.map(p => [p[0], p[1] + 0.03, p[2]]),
    0.034,
    10
  );
}

/** Ограждение галереи по отрезку в плане. */
export function balustrade(M, a, b, y, h = 0.95, gap = 0.15) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(L / gap));
  M.mat('trim');
  for (let i = 1; i < n; i++) {
    const t = i / n;
    M.at(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, 0, () => baluster(M, h));
  }
  handrail(M, [
    [a[0], y + h, a[1]],
    [(a[0] + b[0]) / 2, y + h, (a[1] + b[1]) / 2],
    [b[0], y + h, b[1]],
  ]);
}
export function newel(M, x, y, z, h = 1.08, ball = true) {
  M.at(x, y, z, 0, () => {
    M.mat('woodDark').box(0.15, 0.16, 0.15);
    M.box(0.115, h - 0.24, 0.115, 0, 0.16, 0, 'lrkf');
    M.box(0.15, 0.08, 0.15, 0, h - 0.08, 0);
    if (ball) {
      M.mat('gold').lathe([[0.05, 0], [0.05, 0.012], [0.024, 0.024], [0.024, 0.04]], 18, 0, h, 0);
      M.ball(0.07, 20, 0, h + 0.1, 0);
    }
  });
}
/** Каменная балюстрада террасы. */
export function stoneBalustrade(M, a, b, y, h = 0.9) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  M.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, ry, () => {
    M.mat('limestone').box(L, 0.12, 0.26);
    M.box(L, 0.12, 0.3, 0, h - 0.12, 0);
    for (const s of [-1, 1]) M.box(0.34, h + 0.06, 0.34, (s * L) / 2, 0, 0);
    const n = Math.round(L / 0.27);
    for (let i = 1; i < n; i++) M.at(-L / 2 + (L * i) / n, 0.12, 0, 0, () => baluster(M, h - 0.24, 3, 8));
  });
}
/** Филёнчатая плоскость: рамка-молдинг прямоугольником в плоскости стены. */
export function panelFrame(M, x0, y0, x1, y1, z, w = 0.045, t = 0.018) {
  const P = [[0, 0], [w * 0.35, t], [w * 0.7, t * 0.75], [w, 0]];
  const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
    sx = [1, -1, -1, 1],
    sy = [1, 1, -1, -1];
  for (let e = 0; e < 4; e++)
    for (let k = 0; k + 1 < P.length; k++) {
      const f = (e + 1) % 4,
        q = (i, o, h) => [ring[i][0] + sx[i] * o, ring[i][1] + sy[i] * o, z + h];
      M.quad(
        q(e, P[k][0], P[k][1]),
        q(f, P[k][0], P[k][1]),
        q(f, P[k + 1][0], P[k + 1][1]),
        q(e, P[k + 1][0], P[k + 1][1]),
        0.8
      );
    }
}
/** Дверное полотно w × h, петля в начале координат, полотно тянется по +x, толщина по z от 0 до −t. */
export function leaf(M, w, h, mat = 'trim', glazed = false, knob = 1) {
  const t = 0.045;
  M.mat(mat);
  if (glazed) {
    M.box(0.11, h, t, 0.055, 0, -t / 2);
    M.box(0.11, h, t, w - 0.055, 0, -t / 2);
    M.box(w - 0.22, 0.32, t, w / 2, 0, -t / 2);
    M.box(w - 0.22, 0.12, t, w / 2, h - 0.12, -t / 2);
    for (let i = 1; i < 4; i++) M.box(w - 0.22, 0.03, 0.03, w / 2, 0.32 + ((h - 0.44) * i) / 4, -t / 2);
    M.mat('pane').pane(w - 0.22, h - 0.44, 0.006, w / 2, 0.32, -t / 2, 1, 4);
    M.mat(mat);
  } else {
    M.box(w, h, t, w / 2, 0, -t / 2);
    const rows = [[0.14, h * 0.3], [h * 0.34, h * 0.62], [h * 0.66, h - 0.13]],
      m = 0.11;
    for (const [a, b] of rows) {
      panelFrame(M, m, a, w - m, b, 0);
      M.at(w, 0, -t, Math.PI, () => panelFrame(M, m, a, w - m, b, 0));
    }
  }
  M.mat('gold');
  for (const [z, s] of [[0, 1], [-t, -1]])
    M.at(w - 0.065, h * 0.42, z, 0, () => {
      M.tilt(0, (s * Math.PI) / 2, () =>
        M.lathe(
          [
            [0, 0], [0.032, 0], [0.03, 0.008], [0.011, 0.014], [0.011, 0.04], [0.028, 0.055], [0.03, 0.07],
            [0.016, 0.085], [0, 0.087],
          ],
          12
        )
      );
    });
}
/** Наличник вокруг проёма w × h от пола (или с нижней доской для окна). */
export function casing(M, w, h, y0 = 0, full = false, cw = 0.12) {
  const t = 0.028,
    H = h + (full ? 0 : 0);
  for (const s of [-1, 1]) {
    M.box(cw, H, t, s * (w / 2 + cw / 2), y0, t / 2, 'lrf');
    M.box(0.03, H, t + 0.014, s * (w / 2 + cw - 0.015), y0, (t + 0.014) / 2, 'lrf');
  }
  M.box(w + 2 * cw, cw, t, 0, y0 + H, t / 2, 'lrtf');
  M.box(w + 2 * cw + 0.06, 0.035, t + 0.03, 0, y0 + H + cw, (t + 0.03) / 2);
}
/** Люстра: кованые изогнутые рожки сходятся в центральной чаше. r — вылет, arms — число рожков. drop — длина цепи. */
export function chandelier(M, r, arms, drop) {
  M.mat('gold').cyl(0.075, 0.05, 0.035, 14, 0, -0.035, 0);
  M.tube([[0, -0.03, 0], [0, -drop / 2, 0], [0, -drop, 0]], 0.011, 6);
  const y = -drop;
  M.lathe(
    [
      [0, -0.42], [0.03, -0.41], [0.055, -0.36], [0.03, -0.31], [0.1, -0.24], [0.13, -0.17], [0.05, -0.1],
      [0.035, 0.02], [0.06, 0.08], [0.02, 0.14], [0, 0.15],
    ],
    16,
    0,
    y,
    0
  );
  for (let i = 0; i < arms; i++)
    M.at(0, y, 0, (i / arms) * Math.PI * 2, () => {
      const pts = [];
      for (let k = 0; k <= 9; k++) {
        const t = k / 9;
        pts.push([0, -0.2 - 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.2 * t * t, 0.08 + (r - 0.08) * t]);
      }
      M.mat('gold').tube(pts, 0.012, 6);
      const e = pts[9];
      M.lathe(
        [[0, 0], [0.05, 0.012], [0.055, 0.025], [0.02, 0.03], [0.016, 0.05], [0, 0.05]],
        10,
        e[0],
        e[1],
        e[2]
      );
      M.mat('porcelain').cyl(0.012, 0.012, 0.075, 8, e[0], e[1] + 0.045, e[2]);
      M.mat('bulb').lathe(
        [[0, 0], [0.014, 0.014], [0.016, 0.03], [0.006, 0.055], [0, 0.066]],
        8,
        e[0],
        e[1] + 0.12,
        e[2]
      );
      M.mat('crystal');
      for (const [q, d] of [[0.55, 0.05], [0.8, 0.05], [1, 0.03]]) {
        const p = pts[Math.round(q * 9)];
        M.lathe(
          [[0, -0.07], [0.014, -0.045], [0, 0]],
          6,
          p[0],
          p[1] - d + 0.02,
          p[2]
        );
      }
    });
  M.mat('crystal').lathe([[0, -0.1], [0.026, -0.05], [0.012, 0]], 8, 0, y - 0.42, 0);
}
/** Картина или зеркало в раме: полотно лежит в глубине рамы, рама не закрывает его. */
export function framed(M, w, h, mat, frame = 'gold', fw = 0.09) {
  const b = [[0, 0], [0, 0.035], [fw * 0.3, 0.06], [fw * 0.65, 0.04], [fw * 0.8, 0.045], [fw, 0.018], [fw, 0]];
  M.mat(frame);
  const W = w / 2 + fw,
    H = h / 2 + fw,
    ring = [[-W, -H], [W, -H], [W, H], [-W, H]],
    sx = [1, -1, -1, 1],
    sy = [1, 1, -1, -1];
  for (let e = 0; e < 4; e++)
    for (let k = 0; k + 1 < b.length; k++) {
      const f = (e + 1) % 4,
        q = (i, o, z) => [ring[i][0] + sx[i] * o, ring[i][1] + sy[i] * o, z];
      M.quad(
        q(e, b[k][0], b[k][1]),
        q(f, b[k][0], b[k][1]),
        q(f, b[k + 1][0], b[k + 1][1]),
        q(e, b[k + 1][0], b[k + 1][1]),
        0.5
      );
    }
  // UV полотна — ровно одна картина на раму
  M.mat(mat);
  const B = M.batch(),
    k = B.uv.length;
  M.grid([-w / 2, -h / 2, 0.012], [1, 0, 0], [0, 1, 0], M.cuts(0, w), M.cuts(0, h));
  for (let i = k; i < B.uv.length; i += 2) {
    B.uv[i] /= w;
    B.uv[i + 1] /= h;
  }
}
/** Занавеси по сторонам окна шириной w: полотно от y = 0 до h, складки. */
export function curtains(M, w, h, z = 0.13, cloth = 'curtain') {
  M.mat('gold').tube([[-w / 2 - 0.5, h + 0.03, z], [0, h + 0.03, z], [w / 2 + 0.5, h + 0.03, z]], 0.016, 8);
  for (const s of [-1, 1]) {
    M.ball(0.035, 10, s * (w / 2 + 0.53), h + 0.03, z);
  }
  M.mat(cloth);
  for (const s of [-1, 1])
    M.surface(
      (a, t) => {
        // подхват на высоте ~1/3: полотно стянуто к стене
        const tie = Math.exp(-(((t * h - h * 0.36) / 0.42) ** 2)),
          wd = 0.55 * (1 - 0.5 * tie),
          u = s > 0 ? a : 1 - a;
        return [
          s * (w / 2 + 0.46 - (1 - u) * wd),
          0.02 + t * h,
          z + 0.032 * Math.sin(u * 6 * 2 * Math.PI) * (1 - 0.35 * tie) + 0.01 * Math.sin(u * 23 + t * 5),
        ];
      },
      44,
      9,
      0.6,
      h
    );
  for (const s of [-1, 1]) M.mat('gold').at(s * (w / 2 + 0.3), h * 0.36, z, 0, () => M.box(0.34, 0.05, 0.13));
}
