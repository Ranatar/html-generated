// Перевод мира в другой профиль (§6.1): новая конфигурация с таблицей преобразований. Прежний мир не меняется.
// Единицы длины и массы переходят одна в одну, а единица времени — так, чтобы при законе тяготения нового профиля
// движение осталось тем же: у профилей с G и G′ новое время равно старому, умноженному на √(G/G′).
import { PARAMS, PROFILES, checkParam, defaultsOf, diag } from './params.js';
import { COMPONENTS, KIND_INFO } from './components.js';

const UP = { '²': 2, '³': 3, '⁴': 4 };
/** Степень времени в записи единицы: 'L³/(M·T²)' → −2, '1/T' → −1, 'L/T^(3/2)' → −1,5. */
export function timePower(unit) {
  if (unit === 'условн.' || !/T/.test(unit ?? '')) return 0;
  const [top, low = ''] = unit.split('/').length > 1 ? [unit.slice(0, unit.indexOf('/')), unit.slice(unit.indexOf('/') + 1)] : [unit], of = (s) => { const m = /T(?:\^\((\d+)\/(\d+)\)|([²³⁴]))?/.exec(s); return !m ? 0 : m[1] ? m[1] / m[2] : m[3] ? UP[m[3]] : 1; };
  return of(top) - of(low);
}
/** Поля компонентов, у которых время есть, а в подписи единицы его нет. */
const HIDDEN_TIME = { capacity: 1, stress: 1, dense: 1 };
const LOST = [['life', 'среды и линии жизни', (w) => w.life?.list.filter((h) => h.lines.length).length], ['society', 'группы и их архивы', (w) => w.society?.groups.length], ['minds', 'носители и субъекты', (w) => w.minds?.carriers.length], ['structures', 'червоточины, струны и местные законы', (w) => w.structures && w.structures.gates.length + w.structures.strings.length + w.structures.zones.length], ['instruments', 'приборы с записями', (w) => w.instruments.length], ['signals', 'сигналы в пути', (w) => w.signals.length], ['laws', 'законы из файла', (w) => w.laws?.length], ['gauges', 'приборы из файла', (w) => w.gauges?.length], ['exotic', 'другие носители жизни', (w) => w.exotic?.list.length], ['nested', 'вложенные миры', (w) => w.nested?.sims.length], ['tasks', 'задания', (w) => w.tasks.length], ['pending', 'отложенные правки', (w) => w.pending.length]];
const BODIED = (p) => PROFILES[p]?.params.includes('G') && !['cosmic.v1', 'event.network.v1'].includes(p);
/** Профили, в которые этот мир вообще переводится. */
export const targetsOf = (profile) => (BODIED(profile) ? Object.keys(PROFILES).filter((p) => p !== profile && BODIED(p)) : []);

/** @returns {{config, table: {what, from, to, rule}[], lost: string[], ds}} config равен null, если отображения нет */
export function translateWorld(w, to) {
  if (!targetsOf(w.profile).includes(to)) return { config: null, table: [], lost: [], ds: [diag('profile.none', 'profile', `Из профиля «${PROFILES[w.profile]?.label}» в «${PROFILES[to]?.label ?? to}» мир не переводится: у них разное устройство.`, 'Создайте новый мир в нужном профиле.')] };
  const goal = defaultsOf(to), G = w.params.G, k = G > 0 && goal.G > 0 ? Math.sqrt(G / goal.G) : 1, scale = (v, n) => (n ? Number((v * k ** n).toPrecision(15)) : v), params = {}, ds = [];
  const table = [{ what: 'Длина', from: 1, to: 1, rule: 'одна в одну' }, { what: 'Масса', from: 1, to: 1, rule: 'одна в одну' }, { what: 'Время', from: 1, to: k, rule: G > 0 ? '√(G/G′): движение тел остаётся прежним' : 'тяготения нет, переводить не по чему: одна в одну' }], lost = [];
  for (const [id, v] of Object.entries(w.params)) {
    const d = PARAMS[id]; if (!Object.hasOwn(goal, id)) { if (v !== d.def) lost.push(`параметр «${d.label}»: в новом профиле его нет`); continue; }
    const next = id === 'G' ? (G > 0 ? goal.G : 0) : d.values ? v : scale(v, timePower(d.unit)), bad = checkParam(to, id, next);
    if (bad) { lost.push(`параметр «${d.label}»: ${bad.message}`); continue; }
    params[id] = next; if (next !== v) table.push({ what: d.label, from: v, to: next, rule: id === 'G' ? 'закон нового профиля' : `время в степени ${String(timePower(d.unit)).replace('-', '−').replace('.', ',')}` });
  }
  const bodies = w.entities.map((b) => {
    const out = { kind: b.kind, name: b.name, m: b.m, r: b.r, x: [...b.x], v: b.v.map((c) => scale(c, -1) + 0), tracer: b.tracer };
    for (const id of KIND_INFO[b.kind].parts) out[id] = Object.fromEntries(Object.entries(b[id]).map(([f, v]) => [f, typeof v === 'number' ? scale(v, HIDDEN_TIME[f] ?? timePower(COMPONENTS[id].fields[f]?.unit ?? '')) : f === 'source' ? null : v]));
    return out;
  });
  if (w.entities.some((b) => b.heat > 0 || b.spin.some((c) => c !== 0))) lost.push('тепло ударов и собственное вращение тел: новый мир начинает их счёт с нуля');
  for (const [, label, count] of LOST) { const n = count(w); if (n) lost.push(`${label}: ${n}`); }
  return { config: { profile: to, seed: w.seed, params, bodies }, table, lost, ds };
}
