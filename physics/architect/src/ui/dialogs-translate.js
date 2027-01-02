// Перевод мира в другой профиль: таблица преобразований, что потеряется, и новый мир — только по подтверждению.
import { h, num } from './dom.js';
import { app, say } from './app.js';
import { frameOf, launch, openDialog } from './dialogs.js';
import { choice, field } from './forms.js';
import { table, wide } from './kit.js';
import { constructorDialog } from './constructor.js';
import { PROFILES } from '../laws/params.js';
import { targetsOf } from '../laws/translate.js';

export function translateDialog() {
  const f = app.frame,
    list = targetsOf(f.profile),
    fresh = h(
      'button',
      {
        onclick: () => {
          d.close();
          constructorDialog();
        },
      },
      'Собрать новый мир'
    );
  if (!list.length) {
    const d0 = frameOf(
      'Другой профиль',
      h(
        'p',
        {},
        `Мир профиля «${PROFILES[f.profile].label}» в другие профили не переводится: у них другое устройство, а не только другие единицы.`
      ),
      h(
        'div',
        { class: 'row end' },
        h(
          'button',
          {
            onclick: () => {
              d0.close();
              constructorDialog();
            },
          },
          'Собрать новый мир'
        )
      )
    );
    openDialog(d0);
    return;
  }
  const box = h('div'),
    to = choice(
      list.map(p => [p, PROFILES[p].label]),
      () => tell()
    ),
    go = h(
      'button',
      {
        class: 'primary',
        onclick: async () => {
          const r = last;
          if (!r?.config) return;
          d.close();
          await launch({
            config: r.config,
            task: null,
            title: `${app.title}: ${PROFILES[to.value].label.toLowerCase()} профиль`,
            view: {},
          });
          say('Создан новый мир; прежний сохранён в автосохранениях.');
        },
      },
      'Создать мир в новом профиле'
    );
  let last = null;
  async function tell() {
    const r = (last = await app.client.ask('translate', { to: to.value })),
      bad = (r.diagnostics ?? []).filter(x => x.severity === 'error');
    go.disabled = !r.config;
    box.replaceChildren(
      ...[
        r.table?.length
          ? table(
              ['Величина', 'Было', 'Станет', 'По какому правилу'],
              r.table.map(q => [q.what, num(q.from, 5), num(q.to, 5), q.rule])
            )
          : null,
        ...(r.notes ?? []).map(x => h('p', { class: 'dim' }, x)),
        r.lost?.length
          ? h(
              'div',
              {},
              h('p', { class: 'sub' }, 'Не переносится'),
              h(
                'ul',
                {},
                r.lost.map(x => h('li', {}, x))
              )
            )
          : null,
        bad.length
          ? h(
              'div',
              {},
              h('p', { class: 'bad' }, 'Так перевести нельзя. Вместо этого можно собрать новый мир.'),
              h(
                'ul',
                { class: 'diags' },
                bad.slice(0, 6).map(x => h('li', { class: 'error' }, x.message))
              )
            )
          : null,
      ].filter(Boolean)
    );
  }
  const d = wide(
    frameOf(
      'Перевести в другой профиль',
      h(
        'p',
        { class: 'dim' },
        'Получится новый мир с тем же, что есть сейчас, — телами, жизнью, обществами, приборами, — записанный в других единицах. Открытый мир и его история не меняются; у нового своя хроника.'
      ),
      field('Профиль', '', to),
      box,
      h('div', { class: 'row end' }, fresh, go)
    )
  );
  openDialog(d);
  tell();
}
