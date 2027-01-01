// Боковые панели: слева — опыт и тела, справа — пара, выбранное тело, законы. Поля не пересоздаются, пока в них пишут.
import { h, $, num, fixed, parseNum, text, show } from './dom.js';
import { app, ask, refresh, body, say } from './app.js';
import { act } from './actions.js';
import { addBodyDialog, draftBody } from './dialogs.js';
import { PARAMS } from '../laws/params.js';
import { KINDS } from '../core/world.js';

const field = (label, unit, input) => h('label', { class: 'field' }, h('span', {}, label, unit ? h('i', {}, unit) : null), input);
/** Числовое поле: значение из мира показывается, пока поле не правят. */
function numberInput(get, set, props = {}) {
  const el = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', ...props });
  let edited = false;
  const commit = async () => {
    if (!edited) return;
    edited = false;
    const v = parseNum(el.value);
    if (Number.isNaN(v)) { el.setAttribute('aria-invalid', 'true'); say('Нужно число, например 0,8.', 'error'); edited = true; return; }
    el.removeAttribute('aria-invalid');
    await set(v);
    el.sync();
  };
  el.addEventListener('input', () => { edited = true; });
  el.addEventListener('change', commit);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { edited = false; el.sync(); el.blur(); } });
  el.sync = () => { if (!edited) { const s = num(get(), 6); if (el.value !== s) el.value = s; } };
  return el;
}

// ---------- левая панель ----------
const STEPS = [
  { id: 'circle', title: 'Пройдите круг', text: 'Запустите мир и дождитесь двух оборотов. Скорость уже круговая.', done: () => app.frame.branches.some((b) => b.done), do: ['Пуск', () => ask('play', { on: true })] },
  { id: 'ellipse', title: 'Замедлите копию', text: 'В копии от начала умножьте скорость на 0,8. Что станет с орбитой?', done: () => hasFactor(0.8), do: ['Копия × 0,8', () => copy(0.8)] },
  { id: 'escape', title: 'Ускорьте ещё одну', text: 'Теперь × 1,5. Вернётся ли планета?', done: () => hasFactor(1.5), do: ['Копия × 1,5', () => copy(1.5)] },
  { id: 'compare', title: 'Сравните ветви', text: 'Найдите момент, когда пути разошлись, и величину, по которой это видно раньше всего.', done: () => app.guide.compared, do: ['Открыть сравнение', () => { app.guide.compared = app.frame.branches.length > 1; app.dockTab = 'table'; app.panel = 'dock'; refresh(true); }] },
  { id: 'save', title: 'Сохраните опыт', text: 'В файл попадут все ветви, правки и контрольные хеши.', done: () => app.guide.saved, do: ['Сохранить', () => act('save')] },
  { id: 'verify', title: 'Повторите из файла', text: 'Откройте сохранённый файл: мир пересчитается с начала, и хеши должны совпасть.', done: () => app.guide.verified, do: ['Открыть файл', () => act('open')] },
];
const hasFactor = (x) => app.frame.branches.some((b) => b.change?.what === 'relativeSpeed' && b.change.value === x && b.t - b.forkTick * app.frame.step.num / app.frame.step.den >= 3);
async function copy(factor) { const r = await ask('pairSpeed', { factor, inCopy: true, from: 'main', tick: 0 }); if (r.ok) ask('play', { on: true }); }

