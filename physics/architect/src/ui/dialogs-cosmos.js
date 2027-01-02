// Окна космоса: новая область, канал, отправка вещества.
import { h, num, parseNum } from './dom.js';
import { app, command, refresh, units } from './app.js';
import { openDialog, frameOf } from './dialogs.js';
import { field, choice } from './forms.js';
import { SCENARIOS } from '../scenarios/catalog.js';
import { PROFILES } from '../laws/params.js';
import { COSMIC } from '../core/cosmos.js';

const text = (value, props) => h('input', { type: 'text', inputmode: 'decimal', value, ...props }),
  val = el => parseNum(el.value);
const buttons = (d, label, run) =>
  h(
    'div',
    { class: 'row end' },
    h('button', { onclick: () => d().close() }, 'Отмена'),
    h(
      'button',
      {
        class: 'primary',
        onclick: async () => {
          const r = await run();
          if (r.ok) d().close();
        },
      },
      label
    )
  );

export function domainDialog() {
  const base = Object.entries(SCENARIOS)
    .map(([k, s]) => [k, s, s.config()])
    .filter(([, , c]) => c.profile !== COSMIC);
  const note = h('p', { class: 'dim' }),
    kind = choice(
      base.map(([k, s]) => [k, s.title]),
      () => tell()
    ),
    name = h('input', { type: 'text', maxlength: 60, placeholder: 'Можно не указывать' });
  const tell = () => {
    const c = base.find(([k]) => k === kind.value)[2],
      p = PROFILES[c.profile];
    note.textContent = `${p.label} профиль: ${p.units.length}, ${p.units.mass}, ${p.units.time}. Такт ${p.step.num}/${p.step.den} ${p.units.time}, у космоса — ${app.frame.step.num}/${app.frame.step.den} ${units().T}.`;
  };
  const n = app.frame.cosmos.domains.length,
    xs = [6 * Math.cos(n * 2), 6 * Math.sin(n * 2), 0].map((v, i) => text(num(v, 3), { 'aria-label': 'xyz'[i] })),
    per = [text('4'), text('1')];
  const d = frameOf(
    'Новая область',
    h('p', {}, 'Область — отдельный мир со своими законами. Расширение раздвигает области, но внутрь не проникает.'),
    field('Начальный мир', '', kind),
    note,
    field('Имя', '', name),
    h('div', { class: 'vec' }, h('span', {}, 'Место', h('i', {}, 'сопутствующие координаты')), xs),
    h('div', { class: 'two' }, field('Своих тактов', '', per[0]), field('на столько общих', '', per[1])),
    buttons(
      () => d,
      'Добавить',
      () => {
        const config = base.find(([k]) => k === kind.value)[2];
        return command('domain.add', {
          ...(name.value.trim() ? { name: name.value.trim() } : { name: SCENARIOS[kind.value].title }),
          x: xs.map(val),
          per: { num: val(per[0]), den: val(per[1]) },
          config,
        });
      }
    )
  );
  tell();
  openDialog(d);
}

export function channelDialog() {
  const c = app.frame.cosmos,
    opts = c.domains.map(d => [d.id, d.name]),
    from = choice(opts, () => same()),
    to = choice(opts, () => same());
  to.value = opts[1][0];
  const kind = choice(
      [
        ['mass', 'вещество'],
        ['signal', 'сигнал'],
      ],
      () => same()
    ),
    mode = choice(
      [
        ['light', 'по расстоянию и скорости света'],
        ['fixed', 'заданная'],
      ],
      () => same()
    ),
    delay = text('1'),
    factor = text('1'),
    amount = text(''),
    every = text(''),
    warn = h('p', { class: 'dim' });
  const delayField = field('Задержка', units().T, delay),
    factorField = field('Перевод массы', 'единиц получателя в единице отправителя', factor),
    flow = h(
      'div',
      { class: 'two' },
      field('Порция потока', 'можно не задавать', amount),
      field('Каждые', units().T, every)
    );
  const same = () => {
    const A = c.domains.find(d => d.id === from.value),
      B = c.domains.find(d => d.id === to.value),
      other = A.units.mass !== B.units.mass;
    delayField.hidden = mode.value !== 'fixed';
    factorField.hidden = kind.value !== 'mass' || !other;
    flow.hidden = kind.value !== 'mass';
    if (!other) factor.value = '1';
    else if (factor.value === '1') factor.value = '';
    warn.textContent =
      A === B
        ? 'Выберите разные области.'
        : other && kind.value === 'mass'
          ? `Единицы разные: ${A.units.mass} и ${B.units.mass}. Без перевода соединить нельзя.`
          : 'Вещество списывается у самого тяжёлого тела отправителя и приходит к самому тяжёлому телу получателя.';
  };
  const d = frameOf(
    'Канал между областями',
    h('div', { class: 'two' }, field('Откуда', '', from), field('Куда', '', to)),
    h('div', { class: 'two' }, field('Что переносит', '', kind), field('Задержка', '', mode)),
    delayField,
    factorField,
    flow,
    warn,
    buttons(
      () => d,
      'Проложить',
      () =>
        command('channel.add', {
          from: from.value,
          to: to.value,
          kind: kind.value,
          mode: mode.value,
          ...(mode.value === 'fixed' ? { delay: val(delay) } : {}),
          ...(factorField.hidden || !factor.value.trim() ? {} : { factor: val(factor) }),
          ...(kind.value === 'mass' && amount.value.trim() ? { amount: val(amount), every: val(every) } : {}),
        })
    )
  );
  same();
  openDialog(d);
}

export function sendDialog(q) {
  const A = app.frame.cosmos.domains.find(d => d.id === q.from),
    body = choice(
      A.list.map(b => [b.id, `${b.name}, масса ${num(b.m, 4)}`]),
      () => {}
    ),
    amount = text('0,05');
  const d = frameOf(
    `Отправить: ${q.name}`,
    field('От какого тела', '', body),
    field('Сколько', A.units.mass, amount),
    h('p', { class: 'dim' }, 'Масса спишется сразу и один раз. Пока посылка в пути, её нет ни в одной области.'),
    buttons(
      () => d,
      'Отправить',
      async () => {
        const r = await command('channel.send', { channel: q.id, amount: val(amount), source: body.value });
        refresh(true);
        return r;
      }
    )
  );
  openDialog(d);
}
