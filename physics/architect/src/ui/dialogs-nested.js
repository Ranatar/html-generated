// Окна вложенных миров: запуск, темп, сообщение, копия, переписка.
import { h, num, plural } from './dom.js';
import { app, command, units } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { end, makeForm, table } from './kit.js';
import { NEST_TEMPLATES } from '../systems/nested-commands.js';
import { NEST_LIMITS } from '../systems/nested.js';
import { SCENARIOS } from '../scenarios/catalog.js';

const KEEP = ['profile', 'step', 'seed', 'params', 'bodies', 'life', 'minds', 'society', 'structures', 'exotic'];
/** Описание мира из каталога без роли, условий и всего, чего потомку нельзя. */
const plainConfig = key => {
  const c = SCENARIOS[key].config();
  return Object.fromEntries(KEEP.filter(k => c[k] !== undefined).map(k => [k, c[k]]));
};
const fits = key => {
  const c = SCENARIOS[key].config();
  return (
    ['orbital.dimensionless.v1', 'planetary.v1'].includes(c.profile) &&
    c.bodies?.length > 0 &&
    c.bodies.length <= NEST_LIMITS.bodies &&
    !c.nested
  );
};
export function nestDialog() {
  const f = app.frame,
    hosts = f.society.groups.filter(g => g.tech.includes('computing')),
    p = f.params,
    note = h('p', { class: 'preview' }),
    sources = [
      ...Object.entries(NEST_TEMPLATES).map(([k, t]) => ['t:' + k, t.label]),
      ...Object.keys(SCENARIOS)
        .filter(fits)
        .map(k => ['s:' + k, `из каталога: ${SCENARIOS[k].title}`]),
    ];
  const form = makeForm([
    {
      key: 'group',
      label: 'Кто считает',
      type: 'choice',
      options: hosts.map(g => [g.id, `${g.name}, запас ${num(g.energy, 3)}`]),
      onchange: () => tell(),
    },
    { key: 'source', label: 'Какой мир', type: 'choice', options: sources, value: 't:people', onchange: () => tell() },
    { key: 'name', label: 'Имя', type: 'text', max: 120, optional: true },
    {
      key: 'rate',
      label: 'Темп',
      unit: 'времени потомка за единицу времени хоста',
      type: 'number',
      value: 1,
      onchange: () => tell(),
    },
    { key: 'keep', label: 'Не трогать запас ниже', unit: 'энергии', type: 'number', value: 5 },
  ]);
  const ticks = () => {
    const q = form.get(),
      c = q.source[0] === 't' ? NEST_TEMPLATES[q.source.slice(2)].config() : plainConfig(q.source.slice(2)),
      n = c.bodies.length,
      s = c.step ?? { num: 1, den: 240 };
    return {
      ops:
        10 +
        n * (n + 1) +
        20 * (c.society?.groups.length ?? 0) +
        (c.exotic?.forms ?? []).reduce((a, f) => a + 10 + f.nodes.length + (f.links?.length ?? 0), 0),
      per: s.den / s.num,
      rate: q.rate,
    };
  };
  const tell = () => {
    try {
      const x = ticks(),
        cost = x.ops * x.per * x.rate;
      note.textContent = `Около ${num(cost, 3)} операций за ${units().T}: это ${num((cost * p.nestCost) / 1000, 3)} энергии за ${units().T} и память сверх того. Мощность хоста — ${num(p.nestPower)}, квоты хватит на ${num(p.nestQuota / (x.ops * x.per), 3)} единиц времени потомка. Запуск стоит 5 энергии.`;
    } catch {
      note.textContent = '';
    }
  };
  const d = frameOf(
    'Запустить вложенный мир',
    h(
      'p',
      { class: 'dim' },
      'Дочерний мир идёт только на оплаченные шаги. Сообщить ему что-нибудь или узнать о нём можно лишь по объявленным каналам.'
    ),
    form.els,
    note,
    end(
      () => d,
      'Запустить',
      () => {
        const { source, ...q } = form.get();
        return command('nest.create', {
          ...q,
          ...(source[0] === 't' ? { template: source.slice(2) } : { config: plainConfig(source.slice(2)) }),
        });
      }
    )
  );
  openDialog(d);
  tell();
}
export function paceDialog(q) {
  const form = makeForm([
      { key: 'rate', label: 'Темп', unit: 'к 1', type: 'number', value: q.rate },
      { key: 'keep', label: 'Не трогать запас ниже', unit: 'энергии', type: 'number', value: q.keep },
    ]),
    d = frameOf(
      `Темп: ${q.name}`,
      h(
        'p',
        { class: 'dim' },
        `Один такт стоит ${q.ops} ${plural(q.ops, 'операцию', 'операции', 'операций')}. Темп не меняет историю потомка — только то, как быстро она идёт и на сколько хватит хоста.`
      ),
      form.els,
      end(
        () => d,
        'Изменить',
        () => command('nest.pace', { id: q.id, ...form.get() })
      )
    );
  openDialog(d);
}
export function hailDialog(q) {
  const form = makeForm([
      { key: 'text', label: 'Сообщение', type: 'text', max: NEST_LIMITS.text, value: 'Вы слышите?' },
    ]),
    radio = q.groups.some(g => g.radio),
    d = frameOf(
      `Сообщение: ${q.name}`,
      h(
        'p',
        { class: radio ? 'dim' : 'warn' },
        radio
          ? 'Услышат группы с радиосвязью и ответят, если у них есть энергия.'
          : 'Сейчас там некому услышать: ни у кого нет радиосвязи.'
      ),
      form.els,
      h('p', { class: 'dim' }, `Канал стоит ${num(app.frame.params.nestChannel)} энергии за сообщение.`),
      end(
        () => d,
        'Отправить',
        () => command('nest.send', { id: q.id, text: form.get().text })
      )
    );
  openDialog(d);
}
export function copyDialog(q) {
  const f = app.frame,
    host = f.society.groups.find(g => g.id === q.host),
    able = g => g.id === q.host || g.body === host?.body || (host?.tech.includes('radio') && g.tech.includes('radio')),
    form = makeForm([
      {
        key: 'to',
        label: 'Кто будет хранить',
        type: 'choice',
        options: f.society.groups.filter(able).map(g => [g.id, g.id === q.host ? `${g.name} — сам хост` : g.name]),
        value: f.society.groups.find(g => g.id !== q.host && able(g))?.id ?? q.host,
      },
    ]);
  const d = frameOf(
    `Копия: ${q.name}`,
    h(
      'p',
      { class: 'dim' },
      'Копия — настоящее состояние на этот такт. К другой группе она летит со скоростью света, хранитель платит за память. Погибнет хост — продолжить можно будет только из копии; квота при этом не обновится.'
    ),
    form.els,
    end(
      () => d,
      'Снять копию',
      () => command('nest.copy', { id: q.id, ...form.get() })
    )
  );
  openDialog(d);
}
export const mailDialog = q =>
  openDialog(
    frameOf(
      `Переписка: ${q.name}`,
      table(
        [`Когда, ${units().T}`, 'Такт потомка', 'Куда', 'Текст'],
        [...q.mail].reverse().map(m => [num(m.t, 4), String(m.tick), m.up ? 'от них' : 'к ним', m.text])
      )
    )
  );
