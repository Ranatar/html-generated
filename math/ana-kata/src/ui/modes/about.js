// Режим «О доме»: введение — Флатландия в три шага, тот же путь на ступень выше, словарь, таблица, что не вошло.
import { h, fmt } from '../dom.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import { polytope, POLY_ORDER, cellAngleAtPeak } from '../../core/polytope.js';
import { cssVar, fitCanvas, anaKataColor, persp4, view3 } from '../../render/project.js';
import { qmul, qaxis, rot4FromQuats } from '../../core/rot4.js';
import { matVec } from '../../core/vecn.js';
import NETS from '../../data/nets.js';
import { netWorld, foldPlacement, foldSign, placedVerts } from '../../core/nets.js';
import { tesseractHouse } from '../../core/rooms.js';

const ESSAY = 'https://github.com/Ranatar/synthesises-of-concepts/blob/main/essays/ana-kata.md';

export function createAbout(ctx) {
  const figA = h('canvas'), figB = h('canvas'), figC = h('canvas');
  const figD = h('canvas'), figE = h('canvas'), figF = h('canvas');
  const live = (cv, id, st, cap) => h('figure', { style: { cursor: 'pointer' }, onclick: () => ctx.go(id, st), title: 'открыть опыт' }, cv, h('figcaption', null, cap));
  const go = (id, st) => h('button', { class: 'btn', onclick: () => ctx.go(id, st) }, '→');
  const polyRows = POLY_ORDER.map((n) => {
    const P = polytope(n), k = P.peaks[0].cells.length, a = cellAngleAtPeak(P, P.peaks[0].cells[0], 0) * 180 / Math.PI;
    const cellName = { 4: 'тетраэдров', 8: 'кубов', 6: 'октаэдров', 20: 'додекаэдров' }[P.cells[0].verts.length];
    return h('tr', null, h('td', null, P.title), h('td', null, P.counts.C + ' ' + cellName), h('td', null, k), h('td', null, fmt(a, 2) + '°'), h('td', null, fmt(k * a, 1) + '°'), h('td', { class: 'ortho' }, fmt(360 - k * a, 1) + '°'),
      h('td', null, h('button', { class: 'btn', onclick: () => ctx.go('inside', n === 'tesseract' ? { pr: 'corridor' } : { h: n }) }, 'войти')));
  });
  const crossN = NETS.tesseract.nets.findIndex((n) => n.cross);
  const TW = netWorld('tesseract'), TSIGN = foldSign(TW), TCOL = tesseractHouse().rooms.map((r) => r.color);
  const TP = TW.M.P, autoQ = { l: [1, 0, 0, 0], r: [1, 0, 0, 0] };
  const body = h('div', { class: 'doc-body' },
    h('h2', null, 'Ἀνὰ καὶ κατά — «вверх и вниз»'),
    h('p', null, 'Чарльз Хинтон, учивший викторианцев воображать четвёртое измерение, взял для двух его направлений греческие предлоги: ana — «вверх», kata — «вниз». Ана и ката — это то, куда нельзя показать пальцем: ни вперёд, ни вбок, ни вверх, а в сторону, которой у нашего пространства нет.'),
    h('p', null, 'Эта страница — прибор. Каждое следствие четвёртого измерения здесь вычисляется, а не рисуется, и почти каждое можно пройти ногами. Под «четырёхмерным домом» понимают две разные вещи, и прибор показывает обе.'),
    h('table', { class: 'compare' },
      h('tr', null, h('th'), h('th', null, 'Дом, сложенный в 4D (Хайнлайн)'), h('th', null, 'Дом из 4D-комнат (Хинтон, ten Bosch)')),
      h('tr', null, h('th', null, 'комнаты'), h('td', null, 'восемь обычных кубов — ячейки поверхности тессеракта'), h('td', null, 'гиперкубы; их стены — трёхмерные плиты')),
      h('tr', null, h('th', null, 'пространство обитателя'), h('td', null, 'трёхмерное, но замкнутое и искривлённое на рёбрах'), h('td', null, 'четырёхмерное; глазу доступен трёхмерный срез')),
      h('tr', null, h('th', null, 'что видит'), h('td', null, 'себя со спины, двойные изображения за рёбрами, невесомые комнаты'), h('td', null, 'предметы, которые растут, тают и меняют форму при шаге ана или ката')),
      h('tr', null, h('th', null, 'ступенью ниже'), h('td', null, 'муравей на поверхности куба'), h('td', null, 'квадрат из «Флатландии», сквозь мир которого проходит шар')),
      h('tr', null, h('th', null, 'режим'), h('td', null, 'Изнутри ', go('inside', { pr: 'corridor' })), h('td', null, 'Сечение ', go('slice', {})))),

    h('h2', null, 'Флатландия в три шага'),
    h('p', null, 'Эдвин Абботт в 1884 году объяснил четвёртое измерение тем, что спустился на ступень ниже. Плоское существо не может вообразить третьего измерения — но мы можем проследить, что бы оно увидело. Затем тот же путь надо пройти ступенью выше: роль плоского существа достаётся нам.'),
    h('div', { class: 'figs' },
      h('figure', null, figA, h('figcaption', null, '1. Плоское существо видит мир отрезками: квадрат для него — полоска, а нутро квадрата скрыто его же стенками.')),
      h('figure', null, figB, h('figcaption', null, '2. Шар проходит сквозь плоскость: житель видит круг, который рождается из точки, растёт и тает.')),
      h('figure', null, figC, h('figcaption', null, '3. Шесть квадратов развёртки складываются в куб — но только через третье измерение.'))),
    h('p', null, 'Ступенью выше роль плоского существа достаётся нам. Те же три шага — живые миниатюры следующих режимов; нажатие открывает опыт.'),
    h('div', { class: 'figs upper' },
      live(figD, 'outside', {}, '1. Тессеракт для нас — тень: куб в кубе, который при повороте в четвёртом измерении выворачивается наизнанку.'),
      live(figE, 'tricks', { tr: 'pass' }, '2. Глом проходит сквозь наше пространство: шар рождается из точки, растёт и тает, r = √(R² − w²).'),
      live(figF, 'nets', { n: crossN + 1 }, '3. Восемь кубов развёртки-креста складываются в тессеракт — но только через четвёртое измерение.')),
    h('p', null, 'А что видит сам четырёхмерец — трёхмерной сетчаткой — показывает режим «Глаз» ', go('eye', {}), '. Переключатель «ступенью ниже» в шапке показывает любой опыт страницы для плоского существа.'),

    h('h2', null, 'Восемь комнат и одно ребро'),
    h('p', null, 'Поверхность тессеракта — восемь кубов. Каждый граничит с шестью, со всеми, кроме противоположного. Вокруг каждого ребра сходятся три куба, а не четыре: вокруг ребра 270° вместо 360°. Это угловой недостаток в 90°, и вся кривизна дома сосредоточена на рёбрах; внутри комнат пространство плоское.'),
    h('ul', null,
      h('li', null, 'Прямой путь замыкается: через четыре комнаты ты возвращаешься в первую, и в проёме видна собственная спина.'),
      h('li', null, 'Изображения двоятся: лучи от столба огибают ребро с двух сторон и встречаются у глаза.'),
      h('li', null, 'Обход ребра поворачивает: вернёшься повёрнутым на 90°, и стрелку, которую никто не крутил, придётся признать повёрнутой (голономия).'),
      h('li', null, 'Тяготение разное: если оно направлено вдоль оси y, в шести комнатах оно обычное, а в Подполе и Куполе перпендикулярно всему пространству комнаты — там невесомость.')),
    fx('\\delta = 2\\pi - 3\\cdot\\tfrac{\\pi}{2} = \\tfrac{\\pi}{2}'),

    h('h2', null, 'Что вычислено, что условно'),
    h('p', null, 'Склейки комнат, лучи и тени, развёртки и их число, сечения тел, пути фокусов и их проверки, числа на приборах — расчёт. Где расчёт мог бы обмануть, его сверяют с другим расчётом: картинку видеокарты — с процессорным эталоном, 261 развёртку — с повторным перечислением, 110 912 развёрток 16-ячейника — со статьёй Buekenhout–Parker, развязанный узел — с многочленом Кауфмана.'),
    h('p', { class: 'model' }, 'Условность одна, и она названа: в «Сечении» посетитель видит срез, а не трёхмерной сетчаткой. Настоящий глаз четырёхмерца — в режиме «Глаз». Полупрозрачные слои сетчатки и призраки соседних срезов — способы показать, а не то, что видит существо.'),

    h('h2', null, 'Словарь'),
    h('dl', { class: 'facts', style: { gridTemplateColumns: 'auto 1fr' } },
      h('dt', null, 'ана, ката'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'направления +w и −w (Хинтон); на странице — тёплый и холодный цвет'),
      h('dt', null, 'ячейка (cell)'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'трёхмерная «грань» четырёхмерного многогранника; у тессеракта — куб'),
      h('dt', null, 'развёртка (net)'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'ячейки, разрезанные по граням и разложенные в трёхмерном пространстве, связанные деревом шарниров'),
      h('dt', null, 'недостаток'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'сколько не хватает до 360° вокруг ребра (или до 4π телесного угла у вершины)'),
      h('dt', null, 'голономия'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'поворот, который получает вектор, перенесённый параллельно по замкнутому пути'),
      h('dt', null, 'диаграмма Шлегеля'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'перспектива из точки у самой ячейки: она становится внешней оболочкой, остальные — внутри'),
      h('dt', null, 'сетчатка'), h('dd', { style: { textAlign: 'left', fontFamily: 'inherit' } }, 'у четырёхмерного глаза — трёхмерная')),

    riddleBox([{ q: 'Сколько кубов-комнат сходится у ребра тессеракта?', answer: 3, explain: 'Поэтому вокруг ребра 270°, а не 360°.' }]),
    h('h2', null, 'Шесть правильных домов'),
    h('p', null, 'У каждого правильного политопа вокруг ребра свой угол: чем больше ячеек, тем меньше недостаток и тем «прямее» дом. Тессеракт обставлен руками; остальные пять дом Архитектор складывает из геометрии сам — пол, пороги, люки, лестницы и приборы. В каждый можно войти; выбор дома — и в шапке.'),
    h('table', { class: 'compare' }, h('tr', null, h('th', null, 'политоп'), h('th', null, 'ячейки'), h('th', null, 'у ребра'), h('th', null, 'угол ячейки'), h('th', null, 'сумма'), h('th', null, 'недостаток'), h('th', null, '')), ...polyRows),

    h('h2', null, 'Чего здесь нет'),
    h('p', null, 'Комнаты пусты, а бумаг нет: чтобы обставить четырёхмерный дом и написать его хозяевам письма, нужно сначала придумать культуру четырёхмерных существ. Вместо мебели — математика: координатные обои и измерительные приборы.'),
    h('p', null, 'Физика четырёхмерного мира — справкой, без модели: свет там ослабевает как 1/r³; принцип Гюйгенса нарушается, и за каждым звуком тянется хвост; устойчивых орбит планет нет, атомы под вопросом. Дом стоит в условном мире, где есть только геометрия и тяготение.'),

    h('h2', null, 'Эссе и источники'),
    h('p', null, 'Философия и полное техническое изложение — в эссе «Ἀνὰ καὶ κατά» в Synthesises-of-concepts: ', h('a', { href: ESSAY, target: '_blank', rel: 'noopener' }, 'essays/ana-kata.md'), '.'),
    h('ul', null,
      h('li', null, 'E. A. Abbott, «Flatland» (1884).'),
      h('li', null, 'C. H. Hinton, «A New Era of Thought» (1888); «The Fourth Dimension» (1904).'),
      h('li', null, 'R. A. Heinlein, «—And He Built a Crooked House» (1941).'),
      h('li', null, 'H. S. M. Coxeter, «Regular Polytopes».'),
      h('li', null, 'P. Turney, «Unfolding the Tesseract», Journal of Recreational Mathematics 17 (1984–85).'),
      h('li', null, 'T. Banchoff, «Beyond the Third Dimension» (1990); R. Rucker, «The Fourth Dimension» (1984); J. Weeks, «The Shape of Space».'),
      h('li', null, 'M. ten Bosch, «N-Dimensional Rigid Body Dynamics» (SIGGRAPH 2020); игры «4D Toys» и «Miegakure».'),
      h('li', null, 'И. Кант, «О первом основании различия сторон в пространстве» (1768); J. C. F. Zöllner, «Transcendental Physics» (1878); П. Д. Успенский, «Tertium Organum» (1911); П. А. Флоренский, «Мнимости в геометрии» (1922).')),
  );
  const el = h('main', { class: 'mode doc' }, body);

  let active = false, raf = 0, t0 = 0;
  function draw(t) {
    const night = document.body.classList.contains('theme-night');
    const sec = (t - t0) / 1000;
    // 1: плоское существо и квадрат
    {
      const { w, h: hh } = fitCanvas(figA); const g = figA.getContext('2d');
      g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
      const s = hh / 5, cx = w * 0.58, cy = hh * 0.45, a = sec * 0.4;
      const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
      const cols = ['#c8963e', '#7f9a84', '#4a5aa8', '#b8613f'];
      g.lineWidth = 3;
      for (let i = 0; i < 4; i++) { g.strokeStyle = cols[i]; g.beginPath(); g.moveTo(cx + sq[i][0] * s, cy + sq[i][1] * s); g.lineTo(cx + sq[(i + 1) % 4][0] * s, cy + sq[(i + 1) % 4][1] * s); g.stroke(); }
      const ex = w * 0.14; g.fillStyle = cssVar('--accent'); g.beginPath(); g.arc(ex, cy, 5, 0, 7); g.fill();
      // одномерная картинка
      const N = 60, strip = [];
      for (let i = 0; i < N; i++) {
        const ang = -0.45 + 0.9 * (i + 0.5) / N, d = [Math.cos(ang), Math.sin(ang)];
        let best = Infinity, col = null;
        for (let k = 0; k < 4; k++) {
          const p = [cx + sq[k][0] * s, cy + sq[k][1] * s], q = [cx + sq[(k + 1) % 4][0] * s, cy + sq[(k + 1) % 4][1] * s];
          const e = [q[0] - p[0], q[1] - p[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue;
          const ap = [p[0] - ex, p[1] - cy], tt = (ap[0] * e[1] - ap[1] * e[0]) / den, u = (ap[0] * d[1] - ap[1] * d[0]) / den;
          if (tt > 0 && u >= 0 && u <= 1 && tt < best) { best = tt; col = cols[k]; }
        }
        strip.push(col);
      }
      strip.forEach((c, i) => { g.fillStyle = c || cssVar('--line'); g.fillRect(w * 0.1 + (w * 0.8 * i) / N, hh - 22, w * 0.8 / N + 1, 10); });
    }
    // 2: шар сквозь плоскость
    {
      const { w, h: hh } = fitCanvas(figB); const g = figB.getContext('2d');
      g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
      const k = (sec * 0.25) % 1, z = -1.3 + 2.6 * k, r = 1, s = hh / 4.2, cx = w / 2, cy = hh * 0.62;
      g.strokeStyle = cssVar('--line'); g.beginPath(); g.moveTo(cx - 2.2 * s, cy + 0.35 * s); g.lineTo(cx + 1.6 * s, cy + 0.35 * s); g.lineTo(cx + 2.2 * s, cy - 0.35 * s); g.lineTo(cx - 1.6 * s, cy - 0.35 * s); g.closePath(); g.stroke();
      g.strokeStyle = anaKataColor(z / 1.3, night); g.beginPath(); g.arc(cx, cy - z * s, r * s, 0, 7); g.stroke();
      if (Math.abs(z) < r) { const rr = Math.sqrt(r * r - z * z); g.fillStyle = '#8fe0ff'; g.beginPath(); g.ellipse(cx, cy, rr * s, rr * s * 0.3, 0, 0, 7); g.fill(); }
    }
    // 3: развёртка куба складывается
    {
      const { w, h: hh } = fitCanvas(figC); const g = figC.getContext('2d');
      g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
      const k = 0.5 - 0.5 * Math.cos(sec * 0.7), ang = (Math.PI / 2) * k, s = hh / 6;
      // крест: центр (0,0), четыре вокруг, шестой — за верхним
      const rotX = (p, a, pivotY) => { const y = p[1] - pivotY, z = p[2]; return [p[0], pivotY + y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; };
      const sqr = (x0, y0) => [[x0, y0, 0], [x0 + 1, y0, 0], [x0 + 1, y0 + 1, 0], [x0, y0 + 1, 0]];
      const faces = [];
      faces.push({ pts: sqr(-0.5, -0.5), c: '#c8963e' });
      const up = sqr(-0.5, 0.5).map((p) => rotX(p, -ang, 0.5));
      const top = sqr(-0.5, 1.5).map((p) => rotX(p, -ang, 1.5)).map((p) => rotX(p, -ang, 0.5));
      const dn = sqr(-0.5, -1.5).map((p) => rotX(p, ang, -0.5));
      const rotY = (p, a, px) => { const x = p[0] - px, z = p[2]; return [px + x * Math.cos(a) + z * Math.sin(a), p[1], -x * Math.sin(a) + z * Math.cos(a)]; };
      const rt = sqr(0.5, -0.5).map((p) => rotY(p, ang, 0.5)), lf = sqr(-1.5, -0.5).map((p) => rotY(p, -ang, -0.5));
      faces.push({ pts: up, c: '#7f9a84' }, { pts: top, c: '#bcd8e2' }, { pts: dn, c: '#b8613f' }, { pts: rt, c: '#4a5aa8' }, { pts: lf, c: '#5a524c' });
      const P = (p) => { const yy = p[1] * 0.85 - p[2] * 0.35, xx = p[0] + p[2] * 0.25; return [w / 2 + xx * s, hh / 2 - yy * s]; };
      faces.sort((a, b) => a.pts.reduce((m, p) => m + p[2], 0) - b.pts.reduce((m, p) => m + p[2], 0));
      for (const f of faces) { g.beginPath(); f.pts.forEach((p, i) => { const q = P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = f.c; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#111'; g.stroke(); }
    }
  }
  let lastT = 0;
  function drawUpper(t) {
    const night = document.body.classList.contains('theme-night');
    const sec = (t - t0) / 1000, dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    // 1: вращающийся тессеракт (перспектива из точки на оси w)
    {
      const { w, h: hh } = fitCanvas(figD); const g = figD.getContext('2d');
      g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
      autoQ.l = qmul(qaxis([0, 0.6, 0.8], dt * 0.35), autoQ.l); autoQ.r = qmul(autoQ.r, qaxis([0.8, 0, 0.6], dt * 0.22));
      const Rm = rot4FromQuats(autoQ.l, autoQ.r), RV = TP.verts.map((v) => matVec(Rm, v));
      const cam = { yaw: 0.5, pitch: 0.35, dist: 9, scale: Math.min(w, hh) / 6.2, cx: w / 2, cy: hh / 2 };
      const S = RV.map((v) => view3(persp4(v, 3), cam));
      g.lineWidth = 1.6;
      for (const [a, b] of TP.edges) { g.strokeStyle = anaKataColor((RV[a][3] + RV[b][3]) / 2 * 0.7, night); g.beginPath(); g.moveTo(S[a][0], S[a][1]); g.lineTo(S[b][0], S[b][1]); g.stroke(); }
    }
    // 2: глом сквозь наше пространство — шар, рождающийся из точки
    {
      const { w, h: hh } = fitCanvas(figE); const g = figE.getContext('2d');
      g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
      const k = (sec * 0.22) % 1, wv = -1.15 + 2.3 * k, R = 1, s = hh / 3;
      if (Math.abs(wv) < R) {
        const r = Math.sqrt(R * R - wv * wv) * s, cx = w / 2, cy = hh / 2;
        const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
        gr.addColorStop(0, '#e6fbff'); gr.addColorStop(1, anaKataColor(wv * 0.9, night));
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      }
      g.fillStyle = cssVar('--dim'); g.font = 11 * (window.devicePixelRatio || 1) + 'px sans-serif';
      g.fillText('w = ' + wv.toFixed(2).replace('.', ','), 8, hh - 8);
    }
    // 3: развёртка-крест складывается в тессеракт
    {
      const { w, h: hh } = fitCanvas(figF); const g = figF.getContext('2d');
      g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
      const tt = 0.5 - 0.5 * Math.cos(sec * 0.6);
      const pl = foldPlacement(TW, NETS.tesseract.nets[crossN].tree, tt, 0, TSIGN);
      const cam = { yaw: 0.6 + sec * 0.15, pitch: 0.4, dist: 14, scale: Math.min(w, hh) / 2.6, cx: w / 2, cy: hh / 2 };
      g.lineWidth = 1.3;
      TW.M.cells.forEach((c, ci) => {
        const V = placedVerts(TW, pl, ci).map((X) => { const p = persp4(X, 3.2); return p ? view3(p, cam) : null; });
        g.strokeStyle = TCOL[ci];
        for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
          // рёбра куба — пары вершин на расстоянии ребра в его локальных координатах
          const a = c.verts[i], b = c.verts[j], d = Math.hypot(...a.map((x, k) => x - b[k]));
          if (Math.abs(d - 1) > 1e-6 || !V[i] || !V[j]) continue;
          g.beginPath(); g.moveTo(V[i][0], V[i][1]); g.lineTo(V[j][0], V[j][1]); g.stroke();
        }
      });
    }
  }
  function frame(t) { if (!active) return; raf = requestAnimationFrame(frame); draw(t); drawUpper(t); }
  return {
    id: 'about', title: 'О доме', hint: 'Введение: Флатландия в три шага, словарь, таблица', el,
    activate() { active = true; t0 = performance.now(); raf = requestAnimationFrame(frame); },
    deactivate() { active = false; cancelAnimationFrame(raf); },
    redraw() { if (active) draw(performance.now()); },
  };
}
