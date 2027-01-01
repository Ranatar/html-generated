// Окна: родословная жизни, занос, группа и её архив, носители, серия опытов.
import { h, num, parseNum, plural } from './dom.js';
import { app, ask, body, command, nameOf, refresh, units, unitFor } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { choice, field } from './forms.js';
import { download } from './files.js';
import { lineName, WHY } from './journal-living.js';
import { CELL_NAMES, GUILDS, TRAITS, baseTraits } from '../systems/life.js';
import { CLAIMS, DEEDS, GOALS } from '../systems/society.js';
import { TECHS, techClosed } from '../laws/techs.js';
import { OUTCOMES, paramLabel } from '../history/series.js';
import { METRICS } from '../history/recorder.js';
import { GROUPS, PARAMS, PROFILES, isActive } from '../laws/params.js';

const wide = (d) => { d.classList.add('wide'); return d; };
const input = (value, props) => h('input', { type: 'text', value, ...props }), number = (value, props) => input(value, { inputmode: 'decimal', ...props });
const end = (d, label, run) => h('div', { class: 'row end' }, h('button', { onclick: () => d().close() }, 'Отмена'), h('button', { class: 'primary', onclick: async () => { const r = await run(); if (r?.ok) { d().close(); refresh(true); } } }, label));
const table = (head, rows) => h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, head.map((x) => h('th', {}, x)))), h('tbody', {}, rows.map((r) => h('tr', {}, r.map((x) => (x instanceof HTMLElement ? h('td', {}, x) : h('td', {}, x))))))));
const SVG = 'http://www.w3.org/2000/svg', svg = (tag, attrs, ...kids) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };
export const GUILD_COLORS = { producer: '#9fca72', decomposer: '#e0ad4f', consumer: '#e57a62', parasite: '#b995e6' };

/** Родословная: строка — линия, длина — срок её жизни, дуга — от кого произошла. */
export function treeDialog(id) {
  const H = app.frame.life.find((x) => x.body === id), t1 = app.frame.local.t, all = [...H.past.map((l) => ({ ...l, end: l.gone })), ...H.lines.map((l) => ({ ...l, end: t1, alive: true }))], kids = new Map(), ids = new Set(all.map((l) => l.id)), order = [];
  for (const l of all) { const p = ids.has(l.parent) ? l.parent : ''; kids.set(p, [...(kids.get(p) ?? []), l]); } const walk = (p) => (kids.get(p) ?? []).sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1)).forEach((l) => { order.push(l); walk(l.id); }); walk('');
  const t0 = Math.min(t1, ...all.map((l) => l.born)), W = 560, R = 18, L = 78, X = (t) => L + (W - L - 90) * (t - t0) / Math.max(1e-9, t1 - t0), row = new Map(order.map((l, i) => [l.id, i * R + 12]));
  const pic = svg('svg', { viewBox: `0 0 ${W} ${order.length * R + 6}`, width: W, class: 'tree', role: 'img', 'aria-label': `Родословная: линий ${order.length}` });
  for (const l of order) { const y = row.get(l.id), c = GUILD_COLORS[l.guild]; if (row.has(l.parent)) pic.append(svg('path', { d: `M${X(l.born)} ${row.get(l.parent)}V${y}`, stroke: '#50658c', fill: 'none' })); pic.append(svg('text', { x: 2, y: y + 4, class: 'tree-name' }, lineName(l.id)), svg('line', { x1: X(l.born), x2: Math.max(X(l.end), X(l.born) + 2), y1: y, y2: y, stroke: c, 'stroke-width': l.alive ? 5 : 2.5, 'stroke-linecap': 'round' }), svg('text', { x: Math.max(X(l.end), X(l.born) + 2) + 7, y: y + 4, class: 'tree-note' }, l.alive ? 'жива' : WHY[l.why])); }
  openDialog(frameOf(`Родословная: ${nameOf(id)}`, h('p', { class: 'dim' }, `Время слева направо: от ${num(t0, 3)} до ${num(t1, 3)} ${units().T}. Толстые — живые. Показаны последние 200 исчезнувших линий; всего исчезло ${H.gone}.`), h('p', { class: 'keyline' }, Object.entries(GUILDS).map(([k, g]) => h('span', { title: g.text }, h('i', { class: 'swatch', style: `background:${GUILD_COLORS[k]}` }), g.label))), order.length ? h('div', { class: 'scroll tall' }, pic) : h('p', {}, 'Здесь ещё никто не жил.')));
}

