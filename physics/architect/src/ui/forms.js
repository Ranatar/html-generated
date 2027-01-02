// Поля ввода. Значение из мира показывается, пока поле не правят; число принимается с запятой и точкой.
import { h, num, parseNum } from './dom.js';
import { say } from './app.js';

export const field = (label, unit, input, hint) =>
  h('label', { class: 'field', title: hint ?? null }, h('span', {}, label, unit ? h('i', {}, unit) : null), input);

/** @param inc шаг для стрелок вверх и вниз, с Shift — вдесятеро больше
    @param check проверка до отправки: (число) → текст отказа либо null */
export function numberInput(get, set, { live, check, inc, ...props } = {}) {
  const el = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', ...props });
  let edited = false;
  const commit = async () => {
    if (!edited) return;
    edited = false;
    const v = parseNum(el.value);
    const bad = Number.isNaN(v) ? 'Нужно число, например 0,8.' : check?.(v);
    if (bad) {
      el.setAttribute('aria-invalid', 'true');
      say(bad, 'error');
      edited = true;
      return;
    }
    el.removeAttribute('aria-invalid');
    await set(v);
    live?.(null);
    el.sync();
  };
  el.addEventListener('input', () => {
    edited = true;
    live?.(parseNum(el.value));
  });
  el.addEventListener('change', commit);
  el.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    }
    /* иначе тот же Enter нажмёт кнопку в окне подтверждения */ if (
      inc &&
      (e.key === 'ArrowUp' || e.key === 'ArrowDown')
    ) {
      const v = parseNum(el.value);
      if (Number.isNaN(v)) return;
      e.preventDefault();
      el.value = num(Number((v + (e.key === 'ArrowUp' ? 1 : -1) * inc * (e.shiftKey ? 10 : 1)).toPrecision(12)), 8);
      edited = true;
      live?.(parseNum(el.value));
    }
    if (e.key === 'Escape') {
      edited = false;
      el.removeAttribute('aria-invalid');
      live?.(null);
      el.sync();
      el.blur();
    }
  });
  el.sync = () => {
    if (!edited) {
      const v = get(),
        s = v === undefined || v === null ? '' : num(v, 6);
      if (el.value !== s) el.value = s;
    }
  };
  return el;
}
/** Отказ по знаку: у массы и размера он понятен сразу, мир для этого не нужен. */
export const notNegative = what => v => (v < 0 ? `${what} не может быть отрицательной.` : null);
export const vector = (label, unit, get, set, inputs) => {
  const els = [0, 1, 2].map(i =>
    numberInput(
      () => get()?.[i],
      v => {
        const x = [...get()];
        x[i] = v;
        return set(x);
      },
      { 'aria-label': `${label}, ${'xyz'[i]}` }
    )
  );
  inputs.push(...els);
  return h('div', { class: 'vec' }, h('span', {}, label, h('i', {}, unit)), els);
};
export const choice = (options, onchange, props = {}) =>
  h(
    'select',
    { onchange: e => onchange(e.target.value), ...props },
    options.map(([v, l]) => h('option', { value: v }, l))
  );
