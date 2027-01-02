// Конструктор: вложенные миры, формы на других носителях и расширения в начальном состоянии.
import { h } from './dom.js';
import { choice } from './forms.js';
import { FORMS } from '../laws/forms.js';
import { NEST_TEMPLATES } from '../systems/nested-commands.js';

const idOf = (k, i) => k + String(i + 1).padStart(4, '0'),
  rowsOf = (rows, redraw) =>
    h(
      'ul',
      { class: 'plain-list' },
      rows.map(([t, drop]) =>
        h(
          'li',
          {},
          t,
          ' ',
          h(
            'button',
            {
              class: 'small',
              onclick: () => {
                drop();
                redraw();
              },
            },
            'Убрать'
          )
        )
      )
    );
export function nestPane(config, redraw) {
  if (config.params.nesting !== 'on' || config.params.society !== 'on') return [];
  const groups = (config.society?.groups ?? []).map((g, i) => [idOf('g', i), g]),
    able = groups.filter(
      ([id, g]) =>
        (g.tech ?? []).includes('computing') &&
        (config.nested?.sims ?? []).filter(q => q.group === id).length < config.params.nestActive
    ),
    sims = config.nested?.sims ?? [];
  const host = choice(
      able.map(([id, g]) => [id, g.name ?? id]),
      () => {}
    ),
    kind = choice(
      Object.entries(NEST_TEMPLATES).map(([k, t]) => [k, t.label]),
      () => {}
    ),
    drop = i => {
      sims.splice(i, 1);
      if (!sims.length) delete config.nested;
    };
  return [
    h(
      'section',
      { id: 'nestPane' },
      h('h3', {}, 'Вложенные миры'),
      sims.length
        ? rowsOf(
            sims.map((q, i) => [
              `${q.name ?? NEST_TEMPLATES[q.template]?.label ?? 'Свой мир'}, считает «${groups.find(([id]) => id === q.group)?.[1].name ?? q.group}», темп ${q.rate ?? 1}`,
              () => drop(i),
            ]),
            redraw
          )
        : null,
      able.length
        ? h(
            'div',
            { class: 'row' },
            host,
            kind,
            h(
              'button',
              {
                class: 'small',
                onclick: () => {
                  config.nested = { sims: [...sims, { group: host.value, template: kind.value }] };
                  redraw();
                },
              },
              'Запустить с начала'
            )
          )
        : h(
            'p',
            { class: 'dim' },
            sims.length ? 'Больше активных миров предел не допускает.' : 'Нужна группа с умением «Вычисления».'
          )
    ),
  ];
}
export function carrierPane(config, redraw) {
  if (config.params.exotic !== 'on') return [];
  const forms = config.exotic?.forms ?? [],
    bodies = config.bodies ?? [],
    kind = choice(
      Object.entries(FORMS).map(([k, v]) => [k, v.label]),
      () => {}
    );
  const fit = {
      plasma: b => b.kind === 'star' || b.kind === 'cloud',
      network: b => !['cloud', 'galaxy', 'halo'].includes(b.kind),
      swarm: b => !['cloud', 'galaxy', 'halo'].includes(b.kind),
    },
    pick = k => {
      const ok = bodies.map((b, i) => [b, idOf('b', i)]).filter(([b]) => fit[k](b));
      return (
        k === 'plasma'
          ? ok.slice(0, 1)
          : k === 'network'
            ? ok.filter(([b]) => !b.tracer).slice(0, 6)
            : (ok.some(([b]) => b.tracer) ? ok.filter(([b]) => b.tracer) : ok).slice(0, FORMS.swarm.max)
      ).map(([, id]) => id);
    },
    note = h('p', { class: 'dim' });
  return [
    h(
      'section',
      { id: 'carrierPane' },
      h('h3', {}, 'Другие носители'),
      forms.length
        ? rowsOf(
            forms.map((f, i) => [
              `${f.name ?? FORMS[f.kind].label}: ${FORMS[f.kind].label.toLowerCase()}, носителей ${f.nodes.length}`,
              () => {
                forms.splice(i, 1);
                if (!forms.length) delete config.exotic;
              },
            ]),
            redraw
          )
        : null,
      h(
        'div',
        { class: 'row' },
        kind,
        h(
          'button',
          {
            class: 'small',
            onclick: () => {
              const nodes = pick(kind.value);
              if (nodes.length < FORMS[kind.value].min) {
                note.textContent = `Подходящих тел ${nodes.length}, а нужно не меньше ${FORMS[kind.value].min}.`;
                return;
              }
              config.exotic = { forms: [...forms, { kind: kind.value, nodes }] };
              redraw();
            },
          },
          'Добавить на подходящие тела'
        )
      ),
      note
    ),
  ];
}
/** Законы и приборы образца; новые открывают файлом или описывают уже в мире — до первого такта они встают на место. */
export function filePane(config, redraw) {
  const rows = [
    ...(config.laws ?? []).map((l, i) => [
      `Закон: ${l.title}, версия ${l.version}`,
      () => {
        config.laws.splice(i, 1);
        if (!config.laws.length) delete config.laws;
      },
    ]),
    ...(config.gauges ?? []).map((g, i) => [
      `Прибор: ${(g.def ?? g).title}`,
      () => {
        config.gauges.splice(i, 1);
        if (!config.gauges.length) delete config.gauges;
      },
    ]),
  ];
  return rows.length ? [h('section', {}, h('h3', {}, 'Расширения'), rowsOf(rows, redraw))] : [];
}
