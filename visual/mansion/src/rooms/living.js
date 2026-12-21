// Гостиная — образец качества для остальных комнат. Мебель собрана вокруг камина, проход от двери к окнам свободен.
import { seeded } from '../build/mesher.js';
import { chandelier, framed, curtains, panelFrame } from '../build/parts.js';
const T = Math.PI / 2;
const windowsOf = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T], [-12.05, 7.1, T]];

function cushion(M, mat, x, y, z, s = 0.44, ry = 0, lean = -0.28) { M.mat(mat).at(x, y, z, ry, () => M.tilt(0, lean, () => M.surface((a, t) => {
  const u = a * 2 * Math.PI, v = (t - 0.5) * Math.PI, sq = q => Math.sign(q) * Math.abs(q) ** 0.45; return [sq(Math.cos(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s / 2, s / 2 + sq(Math.sin(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s / 2, Math.sin(v) * 0.075];
}, 28, 8, 1.4, 0.4))); }

export default {
  zone: 'living',
  text: 'Комната собрана вокруг камина. Солнце входит с запада после полудня, вечером главный свет — огонь и люстра.',
  items: [
    { id: 'fireplace', title: 'Камин', type: 'fireplace', x: -11.75, z: 4.5, ry: T, w: 2.2, d: 0.6, h: 3.3 },
    { id: 'hearth', type: 'hearth', x: -11.2, z: 4.5, ry: T, w: 1.9, d: 0.5, h: 0.03, solid: false },
    { id: 'overmantel', title: 'Зеркало над камином', type: 'mirror', x: -11.42, z: 4.5, y: 1.5, ry: T, w: 1.3, d: 0.08, h: 1.45, solid: false },
    { id: 'living-rug', title: 'Ковёр', type: 'rug', x: -9.35, z: 4.5, ry: T, w: 4.4, d: 3.4, h: 0.012, solid: false },
    { id: 'sofa', title: 'Диван', type: 'sofa', x: -8.0, z: 4.5, ry: -T, w: 2.3, d: 0.95, h: 0.86 },
    { id: 'armchair-n', title: 'Кресло', type: 'armchair', x: -9.75, z: 2.45, ry: -0.35, w: 0.84, d: 0.86, h: 1.02 },
    { id: 'armchair-s', title: 'Кресло', type: 'armchair', x: -9.75, z: 6.55, ry: Math.PI + 0.35, w: 0.84, d: 0.86, h: 1.02 },
    { id: 'coffee-table', title: 'Столик с книгами', type: 'table', x: -9.5, z: 4.5, ry: T, w: 1.2, d: 0.7, h: 0.44 },
    { id: 'bookcase', title: 'Книжный шкаф', type: 'bookcase', x: -8.6, z: 0.3, w: 2.6, d: 0.38, h: 2.75 },
    { id: 'lamp-table', title: 'Лампа', type: 'lamptable', x: -8.05, z: 6.1, w: 0.5, d: 0.5, h: 1.3 },
    { id: 'living-desk', title: 'Письменный стол', type: 'desk', x: -4.12, z: 2.2, ry: -T, w: 1.3, d: 0.6, h: 0.78 },
    { id: 'living-art', title: 'Пейзаж', type: 'art', x: -3.74, z: 2.2, y: 1.2, ry: -T, w: 1.5, d: 0.07, h: 1.1 },
    { id: 'living-olive', title: 'Олива в кадке', type: 'olive', x: -4.3, z: 8.35, w: 0.7, d: 0.7, h: 2.0 },
    { id: 'living-chandelier', title: 'Люстра', type: 'chandelier', x: -8.6, z: 4.5, y: 2.0, w: 1.1, d: 1.1, h: 1.3, solid: false },
    { id: 'living-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
    { id: 'living-panels', type: 'panels', x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false },
  ],
  build: {
    // Настоящая топка: полость с кладкой, портал вокруг неё, выступ дымохода до потолка.
    fireplace(M) {
      const w = 2.2, d = 0.6, H = 3.3, ow = 1.0, oh = 0.86, fz = d / 2, bz = fz - 0.48;
      M.mat('wallLiving'); const us = M.cuts(-w / 2, w / 2, [-ow / 2, ow / 2]), vs = M.cuts(0, H, [oh]);
      M.grid([0, 0, fz], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(u) < ow / 2 && v < oh);
      for (const s of [-1, 1]) M.box(0.0001, H, d, s * w / 2, 0, 0, s > 0 ? 'r' : 'l');
      M.mat('soot'); const e = 0.36;
      M.quad([-ow / 2, 0, fz], [-e, 0, bz], [-e, oh + 0.25, bz], [-ow / 2, oh, fz], 0.12); M.quad([e, 0, bz], [ow / 2, 0, fz], [ow / 2, oh, fz], [e, oh + 0.25, bz], 0.12);
      M.quad([-e, 0, bz], [e, 0, bz], [e, oh + 0.25, bz], [-e, oh + 0.25, bz], 0.12); M.quad([-ow / 2, 0.012, fz], [ow / 2, 0.012, fz], [e, 0.012, bz], [-e, 0.012, bz], 0.12); M.quad([-e, oh + 0.25, bz], [e, oh + 0.25, bz], [ow / 2, oh, fz], [-ow / 2, oh, fz], 0.12);
      // портал
      M.mat('marble');
      for (const s of [-1, 1]) { M.box(0.26, 0.14, 0.13, s * 0.66, 0, fz + 0.065); M.box(0.21, 0.88, 0.1, s * 0.66, 0.14, fz + 0.05); M.box(0.26, 0.1, 0.14, s * 0.66, 1.02, fz + 0.07); panelAt(M, s * 0.66, fz + 0.1); M.box(0.055, oh, 0.05, s * (ow / 2 + 0.0275), 0, fz + 0.025); }
      M.box(1.13, 0.055, 0.05, 0, oh, fz + 0.025); M.box(1.58, 0.2, 0.11, 0, 1.0 - 0.085, fz + 0.055, 'f'); M.box(1.58, 0.2, 0.11, 0, 0.94, fz + 0.055);
      M.mat('gold').at(0, 1.04, fz + 0.11, 0, () => M.tilt(0, T, () => M.lathe([[0, 0], [0.07, 0], [0.075, 0.012], [0.05, 0.02], [0.03, 0.03], [0, 0.034]], 20)));
      M.mat('marble').molding([[0, 1.14], [0.04, 1.14], [0.05, 1.17], [0.1, 1.19], [0.13, 1.215], [0.16, 1.22], [0.16, 1.265], [0, 1.265]], [[-0.79, fz], [-0.79, fz + 0.11], [0.79, fz + 0.11], [0.79, fz]], 0, false, 0.3);
      M.box(1.58, 0.002, 0.11, 0, 1.263, fz + 0.055, 't');
      // решётка, поленья, угли
      M.at(0, 0, fz - 0.24, 0, () => {
        M.mat('iron'); for (const s of [-1, 1]) { M.tube([[s * 0.24, 0.02, 0.16], [s * 0.24, 0.1, 0.13], [s * 0.24, 0.1, -0.16]], 0.012, 6); M.lathe([[0.012, 0], [0.012, 0.22], [0.03, 0.25], [0, 0.28]], 8, s * 0.24, 0.02, 0.17); }
        for (let i = 0; i < 6; i++) M.tube([[-0.26, 0.1, -0.12 + i * 0.045], [0, 0.095, -0.12 + i * 0.045], [0.26, 0.1, -0.12 + i * 0.045]], 0.007, 5);
        M.mat('bark'); for (const [x0, z0, x1, z1, y, r] of [[-0.3, -0.06, 0.28, -0.02, 0.15, 0.048], [-0.27, 0.07, 0.3, 0.04, 0.15, 0.045], [-0.2, -0.02, 0.24, 0.05, 0.235, 0.042]]) M.tube([[x0, y, z0], [x0 * 0.5 + x1 * 0.5, y + 0.008, (z0 + z1) / 2], [x1, y, z1]], [r, r * 1.08, r * 0.94], 9);
        M.mat('ember'); const rnd = seeded(7); for (let i = 0; i < 26; i++) M.ball(0.016 + rnd() * 0.02, 6, (rnd() - 0.5) * 0.46, 0.1 + rnd() * 0.03, (rnd() - 0.5) * 0.2, 0.6);
      });
      // на полке
      for (const s of [-1, 1]) { M.mat('gold').lathe([[0, 0], [0.055, 0], [0.05, 0.015], [0.014, 0.035], [0.02, 0.1], [0.011, 0.16], [0.028, 0.2], [0, 0.2]], 14, s * 0.62, 1.265, fz + 0.04); M.mat('paper').cyl(0.011, 0.01, 0.16, 8, s * 0.62, 1.465, fz + 0.04); }
      M.mat('cobalt').lathe([[0, 0], [0.035, 0], [0.07, 0.06], [0.06, 0.13], [0.025, 0.17], [0.032, 0.19], [0, 0.18]], 16, -0.36, 1.265, fz + 0.04);
    },
    hearth(M, it) { M.mat('marbleBand').box(it.w, 0.03, it.d); },
    mirror(M, it) { M.at(0, it.h / 2, -0.04, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'mirror')); },
    art(M, it) { M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'painting')); },
    rug(M, it) { const k = M.mat('rug').batch(), a = k.uv.length; M.box(it.w, 0.012, it.d, 0, 0, 0, 'lrtkf'); for (let i = a; i < k.uv.length; i += 2) { k.uv[i] /= it.w; k.uv[i + 1] /= it.d; } },
    sofa(M) {
      M.mat('woodDark'); for (const x of [-1.02, 1.02]) for (const z of [-0.36, 0.36]) M.lathe([[0.018, 0], [0.034, 0.1], [0.034, 0.13]], 8, x, 0, z);
      M.mat('linen').rbox(2.2, 0.2, 0.86, 0.05, 0, 0.12, 0); for (const s of [-0.49, 0, 0.49]) M.rbox(s ? 0.61 : 0.6, 0.17, 0.66, 0.05, s * 1.27, 0.3, 0.08, 0.035);
      M.at(0, 0.3, -0.33, 0, () => M.tilt(0, -0.14, () => { M.rbox(2.12, 0.55, 0.2, 0.08); for (const s of [-1, 0, 1]) M.rbox(0.62, 0.4, 0.15, 0.065, s * 0.625, 0.14, 0.14, 0.01); }));
      for (const s of [-1, 1]) { M.rbox(0.2, 0.34, 0.86, 0.06, s * 1.03, 0.22, 0); M.at(s * 1.05, 0.56, -0.43, 0, () => M.tilt(0, T, () => M.lathe([[0, 0], [0.095, 0.004], [0.11, 0.03], [0.11, 0.84], [0.095, 0.866], [0, 0.87]], 16))); }
      cushion(M, 'velvetBlue', -0.72, 0.47, 0.03, 0.44, 0.25); cushion(M, 'velvetRed', 0.7, 0.47, 0.03, 0.42, -0.3);
    },
    armchair(M) {
      M.mat('woodDark'); for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) M.lathe([[0.016, 0], [0.03, 0.12], [0.03, 0.16]], 8, x, 0, z);
      M.mat('velvetBlue').rbox(0.78, 0.18, 0.78, 0.05, 0, 0.15, 0); M.rbox(0.54, 0.17, 0.62, 0.06, 0, 0.32, 0.07, 0.035);
      M.at(0, 0.33, -0.3, 0, () => M.tilt(0, -0.17, () => { M.rbox(0.7, 0.68, 0.17, 0.08); M.rbox(0.5, 0.5, 0.1, 0.05, 0, 0.12, 0.09, 0); }));
      for (const s of [-1, 1]) { M.rbox(0.15, 0.36, 0.74, 0.055, s * 0.335, 0.26, 0.02); }
    },
    table(M) {
      M.mat('marble').rbox(1.2, 0.035, 0.7, 0.014, 0, 0.405, 0); M.mat('woodDark').box(1.06, 0.07, 0.56, 0, 0.335, 0);
      for (const x of [-0.48, 0.48]) for (const z of [-0.23, 0.23]) M.lathe([[0.014, 0], [0.018, 0.03], [0.03, 0.25], [0.03, 0.335]], 8, x, 0, z);
      M.at(-0.28, 0.44, 0.04, 0.3, () => { book(M, 'book1', 0.3, 0.035, 0.21); M.at(0.01, 0.035, 0, -0.2, () => book(M, 'book2', 0.27, 0.03, 0.19)); M.at(0, 0.065, 0, 0.25, () => book(M, 'book5', 0.24, 0.025, 0.17)); });
      M.at(0.3, 0.44, 0, 0, () => { M.mat('porcelain').lathe([[0, 0], [0.05, 0], [0.055, 0.015], [0.13, 0.05], [0.155, 0.075], [0.15, 0.075], [0.12, 0.05], [0, 0.025]], 24); const r = seeded(3); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? 0.07 : 0; M.mat(i % 3 ? 'petalA' : 'leafOlive'); M.mat(i % 3 ? 'petalA' : 'curtain').ball(0.036 + r() * 0.006, 10, Math.cos(a) * q, 0.075 + (i ? 0 : 0.03), Math.sin(a) * q); } });
    },
    // Открытый шкаф: стойки, полки, задник и книги, стоящие в полости.
    bookcase(M, it) {
      const w = it.w, h = it.h, d = it.d, t = 0.04, r = seeded(41), n = 3, bw = (w - t * (n + 1)) / n;
      M.mat('wood').box(w - 0.06, 0.1, d - 0.05, 0, 0, -0.01); M.box(w, h - 0.22, 0.012, 0, 0.1, -d / 2 + 0.006, 'f');
      for (let i = 0; i <= n; i++) M.box(t, h - 0.22, d, -w / 2 + t / 2 + i * (bw + t), 0.1, 0);
      M.molding([[0, 0], [0.012, 0], [0.012, 0.03], [0.05, 0.075], [0.05, 0.1], [0.07, 0.12], [0, 0.12]], [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]], h - 0.12, false, 0.5); M.box(w, 0.002, d, 0, h - 0.002, 0, 't');
      const shelves = [0.1, 0.62, 1.03, 1.42, 1.8, 2.16, h - 0.16];
      for (const y of shelves) M.box(w - 2 * t, 0.03, d - 0.02, 0, y, -0.005);
      for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
        const x0 = -w / 2 + t + i * (bw + t), y = shelves[k] + 0.03, room = shelves[k + 1] - y - 0.03; let x = x0 + 0.015; const end = x0 + bw * (r() < 0.3 ? 0.62 : 0.97);
        while (x < end) { const th = 0.018 + r() * 0.03, bh = room * (0.68 + r() * 0.3), dp = 0.17 + r() * 0.07; if (x + th > x0 + bw) break; M.mat('book' + (1 + Math.floor(r() * 5))).box(th * 0.94, bh, dp, x + th / 2, y, -d / 2 + 0.05 + dp / 2, 'lrtf', 0.5); x += th; }
        if (end < x0 + bw * 0.9) { const c = x0 + bw * 0.83; M.at(c, y, 0, 0, () => (k + i) % 2 ? M.mat('cobalt').lathe([[0, 0], [0.04, 0], [0.065, 0.07], [0.03, 0.16], [0.04, 0.18], [0, 0.17]], 14) : book(M, 'book4', 0.15, 0.04, 0.2)); }
      }
    },
    lamptable(M) {
      M.mat('woodDark').cyl(0.25, 0.25, 0.03, 24, 0, 0.57, 0); M.lathe([[0.03, 0.05], [0.022, 0.2], [0.04, 0.35], [0.02, 0.5], [0.05, 0.57]], 12); M.lathe([[0, 0], [0.16, 0], [0.15, 0.025], [0.04, 0.06], [0, 0.06]], 16);
      M.at(0, 0.6, 0, 0, () => { M.mat('cobalt').lathe([[0, 0], [0.06, 0], [0.06, 0.015], [0.09, 0.1], [0.07, 0.2], [0.025, 0.27], [0.02, 0.29], [0, 0.29]], 18); M.mat('gold').cyl(0.008, 0.008, 0.18, 6, 0, 0.29, 0); M.mat('shade').lathe([[0.2, 0.4], [0.13, 0.66]], 24); M.mat('bulb').ball(0.03, 10, 0, 0.5, 0); });
    },
    desk(M) {
      M.mat('woodDark').rbox(1.3, 0.03, 0.6, 0.01, 0, 0.75, 0); M.box(1.2, 0.12, 0.5, 0, 0.63, 0); for (const x of [-0.55, 0.55]) for (const z of [-0.2, 0.2]) M.lathe([[0.013, 0], [0.018, 0.04], [0.026, 0.63]], 8, x, 0, z);
      M.mat('gold'); for (const x of [-0.4, 0, 0.4]) { M.mat('wood').box(0.36, 0.08, 0.012, x, 0.65, 0.256); M.mat('gold').ball(0.011, 8, x, 0.69, 0.27); }
      M.at(-0.05, 0.78, 0.06, 0.12, () => { M.mat('paper').box(0.3, 0.004, 0.21); M.at(0.02, 0.004, 0.01, 0.2, () => M.box(0.3, 0.003, 0.21)); }); M.at(0.42, 0.78, -0.1, 0.2, () => { book(M, 'book3', 0.24, 0.04, 0.17); M.at(0, 0.04, 0, 0.3, () => book(M, 'book4', 0.22, 0.03, 0.16)); });
      M.mat('gold').lathe([[0, 0], [0.04, 0], [0.04, 0.03], [0.02, 0.045], [0, 0.045]], 14, -0.4, 0.78, -0.05);
    },
    olive(M) {
      M.mat('limestone').lathe([[0, 0], [0.18, 0], [0.2, 0.04], [0.24, 0.36], [0.28, 0.4], [0.28, 0.45], [0.24, 0.45], [0.23, 0.4], [0, 0.4]], 20); M.mat('bark').tube([[0, 0.38, 0], [0.03, 0.75, 0.01], [-0.02, 1.1, 0], [0.02, 1.35, 0.02]], [0.03, 0.026, 0.02, 0.012], 7);
      crown(M, 'leafOlive', [0, 1.5, 0], [0.42, 0.45, 0.42], 150, 0.2, 5);
    },
    chandelier(M) { M.at(0, 1.3, 0, 0, () => chandelier(M, 0.5, 8, 0.62)); },
    curtains(M) { for (const [x, z, ry] of windowsOf) M.at(x, 0, z, ry, () => curtains(M, 1.3, 2.94)); },
    panels(M) {   // филёнчатая панель под поясом и пояс 0,9 м
      const cols = [[-T, -3.7, z => z, [[6.45, 8.8], [0.3, 4.4]]], [T, -12.05, z => -z, [[5.75, 8.8], [0.3, 3.25]]]];
      for (const [ry, x, L, runs] of cols) M.at(x, 0, 0, ry, () => runs.forEach(([a, b]) => wainscot(M, Math.min(L(a), L(b)), Math.max(L(a), L(b)))));
      M.at(0, 0, 8.925, Math.PI, () => wainscot(M, 3.8, 11.95)); M.at(0, 0, 0.1, 0, () => { wainscot(M, -11.95, -9.95); wainscot(M, -4.45, -3.8); });
    },
  },
  lamps: [
    { id: 'living-chandelier', pos: [-8.6, 2.75, 4.5], color: [1, 0.76, 0.48], power: 6.5, r: 0.42 },
    { id: 'living-lamp', pos: [-8.05, 1.12, 6.1], color: [1, 0.7, 0.4], power: 1.3, r: 0.07 },
    { id: 'living-fire', pos: [-11.55, 0.32, 4.5], color: [1, 0.42, 0.13], power: 4.2, r: 0.14, fire: true },
  ],
  views: [
    { id: 'living', title: 'Гостиная', at: [-4.6, 5.9], look: [-11.6, 1.25, 4.3], sees: 'fireplace' },
    { id: 'living-hearth', title: 'У камина', at: [-8.95, 6.6], look: [-11.7, 0.95, 4.35], sees: 'fireplace' },
    { id: 'living-window', title: 'От камина к двери', at: [-10.9, 6.1], look: [-6.2, 1.2, 2.3], sees: 'bookcase' },
  ],
  loci: [
    { id: 'living-1', title: 'Книжный шкаф', at: [-8.6, 1.75, 0.62], view: 'living' },
    { id: 'living-2', title: 'Спинка дивана', at: [-7.7, 1.25, 4.3], view: 'living' },
    { id: 'living-3', title: 'Каминная полка', at: [-11.25, 1.72, 4.5], view: 'living' },
    { id: 'living-4', title: 'Лампа у окна', at: [-8.05, 1.72, 6.1], view: 'living' },
    { id: 'living-5', title: 'Письменный стол', at: [-4.2, 1.25, 2.2], view: 'living-window' },
  ],
};
function panelAt(M, x, z) { M.at(x, 0, 0, 0, () => panelFrame(M, -0.07, 0.22, 0.07, 0.94, z, 0.02, 0.008)); }
function book(M, mat, w, h, d) { M.mat(mat).box(w, 0.004, d, 0, 0, 0); M.box(w, 0.004, d, 0, h - 0.004, 0); M.box(0.005, h, d, -w / 2 + 0.0025, 0, 0); M.mat('paper').box(w - 0.012, h - 0.008, d - 0.01, 0.002, 0.004, 0, 'rkf'); }
function wainscot(M, a, b) {
  M.mat('trim').box(b - a, 0.88, 0.012, (a + b) / 2, 0, 0.006, 'lrtf'); M.box(b - a, 0.045, 0.045, (a + b) / 2, 0.88, 0.0225); M.box(b - a, 0.16, 0.026, (a + b) / 2, 0, 0.013, 'lrtf');
  const n = Math.max(1, Math.round((b - a) / 0.75)), w = (b - a) / n; for (let i = 0; i < n; i++) panelFrame(M, a + i * w + 0.07, 0.24, a + (i + 1) * w - 0.07, 0.8, 0.012, 0.035, 0.014);
}
/** Крона из карточек с листвой; нормали смотрят от центра — объём читается мягко. */
export function crown(M, mat, c, r, n, size, seed) {
  const rnd = seeded(seed); M.mat(mat); const b = M.batch();
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, k = Math.cbrt(0.35 + 0.65 * rnd()), s = Math.sqrt(1 - u * u), dir = [s * Math.cos(a), u, s * Math.sin(a)], p = [c[0] + dir[0] * r[0] * k, c[1] + dir[1] * r[1] * k, c[2] + dir[2] * r[2] * k];
    const q = rnd() * Math.PI * 2, e = rnd() * 1.4 - 0.7, U = [Math.cos(q), Math.sin(e) * 0.6, Math.sin(q)], V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)], h = size * (0.7 + 0.6 * rnd()), base = [];
    const nn = [dir[0] / r[0], dir[1] / r[1] + 0.3, dir[2] / r[2]];
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base.push(M.v(b, [0, 1, 2].map(j => p[j] + (U[j] * x + V[j] * y) * h / 2), nn, (x + 1) / 2, (y + 1) / 2));
    b.idx.push(base[0], base[1], base[2], base[0], base[2], base[3]);
  }
}
