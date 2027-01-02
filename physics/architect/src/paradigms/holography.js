// Голографический принцип (§8.3): учебная модель кодирования с ограниченным ресурсом, а не вывод о природе.
// В объёме N ячеек стоят метки. Допустимые расстановки образуют конечный словарь; на границе хранится номер расстановки.
// Не хватило бит — добавление запрещено либо номера начинают повторяться, и разные состояния становятся неразличимы.
import { chance, happens, no, unique } from './base.js';

export const STORES = {
  boundary: 'на границе: b бит на ячейку границы',
  volume: 'в объёме: b бит на ячейку объёма',
  equal: 'в объёме, но столько же бит, сколько на границе',
};
const MAX_SIDE = 10;
export const cells = net => net.width * net.height;
/** Ячейки границы — те, что стоят по краю области. */
export const border = net =>
  Array.from({ length: cells(net) }, (_, i) => i).filter(i => {
    const x = i % net.width,
      y = Math.floor(i / net.width);
    return x === 0 || y === 0 || x === net.width - 1 || y === net.height - 1;
  });
export const capacity = (net, p) => p.cellBits * (p.storage === 'volume' ? cells(net) : border(net).length);

const choose = (n, k) => {
  if (k < 0 || k > n) return 0n;
  let r = 1n;
  for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1);
  return r;
};
/** Размер словаря: все расстановки не более чем k меток в n ячейках. */
export const dictionary = (n, k) => {
  let s = 0n;
  for (let i = 0; i <= k; i++) s += choose(n, i);
  return s;
};
/** Сколько бит нужно, чтобы различить весь словарь. */
export const bitsFor = size => (size <= 1n ? 0 : (size - 1n).toString(2).length);
/** Номер расстановки: сначала по числу меток, затем по порядку сочетаний. */
export function encode(n, marks) {
  const a = [...marks].sort((x, y) => x - y);
  return dictionary(n, a.length - 1) * (a.length ? 1n : 0n) + a.reduce((s, c, i) => s + choose(c, i + 1), 0n);
}
export function decode(n, index) {
  let k = 0,
    left = index;
  while (left >= choose(n, k)) {
    left -= choose(n, k);
    k++;
    if (k > n) return null;
  }
  const out = [];
  for (let i = k, c = n - 1; i > 0; i--) {
    while (choose(c, i) > left) c--;
    out.unshift(c);
    left -= choose(c, i);
    c--;
  }
  return out;
}
/** Что хранит носитель и что по нему восстанавливается. */
export function stored(net, p) {
  const n = cells(net),
    C = capacity(net, p),
    size = dictionary(n, net.marks.length),
    need = bitsFor(size),
    room = 1n << BigInt(C),
    index = encode(n, net.marks),
    code = index % room,
    restored = decode(n, code),
    same = restored.join() === [...net.marks].join();
  // неразличимые: все номера словаря с тем же остатком
  const twins = (size - 1n - code) / room + 1n,
    list = [];
  for (let i = code; i < size && list.length < 4; i += room) if (i !== index) list.push(decode(n, i));
  return {
    capacity: C,
    need,
    size: size.toString(),
    code: C ? code.toString(2).padStart(C, '0') : '',
    restored,
    same,
    twins: (twins > 0n ? twins : 1n).toString(),
    examples: list,
  };
}
const fits = (net, p, count) => bitsFor(dictionary(cells(net), count)) <= capacity(net, p);