export function implantDialog(id) {
  const c = body(id).climate, T = (c.north + c.south) / 2, base = baseTraits({ tOpt: Math.round(T) }), guild = choice(Object.entries(GUILDS).map(([k, g]) => [k, g.label]), () => { note.textContent = GUILDS[guild.value].text; }), medium = choice([['sea', 'водная'], ['land', 'сухопутная']], () => { cell.value = medium.value === 'sea' ? '0' : '1'; }), cell = choice(CELL_NAMES.map((x, i) => [String(i), x]), () => {}), n = number('20'), note = h('p', { class: 'dim' }, GUILDS.producer.text);
  const fields = Object.entries(TRAITS).map(([k, [label, unit, lo, hi]]) => { const el = number(num(base[k]), { title: `От ${num(lo)} до ${num(hi)}` }); return [k, el, field(label, unit, el)]; });
  const d = frameOf(`Занести жизнь: ${nameOf(id)}`, h('p', { class: 'dim' }, 'Это вмешательство: хроника запишет занос, а задание на зарождение его не засчитает.'), h('div', { class: 'two' }, field('Роль', '', guild), field('Среда', '', medium)), note, h('div', { class: 'two' }, field('Куда', '', cell), field('Особей', '', n)), h('details', {}, h('summary', {}, 'Признаки'), h('div', { class: 'two wrap' }, fields.map((f) => f[2]))),
    end(() => d, 'Занести', () => command('life.implant', { body: id, n: parseNum(n.value), cell: Number(cell.value), traits: { guild: guild.value, medium: medium.value, ...Object.fromEntries(fields.map(([k, el]) => [k, parseNum(el.value)])) } })));
  openDialog(d);
}

export function groupDialog(id) {
  const boxes = Object.entries(TECHS).map(([k, t]) => { const el = h('input', { type: 'checkbox', onchange: () => { if (el.checked) for (const n of t.needs) { const b = boxes.find((x) => x[0] === n)[1]; if (!b.checked) { b.checked = true; b.dispatchEvent(new Event('change')); } } else for (const [q, b] of boxes) if (b.checked && TECHS[q].needs.includes(k)) { b.checked = false; b.dispatchEvent(new Event('change')); } } }); return [k, el, t]; });
  const where = choice(app.frame.bodies.filter((b) => b.climate).map((b) => [b.id, b.name]), () => {}), name = input('', { maxlength: 60, placeholder: 'Можно не указывать' }), people = number('100'), energy = number('20'), goal = choice(Object.entries(GOALS), () => {}); if (id) where.value = id; goal.value = 'know';
  const d = frameOf('Поселить группу', field('Где', '', where), field('Имя', '', name), h('div', { class: 'two' }, field('Людей', '', people), field('Запас энергии', '', energy)), field('Цель', '', goal), h('p', { class: 'sub' }, 'Что уже умеет'), h('div', { class: 'checks' }, boxes.map(([, el, t]) => h('label', { class: 'check', title: t.effect }, el, t.label))),
    end(() => d, 'Поселить', async () => { const list = boxes.filter((b) => b[1].checked).map((b) => b[0]), on = app.frame.params.society === 'on', add = { kind: 'group.add', payload: { body: where.value, ...(name.value.trim() ? { name: name.value.trim() } : {}), people: parseNum(people.value), energy: parseNum(energy.value), goal: goal.value, tech: techClosed(list) ? list : [] } }; return command('batch', { commands: on ? [add] : [{ kind: 'param.set', payload: { name: 'society', value: 'on' } }, add] }); }));
  openDialog(d);
}

