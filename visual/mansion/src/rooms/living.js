// Гостиная — образец качества для остальных комнат. Мебель собрана вокруг камина, проход от двери к окнам свободен.
import { spineBook } from './cases.js';
import { SPINE } from '../render/textures/books.js';
import { seeded } from '../build/mesher.js';
import { part } from '../build/parts-moving.js';
import { chandelier, framed, curtains, panelFrame } from '../build/parts.js';
import { softBox, rollArm, turnedLeg } from '../build/soft.js';
const T = Math.PI / 2;
const windowsOf = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T], [-12.05, 7.1, T]];

function cushion(M, mat, x, y, z, s = 0.44, ry = 0, lean = -0.28) {
  M.mat(mat).at(x, y, z, ry, () =>
    M.tilt(0, lean, () =>
      M.surface(
        (a, t) => {
          const u = a * 2 * Math.PI,
            v = (t - 0.5) * Math.PI,
            sq = q => Math.sign(q) * Math.abs(q) ** 0.45;
          return [
            (sq(Math.cos(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s) / 2,
            s / 2 + (sq(Math.sin(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s) / 2,
            Math.sin(v) * 0.075,
          ];
        },
        28,
        8,
        1.4,
        0.4
      )
    )
  );
}

export default {
  zone: 'living',
  text: 'Комната собрана вокруг камина, у южных окон стоит рояль. Солнце входит с запада после полудня, вечером главный свет — огонь и люстра.',
  items: [
    { id: 'fireplace', title: 'Камин', type: 'fireplace', x: -11.75, z: 4.5, ry: T, w: 2.2, d: 0.6, h: 3.3 },
    { id: 'hearth', type: 'hearth', x: -11.2, z: 4.5, ry: T, w: 1.9, d: 0.5, h: 0.03, solid: false },
    {
      id: 'overmantel',
      title: 'Зеркало над камином',
      type: 'mirror',
      x: -11.42,
      z: 4.5,
      y: 1.5,
      ry: T,
      w: 1.3,
      d: 0.08,
      h: 1.45,
      solid: false,
    },
    { id: 'living-rug', title: 'Ковёр', type: 'rug', x: -9.35, z: 4.5, ry: T, w: 4.4, d: 3.4, h: 0.012, solid: false },
    { id: 'sofa', title: 'Диван', type: 'sofa', x: -8.0, z: 4.5, ry: -T, w: 2.3, d: 0.95, h: 0.86 },
    { id: 'armchair-n', title: 'Кресло', type: 'armchair', x: -9.75, z: 2.45, ry: -0.35, w: 0.84, d: 0.86, h: 1.02 },
    {
      id: 'armchair-s',
      title: 'Кресло',
      type: 'armchair',
      x: -9.75,
      z: 6.55,
      ry: Math.PI + 0.35,
      w: 0.84,
      d: 0.86,
      h: 1.02,
    },
    { id: 'coffee-table', title: 'Столик с книгами', type: 'table', x: -9.5, z: 4.5, ry: T, w: 1.2, d: 0.7, h: 0.44 },
    { id: 'bookcase', title: 'Книжный шкаф', type: 'bookcase', x: -8.6, z: 0.3, w: 2.6, d: 0.38, h: 2.75 },
    { id: 'lamp-table', title: 'Лампа', type: 'lamptable', x: -8.05, z: 6.1, w: 0.5, d: 0.5, h: 1.3 },
    { id: 'living-desk', title: 'Письменный стол', type: 'desk', x: -4.12, z: 2.2, ry: -T, w: 1.3, d: 0.6, h: 0.78 },
    { id: 'desk-chair', title: 'Стул у стола', type: 'chair', x: -4.78, z: 2.2, ry: T, w: 0.46, d: 0.5, h: 0.94 },
    {
      id: 'sofa-table',
      title: 'Консоль за диваном',
      type: 'sofatable',
      x: -7.24,
      z: 4.5,
      ry: T,
      w: 1.7,
      d: 0.36,
      h: 0.76,
    },
    { id: 'piano', title: 'Рояль', type: 'piano', x: -6.75, z: 7.4, ry: T, w: 1.48, d: 1.7, h: 1.0 },
    { id: 'piano-bench', title: 'Банкетка', type: 'pianobench', x: -5.45, z: 7.4, ry: T, w: 0.76, d: 0.36, h: 0.5 },
    { id: 'living-globe', title: 'Глобус', type: 'globe', x: -6.75, z: 0.62, w: 0.62, d: 0.62, h: 1.05, round: true },
    {
      id: 'living-art-south',
      title: 'Вечерние холмы',
      type: 'artb',
      x: -7.9,
      z: 8.89,
      y: 1.3,
      ry: Math.PI,
      w: 1.2,
      d: 0.07,
      h: 0.9,
    },
    { id: 'living-art', title: 'Пейзаж', type: 'art', x: -3.74, z: 2.2, y: 1.2, ry: -T, w: 1.5, d: 0.07, h: 1.1 },
    { id: 'living-olive', title: 'Олива в кадке', type: 'olive', x: -4.3, z: 8.35, w: 0.7, d: 0.7, h: 2.0 },
    {
      id: 'living-chandelier',
      title: 'Люстра',
      type: 'chandelier',
      x: -8.6,
      z: 4.5,
      y: 2.0,
      w: 1.1,
      d: 1.1,
      h: 1.3,
      solid: false,
    },
    { id: 'living-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
    { id: 'living-panels', type: 'panels', x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false },
  ],
  build: {
    // Настоящая топка: полость с кладкой, портал вокруг неё, выступ дымохода до потолка.
    fireplace(M) {
      const w = 2.2,
        d = 0.6,
        H = 3.3,
        ow = 1.0,
        oh = 0.86,
        fz = d / 2,
        bz = fz - 0.48;
      M.mat('wallLiving');
      const us = M.cuts(-w / 2, w / 2, [-ow / 2, ow / 2]),
        vs = M.cuts(0, H, [oh]);
      M.grid([0, 0, fz], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(u) < ow / 2 && v < oh);
      for (const s of [-1, 1]) M.box(0.0001, H, d, (s * w) / 2, 0, 0, s > 0 ? 'r' : 'l');
      M.mat('soot');
      const e = 0.36;
      M.quad([-ow / 2, 0, fz], [-e, 0, bz], [-e, oh + 0.25, bz], [-ow / 2, oh, fz], 0.12);
      M.quad([e, 0, bz], [ow / 2, 0, fz], [ow / 2, oh, fz], [e, oh + 0.25, bz], 0.12);
      M.quad([-e, 0, bz], [e, 0, bz], [e, oh + 0.25, bz], [-e, oh + 0.25, bz], 0.12);
      M.quad([-ow / 2, 0.012, fz], [ow / 2, 0.012, fz], [e, 0.012, bz], [-e, 0.012, bz], 0.12);
      M.quad([-e, oh + 0.25, bz], [e, oh + 0.25, bz], [ow / 2, oh, fz], [-ow / 2, oh, fz], 0.12);
      // портал
      M.mat('marble');
      for (const s of [-1, 1]) {
        M.box(0.26, 0.14, 0.13, s * 0.66, 0, fz + 0.065);
        M.box(0.21, 0.88, 0.1, s * 0.66, 0.14, fz + 0.05);
        M.box(0.26, 0.1, 0.14, s * 0.66, 1.02, fz + 0.07);
        panelAt(M, s * 0.66, fz + 0.1);
        M.box(0.055, oh, 0.05, s * (ow / 2 + 0.0275), 0, fz + 0.025);
      }
      M.box(1.13, 0.055, 0.05, 0, oh, fz + 0.025);
      M.box(1.58, 0.2, 0.11, 0, 1.0 - 0.085, fz + 0.055, 'f');
      M.box(1.58, 0.2, 0.11, 0, 0.94, fz + 0.055);
      M.mat('gold').at(0, 1.04, fz + 0.11, 0, () =>
        M.tilt(0, T, () =>
          M.lathe([[0, 0], [0.07, 0], [0.075, 0.012], [0.05, 0.02], [0.03, 0.03], [0, 0.034]], 20)
        )
      );
      M.mat('marble').molding(
        [[0, 1.14], [0.04, 1.14], [0.05, 1.17], [0.1, 1.19], [0.13, 1.215], [0.16, 1.22], [0.16, 1.265], [0, 1.265]],
        [[-0.79, fz], [-0.79, fz + 0.11], [0.79, fz + 0.11], [0.79, fz]],
        0, false, 0.3
      );
      M.box(1.58, 0.002, 0.11, 0, 1.263, fz + 0.055, 't');
      // решётка, поленья, угли
      M.at(0, 0, fz - 0.24, 0, () => {
        M.mat('iron');
        for (const s of [-1, 1]) {
          M.tube([[s * 0.24, 0.02, 0.16], [s * 0.24, 0.1, 0.13], [s * 0.24, 0.1, -0.16]], 0.012, 6);
          M.lathe([[0.012, 0], [0.012, 0.22], [0.03, 0.25], [0, 0.28]], 8, s * 0.24, 0.02, 0.17);
        }
        for (let i = 0; i < 6; i++)
          M.tube(
            [[-0.26, 0.1, -0.12 + i * 0.045], [0, 0.095, -0.12 + i * 0.045], [0.26, 0.1, -0.12 + i * 0.045]],
            0.007, 5
          );
        M.mat('bark');
        for (const [x0, z0, x1, z1, y, r] of [
          [-0.3, -0.06, 0.28, -0.02, 0.15, 0.048], [-0.27, 0.07, 0.3, 0.04, 0.15, 0.045],
          [-0.2, -0.02, 0.24, 0.05, 0.235, 0.042],
        ])
          M.tube(
            [
              [x0, y, z0],
              [x0 * 0.5 + x1 * 0.5, y + 0.008, (z0 + z1) / 2],
              [x1, y, z1],
            ],
            [r, r * 1.08, r * 0.94],
            9
          );
        M.mat('ember');
        const rnd = seeded(7);
        for (let i = 0; i < 26; i++)
          M.ball(0.016 + rnd() * 0.02, 6, (rnd() - 0.5) * 0.46, 0.1 + rnd() * 0.03, (rnd() - 0.5) * 0.2, 0.6);
      });
      // на полке
      for (const s of [-1, 1]) {
        M.mat('gold').lathe(
          [[0, 0], [0.055, 0], [0.05, 0.015], [0.014, 0.035], [0.02, 0.1], [0.011, 0.16], [0.028, 0.2], [0, 0.2]],
          14, s * 0.62, 1.265, fz + 0.04
        );
        M.mat('paper').cyl(0.011, 0.01, 0.16, 8, s * 0.62, 1.465, fz + 0.04);
      }
      M.mat('cobalt').lathe(
        [[0, 0], [0.035, 0], [0.07, 0.06], [0.06, 0.13], [0.025, 0.17], [0.032, 0.19], [0, 0.18]],
        16, -0.36, 1.265, fz + 0.04
      );
    },
    hearth(M, it) {
      M.mat('marbleBand').box(it.w, 0.03, it.d);
    },
    mirror(M, it) {
      M.at(0, it.h / 2, -0.04, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'mirror'));
    },
    art(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'painting'));
    },
    rug(M, it) {
      const k = M.mat('rug').batch(),
        a = k.uv.length;
      M.box(it.w, 0.012, it.d, 0, 0, 0, 'lrtkf');
      for (let i = a; i < k.uv.length; i += 2) {
        k.uv[i] /= it.w;
        k.uv[i + 1] /= it.d;
      }
    },
    // Диван: обитое основание с кантом, три подушки сиденья, спинка с пологим «верблюжьим» верхом и подушками,
    // подлокотники-валики с розеткой на торце, точёные ножки. it.tuft — стёжка с пуговицами (кожаный в кабинете).
    sofa(M, it = {}) {
      for (const x of [-1.02, 1.02]) for (const z of [-0.36, 0.36]) turnedLeg(M, x, z, 0.11);
      const tuft = it.tuft;
      M.mat('linen');
      softBox(M, 2.2, 0.22, 0.86, 0, 0.1, 0, { round: 0.18, belly: 0.03, pipe: 'linen', seed: 3 });
      if (!tuft)
        for (const k of [-1, 0, 1])
          softBox(M.mat('linen'), 0.65, 0.15, 0.66, k * 0.67, 0.31, 0.085, {
            round: 0.32,
            crown: 0.025,
            sag: 0.012,
            belly: 0.04,
            wrinkle: 0.005,
            pipe: 'linen',
            pipeLow: true,
            seed: 5 + k,
          });
      else
        softBox(M.mat('linen'), 2.0, 0.14, 0.66, 0, 0.31, 0.085, {
          round: 0.22,
          crown: 0.02,
          sag: 0.008,
          belly: 0.03,
          pipe: 'linen',
          seed: 9,
        });
      M.at(0, 0.3, -0.33, 0, () =>
        M.tilt(0, -0.14, () => {
          softBox(M.mat('linen'), 2.12, 0.56, 0.2, 0, 0, 0, {
            round: 0.25,
            arch: xn => 0.05 * Math.cos((xn * Math.PI) / 2) ** 2,
            pipe: 'linen',
            tuft: tuft ? [9, 4, 0.05, 'linen'] : null,
            seed: 11,
          });
          if (!tuft)
            for (const k of [-1, 0, 1])
              softBox(M.mat('linen'), 0.64, 0.42, 0.15, k * 0.65, 0.12, 0.13, {
                round: 0.42,
                crown: 0.02,
                belly: 0.07,
                wrinkle: 0.006,
                pipe: 'linen',
                pipeLow: true,
                seed: 15 + k,
              });
        })
      );
      for (const sd of [-1, 1]) {
        softBox(M.mat('linen'), 0.18, 0.34, 0.86, sd * 1.03, 0.2, 0, {
          round: 0.25,
          tuft: tuft ? [2, 3, 0.02, 'linen'] : null,
          seed: 20 + sd,
        });
        M.mat('linen');
        rollArm(M, sd * 1.05, 0.56, 0, 0.87, 0.105, tuft ? 'linen' : 'woodDark', sd);
      }
      cushion(M, 'velvetBlue', -0.72, 0.47, 0.03, 0.44, 0.25);
      cushion(M, 'velvetRed', 0.7, 0.47, 0.03, 0.42, -0.3);
    },
    // Кресло; it.type === 'wing' — с «ушами» по бокам спинки (библиотека).
    armchair(M, it = {}) {
      for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) turnedLeg(M, x, z, 0.14);
      M.mat('velvetBlue');
      softBox(M, 0.78, 0.18, 0.78, 0, 0.13, 0, { round: 0.18, belly: 0.03, pipe: 'velvetBlue', seed: 31 });
      softBox(M.mat('velvetBlue'), 0.55, 0.17, 0.62, 0, 0.3, 0.07, {
        round: 0.32,
        crown: 0.03,
        sag: 0.012,
        belly: 0.05,
        wrinkle: 0.005,
        pipe: 'velvetBlue',
        pipeLow: true,
        seed: 33,
      });
      const wing = it.type === 'wing';
      M.at(0, 0.32, -0.3, 0, () =>
        M.tilt(0, -0.17, () => {
          softBox(M.mat('velvetBlue'), 0.72, wing ? 0.78 : 0.68, 0.17, 0, 0, 0, {
            round: 0.28,
            arch: xn => (wing ? 0.06 : 0.04) * Math.cos((xn * Math.PI) / 2),
            pipe: 'velvetBlue',
            seed: 35,
          });
          softBox(M.mat('velvetBlue'), 0.52, 0.5, 0.11, 0, 0.12, 0.1, {
            round: 0.45,
            crown: 0.015,
            belly: 0.06,
            wrinkle: 0.005,
            seed: 37,
          });
          if (wing)
            for (const sd of [-1, 1])
              M.at(sd * 0.33, 0.36, 0.1, -sd * 0.22, () =>
                softBox(M.mat('velvetBlue'), 0.1, 0.44, 0.3, 0, 0, 0, {
                  round: 0.3,
                  arch: zn => 0,
                  belly: 0.04,
                  pipe: 'velvetBlue',
                  seed: 40 + sd,
                })
              );
        })
      );
      for (const sd of [-1, 1]) {
        softBox(M.mat('velvetBlue'), 0.14, 0.34, 0.74, sd * 0.335, 0.22, 0.02, { round: 0.25, seed: 44 + sd });
        M.mat('velvetBlue');
        rollArm(M, sd * 0.345, 0.57, 0.02, 0.75, 0.085, 'woodDark', sd);
      }
    },
    table(M) {
      M.mat('marble').rbox(1.2, 0.035, 0.7, 0.014, 0, 0.405, 0);
      M.mat('woodDark').box(1.06, 0.07, 0.56, 0, 0.335, 0);
      for (const x of [-0.48, 0.48])
        for (const z of [-0.23, 0.23])
          M.lathe([[0.014, 0], [0.018, 0.03], [0.03, 0.25], [0.03, 0.335]], 8, x, 0, z);
      M.at(-0.28, 0.44, 0.04, 0.3, () => {
        book(M, 'book1', 0.3, 0.035, 0.21);
        M.at(0.01, 0.035, 0, -0.2, () => book(M, 'book2', 0.27, 0.03, 0.19));
        M.at(0, 0.065, 0, 0.25, () => book(M, 'book5', 0.24, 0.025, 0.17));
      });
      M.at(0.3, 0.44, 0, 0, () => {
        M.mat('porcelain').lathe(
          [[0, 0], [0.05, 0], [0.055, 0.015], [0.13, 0.05], [0.155, 0.075], [0.15, 0.075], [0.12, 0.05], [0, 0.025]],
          24
        );
        const r = seeded(3);
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4,
            q = i ? 0.07 : 0;
          M.mat(i % 3 ? 'petalA' : 'leafOlive');
          M.mat(i % 3 ? 'petalA' : 'curtain').ball(
            0.036 + r() * 0.006,
            10,
            Math.cos(a) * q,
            0.075 + (i ? 0 : 0.03),
            Math.sin(a) * q
          );
        }
      });
    },
    // Открытый шкаф: стойки, полки, задник и книги, стоящие в полости.
    bookcase(M, it) {
      const w = it.w,
        h = it.h,
        d = it.d,
        t = 0.04,
        r = seeded(41),
        n = 3,
        bw = (w - t * (n + 1)) / n;
      M.mat('wood').box(w - 0.06, 0.1, d - 0.05, 0, 0, -0.01);
      M.box(w, h - 0.22, 0.012, 0, 0.1, -d / 2 + 0.006, 'f');
      for (let i = 0; i <= n; i++) M.box(t, h - 0.22, d, -w / 2 + t / 2 + i * (bw + t), 0.1, 0);
      M.molding(
        [[0, 0], [0.012, 0], [0.012, 0.03], [0.05, 0.075], [0.05, 0.1], [0.07, 0.12], [0, 0.12]],
        [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]],
        h - 0.12, false, 0.5
      );
      M.box(w, 0.002, d, 0, h - 0.002, 0, 't');
      const shelves = [0.1, 0.62, 1.03, 1.42, 1.8, 2.16, h - 0.16];
      for (const y of shelves) M.box(w - 2 * t, 0.03, d - 0.02, 0, y, -0.005);
      let last = -1;
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 6; k++) {
          const x0 = -w / 2 + t + i * (bw + t),
            y = shelves[k] + 0.03,
            room = shelves[k + 1] - y - 0.03;
          let x = x0 + 0.015;
          const end = x0 + bw * (r() < 0.3 ? 0.62 : 0.97);
          while (x < end) {
            const th = 0.018 + r() * 0.03,
              bh = room * (0.68 + r() * 0.3),
              dp = 0.17 + r() * 0.07;
            if (x + th > x0 + bw) break;
            const back = r() < 0.4 ? 0.003 + r() * 0.012 : 0;
            let cell = Math.floor(r() * SPINE.singles);
            if (cell === last) cell = (cell + 11) % SPINE.singles;
            last = cell;
            spineBook(M, x + th / 2, y, -d / 2 + 0.05 + dp - back, th * 0.94, bh, dp, cell, true);
            x += th;
          }
          if (end < x0 + bw * 0.9) {
            const c = x0 + bw * 0.83;
            M.at(c, y, 0, 0, () =>
              (k + i) % 2
                ? M.mat('cobalt').lathe([[0, 0], [0.04, 0], [0.065, 0.07], [0.03, 0.16], [0.04, 0.18], [0, 0.17]], 14)
                : book(M, 'book4', 0.15, 0.04, 0.2)
            );
          }
        }
    },
    lamptable(M) {
      M.mat('woodDark').cyl(0.25, 0.25, 0.03, 24, 0, 0.57, 0);
      M.lathe([[0.03, 0.05], [0.022, 0.2], [0.04, 0.35], [0.02, 0.5], [0.05, 0.57]], 12);
      M.lathe([[0, 0], [0.16, 0], [0.15, 0.025], [0.04, 0.06], [0, 0.06]], 16);
      M.at(0, 0.6, 0, 0, () => {
        M.mat('cobalt').lathe(
          [[0, 0], [0.06, 0], [0.06, 0.015], [0.09, 0.1], [0.07, 0.2], [0.025, 0.27], [0.02, 0.29], [0, 0.29]],
          18
        );
        M.mat('gold').cyl(0.008, 0.008, 0.18, 6, 0, 0.29, 0);
        M.mat('shade').lathe([[0.2, 0.4], [0.13, 0.66]], 24);
        M.mat('bulb').ball(0.03, 10, 0, 0.5, 0);
      });
    },
    desk(M) {
      M.mat('woodDark').rbox(1.3, 0.03, 0.6, 0.01, 0, 0.75, 0);
      M.box(1.2, 0.12, 0.5, 0, 0.63, 0);
      for (const x of [-0.55, 0.55])
        for (const z of [-0.2, 0.2])
          M.lathe([[0.013, 0], [0.018, 0.04], [0.026, 0.63]], 8, x, 0, z);
      M.mat('gold');
      for (const x of [-0.4, 0, 0.4]) {
        M.mat('wood').box(0.36, 0.08, 0.012, x, 0.65, 0.256);
        M.mat('gold').ball(0.011, 8, x, 0.69, 0.27);
      }
      M.at(-0.05, 0.78, 0.06, 0.12, () => {
        M.mat('paper').box(0.3, 0.004, 0.21);
        M.at(0.02, 0.004, 0.01, 0.2, () => M.box(0.3, 0.003, 0.21));
      });
      M.at(0.42, 0.78, -0.1, 0.2, () => {
        book(M, 'book3', 0.24, 0.04, 0.17);
        M.at(0, 0.04, 0, 0.3, () => book(M, 'book4', 0.22, 0.03, 0.16));
      });
      M.mat('gold').lathe([[0, 0], [0.04, 0], [0.04, 0.03], [0.02, 0.045], [0, 0.045]], 14, -0.4, 0.78, -0.05);
    },
    artb(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'paintingB'));
    },
    chair(M) {
      M.mat('woodDark');
      for (const x of [-0.19, 0.19]) {
        M.lathe([[0.012, 0], [0.018, 0.05], [0.024, 0.42]], 8, x, 0, 0.2);
        M.tube(
          [[x, 0, -0.23], [x, 0.22, -0.2], [x, 0.45, -0.2], [x * 0.98, 0.7, -0.225], [x * 0.92, 0.93, -0.26]],
          [0.015, 0.02, 0.021, 0.018, 0.015],
          8
        );
      }
      M.box(0.42, 0.05, 0.42, 0, 0.4, 0);
      M.mat('velvetRed').rbox(0.42, 0.055, 0.42, 0.025, 0, 0.445, 0.005, 0.015);
      M.mat('woodDark');
      M.surface(
        (a, t) => [
          (a - 0.5) * 0.37,
          0.8 + 0.12 * t + 0.02 * Math.sin(Math.PI * a) * t,
          -0.24 - 0.02 * t - 0.025 * Math.sin(Math.PI * a),
        ],
        10,
        3
      );
      M.surface(
        (a, t) => [
          (0.5 - a) * 0.37,
          0.8 + 0.12 * t + 0.02 * Math.sin(Math.PI * a) * t,
          -0.262 - 0.02 * t - 0.025 * Math.sin(Math.PI * a),
        ],
        10,
        3
      );
      for (const x of [-0.09, 0, 0.09])
        M.tube([[x, 0.45, -0.2], [x, 0.63, -0.235], [x, 0.82, -0.265]], 0.009, 6);
    },
    // Узкая консоль закрывает спинку дивана от входа: лампа, книги, чаша.
    sofatable(M) {
      M.mat('woodDark').rbox(1.7, 0.03, 0.36, 0.01, 0, 0.73, 0);
      M.box(1.6, 0.09, 0.28, 0, 0.64, 0);
      M.box(1.56, 0.025, 0.26, 0, 0.16, 0);
      for (const x of [-0.77, 0.77])
        for (const z of [-0.12, 0.12])
          M.lathe([[0.013, 0], [0.018, 0.05], [0.02, 0.16], [0.026, 0.64]], 8, x, 0, z);
      M.at(0.56, 0.76, 0, 0, () => {
        M.mat('porcelain').lathe(
          [
            [0, 0], [0.055, 0], [0.055, 0.012], [0.035, 0.03], [0.075, 0.12], [0.07, 0.19], [0.025, 0.25], [0.02, 0.27],
            [0, 0.27],
          ],
          18
        );
        M.mat('gold').cyl(0.007, 0.007, 0.16, 6, 0, 0.27, 0);
        M.mat('shade').lathe([[0.165, 0.36], [0.11, 0.58]], 22);
        M.mat('bulb').ball(0.026, 10, 0, 0.44, 0);
      });
      M.at(-0.5, 0.76, 0, 0.15, () => {
        book(M, 'book2', 0.28, 0.035, 0.2);
        M.at(0.01, 0.035, 0, -0.25, () => book(M, 'book3', 0.25, 0.03, 0.18));
      });
      M.mat('cobalt').lathe(
        [[0, 0], [0.05, 0], [0.045, 0.015], [0.11, 0.06], [0.135, 0.1], [0.13, 0.1], [0.1, 0.06], [0, 0.025]],
        24, 0.02, 0.76, 0
      );
      const r = seeded(77);
      for (let i = 0; i < 6; i++)
        M.mat('book' + (1 + (i % 5))).box(0.05, 0.22 + r() * 0.05, 0.18, -0.3 + i * 0.052, 0.185, 0, 'lrtkf', 0.5);
    },
    // Кабинетный рояль: клавиатура со стороны +z, хвост к −z, крышка поднята в сторону комнаты.
    piano(M, it) {
      const L = it.d,
        W = it.w,
        zf = L / 2,
        y0 = 0.62,
        y1 = 0.92,
        out = [];
      // контур корпуса (вид сверху, против часовой): прямой басовый борт, хвост, изогнутый дискантовый борт
      const curve = t => {
        const u = t,
          x = W / 2 - 0.62 * (3 * u * u - 2 * u * u * u),
          z = zf - 0.3 - (L - 0.34) * u + 0.05 * Math.sin(Math.PI * 2 * u);
        return [x, z];
      };
      out.push([-W / 2, -zf + 0.22], [-W / 2, zf - 0.3], [W / 2, zf - 0.3]);
      for (let i = 1; i <= 16; i++) out.push(curve(i / 16));
      const e = out[out.length - 1];
      out.push([(e[0] - W / 2) / 2 + 0.02, -zf + 0.0], [-W / 2 + 0.12, -zf + 0.06]);
      const n = out.length,
        side = (a, b, h0, h1) => M.quad([a[0], h0, a[1]], [b[0], h0, b[1]], [b[0], h1, b[1]], [a[0], h1, a[1]], 0.3);
      M.mat('ebony');
      for (let i = 0; i < n; i++) side(out[i], out[(i + 1) % n], y0, y1);
      const c = [-0.2, 0.05],
        fan = (y, up, k = 1) => {
          for (let i = 0; i < n; i++) {
            const a = out[i],
              b = out[(i + 1) % n],
              A = [c[0] + (a[0] - c[0]) * k, y, c[1] + (a[1] - c[1]) * k],
              B = [c[0] + (b[0] - c[0]) * k, y, c[1] + (b[1] - c[1]) * k],
              C = [c[0], y, c[1]];
            up ? M.tri(C, A, B) : M.tri(C, B, A);
          }
        };
      fan(y0, false);
      M.mat('gold');
      fan(y1 - 0.07, true, 0.955);
      M.mat('ebony');
      for (let i = 0; i < n; i++) {
        const a = out[i],
          b = out[(i + 1) % n],
          q = p => [c[0] + (p[0] - c[0]) * 0.955, c[1] + (p[1] - c[1]) * 0.955],
          A = q(a),
          B = q(b);
        M.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], 0.4);
        M.quad([B[0], y1 - 0.07, B[1]], [A[0], y1 - 0.07, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], 0.4);
      }
      M.mat('iron');
      for (let i = 0; i < 22; i++) {
        const x = -0.6 + i * 0.05,
          s = Math.max(-zf + 0.2, -zf + 0.25 + Math.max(0, x + 0.05) * 1.35);
        M.tube(
          [
            [x, y1 - 0.055, zf - 0.42],
            [x - 0.02, y1 - 0.055, (zf - 0.42 + s) / 2],
            [x - 0.05, y1 - 0.055, s],
          ],
          0.0022,
          3
        );
      }
      // клавиатура
      M.mat('ebony').box(W, 0.1, 0.3, 0, y0, zf - 0.15);
      for (const s of [-1, 1]) M.box(0.09, 0.14, 0.3, s * (W / 2 - 0.045), y0 + 0.1, zf - 0.15);
      M.box(W - 0.18, 0.13, 0.03, 0, y0 + 0.1, zf - 0.285);
      M.box(W - 0.18, 0.03, 0.025, 0, y0 + 0.1, zf - 0.013);
      /* сами клавиши — подвижные, их ставит движок (render/keys.js) */
      // пюпитр, крышка на подпорке, ножки, педали
      M.at(0, y1 + 0.005, zf - 0.42, 0, () =>
        M.tilt(0, -0.3, () => {
          M.box(0.66, 0.23, 0.014);
          M.mat('paper').box(0.4, 0.27, 0.004, 0, 0.012, 0.014);
          M.mat('ebony');
        })
      );
      const la = 0.62,
        hx = -W / 2,
        lid = (p, d) => [
          hx + (p[0] - hx) * Math.cos(la) - Math.sin(la) * d,
          y1 + 0.012 + (p[0] - hx) * Math.sin(la) + Math.cos(la) * d,
          p[1],
        ],
        back = out.filter(p => p[1] <= zf - 0.3 + 1e-6).map(p => [p[0], Math.min(p[1], zf - 0.5)]),
        m = back.length,
        lc = [-0.2, -0.05];
      for (let i = 0; i < m; i++) {
        const a = back[i],
          b = back[(i + 1) % m];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) continue;
        M.tri(lid(lc, 0.02), lid(a, 0.02), lid(b, 0.02));
        M.tri(lid(lc, 0), lid(b, 0), lid(a, 0));
        M.quad(lid(a, 0), lid(b, 0), lid(b, 0.02), lid(a, 0.02), 1);
      }
      const pr = lid([W / 2 - 0.22, 0.12], 0);
      M.tube([[W / 2 - 0.09, y1 - 0.02, 0.2], [(W / 2 - 0.09 + pr[0]) / 2, (y1 + pr[1]) / 2, 0.16], pr], 0.011, 6);
      for (const [x, z] of [[-W / 2 + 0.16, zf - 0.32], [W / 2 - 0.16, zf - 0.32], [-W / 2 + 0.34, -zf + 0.32]]) {
        M.lathe([[0.03, 0.05], [0.036, 0.09], [0.028, 0.14], [0.05, 0.42], [0.062, 0.58], [0.07, y0]], 14, x, 0, z);
        M.mat('gold').ball(0.027, 12, x, 0.027, z);
        M.mat('ebony');
      }
      for (const s of [-1, 1])
        M.tube([[s * 0.09, 0.12, zf - 0.4], [s * 0.08, 0.36, zf - 0.4], [s * 0.07, y0, zf - 0.4]], 0.012, 6);
      M.box(0.28, 0.06, 0.09, 0, 0.09, zf - 0.4);
      M.mat('gold');
      for (const x of [-0.07, 0, 0.07]) M.rbox(0.022, 0.012, 0.1, 0.005, x, 0.085, zf - 0.32);
    },
    pianobench(M) {
      M.mat('ebony');
      for (const x of [-0.32, 0.32])
        for (const z of [-0.13, 0.13])
          M.lathe([[0.014, 0], [0.024, 0.38]], 8, x, 0, z);
      M.box(0.74, 0.06, 0.34, 0, 0.38, 0);
      M.mat('velvetBlue').rbox(0.72, 0.075, 0.33, 0.03, 0, 0.42, 0, 0.015);
    },
    globe(M, it) {
      M.mat('woodDark');
      for (let i = 0; i < 3; i++)
        M.at(0, 0, 0, i * 2.094, () =>
          M.tube(
            [[0, 0.42, 0.03], [0, 0.22, 0.09], [0, 0.03, 0.25]],
            [0.026, 0.02, 0.016],
            8
          )
        );
      M.lathe([[0.02, 0.2], [0.035, 0.32], [0.028, 0.45], [0.04, 0.5]], 12);
      M.lathe([[0.268, 0.74], [0.305, 0.74], [0.305, 0.765], [0.268, 0.765], [0.268, 0.74]], 32);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.785;
        M.tube(
          [
            [Math.cos(a) * 0.03, 0.47, Math.sin(a) * 0.03],
            [Math.cos(a) * 0.2, 0.56, Math.sin(a) * 0.2],
            [Math.cos(a) * 0.285, 0.74, Math.sin(a) * 0.285],
          ],
          0.011,
          6
        );
      }
      part(
        M,
        {
          id: 'living-globe',
          zone: 'living',
          kind: 'spin',
          pivot: [it.x, 0.755, it.z],
          axis: [-Math.sin(0.41) * Math.cos(0.5), Math.cos(0.41), Math.sin(0.41) * Math.sin(0.5)],
          title: 'Повернуть глобус',
        },
        () =>
          M.at(0, 0.755, 0, 0.5, () =>
            M.tilt(2, 0.41, () => {
              const g = M.mat('globe').batch(),
                k = g.uv.length;
              M.lathe(
                Array.from({ length: 25 }, (_, i) => {
                  const a = -Math.PI / 2 + (Math.PI * i) / 24;
                  return [Math.max(0, Math.cos(a) * 0.245), Math.sin(a) * 0.245];
                }),
                40
              );
              const p = g.pos,
                base = p.length / 3 - (g.uv.length - k) / 2;
              let q = base;
              for (let i = 0; i < 24; i++)
                for (let j = 0; j <= 40; j++)
                  for (const d of [0, 1]) {
                    g.uv[q * 2] = j / 40;
                    g.uv[q * 2 + 1] = (i + d) / 24;
                    q++;
                  }
              M.mat('gold').tube(
                Array.from({ length: 32 }, (_, i) => {
                  const a = (i / 32) * 2 * Math.PI;
                  return [Math.cos(a) * 0.258, Math.sin(a) * 0.258, 0];
                }),
                0.006,
                6,
                true
              );
            })
          )
      );
    },
    olive(M) {
      M.mat('limestone').lathe(
        [[0, 0], [0.18, 0], [0.2, 0.04], [0.24, 0.36], [0.28, 0.4], [0.28, 0.45], [0.24, 0.45], [0.23, 0.4], [0, 0.4]],
        20
      );
      M.mat('bark').tube(
        [[0, 0.38, 0], [0.03, 0.75, 0.01], [-0.02, 1.1, 0], [0.02, 1.35, 0.02]],
        [0.03, 0.026, 0.02, 0.012],
        7
      );
      crown(M, 'leafOlive', [0, 1.5, 0], [0.42, 0.45, 0.42], 150, 0.2, 5);
    },
    chandelier(M) {
      M.at(0, 1.3, 0, 0, () => chandelier(M, 0.5, 8, 0.62));
    },
    curtains(M) {
      for (const [x, z, ry] of windowsOf) M.at(x, 0, z, ry, () => curtains(M, 1.3, 2.94, 0.19));
    },
    panels(M) {
      // филёнчатая панель под поясом и пояс 0,9 м
      const cols = [
        [
          -T,
          -3.7,
          z => z,
          [[6.45, 8.8], [0.3, 4.4]],
        ],
        [
          T,
          -12.05,
          z => -z,
          [[5.75, 8.8], [0.3, 3.25]],
        ],
      ];
      for (const [ry, x, L, runs] of cols)
        M.at(x, 0, 0, ry, () =>
          runs.forEach(([a, b]) =>
            aroundWindows(M, Math.min(L(a), L(b)), Math.max(L(a), L(b)), x < -12 ? [-1.9, -7.1] : [])
          )
        );
      M.at(0, 0, 8.925, Math.PI, () => aroundWindows(M, 3.8, 11.95, [5.9, 9.9]));
      M.at(0, 0, 0.1, 0, () => {
        wainscot(M, -11.95, -9.95);
        wainscot(M, -4.45, -3.8);
      });
    },
  },
  lamps: [
    { id: 'living-chandelier', pos: [-8.6, 2.75, 4.5], color: [1, 0.76, 0.48], power: 6.5, r: 0.42 },
    { id: 'living-lamp', pos: [-8.05, 1.12, 6.1], color: [1, 0.7, 0.4], power: 1.3, r: 0.07 },
    { id: 'living-sofa-lamp', pos: [-7.24, 1.2, 3.94], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
    { id: 'living-fire', pos: [-11.55, 0.32, 4.5], color: [1, 0.42, 0.13], power: 4.2, r: 0.14, fire: true },
  ],
  views: [
    { id: 'living', title: 'Гостиная', at: [-4.5, 5.7], look: [-10.6, 1.15, 4.95], sees: 'fireplace' },
    { id: 'living-hearth', title: 'У камина', at: [-8.95, 6.6], look: [-11.7, 0.95, 4.35], sees: 'fireplace' },
    { id: 'living-window', title: 'От камина к двери', at: [-10.9, 6.1], look: [-6.2, 1.2, 2.3], sees: 'bookcase' },
  ],
  loci: [
    { id: 'living-1', title: 'Книжный шкаф', at: [-8.6, 1.75, 0.62], view: 'living' },
    { id: 'living-2', title: 'Спинка дивана', at: [-7.7, 1.25, 4.3], view: 'living' },
    { id: 'living-3', title: 'Каминная полка', at: [-11.25, 1.72, 4.5], view: 'living' },
    { id: 'living-4', title: 'Лампа у окна', at: [-8.05, 1.72, 6.1], view: 'living' },
    { id: 'living-5', title: 'Письменный стол', at: [-4.2, 1.25, 2.2], view: 'living-window' },
    { id: 'living-6', title: 'Рояль', at: [-6.6, 1.95, 7.2], view: 'living-window' },
  ],
};
function panelAt(M, x, z) {
  M.at(x, 0, 0, 0, () => panelFrame(M, -0.07, 0.22, 0.07, 0.94, z, 0.02, 0.008));
}
function book(M, mat, w, h, d) {
  M.mat(mat).box(w, 0.004, d, 0, 0, 0);
  M.box(w, 0.004, d, 0, h - 0.004, 0);
  M.box(0.005, h, d, -w / 2 + 0.0025, 0, 0);
  M.mat('paper').box(w - 0.012, h - 0.008, d - 0.01, 0.002, 0.004, 0, 'rkf');
}
/** Панель у окон прерывается: под подоконником — низкая филёнка. */
function aroundWindows(M, a, b, windows) {
  const g = 0.78;
  let c = a;
  for (const w of windows.filter(q => q > a && q < b).sort((p, q) => p - q)) {
    if (w - g - c > 0.05) wainscot(M, c, w - g);
    M.mat('trim').box(2 * g, 0.5, 0.012, w, 0, 0.006, 'lrf');
    M.box(2 * g, 0.16, 0.026, w, 0, 0.013, 'lrtf');
    panelFrame(M, w - g + 0.09, 0.21, w + g - 0.09, 0.46, 0.012, 0.035, 0.014);
    c = w + g;
  }
  if (b - c > 0.05) wainscot(M, c, b);
}
function wainscot(M, a, b) {
  M.mat('trim').box(b - a, 0.88, 0.012, (a + b) / 2, 0, 0.006, 'lrtf');
  M.box(b - a, 0.045, 0.045, (a + b) / 2, 0.88, 0.0225);
  M.box(b - a, 0.16, 0.026, (a + b) / 2, 0, 0.013, 'lrtf');
  const n = Math.max(1, Math.round((b - a) / 0.75)),
    w = (b - a) / n;
  for (let i = 0; i < n; i++) panelFrame(M, a + i * w + 0.07, 0.24, a + (i + 1) * w - 0.07, 0.8, 0.012, 0.035, 0.014);
}
/** Крона из карточек с листвой; нормали смотрят от центра — объём читается мягко. */
export function crown(M, mat, c, r, n, size, seed) {
  const rnd = seeded(seed);
  M.mat(mat);
  const b = M.batch();
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1,
      a = rnd() * Math.PI * 2,
      k = Math.cbrt(0.35 + 0.65 * rnd()),
      s = Math.sqrt(1 - u * u),
      dir = [s * Math.cos(a), u, s * Math.sin(a)],
      p = [c[0] + dir[0] * r[0] * k, c[1] + dir[1] * r[1] * k, c[2] + dir[2] * r[2] * k];
    const q = rnd() * Math.PI * 2,
      e = rnd() * 1.4 - 0.7,
      U = [Math.cos(q), Math.sin(e) * 0.6, Math.sin(q)],
      V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)],
      h = size * (0.7 + 0.6 * rnd()),
      base = [];
    const nn = [dir[0] / r[0], dir[1] / r[1] + 0.3, dir[2] / r[2]];
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      base.push(
        M.v(
          b,
          [0, 1, 2].map(j => p[j] + ((U[j] * x + V[j] * y) * h) / 2),
          nn,
          (x + 1) / 2,
          (y + 1) / 2
        )
      );
    b.idx.push(base[0], base[1], base[2], base[0], base[2], base[3]);
  }
}
