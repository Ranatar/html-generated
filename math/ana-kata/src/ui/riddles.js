// Загадки: вопрос, поле ответа, проверка расчётом. answer — число (с допуском tol) или строка (без учёта регистра);
// answer может быть функцией: ответ считается в момент проверки из той же геометрии, что рисует страница.
import { h, fmt } from './dom.js';

export function riddleBox(items) {
  const box = h('div', { class: 'riddles' }, h('h3', null, 'Загадки'));
  for (const it of items) {
    const inp = h('input', { type: 'text', placeholder: it.placeholder || 'ответ', 'aria-label': it.q });
    const verdict = h('div', { class: 'verdict' });
    const check = () => {
      const want = typeof it.answer === 'function' ? it.answer() : it.answer;
      const raw = inp.value.trim();
      let ok;
      if (typeof want === 'number') {
        const v = parseFloat(raw.replace(',', '.').replace('−', '-'));
        ok = isFinite(v) && Math.abs(v - want) <= (it.tol ?? 1e-6) * Math.max(1, Math.abs(want));
      } else {
        const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е').trim();
        ok = (Array.isArray(want) ? want : [want]).some((w) => norm(w) === norm(raw));
      }
      verdict.className = 'verdict ' + (ok ? 'ok' : 'bad');
      verdict.textContent = ok ? 'Верно. ' + (it.explain || '') : 'Пока нет' + (it.hint ? ': ' + it.hint : '.');
      if (!ok && raw === '?') verdict.textContent = 'Ответ: ' + (typeof want === 'number' ? fmt(want, 3) : (Array.isArray(want) ? want[0] : want)) + '. ' + (it.explain || '');
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    box.append(h('div', { class: 'riddle' }, h('div', { class: 'q' }, it.q), h('div', { class: 'row' }, inp, h('button', { class: 'btn small', onclick: check }, 'проверить')), verdict));
  }
  box.append(h('div', { class: 'hint keys' }, 'Знак «?» вместо ответа покажет решение.'));
  return box;
}