/** Просьба группе: выполнит на ближайшем шаге, если сможет. */
export function orderDialog(g) {
  const planets = app.frame.bodies.filter((b) => b.climate && b.id !== g.body), near = app.frame.society.groups.filter((x) => x.body === g.body && x.id !== g.id), deed = choice(Object.entries(DEEDS).filter(([k]) => k !== 'warn' && (k !== 'trade' || app.frame.society.groups.length > 1)), () => shape()), to = choice(planets.map((b) => [b.id, b.name]), () => {}), share = number('50'), tech = choice(Object.entries(TECHS).filter(([k]) => !g.tech.includes(k)).map(([k, t]) => [k, t.label]), () => shape()), friend = choice(app.frame.society.groups.filter((x) => x.id !== g.id).map((x) => [x.id, x.name]), () => {}), cargo = choice([['records', 'архив'], ['life', 'живое с этой планеты']], () => {}), take = choice([['', `своих: ${g.name}`], ...near.map((x) => [x.id, `соседей: ${x.name}`])], () => { share.value = take.value ? '100' : '50'; }), note = h('p', { class: 'dim' });
  const rows = { to: field('Куда', '', to), share: field('Какую долю', '%', share), tech: field('Что', '', tech), cargo: field('Груз', '', cargo), take: field('Кого', '', take), friend: field('Кому', '', friend) }, want = { migrate: ['take', 'to', 'share'], probe: ['to', 'cargo'], learn: ['tech'], trade: ['friend', 'share'] };
  const shape = () => { const on = want[deed.value] ?? []; for (const [k, el] of Object.entries(rows)) el.hidden = !on.includes(k); note.textContent = deed.value === 'learn' && tech.value ? `${TECHS[tech.value].effect} Цена ${num(TECHS[tech.value].cost)}, запас ${num(g.energy, 3)}.` : deed.value === 'rest' ? 'Группа будет только копить силы, пока просьбу не снимут.' : 'Группа сделает это на ближайшем шаге, если умений и запаса хватит; до тех пор просьба остаётся в силе.'; };
  const d = frameOf(`Просьба: ${g.name}`, field('Что сделать', '', deed), Object.values(rows), note, end(() => d, 'Попросить', () => { const on = want[deed.value] ?? [], args = {}; if (on.includes('to')) args.to = to.value; if (on.includes('friend')) args.to = friend.value; if (on.includes('share')) args.share = parseNum(share.value) / 100; if (on.includes('tech')) args.tech = tech.value; if (on.includes('cargo')) args.cargo = cargo.value; if (on.includes('take') && take.value) args.take = take.value; return command('group.order', { id: g.id, deed: deed.value, args }); }));
  deed.value = 'observe'; shape(); openDialog(d);
}

