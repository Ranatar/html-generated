// Окна форм на других носителях: новая форма, связи сети, паспорт правил.
import { h, plural } from './dom.js';
import { app, command, nameOf } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { check, end, input } from './kit.js';
import { choice, field } from './forms.js';
import { FORMS } from '../laws/forms.js';
import { heatOf } from '../systems/exotic.js';

const RULES = [
  ['carrier', 'Носитель'],
  ['stability', 'Устойчивость'],
  ['exchange', 'Обмен'],
  ['copying', 'Копирование'],
  ['environment', 'Среда'],
  ['death', 'Гибель'],
];
const passport = k =>
  h(
    'dl',
    { class: 'facts tall-facts' },
    RULES.map(([r, l]) => [h('dt', {}, l), h('dd', {}, FORMS[k][r])])
  );
export const passportDialog = k =>
  openDialog(
    frameOf(
      FORMS[k].label,
      h(
        'p',
        { class: 'dim' },
        'Авторская формализация, а не утверждение о природе. На движение тел форма не действует.'
      ),
      passport(k)
    )
  );
export function formDialogNew() {
  const f = app.frame,
    p = f.params,
    rules = h('div'),
    list = h('div', { class: 'checks scroll tall' }),
    says = h('p', { class: 'dim' }),
    name = input('', { maxlength: 120, placeholder: 'Можно не указывать' });
  let picked = new Set();
  const able = k => f.bodies.filter(b => (k === 'plasma' ? heatOf(b, p) !== null : !b.cloud && !b.galaxy && !b.halo)),
    count = () => {
      const n = picked.size,
        I = FORMS[kind.value];
      says.textContent = `Выбрано ${n} ${plural(n, 'тело', 'тела', 'тел')}, нужно ${I.max === I.min ? I.min : `от ${I.min} до ${I.max}`}.`;
    };
  const draw = () => {
    const k = kind.value,
      near = app.selected ? f.bodies.find(b => b.id === app.selected) : null;
    let all = able(k);
    if (near)
      all = [...all].sort(
        (a, b) => Math.hypot(...a.x.map((x, i) => x - near.x[i])) - Math.hypot(...b.x.map((x, i) => x - near.x[i]))
      );
    picked = new Set(
      all
        .slice(
          0,
          k === 'plasma' ? 1 : k === 'network' ? Math.min(6, all.length) : Math.min(FORMS.swarm.max, all.length)
        )
        .map(b => b.id)
    );
    rules.replaceChildren(passport(k));
    list.replaceChildren(
      ...all.slice(0, 200).map(b =>
        check(b.name, picked.has(b.id), on => {
          if (on) picked.add(b.id);
          else picked.delete(b.id);
          count();
        })
      )
    );
    count();
  };
  const kind = choice(
    Object.entries(FORMS).map(([k, v]) => [k, v.label]),
    draw,
    { id: 'formKind' }
  );
  const d = frameOf(
    'Новая форма',
    field('Вид', '', kind),
    rules,
    h('p', { class: 'sub' }, 'Носители'),
    list,
    says,
    field('Имя', '', name),
    h('p', { class: 'dim' }, 'Узлы сети соединятся цепочкой в порядке списка; связи потом можно поправить.'),
    end(
      () => d,
      'Добавить',
      () =>
        command('form.add', {
          kind: kind.value,
          nodes: [...picked],
          ...(name.value.trim() ? { name: name.value.trim() } : {}),
        })
    )
  );
  openDialog(d);
  draw();
}
export function linkDialog(f) {
  const opts = f.nodes.map(id => [id, nameOf(id)]),
    a = choice(opts, () => tell()),
    b = choice(opts, () => tell()),
    says = h('p', { class: 'dim' });
  b.value = f.nodes[1];
  const have = () => f.links.some(l => l.includes(a.value) && l.includes(b.value) && a.value !== b.value),
    tell = () => {
      says.textContent =
        a.value === b.value
          ? 'Выберите два разных узла.'
          : have()
            ? 'Связь есть: её можно разорвать.'
            : 'Связи нет: её можно провести.';
    };
  const d = frameOf(
    `Связи: ${f.name}`,
    field('Узел', '', a),
    field('и узел', '', b),
    says,
    h(
      'p',
      { class: 'dim' },
      'Если после разрыва сеть распадётся, останется больший кусок, а меньше трёх узлов не выживает.'
    ),
    end(
      () => d,
      'Переключить',
      () => command('form.link', { id: f.id, a: a.value, b: b.value, on: !have() })
    )
  );
  openDialog(d);
  tell();
}
