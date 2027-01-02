// Браны, квантовая геометрия и возмущения газа: состояние и правки.
import { h, num, parseNum, show, text } from './dom.js';
import { app, ask, command } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { facts } from './panel-right.js';
import { end, formDialog, number, table } from './kit.js';
import { fit, paintChart } from '../view/chart.js';

const small = (t, run, id) => h('button', { class: 'small', id, onclick: run }, t);
function braneDialog() {
  const b = app.frame.cosmos.branes;
  formDialog(
    'Пара слоёв',
    [
      { key: 'gap', label: 'Расстояние', type: 'number', value: b.gap },
      { key: 'speed', label: 'Скорость сближения', type: 'number', value: b.speed },
      ...b.layers.flatMap((x, i) => [
        { key: 'n' + i, label: `Слой ${i + 1}: имя`, type: 'text', value: x.name, max: 120 },
        { key: 's' + i, label: 'Запас', type: 'number', value: x.stock },
      ]),
    ],
    'Изменить',
    q =>
      command('brane.edit', {
        gap: q.gap,
        speed: q.speed,
        layers: [0, 1].map(i => ({ name: q['n' + i], stock: q['s' + i] })),
      }),
    'Отрицательная скорость — слои расходятся. Доля обмена, порог и отскок — в законах мира.'
  );
}
function matrixDialog() {
  const g = app.frame.cosmos.quantum,
    cells = g.matrix.map((r, i) =>
      r.map((v, j) => number(num(v, 5), { 'aria-label': `${g.states[i]} → ${g.states[j]}` }))
    ),
    says = h('p', { class: 'preview' }),
    sums = () => cells.map(r => r.reduce((s, e) => s + parseNum(e.value), 0));
  const tell = () => {
    const bad = sums()
      .map((s, i) => [s, i])
      .filter(([s]) => !(Math.abs(s - 1) < 1e-9));
    text(
      says,
      bad.length
        ? bad.map(([s, i]) => `Строка «${g.states[i]}»: сумма ${num(s, 6)}, нужна 1.`).join(' ')
        : 'Все строки нормированы.'
    );
  };
  const d = frameOf(
    'Матрица переходов',
    h(
      'p',
      { class: 'dim' },
      'Строка — откуда, столбец — куда. Сумма каждой строки равна единице; ноль запрещает переход.'
    ),
    table(
      ['', ...g.states],
      g.states.map((s, i) => [s, ...cells[i]])
    ),
    says,
    end(
      () => d,
      'Изменить',
      () => command('quantum.edit', { matrix: cells.map(r => r.map(e => parseNum(e.value))) })
    )
  );
  d.addEventListener('input', tell);
  openDialog(d);
  tell();
}
export function disturbDialog() {
  const g = app.frame.cosmos.grid;
  formDialog(
    'Квантовая флуктуация',
    [
      { key: 'amplitude', label: 'Размах', unit: 'доля от средней плотности', type: 'number', value: 0.3 },
      {
        key: 'length',
        label: 'Корреляционная длина',
        unit: 'L',
        type: 'number',
        value: Number((g.size / 10).toPrecision(3)),
      },
      { key: 'slope', label: 'Наклон спектра', type: 'number', value: 0 },
    ],
    'Возмутить',
    q => command('grid.disturb', q),
    'Вещество перераспределяется, масса прежняя. Длина — размер наименьшего пятна; 0 — пятна любого размера. Размах 0 разглаживает газ.'
  );
}
async function spectrumDialog() {
  const r = await ask('spectrum', {});
  if (!r.ok) return;
  const c = h('canvas', { class: 'chart small-chart' }),
    list = r.spectrum.filter(x => x.power > 0).map(x => ({ t: x.k, y: x.power }));
  openDialog(
    frameOf(
      'Спектр неоднородностей',
      h(
        'p',
        { class: 'dim' },
        'Сколько неоднородности приходится на волны, которых по стороне сетки укладывается k. Слева — крупные пятна, справа — мелкие.'
      ),
      c,
      h(
        'details',
        {},
        h('summary', {}, 'Таблица'),
        table(
          ['k', 'Мощность'],
          list.map(x => [String(x.t), num(x.y, 3)])
        )
      )
    )
  );
  const q = fit(c);
  if (q)
    paintChart(q.g, q.W, q.H, {
      series: [{ id: 's', color: '#e0ad4f', active: true, list }],
      value: x => x.y,
      label: 'Мощность',
      unit: '',
      time: 'k',
      now: null,
      hover: null,
      log: true,
    });
}
export function buildSpeculative(root) {
  const b = facts(),
    g = facts(),
    shares = h('div'),
    branes = h(
      'div',
      { id: 'branes' },
      h('h2', {}, 'Браны'),
      b.dl,
      h('p', { class: 'dim' }, 'Игровая пара слоёв: высших измерений модель не считает.'),
      small('Изменить слои', braneDialog)
    ),
    quantum = h(
      'div',
      { id: 'quantum' },
      h('h2', {}, 'Квантовая геометрия'),
      g.dl,
      shares,
      h('p', { class: 'dim' }, 'Это стохастическая аналогия, а не квантовая гравитация.'),
      small('Матрица переходов', matrixDialog)
    ),
    gas = h(
      'div',
      { id: 'gas' },
      h('h2', {}, 'Газ'),
      h(
        'div',
        { class: 'row' },
        small('Возмутить', disturbDialog, 'disturb'),
        small('Спектр', spectrumDialog, 'spectrum')
      )
    );
  let key = '';
  root.append(branes, quantum, gas);
  app.listeners.add(() => {
    const f = app.frame,
      c = f && !f.empty && !f.domain ? f.cosmos : null;
    show(branes, !!c?.branes && f.params.branes === 'on');
    show(quantum, !!c?.quantum && f.params.quantum === 'on');
    show(gas, !!c?.grid);
    if (!c) return;
    if (c.branes) {
      const q = c.branes;
      b.set([
        ['Расстояние', num(q.gap, 4)],
        ['Сближение', num(q.speed, 3)],
        ...q.layers.map(x => [x.name, num(x.stock, 5)]),
        ['Всего в обоих', num(q.layers[0].stock + q.layers[1].stock, 6)],
        ['Касаний', String(q.touches)],
      ]);
    }
    if (c.quantum) {
      const q = c.quantum,
        n = q.copies.reduce((a, x) => a + x, 0),
        k = [q.steps, q.now, q.copies.join(), q.matrix.join()].join('|');
      g.set([
        ['Сейчас', q.states[q.now]],
        ['Шагов', String(q.steps)],
        ['Скачков', String(q.jumps)],
        ['Копий в ансамбле', String(n)],
      ]);
      if (k !== key) {
        key = k;
        shares.replaceChildren(
          table(
            ['Состояние', 'Доля копий', 'Ожидание'],
            q.states.map((s, i) => [s, `${num((100 * q.copies[i]) / n, 3)} %`, `${num(100 * q.expect[i], 3)} %`])
          )
        );
      }
    }
  });
}