const TOPIC = { flux: 'поток звезды', flash: 'вспышка', end: 'конец звезды', place: 'температура планеты', claim: 'чужой вывод' }, VIA = { own: 'сама', message: 'из передачи', probe: 'с корабля' };
/** Мир глазами группы: только её архив и её выводы. */
export async function archiveDialog(id) {
  const r = await ask('archive', { group: id }); if (!r.ok) return; const g = r.group, u = units().T, list = [...g.archive].reverse();
  openDialog(wide(frameOf(`Архив: ${g.name}`, h('p', { class: 'dim' }, 'Больше группа ничего не знает. «Когда случилось» — по её собственной оценке; «узнали» — когда сведения дошли.'),
    h('p', { class: 'sub' }, 'Гипотезы'), g.hypotheses.length ? table(['О чём', 'Предположение', 'Сошлось', 'Не сошлось', 'Последняя ошибка', 'Вывод'], g.hypotheses.map((q) => [nameOf(q.about), CLAIMS[q.claim], String(q.hits), String(q.misses), q.last === null ? '—' : `${num(100 * q.last, 3)} %`, { open: 'не проверена', confirmed: 'подтверждена', refuted: 'опровергнута' }[q.status]])) : h('p', { class: 'dim' }, 'Пока нет: нужно не меньше трёх измерений одной звезды.'),
    h('p', { class: 'sub' }, `Записи: ${list.length}`), list.length ? h('div', { class: 'scroll tall' }, table(['Что', 'О ком', `Случилось, ${u}`, `Узнали, ${u}`, 'Значение', 'Погрешность', 'Прибор', 'Откуда'], list.map((q) => [TOPIC[q.topic], q.topic === 'flash' ? '—' : nameOf(q.about), `${num(q.event, 4)}${q.span ? ` ± ${num(q.span, 2)}` : ''}`, num(q.received, 4), q.missed ? `нет регистрации: ниже ${num(q.limit, 2)}` : q.topic === 'claim' ? CLAIMS[q.text] : num(q.value, 4), num(q.error, 2), q.device ?? '—', `${VIA[q.via]}${q.by !== g.id ? `, измерила ${nameOf(q.by)}` : ''}`]))) : h('p', { class: 'dim' }, 'Архив пуст.'))));
}

/** Носители: новый, связь. */
export function carrierDialog() {
  const name = input('', { maxlength: 60, placeholder: 'Можно не указывать' }), where = choice([['', 'нигде'], ...app.frame.bodies.filter((b) => !b.tracer).slice(0, 100).map((b) => [b.id, b.name])], () => {}); if (body(app.selected)) where.value = app.selected;
  const d = frameOf('Новый носитель', h('p', { class: 'dim' }, 'Каждый новый носитель — отдельный субъект, пока связь не соединит его с другими.'), field('Имя', '', name), field('На каком теле', '', where), end(() => d, 'Добавить', () => command('mind.add', { ...(name.value.trim() ? { name: name.value.trim() } : {}), ...(where.value ? { body: where.value } : {}) }))); openDialog(d);
}
export function bondDialog(a0) {
  const m = app.frame.minds, opts = m.carriers.map((c) => [c.id, c.name]), a = choice(opts, () => now()), b = choice(opts, () => now()), k = number('1'), note = h('p', { class: 'dim' }); if (a0) a.value = a0; b.value = opts.find(([id]) => id !== a.value)?.[0] ?? '';
  const now = () => { const q = m.links.find((x) => (x.a === a.value && x.b === b.value) || (x.a === b.value && x.b === a.value)); if (q) k.value = num(q.strength); note.textContent = `${q ? `Сейчас ${num(q.strength)}.` : 'Сейчас связи нет.'} Соединяет не слабее ${num(app.frame.params.joinAt)} в течение ${num(app.frame.params.joinTime)}, разъединяет слабее ${num(app.frame.params.partAt)} в течение ${num(app.frame.params.partTime)} ${units().T}.`; };
  const d = frameOf('Связь между носителями', h('div', { class: 'two' }, field('Первый', '', a), field('Второй', '', b)), field('Сила', 'от 0 до 1', k), note, end(() => d, 'Задать', () => command('mind.link', { a: a.value, b: b.value, strength: parseNum(k.value) }))); now(); openDialog(d);
}
export function noteDialog(s) {
  const who = choice(s.members.map((c) => [c, nameOf(c)]), () => {}), what = input('', { maxlength: 200 }), d = frameOf(`Запись: ${nameOf(s.id)}`, field('Кто переживает', '', who), field('Что запомнить', '', what), end(() => d, 'Записать', () => command('mind.record', { carrier: who.value, text: what.value }))); openDialog(d); what.focus();
}

