// Общие части окон: поля, таблица, окно-форма из описания.
import { h, num, parseNum } from './dom.js';
import { refresh } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { choice, field } from './forms.js';

export const wide = d => {
  d.classList.add('wide');
  return d;
};
export const input = (value, props) => h('input', { type: 'text', value, ...props }),
  number = (value, props) => input(value, { inputmode: 'decimal', ...props });
/** Кнопки окна: run возвращает ответ исполнителя; удачный закрывает окно. */
export const end = (d, label, run) =>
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
          if (r?.ok) {
            d().close();
            refresh(true);
          }
        },
      },
      label
    )
  );
export const table = (head, rows, pick) =>
  h(
    'div',
    { class: 'scroll' },
    h(
      'table',
      { class: 'data' },
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          head.map(x => h('th', {}, x))
        )
      ),
      h(
        'tbody',
        {},
        rows.map((r, i) =>
          h(
            'tr',
            { class: pick?.(r, i) ?? null },
            r.map(x => h('td', {}, x))
          )
        )
      )
    )
  );
export const check = (label, on, onchange) => {
  const el = h('input', { type: 'checkbox', checked: !!on, onchange: () => onchange?.(el.checked) });
  const box = h('label', { class: 'check' }, el, label);
  box.input = el;
  return box;
};
export const textOf = d => (d ? `${d.message}${d.fix ? ' ' + d.fix : ''}` : '');

/** Поле вектора: n чисел. */
export function numbers(label, unit, values, names = ['x', 'y', 'z']) {
  const els = values.map((v, i) => number(num(v, 5), { 'aria-label': `${label}, ${names[i] ?? i + 1}` }));
  return {
    el: h('div', { class: 'vec' }, h('span', {}, label, unit ? h('i', {}, unit) : null), els),
    els,
    get: () => els.map(e => parseNum(e.value)),
  };
}

/**
 * Поле из описания: {key, label, unit?, type, value?, options?, hint?, n?, names?, optional?}.
 * type: text, number, list — через запятую, integers, flag, choice, vector.
 */
export function makeField(q) {
  const v = q.value;
  if (q.type === 'flag') {
    const c = check(q.label, v ?? false, q.onchange);
    return { el: c, get: () => c.input.checked };
  }
  if (q.type === 'choice') {
    const s = choice(q.options, q.onchange ?? (() => {}), { 'aria-label': q.label });
    if (v !== undefined && v !== null) s.value = String(v);
    return {
      el: field(q.label, q.unit ?? '', s, q.hint),
      get: () => (q.optional && s.value === '' ? undefined : s.value),
      input: s,
    };
  }
  if (q.type === 'vector') return numbers(q.label, q.unit, v ?? [0, 0, 0], q.names);
  const shown =
      v === undefined || v === null
        ? ''
        : q.type === 'number'
          ? num(v, 6)
          : Array.isArray(v)
            ? v.join(', ')
            : String(v),
    el =
      q.type === 'number'
        ? number(shown, { placeholder: q.optional ? 'можно не указывать' : null })
        : input(shown, { maxlength: q.max ?? 400, placeholder: q.optional ? 'Можно не указывать' : null });
  if (q.onchange) el.addEventListener('input', () => q.onchange());
  const get = () => {
    const t = el.value.trim();
    if (!t && q.optional) return undefined;
    return q.type === 'number'
      ? parseNum(t)
      : q.type === 'list'
        ? t
            .split(',')
            .map(x => x.trim())
            .filter(Boolean)
        : q.type === 'integers'
          ? t
              .split(/[,;\s]+/)
              .filter(Boolean)
              .map(Number)
          : t;
  };
  return { el: field(q.label, q.unit ?? '', el, q.hint), get, input: el };
}
/** Набор полей: get собирает значения, пустые необязательные поля пропускает. */
export function makeForm(list) {
  const all = list.map(q => [q.key, makeField(q)]);
  return {
    els: all.map(([, f]) => f.el),
    fields: Object.fromEntries(all),
    get: () => Object.fromEntries(all.map(([k, f]) => [k, f.get()]).filter(([, v]) => v !== undefined)),
  };
}
/** Окно с полями. run(values) → ответ. note — пояснение или функция от значений. */
export function formDialog(title, list, label, run, note, head = null) {
  const f = makeForm(list),
    p = h('p', { class: 'dim' }, typeof note === 'string' ? note : ''),
    d = frameOf(
      title,
      head,
      f.els,
      note ? p : null,
      end(
        () => d,
        label,
        () => run(f.get())
      )
    );
  openDialog(d);
  return { d, form: f };
}