export function buildLeft() {
  const root = $('#left');
  const task = h('div', { class: 'task' }), bar = h('div', { class: 'bar' }, h('i')), taskText = h('p', { class: 'dim' }), taskName = h('strong');
  const retry = h('button', { class: 'small', onclick: () => ask('command', { kind: 'task.start', payload: { kind: 'orbit.circular', args: pairArgs() } }) }, 'Начать попытку');
  task.append(taskName, bar, taskText, retry);
  const steps = STEPS.map((s, i) => { const b = h('button', { class: 'small', 'data-step': s.id, onclick: s.do[1] }, s.do[0]); return { s, el: h('li', {}, h('span', { class: 'mark', 'aria-hidden': 'true' }, String(i + 1)), h('div', {}, h('strong', {}, s.title), h('p', {}, s.text), b)), b }; });
  const guide = h('div', {}, h('h2', {}, 'Опыт'), h('ol', { class: 'steps' }, steps.map((x) => x.el)));
  const note = h('textarea', { rows: 2, placeholder: 'Что, по-вашему, случится?', oninput: () => { app.prediction = note.value; } });
  const list = h('ul', { class: 'bodies' });
  root.append(guide, h('div', {}, h('h2', {}, 'Предсказание'), note), h('div', {}, h('h2', {}, 'Задание'), task), h('div', {}, h('h2', {}, 'Тела'), list, h('button', { class: 'small', onclick: addBodyDialog }, 'Добавить тело')));
  const pairArgs = () => { const p = app.frame.pair ?? []; return { primary: p[0], secondary: p[1] }; };
  let listKey = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    show(guide, f.scenario === 'orbit');
    let current = true;
    for (const { s, el, b } of steps) { const d = !!s.done(); el.className = d ? 'done' : current ? 'current' : ''; show(b, !d && current); text($('.mark', el), d ? '✓' : String(STEPS.indexOf(s) + 1)); if (!d) current = false; }
    if (document.activeElement !== note && note.value !== app.prediction) note.value = app.prediction;
    const t = f.tasks[f.tasks.length - 1];
    text(taskName, t ? t.label : 'Стабильная круговая орбита');
    show(bar, !!t); show(retry, !t || t.status !== 'active');
    if (t) bar.firstChild.style.width = (t.status === 'done' ? 1 : t.fraction) * 100 + '%';
    bar.className = 'bar ' + (t?.status ?? '');
    text(taskText, !t ? 'Два оборота в одну сторону при эксцентриситете не больше 0,02.' : t.status === 'active' ? `${fixed(t.turns, 2)} из 2 оборотов. ${t.note ?? ''}` : { done: 'Выполнено. ', failed: 'Не выполнено. ', cancelled: 'Отменено. ' }[t.status] + (t.reason ?? ''));
    const key = f.bodies.map((b) => b.id + b.name + b.kind).join() + app.selected;
    if (key !== listKey) {
      listKey = key;
      list.replaceChildren(...f.bodies.map((b) => h('li', {}, h('button', { class: b.id === app.selected ? 'on' : '', 'aria-pressed': String(b.id === app.selected), onclick: () => { app.selected = b.id === app.selected ? null : b.id; refresh(true); } }, h('i', { class: 'dot ' + b.kind }), b.name, h('span', {}, b.tracer ? 'трассер' : KINDS[b.kind])))));
    }
  });
}