// ---------- серия ----------
const DEFAULT_RANGE = { lambda0: '0; 0,1; 0,5; 2' };
/** Серия начинается с показанного такта: он — исходный мир для каждого опыта. */
export function seriesDialog() {
  const f = app.frame, ids = PROFILES[f.profile].params.filter((k) => isActive(PARAMS[k], f.params)), name = h('select', { onchange: () => fill() }, h('option', { value: '' }, 'ничего, только зерно'), Object.entries(GROUPS).map(([g, t]) => { const own = ids.filter((k) => PARAMS[k].group === g); return own.length ? h('optgroup', { label: t }, own.map((k) => h('option', { value: k }, PARAMS[k].label))) : null; }));
  const values = input(''), seeds = number('20'), horizon = number('10'), event = choice(Object.entries(OUTCOMES), () => {}), noise = choice([['common', 'одни и те же у всех значений'], ['separate', 'у каждого значения свои']], () => {}), metric = choice([['', 'не записывать'], ...Object.entries(METRICS).filter(([, m]) => !m.cosmic || f.cosmos).map(([k, m]) => [k, m.label])], () => {}), plan = h('p', { class: 'dim' }), hint = h('p', { class: 'dim' });
  const list = () => values.value.split(/[;\s]+/).filter(Boolean).map((x) => (PARAMS[name.value].values ? x : parseNum(x))), runs = () => (name.value ? list().length : 1) * (parseNum(seeds.value) || 0);
  const count = () => { const n = runs(), t = Math.round((parseNum(horizon.value) || 0) * f.step.den / f.step.num); plan.textContent = `Опытов ${n}, в каждом до ${t} тактов. Таблица займёт около ${num(n * 0.25, 3)} КБ.`; };
  const fill = () => { const p = PARAMS[name.value]; values.parentElement.hidden = !p; if (p) { values.value = DEFAULT_RANGE[name.value] ?? (p.values ? Object.keys(p.values).join('; ') : [0.5, 1, 2].map((k) => num(Math.min(p.max, Math.max(p.min, f.params[name.value] * k)), 4)).filter((x, i, a) => a.indexOf(x) === i).join('; ')); hint.textContent = p.values ? `Возможны: ${Object.entries(p.values).map(([k, v]) => `${k} (${v})`).join(', ')}.` : `${p.effect} От ${num(p.min)} до ${num(p.max)}${p.unit ? ' ' + unitFor(p.unit) : ''}.`; } else hint.textContent = ''; count(); };
  for (const el of [values, seeds, horizon]) el.addEventListener('input', count);
  const d = frameOf('Серия опытов', h('p', {}, `Каждый опыт начинается с показанного состояния (t = ${num(f.t, 4)}) и отличается зерном случайности. Ваш мир и его ветви не меняются.`), field('Что менять', '', name), field('Значения', 'через точку с запятой', values), hint, h('div', { class: 'two' }, field('Зёрен на значение', '', seeds), field('Считать до', units().T, horizon)), field('Какой исход ждём', '', event), h('div', { class: 'two' }, field('Зёрна', '', noise), field('Записать в конце', '', metric)), plan,
    end(() => d, 'Запустить', async () => { const r = await ask('batch.start', { name: name.value || null, values: name.value ? list() : undefined, seeds: parseNum(seeds.value), horizon: parseNum(horizon.value), event: event.value, noise: noise.value, metric: metric.value || null, body: app.selected ?? f.bodies.find((b) => b.climate)?.id ?? null }); if (r.ok) setTimeout(seriesView, 0); return r; }));
  openDialog(d); name.value = ids.includes('lambda0') ? 'lambda0' : ''; event.value = f.params.life === 'on' ? 'life.origin' : f.society ? 'group.vanished' : f.minds ? 'mind.parted' : f.params.evolution === 'on' ? 'star.supernova' : 'body.merged'; fill();
}

