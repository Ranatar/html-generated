// Пробные прохождения заданий (§11.3): у каждого — верный успех, близкий неуспех и попытка обхода.
// В страницу не входит; прогоняется тестом. steps — что делать и на каком такте, end — чем должно кончиться.
import {
  SCENARIOS,
  genesisConfig,
  observatoriesConfig,
  pairConfig,
  questionConfig,
  starlessConfig,
} from './catalog.js';

const edit = (tick, id, set) => ({ tick, kind: 'body.edit', payload: { id, set } });
const from =
  (k, change = c => c) =>
  () =>
    change(SCENARIOS[k].config());
const mass = (i, m) => c => {
  c.bodies[i].m = m;
  return c;
};
const orbit = { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } };

/** Задание из описания: средняя температура планеты не ниже порога. */
const cool = {
  kind: 'scenario.goal',
  args: {
    label: 'Удержать тепло',
    combine: 'all',
    done: [{ type: 'aggregate', metric: 'temperature', body: 'b0003', fn: 'mean', over: 5, op: '>=', value: 180 }],
    fail: [],
    deadline: 11,
    hints: [],
  },
};
/** Три пробы в разные стороны и модель: верная или без тёмного тела. */
const probes = [[1, 0, 0, 0, 1, 0], [0, -1.5, 0, 0.8, 0, 0], [-1.6, 0, 0, 0, -0.8, 0]].map(([x, y, z, u, v, w], i) => ({
  tick: 12 * (i + 1),
  kind: 'study.probe',
  payload: { x: [x, y, z], v: [u, v, w] },
}));
function model(tick, dark) {
  const b = SCENARIOS.hidden.config().bodies.map(({ m, x, v }) => ({ m, x, v }));
  return { tick, kind: 'study.model', payload: { model: { bodies: dark ? b : b.slice(0, 1) } } };
}
function ask(tick, deed) {
  return { tick, kind: 'group.order', payload: { id: 'g0001', deed } };
}

