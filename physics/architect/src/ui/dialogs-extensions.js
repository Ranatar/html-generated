// Расширения (§15.3): что поставлено в сборке, что пришло из файла, установка закона в новую ветвь и прибора — в мир.
import { h, num, text } from './dom.js';
import { app, ask, command, nameOf, refresh, say, units } from './app.js';
import { frameOf, openDialog, openFileDialog } from './dialogs.js';
import { table, textOf, wide } from './kit.js';
import { choice, field } from './forms.js';
import { download, gaugeCsv } from './files.js';
import { BUILT_IN } from '../runtime/extensions.js';
import { INSTRUMENTS } from '../observation/signals.js';
import { MODULES } from '../laws/modules.js';
import { OPS, VARS, WORLD_VARS, EXPR_LIMITS } from '../laws/expr.js';

const head = { format: 'architect.extension', schemaVersion: '1.0' };
/** Заготовки: с них удобно начать своё описание. */
const SAMPLES = {
  drag: {
    ...head,
    class: 'law',
    id: 'drag.quadratic',
    version: 1,
    title: 'Сопротивление среды',
    note: 'Торможение пропорционально квадрату скорости: a = −k·|v|·v.',
    params: { k: { value: 0.02, unit: '1/L', label: 'Коэффициент сопротивления' } },
    writes: [{ to: 'acceleration', value: ['mul', ['neg', '$k'], ['len', 'v'], 'v'] }],
  },
  kinetic: {
    ...head,
    class: 'instrument',
    id: 'kinetic.total',
    version: 1,
    title: 'Кинетическая энергия',
    note: 'Сумма m·v²/2 по всем телам.',
    value: ['mul', 0.5, 'm', ['dot', 'v', 'v']],
    over: 'total',
    every: 0.25,
    error: 0.01,
    delay: 0.1,
  },
};
const WRITES = { acceleration: 'ускорение', heating: 'нагрев' },
  READS = list =>
    list
      .map(k => (k.startsWith('other.') ? `${VARS[k.slice(6)].label} другого тела` : (VARS[k] ?? WORLD_VARS[k]).label))
      .join(', ') || 'ничего';
