// Отчёт выпуска (§16.3) и карточки механик (§17.3). npm run release — посчитать и сверить; -- accept — принять новые эталоны.
// Эталон мира — хеш после 240 тактов: сменился без намерения — значит, изменился расчёт.
import fs from 'node:fs';
import os from 'node:os';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { createWorld, physicalHash } from '../src/core/world.js';
import { step } from '../src/core/step.js';
import { ENGINE_VERSION, PARAMS } from '../src/laws/params.js';
import { MODULES } from '../src/laws/modules.js';
import { FORMS } from '../src/laws/forms.js';
import { CARDS } from './cards.mjs';

const TICKS = 240,
  accept = process.argv.includes('accept'),
  old = fs.existsSync('docs/worlds.json') ? JSON.parse(fs.readFileSync('docs/worlds.json', 'utf8')) : { worlds: {} },
  now = {},
  rows = [],
  changed = [];
for (const [key, s] of Object.entries(SCENARIOS)) {
  let w = createWorld(s.config()).world,
    stop = '';
  while (w.tick < TICKS) {
    const r = step(w);
    w = r.world;
    if (!r.ok) {
      stop = r.diagnostics[0].code;
      break;
    }
  }
  const hash = physicalHash(w),
    want = old.worlds[key]?.hash ?? null;
  now[key] = { seed: w.seed, ticks: w.tick, hash, ...(stop ? { stop } : {}) };
  if (want !== hash) changed.push(key);
  rows.push([
    key,
    `\`${w.seed}\``,
    String(w.tick),
    want ? `\`${want.slice(0, 12)}\`` : 'нет',
    `\`${hash.slice(0, 12)}\``,
    want === hash ? 'совпал' : want ? '**изменился**' : 'новый',
  ]);
}
if (accept || !fs.existsSync('docs/worlds.json'))
  fs.writeFileSync(
    'docs/worlds.json',
    JSON.stringify({ engine: ENGINE_VERSION, node: process.version, arch: process.arch, worlds: now }, null, 1) + '\n'
  );
const table = (h, r) =>
    `| ${h.join(' | ')} |\n|${h.map(() => '---').join('|')}|\n${r.map(x => `| ${x.join(' | ')} |`).join('\n')}\n`,
  e = fs.existsSync('docs/e2e.json') ? JSON.parse(fs.readFileSync('docs/e2e.json', 'utf8')) : null;
fs.writeFileSync(
  'docs/release.md',
  `# Отчёт выпуска ${ENGINE_VERSION}

Файл собирает \`npm run release\`. Проверки плана — в \`status.md\`, замеры — в \`bench.md\`.

- Страница: хеш \`${e?.page ?? 'нет прогона'}\`.
- Ядро считалось: ${os.cpus()[0]?.model ?? '?'}, ${os.platform()} ${os.release()}, Node ${process.version}.
- Браузер: ${e ? `${e.browser}; ${e.openMode}; рисование — ${e.graphicsMode}; хранилище ${e.storage}; расчёт — ${e.calcMode}; экран ${e.screen}` : 'не запускался'}.
- **Не запускалось**: Firefox, настоящая Windows 7, телефон и планшет. Узкие экраны проверялись окном 360 и 768 пикселей с касанием, которое изображает браузер.
- Временно недоступного нет; суженное по сравнению с планом перечислено в \`decisions.md\`.

## Если что-то сломалось

1. Потеряли мир — на главном экране есть три автосохранения и ваши точки; файл опыта открывается кнопкой «Открыть».
2. Расчёт остановился — страница предложит сохранить отчёт и вернуться к автосохранению.
3. Нужна прежняя версия — \`git checkout\` нужного коммита файла \`physics/architect.html\`: он один и ни от чего не зависит.
4. Ошибку описывают отчётом (клавиша M, «Сохранить отчёт») и файлом опыта. У численной ошибки первый расходящийся такт называет сверка файла при открытии; у ошибки экрана \`npm run e2e\` кладёт снимок в \`/tmp/shots\`, а последовательность действий — сам сценарий проверки.

## Миры каталога после ${TICKS} тактов

Ожидаемое — хеш из \`worlds.json\`, фактическое — этот прогон.

${table(['Мир', 'Зерно', 'Тактов', 'Ожидаемый', 'Полученный', 'Итог'], rows)}`
);

// ---------- карточки ----------
const lost = [
  ...MODULES.map(m => m.id).filter(id => !CARDS[id]),
  ...Object.keys(FORMS).filter(k => !CARDS['form.' + k]),
];
if (lost.length) {
  console.error('Нет карточек:', lost.join(', '));
  process.exitCode = 1;
}
const range = id => {
    const p = PARAMS[id];
    return p
      ? `${p.label} ${p.values ? `(${Object.values(p.values).join(' / ')})` : `(${p.min}…${p.max}${p.unit ? ' ' + p.unit : ''})`}`
      : id;
  },
  io = o =>
    Object.entries(o ?? {})
      .map(([k, u]) => `${k}${(typeof u === 'string' ? u : u.unit) ? ` [${typeof u === 'string' ? u : u.unit}]` : ''}`)
      .join(', ') || '—';
fs.writeFileSync(
  'docs/cards.md',
  `# Карточки механик\n\nШаблон §17.3. Файл собирает \`npm run release\`: входы, выходы, порядок и параметры — из кода (\`laws/modules.js\`), вопросы и контроли — из \`dev/cards.mjs\`. Пауза, шаг, ветвь, файл и возврат общие для всех механик; их для каждого мира каталога проверяют \`test/formats.test.mjs\` и \`dev/e2e.mjs\`, управление клавишами и касанием — \`dev/sweep-d.mjs\`.\n\n${[
    ...MODULES.map(m => [m.id, m.label, m]),
    ...Object.entries(FORMS).map(([k, f]) => ['form.' + k, f.label, null]),
  ]
    .filter(([id]) => CARDS[id])
    .map(([id, label, m]) => {
      const c = CARDS[id];
      return `## ${label}\n\n- **Вопрос игрока:** ${c.ask}\n- **Статус и допущения:** ${c.status}\n${m ? `- **Вход:** ${io(m.reads)}. **Выход:** ${io(m.writes)}. **Фаза:** ${m.phase}.\n- **Параметры:** ${m.parameters.map(range).join('; ') || 'нет'}.\n- **Измерение:** ${m.observables.join(', ') || c.seen}.\n` : ''}- **Случайность и счёт:** ${c.chance}\n- **Работает:** ${c.yes}\n- **Не должно работать:** ${c.no}\n- **Предельный случай:** ${c.edge}\n`;
    })
    .join('\n')}`
);
console.log(
  `Миров ${rows.length}, изменилось ${changed.length}${changed.length ? ': ' + changed.join(', ') : ''}${accept ? ' — приняты' : ''}. Карточек ${Object.keys(CARDS).length}.`
);