export const holography = {
  label: 'Голографический принцип',
  nodeWord: 'метка',
  passport: {
    primary: 'Состояния объёма и их запись на границе',
    derived: 'Объём восстанавливается по записи',
    identity: 'Состояния с одинаковой записью для границы — одно и то же',
    causes: 'Ход объёма; запись следует за ним',
    memory: 'b бит на ячейку границы',
    merge: 'Не рассматривается: область одна',
    opens: 'Мир полностью записан на границе или граница лишь хранит его копию',
    trials: 'Добавлять метки, пока состояния не станут неразличимы; сравнить с объёмным хранением',
    level: 'Доступ: меняется то, что можно установить. При запрете — и ход',
  },
  configKeys: ['width', 'height', 'marks'],
  empty(config) {
    const width = config.width ?? 6,
      height = config.height ?? 6;
    return [width, height].every(x => Number.isInteger(x) && x >= 2 && x <= MAX_SIDE)
      ? { net: { counters: {}, width, height, marks: [], last: [], blocked: 0, moved: 0, same: true } }
      : no('net.size', 'width', `Сторона области — целое от 2 до ${MAX_SIDE}.`);
  },
  extra: config => (config.marks ?? []).map((cell, i) => ['add', { cell }, `marks[${i}]`]),
  fields: { add: ['cell'], remove: ['cell'], link: null, unlink: null, set: null, act: [] },
  add(net, q, t, p) {
    const n = cells(net);
    if (!Number.isInteger(q.cell) || q.cell < 0 || q.cell >= n)
      return no('net.cell', 'cell', `Ячейка — целое от 0 до ${n - 1}.`);
    if (net.marks.includes(q.cell)) return no('net.taken', 'cell', 'В этой ячейке метка уже стоит.');
    if (p.holoOverflow === 'block' && !fits(net, p, net.marks.length + 1))
      return no(
        'holo.full',
        'cell',
        `Носитель полон: ${net.marks.length + 1} меток требуют ${bitsFor(dictionary(n, net.marks.length + 1))} бит, а есть ${capacity(net, p)}.`,
        'Увеличьте ёмкость ячейки, уберите метку или разрешите потери.'
      );
    return {
      net: holography.renew({ ...net, marks: [...net.marks, q.cell].sort((a, b) => a - b) }, p),
      who: [],
      facts: { cell: q.cell, marks: net.marks.length + 1, capacity: capacity(net, p) },
    };
  },
  remove(net, q, t, p) {
    return net.marks.includes(q.cell)
      ? {
          net: holography.renew({ ...net, marks: net.marks.filter(x => x !== q.cell) }, p),
          who: [],
          facts: { cell: q.cell, marks: net.marks.length - 1 },
        }
      : no('net.cell', 'cell', 'В этой ячейке метки нет.');
  },
  refit(net, p) {
    return p.holoOverflow === 'block' && !fits(net, p, net.marks.length)
      ? no(
          'holo.full',
          'value',
          `Меток ${net.marks.length}: для них нужно ${bitsFor(dictionary(cells(net), net.marks.length))} бит, а останется ${capacity(net, p)}.`,
          'Сначала уберите метки или разрешите потери.'
        )
      : { net: holography.renew(net, p) };
  },
  /** Переписать носитель: last — что восстановил бы тот, кто видит только его. */
  renew(net, p) {
    const s = stored(net, p);
    return { ...net, last: s.restored, same: s.same };
  },
  step(net0, { p, t, h, tick, seed, emit }) {
    let net = net0;
    const ctx = { seed, tick, h };
    // метки блуждают по соседним свободным ячейкам; словарь от этого не меняется
    net0.marks.forEach((cell, i) => {
      if (!happens(ctx, 'm' + i, 'move', p.moveRate)) return;
      const x = cell % net.width,
        y = Math.floor(cell / net.width),
        free = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .map(([a, b]) => [x + a, y + b])
          .filter(([a, b]) => a >= 0 && b >= 0 && a < net.width && b < net.height)
          .map(([a, b]) => b * net.width + a)
          .filter(c => !net.marks.includes(c));
      if (!free.length) return;
      const to = free[Math.floor(chance(ctx, 'm' + i, 'move', 1)[0] * free.length)];
      net = { ...net, marks: net.marks.map(c => (c === cell ? to : c)).sort((a, b) => a - b), moved: net.moved + 1 };
    });
    net = holography.renew(net, p);
    if (net.same !== net0.same) {
      const s = stored(net, p);
      emit(net.same ? 'holo.clear' : 'holo.blurred', [], { capacity: s.capacity, need: s.need, twins: s.twins });
    }
    return net;
  },
  measures(net, p) {
    const s = stored(net, p),
      n = cells(net),
      a = new Set(net.marks),
      b = new Set(s.restored);
    return {
      boundaryBits: s.capacity,
      neededBits: s.need,
      recovered: Array.from({ length: n }, (_, i) => Number(a.has(i) === b.has(i))).reduce((x, y) => x + y, 0) / n,
      twins: Math.min(1e15, Number(s.twins)),
      marks: net.marks.length,
    };
  },
  warnings: () => [],
  spec: () => ({
    counters: {},
    width: 'nat',
    height: 'nat',
    marks: ['nat', MAX_SIDE ** 2],
    last: ['nat', MAX_SIDE ** 2],
    blocked: 'nat',
    moved: 'nat',
    same: 'bool',
  }),
  check: (n, p) =>
    [n.width, n.height].every(x => x >= 2 && x <= MAX_SIDE) &&
    unique(n.marks) &&
    n.marks.every((c, i) => c < cells(n) && (!i || c > n.marks[i - 1])) &&
    stored(n, p).restored.join() === n.last.join() &&
    stored(n, p).same === n.same,
  toCommon: net => ({
    nodes: net.marks.map((c, i) => ({
      key: 'm' + i,
      name: `Метка ${(c % net.width) + 1}:${Math.floor(c / net.width) + 1}`,
      level: 1,
    })),
    links: net.marks.flatMap((a, i) =>
      net.marks.flatMap((b, j) =>
        j > i &&
        Math.abs((a % net.width) - (b % net.width)) +
          Math.abs(Math.floor(a / net.width) - Math.floor(b / net.width)) ===
          1
          ? [{ a: 'm' + i, b: 'm' + j, strength: 1 }]
          : []
      )
    ),
    records: [],
    lost: ['Область, граница и запись на ней: остаются метки и их соседство.'],
  }),
  fromCommon(c, p) {
    const n = c.nodes.length,
      side = Math.min(MAX_SIDE, Math.max(6, Math.ceil(Math.sqrt(2 * n)))),
      net = { width: side, height: side },
      fit =
        Array.from({ length: Math.min(n, side * side) + 1 }, (_, k) => k)
          .filter(k => p.holoOverflow === 'lose' || fits(net, p, k))
          .pop() ?? 0;
    return {
      config: {
        width: side,
        height: side,
        marks: c.nodes
          .slice(0, fit)
          .map((_, i) => (i * 7) % (side * side))
          .filter((x, i, a) => a.indexOf(x) === i),
      },
      dropped: [
        'Имена узлов, их состояния и связи: метки одинаковы.',
        ...(fit < n ? [`Узлы, которые не поместились в ёмкость границы (${n - fit}).`] : []),
        ...(c.records.length ? [`Прежние записи (${c.records.length}).`] : []),
      ],
      invented: ['Место меток в области.'],
    };
  },
};
