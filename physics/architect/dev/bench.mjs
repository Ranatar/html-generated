// Замеры ядра: node dev/bench.mjs. Числа зависят от машины; в docs/bench.md попадает последняя таблица с описанием среды.
import fs from 'node:fs';
import os from 'node:os';
import { createWorld } from '../src/core/world.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { createSeries } from '../src/history/series.js';
import { step } from '../src/core/step.js';
import { accelerations } from '../src/systems/gravity.js';
import { exampleLaw } from './examples6.mjs';
import { treeField } from '../src/systems/tree.js';
import { clusterConfig, galaxiesConfig, pairConfig, solarConfig } from '../src/scenarios/catalog.js';
const rows = [],
  time = (f, min = 1500) => {
    let n = 0;
    const t = performance.now();
    do {
      f();
      n++;
    } while (performance.now() - t < min);
    return (performance.now() - t) / n;
  };
for (const [name, c] of [
  ['2 тела, орбита', pairConfig()],
  ['9 тел, Солнечная система', solarConfig()],
  ['хост и вложенный мир', SCENARIOS.nested.config()],
  ['31 тело, три формы', SCENARIOS.carriers.config()],
  ['2 тела и закон из файла', { ...pairConfig(), laws: [exampleLaw] }],
  ['12 носителей, эмерджентизм', SCENARIOS.emergentism.config()],
  ['8 потоков, идеализм', SCENARIOS.idealism.config()],
  ['2 галактики и 440 трассеров', galaxiesConfig()],
  ['128 тел, прямая сумма', clusterConfig({ n: 128, method: 'direct' })],
  ['400 тел, дерево', clusterConfig()],
  ['2000 тел, дерево', clusterConfig({ n: 2000 })],
  ['2000 тел, прямая сумма', clusterConfig({ n: 2000, method: 'direct' })],
]) {
  let w = createWorld(c).world;
  w = step(w).world;
  const ms = time(() => {
    const r = step(w);
    if (!r.ok) throw new Error(r.diagnostics[0].message);
    w = r.world;
  });
  rows.push([name, ms.toFixed(3), Math.round(1000 / ms), (((1000 / ms) * w.step.num) / w.step.den).toFixed(2)]);
  console.log(rows[rows.length - 1].join(' · '));
}
const w = createWorld(clusterConfig({ n: 2000 })).world,
  exact = accelerations(w.entities, 1, 0.05);
const mag = (a, i) => Math.hypot(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]),
  char = w.entities.reduce((s, b, i) => s + mag(exact, i), 0) / 2000,
  errors = [];
for (const theta of [0.3, 0.5, 0.7, 1]) {
  const t = treeField(w.entities, 1, 0.05, theta),
    e = w.entities
      .map(
        (b, i) =>
          Math.hypot(t[i * 3] - exact[i * 3], t[i * 3 + 1] - exact[i * 3 + 1], t[i * 3 + 2] - exact[i * 3 + 2]) /
          Math.max(mag(exact, i), 1e-6 * char)
      )
      .sort((a, b) => a - b);
  errors.push([
    theta,
    (100 * e[1900]).toFixed(3) + ' %',
    time(() => treeField(w.entities, 1, 0.05, theta), 500).toFixed(1),
  ]);
  console.log('θ', errors[errors.length - 1].join(' · '));
}
// серия §12.3: четыре скорости расширения × три охлаждения × 20 зёрен, один поток
const world = createWorld({
    ...SCENARIOS.starless.config(),
    params: { ...SCENARIOS.starless.config().params, expansion: 'exponential' },
  }).world,
  began = performance.now(),
  set = createSeries({
    world,
    axes: [
      { name: 'hubble', values: [0.02, 0.05, 0.1, 0.2] },
      { name: 'coolRate', values: [0.1, 0.5, 1] },
    ],
    seeds: 20,
    horizon: 2,
    event: 'structure.halo',
  }).series;
if (!set) throw new Error('план серии не принят');
set.work();
const seconds = (performance.now() - began) / 1000,
  runs = [[String(set.done), String(set.spent), seconds.toFixed(1), ((seconds * 1000) / set.spent).toFixed(2)]];
console.log('серия', runs[0].join(' · '));
const rss = process.memoryUsage().rss / 1048576,
  page = fs.existsSync('docs/bench-page.json') ? JSON.parse(fs.readFileSync('docs/bench-page.json', 'utf8')) : null,
  ru = (x, d = 1) => x.toFixed(d).replace('.', ',');
const onPage = page
  ? `\n## Страница\n\nСнято \`node dev/bench-page.mjs\`: ${page.warm} с прогрева и ${page.runs} прогона по ${page.seconds} с с одним зерном и записанным поворотом камеры. Среда: ${page.cpu}, потоков ${page.cores}, ${page.browser} без видеокарты; разрешение ${page.screen.width} × ${page.screen.height} пикс. Отклик — время ответа исполнителя на запрос с экрана. Память — куча основного потока.\n\n${table_(
      [
        'Сцена',
        'Кадров в секунду, медиана',
        'p95 времени кадра, мс',
        'Рисование, мс',
        'Тактов в секунду',
        'Отклик, медиана / p95, мс',
        'Память, МиБ',
        'Качество',
      ],
      page.scenes.map(s => [
        s.scene,
        ru(s.fps, 0),
        ru(s.p95Frame),
        ru(s.draw),
        ru(s.ticks, 0),
        `${ru(s.medianReply)} / ${ru(s.p95Reply)}`,
        ru(s.memory / 1048576, 0),
        [...new Set(s.quality)].join(', '),
      ])
    )}\nЦели плана: пара — не меньше 50 кадров на настольном, 128 тел — отклик p95 до 150 мс, 2000 тел — управление сохраняется. Мобильное устройство не замерялось: его здесь нет.\n`
  : '';
function table_(h, r) {
  return `| ${h.join(' | ')} |\n|${h.map(() => '---').join('|')}|\n${r.map(x => `| ${x.join(' | ')} |`).join('\n')}\n`;
}
const cpu = os.cpus()[0]?.model ?? '?',
  table = (h, r) =>
    `| ${h.join(' | ')} |\n|${h.map(() => '---').join('|')}|\n${r.map(x => `| ${x.join(' | ')} |`).join('\n')}\n`;
fs.writeFileSync(
  'docs/bench.md',
  `# Замеры ядра\n\nСнято \`npm run bench\`. Среда: ${cpu}, Node ${process.version}, ${os.platform()}. На другой машине числа будут другими.\n\n${table(['Мир', 'мс на такт', 'тактов в секунду', 'единиц времени в секунду'], rows)}\n## Дерево против прямой суммы, 2000 тел\n\nОшибка — 95-й процентиль относительной ошибки ускорения. Предел плана — 1 %.\n\n${table(['θ', 'ошибка', 'мс на поле'], errors)}\n## Серия из 240 опытов\n\nЧетыре скорости расширения × три охлаждения × 20 зёрен, сетка 24 × 24, один поток. На странице опыты делят между собой рабочие потоки.\n\n${table(['Опытов', 'Тактов', 'Секунд', 'мс на такт'], runs)}\nПамять процесса после серии — ${ru(rss, 0)} МиБ.\n${onPage}`
);
