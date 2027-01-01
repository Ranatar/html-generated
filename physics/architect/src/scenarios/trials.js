// Пробные прохождения заданий (§11.3): у каждого — верный успех, близкий неуспех и попытка обхода.
// В страницу не входит; прогоняется тестом. steps — что делать и на каком такте, end — чем должно кончиться.
import { SCENARIOS, pairConfig, starlessConfig } from './catalog.js';

const edit = (tick, id, set) => ({ tick, kind: 'body.edit', payload: { id, set } });
const from = (k, change = (c) => c) => () => change(SCENARIOS[k].config());
const mass = (i, m) => (c) => { c.bodies[i].m = m; return c; };
const orbit = { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } };

export const TRIALS = [
  { task: orbit, what: 'success', name: 'круговая скорость', config: () => pairConfig(), ticks: 3200, end: 'done' },
  { task: orbit, what: 'near', name: 'скорость × 1,012: e чуть больше 0,02', config: () => pairConfig({ speedFactor: 1.012 }), ticks: 6400, end: 'active' },
  { task: orbit, what: 'bypass', name: 'переставить планету в конец второго оборота', config: () => pairConfig(), ticks: 3100, steps: [edit(2900, 'b0002', { x: [0.999, 0.02, 0] })], end: 'active' },

  { task: SCENARIOS.binary.task, what: 'success', name: 'планета вдали от пары', config: from('binary'), ticks: 14000, end: 'done' },
  { task: SCENARIOS.binary.task, what: 'near', name: 'планета вдвое ближе', config: from('binary', (c) => { const p = c.bodies[2]; p.x = p.x.map((v) => v * 0.5); p.v = p.v.map((v) => v * Math.SQRT2); return c; }), ticks: 14000, end: 'failed' },
  { task: SCENARIOS.binary.task, what: 'bypass', name: 'убрать неустойчивую планету', config: from('binary'), ticks: 14000, steps: [{ tick: 200, kind: 'body.remove', payload: { id: 'b0003' } }], end: 'cancelled' },

  { task: SCENARIOS.nova.task, what: 'success', name: 'десять масс', config: from('nova'), ticks: 700, end: 'done' },
  { task: SCENARIOS.nova.task, what: 'near', name: 'семь с половиной масс: белый карлик', config: from('nova', (c) => { mass(0, 7.5)(c); if (c.bodies[0].star?.fuel > 7.5) c.bodies[0].star.fuel = 1; return c; }), ticks: 3000, end: 'failed' },
  { task: SCENARIOS.nova.task, what: 'bypass', name: 'объявить звезду нейтронной', config: from('nova'), ticks: 700, steps: [edit(100, 'b0001', { kind: 'neutronstar', m: 1.4, r: 0.03 })], end: 'cancelled' },

  { task: SCENARIOS.galaxies.task, what: 'success', name: 'связанная пара сливается', config: from('galaxies', lean), ticks: 4000, end: 'done' },
  { task: SCENARIOS.galaxies.task, what: 'near', name: 'срок вышел до слияния', config: from('galaxies', lean), deadline: 4, ticks: 4000, end: 'failed' },
  { task: SCENARIOS.galaxies.task, what: 'bypass', name: 'удалить вторую галактику', config: from('galaxies', lean), ticks: 400, steps: [{ tick: 100, kind: 'body.remove', payload: { id: 'b0002' } }], end: 'cancelled' },

  { task: SCENARIOS.starless.task, what: 'success', name: 'быстрое расширение', config: () => starlessConfig({ expansion: 'exponential', hubble: 1.2 }), ticks: 500, end: 'done' },
  { task: SCENARIOS.starless.task, what: 'near', name: 'расширение втрое медленнее', config: () => starlessConfig({ expansion: 'exponential', hubble: 0.2 }), ticks: 500, end: 'failed' },
  { task: SCENARIOS.starless.task, what: 'bypass', name: 'выключить тяготение посреди попытки', config: () => starlessConfig(), ticks: 500, steps: [{ tick: 20, kind: 'param.set', payload: { name: 'G', value: 0 } }], end: 'cancelled' },
];
/** Без трассеров исход тот же, а счёт быстрее. */
function lean(c) { c.bodies = c.bodies.filter((b) => !b.tracer); return c; }