const show1 = (v) => (typeof v === 'number' ? num(v) : v ?? '—');
/** Ход и итог серии: обновляется, пока окно открыто. */
export function seriesView() {
  const head = h('p', {}), bar = h('i'), sums = h('div'), rows = h('details', {}, h('summary', {}, 'Все опыты')), box = h('div', { class: 'scroll tall' }), pause = h('button', { onclick: () => ask('batch.pause', { on: !app.frame.batch.paused }) }), stop = h('button', { onclick: () => ask('batch.stop') }, 'Прервать'), save = h('button', { class: 'primary', onclick: async () => { const r = await ask('batch.csv'); if (r.ok) download('seriya.csv', r.text, 'text/csv'); } }, 'Таблица CSV');
  rows.append(box); let key = '';
  const d = frameOf('Серия опытов', head, h('div', { class: 'bar' }, bar), sums, rows, h('p', { class: 'dim' }, '«Обычно» — медиана по всем опытам, включая те, что исхода не дождались. Интервал — 95 % по Уилсону. Если исход не случился ни разу, это значит только «не наблюдался до срока», а не «невозможен».'), h('div', { class: 'row end' }, stop, pause, save));
  const draw = async () => {
    const b = app.frame.batch; if (!b) return; bar.style.width = `${100 * b.done / b.plan.total}%`; head.textContent = `Исход «${OUTCOMES[b.plan.event]}» за ${num(b.plan.horizon)} ${units().T}. ${b.finished ? `Готово: ${b.done}` : b.stopped ? `Прервано: ${b.done} из ${b.plan.total}` : `${b.paused ? 'На паузе' : 'Считаю'}: ${b.done} из ${b.plan.total}${b.eta ? `, осталось не больше ${num(Math.ceil(b.eta), 3)} с` : ''}`}.`;
    pause.hidden = stop.hidden = b.finished || b.stopped; pause.textContent = b.paused ? 'Продолжить' : 'Пауза'; save.disabled = !b.done; const k = b.id + ':' + b.done; if (k === key) return; key = k;
    sums.replaceChildren(table([paramLabel(b.plan.name), 'Опытов', 'Случилось', 'Доля', '95 % от и до', `Обычно при, ${units().T}`, ...(b.plan.metric ? [METRICS[b.plan.metric].label] : []), 'Сбоев'], b.summary.map((s) => [show1(s.value), String(s.n), s.text ?? String(s.hits), share(s), `${num(100 * s.interval[0], 3)}–${num(100 * s.interval[1], 3)} %`, s.late ? `позже ${num(b.plan.horizon)}` : num(s.median, 3), ...(b.plan.metric ? [num(s.mean, 4)] : []), String(s.errors)])));
    if (rows.open || b.finished) { const r = await ask('batch.rows'); if (r.ok) box.replaceChildren(table(['№', 'Значение', 'Зерно', 'Исход', 'Когда', 'Хеш'], r.rows.map((x) => [String(x.run), show1(x.value), x.seed, { event: 'случилось', none: `не наблюдалось до ${num(b.plan.horizon)}`, error: `сбой: ${x.error}` }[x.outcome], num(x.t, 4), h('code', {}, (x.hash ?? '').slice(0, 8))]))); }
  };
  const share = (s) => (s.share === null ? '—' : h('span', { class: 'share' }, h('i', { style: `left:${100 * s.interval[0]}%;width:${100 * (s.interval[1] - s.interval[0])}%` }), h('b', { style: `left:${100 * s.share}%` }), h('span', { class: 'share-text' }, `${num(100 * s.share, 3)} %`)));
  rows.addEventListener('toggle', () => { key = ''; draw(); }); app.listeners.add(draw); openDialog(wide(d)).addEventListener('close', () => app.listeners.delete(draw)); draw();
}
export const openSeries = () => (app.frame.batch && !app.frame.batch.stopped && !app.frame.batch.finished ? seriesView() : seriesDialog());
export const countText = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;
