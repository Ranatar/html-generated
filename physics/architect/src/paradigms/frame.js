// Событийный мир для экрана: узлы с подписью и величиной, связи с силой, записи. Сцена не знает парадигм — только это.
import { paradigmOf, netMeasures, warningsOf } from './index.js';
import { COMMON_STATUS, registry, worldsOf } from './idealism.js';
import { identityOf } from './process.js';
import { border, cells, stored } from './holography.js';
import { acting } from './emergentism.js';
import { distances, CODEC } from './information.js';
import { upChance } from './twolevel.js';
import { plan } from './agent.js';

/** Коллективы, распознанные поверх сети: таблица и номер группы для цвета. */
const seen = (net, names) => {
  const list = (net.watch?.groups ?? []).map(g => ({ ...g, members: g.members.filter(m => names.has(m)) }));
  return {
    of: new Map(list.flatMap((g, i) => g.members.map(m => [m, i + 2]))),
    flow: new Map((net.watch?.flows ?? []).map(q => [q.a + q.b, q.flow])),
    tables: list.length
      ? [
          {
            title: 'Распознанные коллективы',
            head: ['Коллектив', 'Состав', 'Общая величина', 'С момента'],
            rows: list.map(g => [
              short(g.id),
              g.members.map(m => names.get(m)).join(', '),
              String(g.memory),
              String(Number(g.born.toFixed(1))).replace('.', ','),
            ]),
          },
        ]
      : [],
  };
};
const ring = (n, i, r = 1) => [
  r * Math.cos((2 * Math.PI * i) / n - Math.PI / 2),
  r * Math.sin((2 * Math.PI * i) / n - Math.PI / 2),
];
const short = id => id.replace(/^([a-z])0*/, '$1');
/** node: {id, name, x: [−1…1, −1…1], size 0…1, fill 0…1, group, mark?, note}; link: {a, b, w 0…1, dash?, arrow?, t?: доля пути груза} */
const VIEWS = {
  idealism(net, p) {
    const names = [...new Set(net.streams.filter(s => !s.primal).map(s => s.community))],
      at = new Map();
    names.forEach((c, k) => {
      const own = net.streams.filter(s => s.community === c && !s.primal),
        o = names.length > 1 ? ring(names.length, k + 0.5 * (names.length === 2 ? 1 : 0), 0.62) : [0, 0];
      own.forEach((s, i) => {
        const q = ring(own.length, i, names.length > 1 ? 0.34 : 0.6);
        at.set(s.id, [o[0] + q[0], o[1] + q[1]]);
      });
    });
    const worlds = worldsOf(net, p),
      first = net.features[0].id,
      recent = new Map();
    for (const r of net.records) recent.set(r.stream, (recent.get(r.stream) ?? 0) + 1);
    return {
      nodes: net.streams.map(s => ({
        id: s.id,
        name: s.name,
        x: s.primal ? [0, 0] : at.get(s.id),
        size: 0.6,
        fill: (s.view[first]?.value ?? 0) / (net.values - 1),
        group: names.indexOf(s.community),
        mark: s.primal ? 'первичный' : null,
        note:
          net.features.map(f => `${f.name}: ${s.view[f.id]?.value ?? 'нет опыта'}`).join('; ') +
          `. Записей за окно: ${recent.get(s.id) ?? 0}`,
      })),
      links: net.links
        .map(q => {
          const pick = c => net.streams.find(s => s.community === c && !s.primal)?.id;
          return { a: pick(q.a), b: pick(q.b), w: 0.6, dash: p.meeting === 'plural' };
        })
        .filter(q => q.a && q.b),
      tables: [
        {
          title: 'Общие вещи',
          head: ['Мир', 'Признак', 'Статус', 'Значение', 'Источников'],
          rows: registry(net, p).map(c => [
            c.world,
            net.features.find(f => f.id === c.feature).name,
            COMMON_STATUS[c.status],
            c.value === null ? '—' : String(c.value),
            String(c.sources.length),
          ]),
        },
      ],
      facts: [
        ['Общих миров', String(worlds.length)],
        ['Кворум', `${p.quorum} из ${Math.max(0, ...worlds.map(w => w.members.length))} за ${p.window} T`],
      ],
    };
  },
  panpsychism(net) {
    const ids = Object.keys(net.elements),
      xs = ids.map(i => net.elements[i].x),
      lo = [0, 1].map(k => Math.min(...xs.map(x => x[k]))),
      hi = [0, 1].map(k => Math.max(...xs.map(x => x[k]))),
      s = Math.max(hi[0] - lo[0], hi[1] - lo[1], 1e-9),
      own = new Map(net.minds.subjects.flatMap((q, i) => q.members.map(c => [c, i])));
    return {
      nodes: net.minds.carriers.map(c => ({
        id: c.id,
        name: c.name,
        x: [0, 1].map(k => (1.7 * (net.elements[c.id].x[k] - (lo[k] + hi[k]) / 2)) / s),
        size: 0.6,
        fill: net.elements[c.id].inner,
        group: own.get(c.id),
        mark: c.running ? null : 'остановлен',
        note: `Внутреннее состояние ${net.elements[c.id].inner.toFixed(2).replace('.', ',')}`,
      })),
      links: net.flows
        .filter(f => f.ab + f.ba > 0)
        .map(f => ({
          a: f.a,
          b: f.b,
          w: Math.min(f.ab, f.ba),
          dash: !net.minds.links.find(q => q.a === f.a && q.b === f.b)?.bound,
          note: `→ ${f.ab}, ← ${f.ba}`,
        })),
      tables: [
        {
          title: 'Субъекты',
          head: ['Субъект', 'Состав', 'Общая память', 'Происхождение'],
          rows: net.minds.subjects.map(q => [
            short(q.id),
            q.members.map(short).join(', '),
            String(q.memory.length),
            `${q.parents.length ? 'из ' + q.parents.map(short).join(' + ') : 'с начала'}${(net.inside[q.id] ?? []).length ? `; внутри: ${net.inside[q.id].map(x => short(x.id)).join(', ')}` : ''}`,
          ]),
        },
      ],
      facts: [],
    };
  },
  process(net, p) {
    const n = net.chains.length,
      C = seen(net, new Map(net.chains.map(c => [c.id, c.name])));
    return {
      nodes: net.chains.map((c, i) => ({
        id: c.id,
        name: c.name,
        x: n > 1 ? ring(n, i, 0.6) : [0, 0],
        size: 0.9,
        fill: c.parts.filter(x => c.first.includes(x.id)).length / c.first.length,
        group: C.of.get(c.id) ?? (c.copyOf ? 1 : 0),
        mark: c.running ? null : 'остановлен',
        note: `Событий ${c.n}. Части: ${c.parts.map(x => x.role).join(', ')}`,
      })),
      links: net.links.map(q => ({
        a: q.a,
        b: q.b,
        w: 0.6,
        ...(C.flow.has(q.a + q.b)
          ? {
              note: `Обмен ${C.flow
                .get(q.a + q.b)
                .toFixed(2)
                .replace('.', ',')} в единицу времени`,
            }
          : {}),
      })),
      tables: [
        ...C.tables,
        {
          title: 'Та же ли это вещь',
          head: ['Процесс', 'Сходство строя', 'Причины непрерывны', 'Прежних частей', 'Вывод критерия'],
          rows: net.chains.map(c => {
            const q = identityOf(net, c.id, p);
            return [
              c.name,
              `${Math.round(100 * q.structure)} %`,
              q.cause ? 'да' : 'нет',
              `${Math.round(100 * q.matter)} %`,
              q.same ? 'та же' : 'другая',
            ];
          }),
        },
        {
          title: 'Последние события',
          head: ['Событие', 'Время', 'Причины', 'Замена'],
          rows: net.events
            .slice(-30)
            .reverse()
            .map(e => [
              short(e.id),
              String(Number(e.t.toFixed(2))).replace('.', ','),
              e.causes.map(short).join(', ') || 'нет',
              e.changed ?? '—',
            ]),
        },
      ],
      parts: Object.fromEntries(net.chains.map(c => [c.id, c.parts])),
      facts: [
        ['Развёрнуто событий', String(net.events.length)],
        ['Свёрнуто', String(net.folds.reduce((s, f) => s + f.to - f.from + 1, 0))],
      ],
    };
  },
  information(net, p) {
    const n = net.nodes.length,
      C = seen(net, new Map(net.nodes.map(x => [x.id, x.name]))),
      d = n ? distances(net, net.nodes[0].id) : {};
    return {
      nodes: net.nodes.map((x, i) => ({
        id: x.id,
        name: x.name,
        x: ring(n, i, 0.8),
        size: 0.6,
        fill: [...x.bits].filter(b => b === '1').length / x.bits.length,
        group: C.of.get(x.id) ?? 0,
        note: `Биты ${x.bits}; закон: ${x.rule}; от первого узла ${d[x.id]?.d ?? '∞'} тактов`,
      })),
      links: net.edges.map(e => {
        const w = e.wire.filter(q => !q.landed);
        return {
          a: e.a,
          b: e.b,
          w: Math.min(1, 0.3 + e.capacity / 10),
          note: `Задержка ${e.delay}, ${e.capacity} бит за такт${
            C.flow.has(e.a + e.b)
              ? `, обмен ${C.flow
                  .get(e.a + e.b)
                  .toFixed(2)
                  .replace('.', ',')}`
              : ''
          }`,
          load: w.reduce((s, q) => s + q.bits, 0),
        };
      }),
      tables: [
        ...C.tables,
        {
          title: 'Сообщения',
          head: ['Сообщение', 'Бит', 'Задержка, T', 'Ждало тактов', 'Где'],
          rows: [
            ...net.packets.map(q => [
              q.name,
              String(q.bits.length),
              '—',
              String(q.waits),
              net.nodes.find(x => x.id === q.at).name,
            ]),
            ...[...net.done]
              .reverse()
              .slice(0, 30)
              .map(q => [
                q.name,
                String(q.bits),
                String(Number((q.got - q.sent).toFixed(3))).replace('.', ','),
                String(q.waits),
                'доставлено',
              ]),
          ],
        },
      ],
      facts: [
        ['Кодек описания', CODEC],
        ['Бюджет памяти узла', `${p.memoryBudget} бит`],
      ],
    };
  },
  emergentism(net, p) {
    const n = net.nodes.length,
      act = acting(net, p),
      named = new Map(net.groups.flatMap((g, i) => g.members.map(m => [m, i])));
    return {
      nodes: net.nodes.map((x, i) => ({
        id: x.id,
        name: x.name,
        x: ring(n, i, 0.8),
        size: 0.4 + Math.min(0.6, x.facts.length / 20),
        fill: x.facts.length / 64,
        group: named.has(x.id) ? named.get(x.id) : null,
        note: `Знаний ${x.facts.length}`,
      })),
      links: net.edges.map(e => ({
        a: e.a,
        b: e.b,
        w: Math.min(1, e.flow),
        note: `Поток ${e.flow.toFixed(2).replace('.', ',')}, обменов ${e.count}`,
      })),
      tables: [
        {
          title: 'Распознанные коллективы',
          head: ['Коллектив', 'Состав', 'Общая память', 'С момента'],
          rows: net.groups.map(g => [
            short(g.id),
            g.members.map(short).join(', '),
            String(g.memory),
            String(Number(g.born.toFixed(1))).replace('.', ','),
          ]),
        },
      ],
      facts: [
        [
          'Действует на части',
          p.feedback === 0
            ? 'нет: сила равна нулю'
            : act.map(g => `${g.members.length} носителей, память ${Math.round(100 * g.macro)} %`).join('; ') ||
              'пока нет',
        ],
      ],
    };
  },
  holography(net, p) {
    const s = stored(net, p),
      edge = new Set(border(net));
    return {
      nodes: [],
      links: [],
      grid: {
        width: net.width,
        height: net.height,
        marks: net.marks,
        restored: s.restored,
        border: [...edge],
        cells: cells(net),
      },
      tables: [
        {
          title: 'Что граница не различает',
          head: ['Расстановка', 'Метки в ячейках'],
          rows: [
            ['в объёме', net.marks.map(x => x + 1).join(', ') || 'пусто'],
            ['по записи', s.restored.map(x => x + 1).join(', ') || 'пусто'],
            ...s.examples.map((m, i) => [`та же запись ${i + 1}`, m.map(x => x + 1).join(', ') || 'пусто']),
          ],
        },
      ],
      facts: [
        ['Ёмкость', `${s.capacity} бит`],
        ['Словарь', `${s.size} расстановок, нужно ${s.need} бит`],
        ['Запись', s.code || 'пусто'],
        ['Неразличимых состояний', s.twins],
      ],
    };
  },
  twolevel(net, p, t) {
    const n = net.nodes.length;
    return {
      nodes: net.nodes.map((x, i) => ({
        id: x.id,
        name: x.name,
        x: n > 1 ? [-0.7 + (1.4 * i) / (n - 1), 0] : [0, 0],
        size: 0.9,
        fill: x.level ? 1 - upChance(x.gap, t - x.since, p.hbar) : upChance(x.gap, t - x.since, p.hbar),
        group: 0,
        note: `ΔE = ${x.gap}; измерений ${x.seen}, из них на втором уровне ${x.ups}`,
      })),
      links: [],
      curve: net.curve,
      tables: [],
      facts: [
        [
          'Период',
          net.nodes.map(x => (x.gap ? ((2 * Math.PI * p.hbar) / x.gap).toFixed(2).replace('.', ',') : '∞')).join('; ') +
            ' T',
        ],
      ],
    };
  },
  agent(net, p) {
    const lo = [0, 1].map(k => Math.min(...net.nodes.map(n => n.x[k]))),
      hi = [0, 1].map(k => Math.max(...net.nodes.map(n => n.x[k]))),
      s = Math.max(hi[0] - lo[0], hi[1] - lo[1], 1e-9),
      here = new Map(net.agents.map(a => [a.at, a])),
      goals = new Set(net.agents.map(a => a.goal)),
      ways = net.agents.map(a => plan(net, a, p.planHorizon)),
      on = new Set(ways.flatMap(q => q.path.slice(1).map((k, i) => [q.path[i], k].sort().join(''))));
    return {
      nodes: net.nodes.map(n => ({
        id: n.id,
        name: n.name,
        x: [0, 1].map(k => (1.7 * (n.x[k] - (lo[k] + hi[k]) / 2)) / s),
        size: 0.5,
        fill: here.has(n.id) ? 1 : 0,
        group: goals.has(n.id) ? 1 : 0,
        mark: here.get(n.id)?.name ?? (goals.has(n.id) ? 'цель' : null),
        note: '',
      })),
      links: net.edges.map(e => ({
        a: e.a,
        b: e.b,
        w: on.has(e.a + e.b) ? 1 : 0.35,
        dash: !e.open,
        note: e.open ? 'открыт' : 'закрыт',
      })),
      tables: [
        {
          title: 'Агенты',
          head: ['Агент', 'Прогноз', 'Останется до цели', 'Ходов', 'Несбывшихся'],
          rows: net.agents.map((a, i) => [
            a.name,
            ways[i].path.map(k => net.nodes.find(n => n.id === k).name).join(' → '),
            String(Number(ways[i].left?.toFixed(2) ?? 0)).replace('.', ','),
            String(a.steps),
            String(a.wrong),
          ]),
        },
      ],
      agents: net.agents.map(({ id, name, at, goal }) => ({ id, name, at, goal })),
      facts: [],
    };
  },
};
/** Поля узла, которые можно править: ими заполняются формы. */
const RAW = {
  idealism: net =>
    net.streams.map(s => [
      s.id,
      {
        name: s.name,
        primal: s.primal,
        ...(s.primal ? {} : { community: s.community }),
        view: Object.fromEntries(Object.entries(s.view).map(([k, v]) => [k, v.value])),
      },
    ]),
  panpsychism: net => Object.entries(net.elements).map(([id, e]) => [id, { x: e.x, inner: e.inner }]),
  process: net => net.chains.map(c => [c.id, { name: c.name, running: c.running }]),
  information: net => net.nodes.map(({ id, name, bits, rule }) => [id, { name, bits, rule }]),
  emergentism: net => net.nodes.map(({ id, name, facts }) => [id, { name, facts }]),
  holography: () => [],
  twolevel: net => net.nodes.map(({ id, name, gap }) => [id, { name, gap }]),
  agent: net => net.nodes.map(({ id, name, x }) => [id, { name, x }]),
};
/** Связи парой узлов с их собственными числами — для списка связей узла. */
const EDGES = {
  idealism: () => [],
  panpsychism: net => net.flows,
  process: net => net.links,
  information: net => net.edges.map(({ a, b, delay, capacity }) => ({ a, b, delay, capacity })),
  emergentism: net => net.edges.map(({ a, b }) => ({ a, b })),
  holography: () => [],
  twolevel: () => [],
  agent: net => net.edges,
};
export function netFrame(w) {
  const P = paradigmOf(w),
    v = VIEWS[w.params.paradigm](w.net, w.params, (w.tick * w.step.num) / w.step.den);
  return {
    kind: w.params.paradigm,
    label: P.label,
    nodeWord: P.nodeWord,
    passport: P.passport,
    can: Object.keys(P.fields).filter(k => P.fields[k]),
    measures: netMeasures(w),
    communities:
      w.params.paradigm === 'idealism'
        ? [...new Set(w.net.streams.filter(s => !s.primal).map(s => s.community))]
        : null,
    features: w.net.features ?? null,
    pairs: w.params.paradigm === 'idealism' ? w.net.links : null,
    raw: Object.fromEntries(RAW[w.params.paradigm](w.net)),
    edges: EDGES[w.params.paradigm](w.net),
    subjects: w.net.minds
      ? w.net.minds.subjects.map(q => ({
          id: q.id,
          members: q.members,
          running: q.members.every(c => w.net.minds.carriers.find(x => x.id === c).running),
        }))
      : null,
    values: w.net.values ?? null,
    warnings: warningsOf(w),
    ...v,
  };
}
