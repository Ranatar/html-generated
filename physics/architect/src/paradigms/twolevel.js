// Двухуровневая модель с ℏ (§7.4). Вероятность найти систему на втором уровне — sin²(ΔE·t/(2ℏ)), t — время от приготовления.
// Ансамбль одинаковых копий показывает долю; измерение одной системы даёт ответ и готовит её заново.
import { chance, isName, next, no, unique } from './base.js';

const MAX_NODES = 24,
  CURVE = 240;
const node = (net, id) => net.nodes.find(n => n.id === id);
export const phase = (gap, t, hbar) => (gap * t) / hbar;
export const upChance = (gap, t, hbar) => Math.sin(phase(gap, t, hbar) / 2) ** 2;
/** Вероятность застать систему на втором уровне с учётом того, на каком её приготовили. */
const chanceUp = (n, t, p) => {
  const q = upChance(n.gap, t - n.since, p.hbar);
  return n.level ? 1 - q : q;
};
const isGap = x => Number.isFinite(x) && x >= 0 && x <= 1e6;

export const twolevel = {
  label: 'Двухуровневая система',
  nodeWord: 'система',
  passport: {
    primary: 'Состояние с фазой ΔE·t/ℏ',
    derived: 'Ответ прибора — один из двух уровней',
    identity: 'Приготовление: после измерения система начинает заново',
    causes: 'Фаза определяет вероятность, не сам ответ',
    memory: 'Только последнее приготовление',
    merge: 'Не рассматривается',
    opens: 'Что происходит при измерении',
    trials: 'Подождать разное время перед измерением; сравнить с ансамблем',
    level: 'Ход: ℏ задаёт период колебаний вероятности',
  },
  configKeys: [],
  empty: () => ({ net: { counters: { node: 0 }, nodes: [], curve: [], beat: 0 } }),
  fields: { add: ['name', 'gap'], remove: ['id'], link: null, unlink: null, set: ['id', 'set'], act: ['do', 'id'] },
  add(net, q, t) {
    if (net.nodes.length >= MAX_NODES) return no('net.limit', '', `Систем не больше ${MAX_NODES}.`);
    if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
    if (q.gap !== undefined && !isGap(q.gap)) return no('net.gap', 'gap', 'Разность уровней — неотрицательное число.');
    const [counters, id] = next(net, 'node', 'n'),
      n = {
        id,
        name: q.name ?? `Система ${counters.node}`,
        gap: (q.gap ?? 1) + 0,
        since: t,
        level: 0,
        seen: 0,
        ups: 0,
      };
    return { net: { ...net, counters, nodes: [...net.nodes, n] }, who: [id], facts: { name: n.name, gap: n.gap } };
  },
  remove(net, q) {
    const n = node(net, q.id);
    return n
      ? {
          net: { ...net, nodes: net.nodes.filter(x => x !== n), curve: net.curve.filter(c => c.node !== n.id) },
          who: [n.id],
          facts: { name: n.name },
        }
      : no('net.missing', 'id', `Системы «${q.id}» нет.`);
  },
  set(net, q, t) {
    const n = node(net, q.id),
      s = q.set ?? {};
    if (!n) return no('net.missing', 'id', `Системы «${q.id}» нет.`);
    const odd = Object.keys(s).find(k => !['name', 'gap'].includes(k));
    if (
      odd ||
      !Object.keys(s).length ||
      (s.name !== undefined && !isName(s.name)) ||
      (s.gap !== undefined && !isGap(s.gap))
    )
      return no('net.field', `set.${odd ?? ''}`, 'Менять можно имя и разность уровней.');
    return {
      net: {
        ...net,
        nodes: net.nodes.map(x =>
          x === n ? { ...n, ...s, ...(s.gap !== undefined ? { since: t, level: 0 } : {}) } : x
        ),
      },
      who: [n.id],
      facts: { name: n.name, set: s },
    };
  },
  act(net, q, t, p, ctx) {
    const n = node(net, q.id);
    if (!n) return no('net.missing', 'id', `Системы «${q.id}» нет.`);
    if (q.do === 'prepare')
      return {
        net: { ...net, nodes: net.nodes.map(x => (x === n ? { ...n, since: t, level: 0 } : x)) },
        kind: 'level.prepared',
        who: [n.id],
        facts: { name: n.name },
      };
    if (q.do !== 'measure') return no('net.act', 'do', 'Такого действия нет.', 'Есть: measure, prepare.');
    const P = chanceUp(n, t, p),
      up = chance({ seed: ctx.seed, tick: ctx.tick }, n.id, 'measure', n.seen)[0] < P ? 1 : 0;
    return {
      net: {
        ...net,
        nodes: net.nodes.map(x => (x === n ? { ...n, since: t, level: up, seen: n.seen + 1, ups: n.ups + up } : x)),
      },
      kind: 'level.measured',
      who: [n.id],
      facts: { name: n.name, chance: P, level: up, after: t - n.since },
    };
  },
  step(net, { p, t, h, tick, seed }) {
    if (t < net.beat + p.sampleTime - 1e-9 * h) return net;
    const copies = p.copies;
    // ансамбль: копии приготовлены вместе с системой, и каждую спрашивают один раз
    const points = net.nodes.map(n => {
      const P = chanceUp(n, t, p);
      let ups = 0;
      for (let i = 0; i < copies; i++) if (chance({ seed, tick }, n.id, 'copy', i)[0] < P) ups++;
      return { node: n.id, t, chance: P, share: ups / copies };
    });
    return { ...net, beat: net.beat + p.sampleTime, curve: [...net.curve, ...points].slice(-CURVE) };
  },
  measures: (net, p, t) => {
    const n = net.nodes[0],
      c = net.curve.filter(x => x.node === n?.id).pop();
    return {
      upChance: n ? chanceUp(n, t, p) : null,
      upShare: c?.share ?? null,
      phase: n ? phase(n.gap, t - n.since, p.hbar) : null,
    };
  },
  warnings: net => (net.nodes.length ? [] : ['net.void', 'Нет ни одной системы.']),
  spec: () => ({
    counters: { node: 'nat' },
    nodes: [{ id: 'id:n', name: 'text', gap: 'num', since: 'num', level: 'nat', seen: 'nat', ups: 'nat' }, MAX_NODES],
    curve: [{ node: 'id:n', t: 'num', chance: 'num', share: 'share' }, CURVE],
    beat: 'num',
  }),
  check: n =>
    unique(n.nodes.map(x => x.id)) &&
    n.nodes.every(x => isGap(x.gap) && x.level <= 1 && x.ups <= x.seen && Number(x.id.slice(1)) <= n.counters.node) &&
    n.curve.every(c => c.chance >= 0 && c.chance <= 1),
  toCommon: net => ({
    nodes: net.nodes.map(n => ({ key: n.id, name: n.name, level: n.level })),
    links: [],
    records: [],
    lost: ['Фаза и время от приготовления: остаётся последний ответ.', `Наблюдения ансамбля (${net.curve.length}).`],
  }),
  fromCommon: c => ({
    config: { nodes: c.nodes.slice(0, MAX_NODES).map(n => ({ name: n.name, gap: 1 })) },
    dropped: [
      'Связи: системы не взаимодействуют.',
      'Состояния узлов: все системы приготовлены на нижнем уровне.',
      ...(c.nodes.length > MAX_NODES ? [`Узлы сверх ${MAX_NODES}.`] : []),
      ...(c.records.length ? [`Прежние записи (${c.records.length}).`] : []),
    ],
    invented: ['Разность уровней ΔE = 1 у каждой системы.'],
  }),
};