export function extensionsDialog() {
  const f = app.frame,
    parts = INSTRUMENTS,
    ring = h('input', {
      type: 'checkbox',
      checked: app.extensions.enabled('wavefronts'),
      onchange: () => {
        app.extensions.enable('wavefronts', ring.checked);
        if (!ring.checked) app.waves = [];
      },
    });
  const d = wide(
    frameOf(
      'Расширения',
      h(
        'p',
        { class: 'dim' },
        'Три класса. Представление только рисует готовую проекцию. Прибор объявляет, что читает, с какой погрешностью и задержкой. Закон меняет мир и ставится до старта или в новой ветви. Программы ставятся только вместе со сборкой; из файла приходят описания из разрешённых операций.'
      ),
      h('h3', {}, 'Из файла'),
      f.laws.length || f.gauges.length
        ? table(
            ['Что', 'Класс', 'Версия', 'Читает', 'Пишет или измеряет', 'Отпечаток', ''],
            [
              ...f.laws.map(l => [
                l.title,
                'закон',
                String(l.version),
                READS(l.reads),
                l.writes.map(w => WRITES[w]).join(', '),
                h('code', {}, l.hash.slice(0, 12)),
                h(
                  'button',
                  {
                    class: 'small',
                    onclick: () => inBranch(d, `Без «${l.title}»`, { kind: 'law.remove', payload: { id: l.id } }),
                  },
                  'Ветвь без него'
                ),
              ]),
              ...f.gauges.map(g => [
                g.title,
                'прибор',
                String(g.version),
                READS(g.reads),
                g.unit || 'число',
                h('code', {}, g.id),
                h(
                  'button',
                  {
                    class: 'small',
                    onclick: async () => {
                      const r = await command('gauge.remove', { id: g.id });
                      if (r.ok) {
                        d.close();
                        refresh(true);
                      }
                    },
                  },
                  'Снять'
                ),
              ]),
            ]
          )
        : h('p', { class: 'dim' }, 'Пока ничего.'),
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            onclick: () => {
              d.close();
              openFileDialog();
            },
          },
          'Открыть файл'
        ),
        h('button', { onclick: () => editExtension(SAMPLES.drag) }, 'Описать закон'),
        h('button', { onclick: () => editExtension(SAMPLES.kinetic) }, 'Описать прибор')
      ),
      h('h3', {}, 'В сборке'),
      table(
        ['Что', 'Класс', 'Читает', 'Погрешность', 'Задержка'],
        [
          ...app.extensions.list().map(x => [x.label ?? x.id, 'представление', 'события', '—', '—']),
          ...BUILT_IN.instruments.map(k => [
            parts[k].label,
            'прибор',
            parts[k].reads.join(', '),
            parts[k].error,
            parts[k].delay,
          ]),
        ]
      ),
      h('label', { class: 'check' }, ring, 'Рисовать фронты волн: на приборы и число измерений не влияет'),
      h(
        'details',
        {},
        h('summary', {}, `Законы сборки: ${MODULES.length}`),
        h('p', { class: 'dim' }, MODULES.map(m => m.label).join(', ') + '.')
      )
    )
  );
  openDialog(d);
}
/** Закон меняет расчёт, поэтому он всегда начинает новую ветвь; до старта — ставится на месте. */
async function inBranch(d, name, cmd) {
  const f = app.frame,
    fresh = f.headTick === f.rootTick && !f.branches.find(b => b.id === f.branch).parent,
    r = fresh ? await command(cmd.kind, cmd.payload) : await ask('fork', { tick: f.rootTick, name, commands: [cmd] });
  if (!r.ok) return;
  d?.close();
  say(fresh ? 'Закон изменён до старта.' : `Создана ветвь «${name}» от начала.`);
  refresh(true);
}
/** Сводка расширения перед установкой. */
export function extensionCard(info, name = '') {
  const { def } = info,
    law = def.class === 'law',
    here = app.frame && !app.frame.empty && !app.frame.sealed && !app.frame.net,
    where =
      !law && def.over === 'body' && here
        ? choice(
            app.frame.bodies
              .filter(b => !b.tracer)
              .slice(0, 200)
              .map(b => [b.id, b.name]),
            () => {}
          )
        : null;
  if (where && app.selected) where.value = app.selected;
  const d = frameOf(
    def.title,
    h(
      'p',
      { class: 'dim' },
      `${name ? name + '. ' : ''}${law ? 'Закон' : 'Прибор'}, ${def.id}, версия ${def.version}.`
    ),
    def.note ? h('p', {}, def.note) : null,
    table(
      ['', ''],
      [
        ['Читает', READS(info.reads)],
        law
          ? ['Пишет', info.writes.map(([k, u]) => `${WRITES[k]}, ${u}`).join('; ')]
          : [
              'Измеряет',
              `${{ body: 'одно тело', total: 'сумму по телам', mean: 'среднее по телам', max: 'наибольшее' }[def.over]}, единица: ${info.unit || 'число'}`,
            ],
        ...(law
          ? []
          : [
              ['Каждые', `${num(def.every)} ${app.frame ? units().T : 'T'}`],
              ['Погрешность', `${num(100 * def.error)} %`],
              ['Задержка', num(def.delay)],
            ]),
        [
          'Параметры',
          Object.entries(def.params ?? {})
            .map(([k, q]) => `${q.label ?? k} = ${num(q.value)} ${q.unit ?? ''}`.trim())
            .join('; ') || 'нет',
        ],
        ['Сложность', `${info.nodes} узлов из ${EXPR_LIMITS.nodes}`],
        ['Отпечаток', info.hash.slice(0, 12)],
      ]
    ),
    where ? field('На каком теле', '', where) : null,
    here
      ? h(
          'p',
          { class: 'dim' },
          law
            ? 'Закон начнёт новую ветвь от начала: прежняя история останется при своих законах.'
            : 'Прибор только читает: ход мира от него не изменится.'
        )
      : h('p', { class: 'warn' }, 'Сначала откройте мир с телами.'),
    h(
      'div',
      { class: 'row end' },
      h('button', { onclick: () => d.close() }, 'Закрыть'),
      h('button', { onclick: () => download(`${def.id}.extension.json`, JSON.stringify(def, null, 1)) }, 'В файл'),
      h(
        'button',
        {
          onclick: () => {
            d.close();
            editExtension(def);
          },
        },
        'Изменить'
      ),
      h(
        'button',
        {
          class: 'primary',
          id: 'installExtension',
          disabled: !here,
          onclick: async () => {
            if (law) await inBranch(d, `Закон: ${def.title}`.slice(0, 80), { kind: 'law.install', payload: { def } });
            else {
              const r = await command('gauge.add', { def, ...(where ? { body: where.value } : {}) });
              if (r.ok) {
                d.close();
                refresh(true);
              }
            }
          },
        },
        law ? 'Поставить закон' : 'Поставить прибор'
      )
    )
  );
  openDialog(d);
}
/** Правка описания: текст JSON и немедленная проверка. Это данные, они не исполняются. */
export function editExtension(def) {
  const area = h('textarea', { rows: 18, class: 'code', spellcheck: 'false', 'aria-label': 'Описание расширения' }),
    says = h('p', { class: 'preview' });
  area.value = JSON.stringify(def, null, 1);
  let timer = 0;
  const look = async () => {
    const r = await app.client.ask('inspect', { text: area.value });
    await app.client.ask('discard');
    const ok = r.ok && r.kind === 'extension';
    text(
      says,
      ok
        ? `Годится: ${r.info.nodes} узлов, ${r.info.def.class === 'law' ? r.info.writes.map(([k, u]) => `${WRITES[k]}, ${u}`).join('; ') : `измеряет ${r.info.unit || 'число'}`}.`
        : textOf(r.diagnostics?.[0]) || 'Это не описание расширения.'
    );
    says.className = 'preview ' + (ok ? 'good' : 'bad');
    next.disabled = !ok;
    return ok ? r.info : null;
  };
  const next = h(
    'button',
    {
      class: 'primary',
      onclick: async () => {
        const info = await look();
        if (info) {
          d.close();
          extensionCard(info);
        }
      },
    },
    'Дальше'
  );
  area.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(look, 300);
  });
  const d = wide(
    frameOf(
      'Описание расширения',
      h(
        'p',
        { class: 'dim' },
        'Выражение — число, величина, {"value", "unit"} или список: операция и аргументы. Единицы проверяются.'
      ),
      area,
      says,
      h(
        'details',
        {},
        h('summary', {}, 'Величины и операции'),
        h(
          'p',
          {},
          h('b', {}, 'Тело: '),
          Object.entries(VARS)
            .map(([k, v]) => `${k} — ${v.label}`)
            .join('; '),
          '. Внутри sum те же величины другого тела: other.m, other.x.'
        ),
        h(
          'p',
          {},
          h('b', {}, 'Мир: '),
          Object.entries(WORLD_VARS)
            .map(([k, v]) => `${k} — ${v.label}`)
            .join('; '),
          '.'
        ),
        h('p', {}, h('b', {}, 'Операции: '), ['sum', ...Object.keys(OPS)].join(', '), '.')
      ),
      h('div', { class: 'row end' }, h('button', { onclick: () => d.close() }, 'Отмена'), next)
    )
  );
  openDialog(d);
  look();
}
/** Журнал прибора из файла. */
export function gaugeDialog(id) {
  const g = app.frame.gauges.find(x => x.id === id),
    T = units().T;
  if (!g) return;
  const d = frameOf(
    g.title,
    h(
      'p',
      { class: 'dim' },
      `${g.note ? g.note + ' ' : ''}Измерений ${g.count}, ещё в пути ${g.waiting}. Погрешность ${num(100 * g.error)} %, задержка ${num(g.delay)} ${T}.${g.body ? ` Стоит на «${nameOf(g.body)}».` : ''}`
    ),
    g.log.length
      ? h(
          'div',
          { class: 'scroll tall' },
          table(
            [`Случилось, ${T}`, `Записано, ${T}`, `Значение${g.unit ? ', ' + g.unit : ''}`, 'Погрешность'],
            [...g.log]
              .reverse()
              .map(q => [
                num(q.event, 5),
                num(q.received, 5),
                q.value === null ? 'нет' : num(q.value, 5),
                num(q.error, 2),
              ])
          )
        )
      : h('p', {}, 'Показаний ещё нет.'),
    h(
      'div',
      { class: 'row end' },
      h('button', { onclick: () => download(`${g.id}.gauge.csv`, gaugeCsv(g), 'text/csv') }, 'Таблица CSV'),
      h('button', { class: 'primary', onclick: () => d.close() }, 'Закрыть')
    )
  );
  openDialog(d);
}