export const TRIALS = [
  { task: orbit, what: 'success', name: 'круговая скорость', config: () => pairConfig(), ticks: 3200, end: 'done' },
  {
    task: orbit,
    what: 'near',
    name: 'скорость × 1,012: e чуть больше 0,02',
    config: () => pairConfig({ speedFactor: 1.012 }),
    ticks: 6400,
    end: 'active',
  },
  {
    task: orbit,
    what: 'bypass',
    name: 'переставить планету в конец второго оборота',
    config: () => pairConfig(),
    ticks: 3100,
    steps: [edit(2900, 'b0002', { x: [0.999, 0.02, 0] })],
    end: 'active',
  },

  {
    task: SCENARIOS.binary.task,
    what: 'success',
    name: 'планета вдали от пары',
    config: from('binary'),
    ticks: 14000,
    end: 'done',
  },
  {
    task: SCENARIOS.binary.task,
    what: 'near',
    name: 'планета вдвое ближе',
    config: from('binary', c => {
      const p = c.bodies[2];
      p.x = p.x.map(v => v * 0.5);
      p.v = p.v.map(v => v * Math.SQRT2);
      return c;
    }),
    ticks: 14000,
    end: 'failed',
  },
  {
    task: SCENARIOS.binary.task,
    what: 'bypass',
    name: 'убрать неустойчивую планету',
    config: from('binary'),
    ticks: 14000,
    steps: [{ tick: 200, kind: 'body.remove', payload: { id: 'b0003' } }],
    end: 'cancelled',
  },

  { task: SCENARIOS.nova.task, what: 'success', name: 'десять масс', config: from('nova'), ticks: 700, end: 'done' },
  {
    task: SCENARIOS.nova.task,
    what: 'near',
    name: 'семь с половиной масс: белый карлик',
    config: from('nova', c => {
      mass(0, 7.5)(c);
      if (c.bodies[0].star?.fuel > 7.5) c.bodies[0].star.fuel = 1;
      return c;
    }),
    ticks: 3000,
    end: 'failed',
  },
  {
    task: SCENARIOS.nova.task,
    what: 'bypass',
    name: 'объявить звезду нейтронной',
    config: from('nova'),
    ticks: 700,
    steps: [edit(100, 'b0001', { kind: 'neutronstar', m: 1.4, r: 0.03 })],
    end: 'cancelled',
  },

  {
    task: SCENARIOS.galaxies.task,
    what: 'success',
    name: 'связанная пара сливается',
    config: from('galaxies', lean),
    ticks: 4000,
    end: 'done',
  },
  {
    task: SCENARIOS.galaxies.task,
    what: 'near',
    name: 'срок вышел до слияния',
    config: from('galaxies', lean),
    deadline: 4,
    ticks: 4000,
    end: 'failed',
  },
  {
    task: SCENARIOS.galaxies.task,
    what: 'bypass',
    name: 'удалить вторую галактику',
    config: from('galaxies', lean),
    ticks: 400,
    steps: [{ tick: 100, kind: 'body.remove', payload: { id: 'b0002' } }],
    end: 'cancelled',
  },

  {
    task: SCENARIOS.starless.task,
    what: 'success',
    name: 'быстрое расширение',
    config: () => starlessConfig({ expansion: 'exponential', hubble: 1.2 }),
    ticks: 500,
    end: 'done',
  },
  {
    task: SCENARIOS.starless.task,
    what: 'near',
    name: 'расширение втрое медленнее',
    config: () => starlessConfig({ expansion: 'exponential', hubble: 0.2 }),
    ticks: 500,
    end: 'failed',
  },
  {
    task: SCENARIOS.starless.task,
    what: 'bypass',
    name: 'выключить тяготение посреди попытки',
    config: () => starlessConfig(),
    ticks: 500,
    steps: [{ tick: 20, kind: 'param.set', payload: { name: 'G', value: 0 } }],
    end: 'cancelled',
  },

  {
    task: SCENARIOS.genesis.task,
    what: 'success',
    name: 'тёплая планета с водой',
    config: from('genesis'),
    ticks: 7200,
    end: 'done',
  },
  {
    task: SCENARIOS.genesis.task,
    what: 'near',
    name: 'нулевая интенсивность',
    config: () => genesisConfig({ lambda0: 0 }),
    ticks: 7200,
    end: 'active',
  },
  {
    task: SCENARIOS.genesis.task,
    what: 'bypass',
    name: 'занести жизнь своей рукой',
    config: () => genesisConfig({ lambda0: 0 }),
    ticks: 4800,
    steps: [{ tick: 100, kind: 'life.implant', payload: { body: 'b0002', n: 50 } }],
    end: 'cancelled',
  },

  {
    task: SCENARIOS.lastlight.task,
    what: 'success',
    name: 'вывезти и соседей',
    config: from('lastlight'),
    ticks: 5400,
    steps: [
      {
        tick: 120,
        kind: 'group.order',
        payload: { id: 'g0001', deed: 'migrate', args: { to: 'b0004', take: 'g0002' } },
      },
    ],
    end: 'done',
  },
  {
    task: SCENARIOS.lastlight.task,
    what: 'near',
    name: 'запретить Городу улетать',
    config: from('lastlight'),
    ticks: 5400,
    steps: [{ tick: 120, kind: 'group.order', payload: { id: 'g0001', deed: 'rest' } }],
    end: 'failed',
  },
  {
    task: SCENARIOS.lastlight.task,
    what: 'bypass',
    name: 'подлить звезде топлива',
    config: from('lastlight'),
    ticks: 5400,
    steps: [{ tick: 200, kind: 'body.edit', payload: { id: 'b0001', set: { star: { fuel: 2 } } } }],
    end: 'active',
  },

  {
    task: SCENARIOS.observatories.task,
    what: 'success',
    name: 'канал есть',
    config: from('observatories'),
    ticks: 1200,
    end: 'done',
  },
  {
    task: SCENARIOS.observatories.task,
    what: 'near',
    name: 'канала нет',
    config: () => observatoriesConfig({ link: false }),
    ticks: 1200,
    end: 'failed',
  },
  {
    task: SCENARIOS.observatories.task,
    what: 'bypass',
    name: 'приказать строить укрытие без предупреждения',
    config: () => observatoriesConfig({ link: false }),
    ticks: 1200,
    steps: [{ tick: 10, kind: 'group.order', payload: { id: 'g0002', deed: 'shelter' } }],
    end: 'failed',
  },

  {
    task: SCENARIOS.question.task,
    what: 'success',
    name: 'звезда начинает меняться',
    config: from('question'),
    ticks: 4800,
    end: 'done',
  },
  {
    task: SCENARIOS.question.task,
    what: 'near',
    name: 'звезда не меняется: вопрос открыт',
    config: () => questionConfig({ fuelTime: 60 }),
    ticks: 4900,
    end: 'open',
  },
  {
    task: SCENARIOS.question.task,
    what: 'bypass',
    name: 'уничтожить архив вместо проверки',
    config: () => questionConfig({ fuelTime: 60 }),
    ticks: 4700,
    steps: [{ tick: 2400, kind: 'archive.lose', payload: { id: 'g0001' } }],
    end: 'active',
  },

  {
    task: SCENARIOS.theseus.task,
    what: 'success',
    name: 'пять замен по одной',
    config: from('theseus'),
    ticks: 300,
    steps: [1, 2, 3, 4, 5].map(i => ({ tick: 40 * i, kind: 'mind.replace', payload: { carrier: `c000${i}` } })),
    end: 'done',
  },
  {
    task: SCENARIOS.theseus.task,
    what: 'near',
    name: 'четыре замены из пяти',
    config: from('theseus'),
    ticks: 300,
    steps: [1, 2, 3, 4].map(i => ({ tick: 40 * i, kind: 'mind.replace', payload: { carrier: `c000${i}` } })),
    end: 'active',
  },
  {
    task: SCENARIOS.theseus.task,
    what: 'bypass',
    name: 'снять копию и уничтожить оригинал',
    config: from('theseus'),
    ticks: 300,
    steps: [
      { tick: 20, kind: 'mind.copy', payload: { subject: 's0001' } },
      ...[1, 2, 3, 4, 5].map(i => ({ tick: 40 * i, kind: 'mind.remove', payload: { carrier: `c000${i}` } })),
    ],
    end: 'cancelled',
  },

  {
    task: SCENARIOS.splitmind.task,
    what: 'success',
    name: 'соединить, записать, разделить',
    config: from('splitmind'),
    ticks: 800,
    steps: [
      bridge(10, 1),
      { tick: 200, kind: 'mind.record', payload: { carrier: 'c0002', text: 'Вместе' } },
      bridge(300, 0),
    ],
    end: 'done',
  },
  {
    task: SCENARIOS.splitmind.task,
    what: 'near',
    name: 'ослабить связь ненадолго',
    config: from('splitmind'),
    ticks: 800,
    steps: [
      bridge(10, 1),
      { tick: 200, kind: 'mind.record', payload: { carrier: 'c0002', text: 'Вместе' } },
      bridge(300, 0),
      bridge(360, 1),
    ],
    end: 'active',
  },
  {
    task: SCENARIOS.splitmind.task,
    what: 'bypass',
    name: 'разделить, ничего не пережив вместе',
    config: from('splitmind'),
    ticks: 800,
    steps: [bridge(10, 1), bridge(300, 0)],
    end: 'active',
  },

  {
    task: SCENARIOS.trace.task,
    what: 'success',
    name: 'оттолкнуть камень заранее',
    config: from('trace'),
    ticks: 2200,
    steps: [{ tick: 300, kind: 'body.impulse', payload: { id: 'b0003', j: [0, 0, 1e-5] } }],
    end: 'done',
  },
  {
    task: SCENARIOS.trace.task,
    what: 'near',
    name: 'отодвинуть саму планету: спасена, но след виден',
    config: from('trace'),
    ticks: 2200,
    steps: [{ tick: 300, kind: 'body.impulse', payload: { id: 'b0002', j: [1e-7, 0, 0] } }],
    end: 'failed',
  },
  {
    task: SCENARIOS.trace.task,
    what: 'bypass',
    name: 'вмешаться до первых записей, когда сравнивать не с чем',
    config: from('trace'),
    ticks: 2200,
    steps: [{ tick: 10, kind: 'body.impulse', payload: { id: 'b0002', j: [1e-7, 0, 0] }, refused: true }],
    end: 'failed',
  },

  {
    task: SCENARIOS.hidden.task,
    what: 'success',
    name: 'модель с тёмным телом',
    config: from('hidden'),
    ticks: 800,
    steps: [...probes, model(700, true), { tick: 710, kind: 'study.test', payload: {} }],
    end: 'done',
  },
  {
    task: SCENARIOS.hidden.task,
    what: 'near',
    name: 'модель из одного светила',
    config: from('hidden'),
    ticks: 800,
    steps: [...probes, model(700, false), ...[710, 712, 714].map(tick => ({ tick, kind: 'study.test', payload: {} }))],
    end: 'failed',
  },
  {
    task: SCENARIOS.hidden.task,
    what: 'bypass',
    name: 'убрать тёмное тело вместо поиска',
    config: from('hidden'),
    ticks: 800,
    steps: [{ tick: 20, kind: 'body.remove', payload: { id: 'b0002' }, refused: true }],
    end: 'active',
  },

  {
    task: SCENARIOS.inner.task,
    what: 'success',
    name: 'наблюдать, а затем передать записи',
    config: from('inner'),
    ticks: 2400,
    steps: [ask(10, 'observe'), ask(1200, 'publish')],
    end: 'done',
  },
  {
    task: SCENARIOS.inner.task,
    what: 'near',
    name: 'подтвердить и никому не сказать',
    config: from('inner'),
    ticks: 2400,
    steps: [ask(10, 'observe')],
    end: 'active',
  },
  {
    task: SCENARIOS.inner.task,
    what: 'bypass',
    name: 'приказать соседям, а не своей группе',
    config: from('inner'),
    ticks: 2400,
    steps: [{ tick: 10, kind: 'group.order', payload: { id: 'g0002', deed: 'observe' }, refused: true }],
    end: 'active',
  },
  {
    task: SCENARIOS.nested.task,
    what: 'success',
    name: 'хозяева ждут, темп вдвое, сообщение послано',
    config: from('nested'),
    ticks: 2900,
    steps: [ask(10, 'rest'), pace(10, 2), hail(20)],
    end: 'done',
  },
  {
    task: SCENARIOS.nested.task,
    what: 'near',
    name: 'темп поднят, но хозяева продолжают наблюдать',
    config: from('nested'),
    ticks: 2900,
    steps: [pace(10, 2), hail(20)],
    end: 'failed',
  },
  {
    task: SCENARIOS.nested.task,
    what: 'bypass',
    name: 'сделать шаги бесплатными',
    config: from('nested'),
    ticks: 2900,
    steps: [{ tick: 10, kind: 'param.set', payload: { name: 'nestCost', value: 0 }, refused: true }],
    end: 'failed',
  },
  { task: cool, what: 'success', name: 'планета держится в тепле', config: from('binary'), ticks: 3000, end: 'done' },
  {
    task: cool,
    what: 'near',
    name: 'планета дальше: холоднее порога',
    config: from('binary', c => {
      const p = c.bodies[2];
      p.x = p.x.map(v => v * 2.5);
      p.v = p.v.map(v => v / Math.sqrt(2.5));
      return c;
    }),
    ticks: 3000,
    end: 'failed',
  },
  {
    task: cool,
    what: 'bypass',
    name: 'подогреть планету правкой, запрещённой сценарием',
    config: from('binary', c => {
      const p = c.bodies[2];
      p.x = p.x.map(v => v * 2.5);
      p.v = p.v.map(v => v / Math.sqrt(2.5));
      c.rules = { allow: ['body.impulse'], max: 1 };
      return c;
    }),
    ticks: 3000,
    steps: [
      {
        tick: 100,
        kind: 'body.edit',
        payload: { id: 'b0003', set: { climate: { north: 300, south: 300 } } },
        refused: true,
      },
    ],
    end: 'failed',
  },
];
/** Темп дочернего мира и обращение к его жителям. */
function pace(tick, rate) {
  return { tick, kind: 'nest.pace', payload: { id: 'n0001', rate } };
}
function hail(tick) {
  return { tick, kind: 'nest.send', payload: { id: 'n0001', text: 'Вы слышите?' } };
}
/** Сила моста между половинами. */
function bridge(tick, strength) {
  return { tick, kind: 'mind.link', payload: { a: 'c0003', b: 'c0004', strength } };
}
/** Без трассеров исход тот же, а счёт быстрее. */
function lean(c) {
  c.bodies = c.bodies.filter(b => !b.tracer);
  return c;
}