// ---------- правая панель ----------
export function buildRight() {
  const root = $('#right');
  // пара
  const rows = {}, pairTable = h('dl', { class: 'facts' });
  for (const [k, label] of [['ratio', 'Скорость / круговая'], ['e', 'Эксцентриситет e'], ['peri', 'Перицентр'], ['apo', 'Апоцентр'], ['period', 'Период'], ['energy', 'Энергия орбиты'], ['kind', 'Движение']]) { rows[k] = h('dd'); pairTable.append(h('dt', {}, label), rows[k]); }
  const factor = h('input', { type: 'text', inputmode: 'decimal', value: '0,8', 'aria-label': 'Доля круговой скорости', id: 'factor' });
  const withFactor = (inCopy) => async () => { const v = parseNum(factor.value); if (Number.isNaN(v)) { say('Нужно число, например 0,8.', 'error'); return; } const r = await ask('pairSpeed', { factor: v, inCopy }); if (r.ok) say(inCopy ? `Копия от начала, скорость × ${num(v)}.` : `Скорость пары теперь ${num(v)} круговой.`); };
  const pairTitle = h('p', { class: 'dim' });
  const pair = h('div', { id: 'pair' }, h('h2', {}, 'Пара'), pairTitle, pairTable, h('div', { class: 'inline' }, h('span', {}, 'Скорость ×'), factor, h('button', { class: 'small primary', id: 'copyFactor', onclick: withFactor(true) }, 'В копии от начала'), h('button', { class: 'small', onclick: withFactor(false) }, 'Здесь')));
  // тело
  const sel = () => body(app.selected);
  const edit = (set) => ask('command', { kind: 'body.edit', payload: { id: app.selected, set } });
  const name = h('input', { type: 'text', maxlength: 60, onchange: () => edit({ name: name.value.trim() || sel().name }) });
  const inputs = [numberInput(() => sel()?.m, (v) => edit({ m: v })), numberInput(() => sel()?.r, (v) => edit({ r: v }))];
  const vecRow = (f, label, unit) => { const els = [0, 1, 2].map((i) => numberInput(() => sel()?.[f][i], (v) => { const x = [...sel()[f]]; x[i] = v; return edit({ [f]: x }); }, { 'aria-label': `${label}, ${'xyz'[i]}` })); inputs.push(...els); return h('div', { class: 'vec' }, h('span', {}, label, h('i', {}, unit)), els); };
  const pastNote = h('p', { class: 'warn' }, 'Открыто прошлое: правка создаст новую ветвь отсюда.');
  const inspector = h('div', { id: 'inspector' }, h('h2', {}, 'Выбранное тело'), pastNote, field('Имя', '', name), h('div', { class: 'two' }, field('Масса', 'M', inputs[0]), field('Радиус', 'L', inputs[1])), vecRow('x', 'Положение', 'L'), vecRow('v', 'Скорость', 'L/T'),
    h('div', { class: 'row' }, h('button', { class: 'small', onclick: () => act('follow') }, 'Следить'), h('button', { class: 'small danger', onclick: () => act('remove') }, 'Удалить')));
  // новое тело
  const D = () => app.draft, upd = (k) => (v) => { D()[k] = v; refresh(true); };
  const dNum = [['m', 'Масса', 'M'], ['r', 'Радиус', 'L']].map(([k, l, u]) => { const i = numberInput(() => D()?.[k], upd(k)); inputs.push(i); return field(l, u, i); });
  const dVec = (f, label, unit) => { const els = [0, 1, 2].map((i) => numberInput(() => (f === 'v' && D() ? draftBody().v[i] : D()?.[f][i]), (v) => { const d = D(), base = f === 'v' ? draftBody().v : d[f]; const x = [...base]; x[i] = v; d[f] = x; if (f === 'v') { d.motion = 'custom'; motion.value = 'custom'; } refresh(true); }, { 'aria-label': `${label}, ${'xyz'[i]}` })); inputs.push(...els); return h('div', { class: 'vec' }, h('span', {}, label, h('i', {}, unit)), els); };
  const kind = h('select', { onchange: () => upd('kind')(kind.value) }, [['planet', 'Планета'], ['star', 'Звезда'], ['body', 'Другое тело']].map(([v, l]) => h('option', { value: v }, l)));
  const motion = h('select', { onchange: () => upd('motion')(motion.value) }, [['circular', 'По кругу вокруг опорного тела'], ['rest', 'Покоится'], ['custom', 'Задать числами']].map(([v, l]) => h('option', { value: v }, l)));
  const anchor = h('select', { onchange: () => upd('anchor')(anchor.value) });
  const dName = h('input', { type: 'text', maxlength: 60, placeholder: 'Можно не указывать', oninput: () => { D().name = dName.value.trim(); } });
  const place = async () => { const b = draftBody(); const r = await ask('command', { kind: 'body.add', payload: b }); if (r.ok) { app.draft = null; say(`Добавлено: ${b.name}.`); refresh(true); } };
  const draft = h('div', { id: 'draft' }, h('h2', {}, 'Новое тело'), h('p', { class: 'dim' }, 'Щёлкните по сцене, чтобы поставить его в плоскость z, или введите числа. Масса 0 — трассер: он чувствует тяготение, но никого не притягивает.'), field('Вид', '', kind), field('Имя', '', dName), h('div', { class: 'two' }, dNum), dVec('x', 'Положение', 'L'), field('Движение', '', motion), field('Опорное тело', '', anchor), dVec('v', 'Скорость', 'L/T'),
    h('div', { class: 'row' }, h('button', { onclick: () => { app.draft = null; refresh(true); } }, 'Отмена'), h('button', { class: 'primary', onclick: place }, 'Поставить')));
  // законы
  const laws = h('div', { id: 'laws' }, h('h2', {}, 'Законы мира'), Object.entries(PARAMS).map(([id, p]) => {
    const set = (value) => ask('command', { kind: 'param.set', payload: { name: id, value } });
    let input;
    if (p.values) { input = h('select', { onchange: () => set(input.value) }, Object.entries(p.values).map(([v, l]) => h('option', { value: v }, l))); input.sync = () => { if (input.value !== app.frame.params[id]) input.value = app.frame.params[id]; }; } else input = numberInput(() => app.frame.params[id], set);
    inputs.push(input);
    return h('div', { class: 'law' }, field(p.label, p.unit, input), h('p', { class: 'dim' }, p.effect));
  }));
  const balance = h('dl', { class: 'facts' }), bal = {};
  for (const [k, l] of [['energy', 'Дрейф энергии'], ['angular', 'Дрейф момента'], ['momentum', 'Дрейф импульса'], ['external', 'Внесено извне'], ['heat', 'Ушло в тепло']]) { bal[k] = h('dd'); balance.append(h('dt', {}, l), bal[k]); }
  root.append(draft, inspector, pair, laws, h('div', {}, h('h2', {}, 'Сохранение величин'), balance, h('p', { class: 'dim' }, 'Дрейф отсчитывается от последней правки или столкновения: это ошибка счёта, а не физика.')));
  let anchors = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const b = sel(), o = f.orbit;
    show(inspector, !!b && !app.draft); show(draft, !!app.draft); show(pair, !!o); show(pastNote, f.past);
    if (b && document.activeElement !== name) name.value = b.name;
    if (app.draft) { const k = f.bodies.map((x) => x.id + x.name).join(); if (k !== anchors) { anchors = k; anchor.replaceChildren(...f.bodies.map((x) => h('option', { value: x.id }, x.name))); } if (anchor.value !== app.draft.anchor) anchor.value = app.draft.anchor; kind.value = app.draft.kind; motion.value = app.draft.motion; }
    inputs.forEach((i) => i.sync());
    if (o) {
      text(pairTitle, f.pair.map((id) => body(id)?.name).join(' и '));
      text(rows.ratio, o.circular > 0 ? num(o.speed / o.circular, 4) : '—'); text(rows.e, o.e !== null && o.e < 1e-6 ? 'меньше 10⁻⁶' : num(o.e, 4)); text(rows.peri, num(o.periapsis) + ' L'); text(rows.apo, o.bound ? num(o.apoapsis) + ' L' : 'нет'); text(rows.period, o.bound ? num(o.period, 5) + ' T' : 'нет'); text(rows.energy, num(o.energy) + ' L²/T²');
      text(rows.kind, !o.bound ? 'улетает' : o.e <= 0.02 ? 'почти круг' : o.e > 0.999 ? 'падение по прямой' : 'эллипс');
    }
    text(bal.energy, num(f.balance.energy, 2)); text(bal.angular, num(f.balance.angular, 2)); text(bal.momentum, num(f.balance.momentum, 2)); text(bal.external, num(f.balance.external, 4)); text(bal.heat, num(f.balance.heat, 4));
  });
}
