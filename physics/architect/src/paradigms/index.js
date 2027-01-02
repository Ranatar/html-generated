// Событийный профиль: мир без тел, законы которого задаёт парадигма. Всё остальное — хроника, ветви, файлы, серии — общее.
import { diag } from '../laws/params.js';
import { mismatch } from './base.js';
import { idealism } from './idealism.js';
import { panpsychism } from './panpsychism.js';
import { process } from './process.js';
import { information } from './information.js';
import { emergentism } from './emergentism.js';
import { holography } from './holography.js';
import { twolevel } from './twolevel.js';
import { agent } from './agent.js';

export const EVENT = 'event.network.v1';
export const PARADIGMS = { idealism, panpsychism, process, information, emergentism, holography, twolevel, agent };
/** Версии правил парадигм: хранятся в самом событийном мире. */
export const NET_RULES = {
  'net.idealism': 1,
  'net.panpsychism': 1,
  'net.process': 1,
  'net.information': 1,
  'net.emergentism': 1,
  'net.holography': 1,
  'net.twolevel': 1,
  'net.agent': 1,
};
export const paradigmOf = w => PARADIGMS[w.params.paradigm];
const timeIn = w => (w.tick * w.step.num) / w.step.den;
const DONE = {
  add: 'net.added',
  remove: 'net.removed',
  link: 'net.linked',
  unlink: 'net.unlinked',
  set: 'net.edited',
  act: 'net.acted',
};
const noNet = () => ({
  ds: [diag('net.none', 'kind', 'Это не событийный мир.', 'Он создаётся с профилем event.network.v1.')],
});

function run(w, op, q) {
  const P = paradigmOf(w),
    fields = P.fields[op];
  if (!P[op] || !fields) return { ds: [diag('net.command', 'kind', `В модели «${P.label}» такой правки нет.`)] };
  if (!q || typeof q !== 'object' || Array.isArray(q))
    return { ds: [diag('command.payload', 'payload', 'Нужен набор полей.', `Есть: ${fields.join(', ')}.`)] };
  const odd = Object.keys(q).filter(k => !fields.includes(k));
  if (odd.length)
    return {
      ds: odd.map(k =>
        diag('command.field', `payload.${k}`, `Поля «${k}» у этой команды нет.`, `Есть: ${fields.join(', ')}.`)
      ),
    };
  const r = P[op](w.net, q, timeIn(w), w.params, { seed: w.seed, tick: w.tick });
  return r.ds
    ? r
    : {
        w: { ...w, net: r.net },
        kind: r.kind ?? DONE[op],
        who: r.who,
        facts: r.facts,
        touched: [],
        ...(r.follow ? { follow: r.follow } : {}),
      };
}

/** Событийный мир по описанию: {nodes, links, …}. Узлы и связи добавляются теми же правилами, что и командами. */
export function makeNet(config, w0) {
  const P = paradigmOf(w0),
    at = k => d => ({ ...d, path: d.path.replace('payload', k) });
  if (!config || typeof config !== 'object' || Array.isArray(config))
    return { ds: [diag('config.net', 'net', 'Нужно описание: узлы и связи.')] };
  const known = ['nodes', 'links', ...P.configKeys],
    odd = Object.keys(config).filter(k => !known.includes(k));
  if (odd.length)
    return {
      ds: odd.map(k => diag('config.net', `net.${k}`, `Поля «${k}» здесь не бывает.`, `Есть: ${known.join(', ')}.`)),
    };
  for (const k of ['nodes', 'links'])
    if (config[k] !== undefined && !Array.isArray(config[k]))
      return { ds: [diag('config.net', `net.${k}`, 'Нужен список.')] };
  const e = P.empty(config);
  if (e.ds) return { ds: e.ds.map(at('net')) };
  let w = { ...w0, net: { rules: NET_RULES['net.' + w0.params.paradigm], ...e.net } };
  for (const [op, q, k] of [
    ...(config.nodes ?? []).map((q, i) => ['add', q, `nodes[${i}]`]),
    ...(config.links ?? []).map((q, i) => ['link', q, `links[${i}]`]),
    ...(P.extra?.(config) ?? []),
  ]) {
    const r = run(w, op, q);
    if (r.ds) return { ds: r.ds.map(at(`net.${k}`)) };
    w = r.w;
  }
  return { net: P.settle ? P.settle(w.net, w.params) : w.net, ds: warningsOf(w) };
}
export const warningsOf = w => {
  const q = paradigmOf(w).warnings?.(w.net, w.params) ?? [];
  return q.length ? [diag(q[0], 'net', q[1], undefined, 'warning')] : [];
};

/** Что из прежнего мира переживает смену онтологии: узлы, связи и записи. Остальное перечисляется как потери. */
export function convert(w, to) {
  if (!Object.hasOwn(PARADIGMS, String(to)))
    return {
      ds: [
        diag('net.paradigm', 'payload.paradigm', `Нет модели «${to}».`, `Есть: ${Object.keys(PARADIGMS).join(', ')}.`),
      ],
    };
  if (to === w.params.paradigm) return { ds: [diag('net.same', 'payload.paradigm', 'Эта модель уже действует.')] };
  const a = paradigmOf(w),
    params = { ...w.params, paradigm: to },
    c = a.toCommon(w.net),
    q = PARADIGMS[to].fromCommon(c, params),
    r = makeNet(q.config, { ...w, params });
  if (!r.net) return r;
  return {
    w: { ...w, params, net: r.net },
    report: {
      from: a.label,
      to: PARADIGMS[to].label,
      kept: { nodes: c.nodes.length, links: c.links.length },
      lost: [...c.lost, ...q.dropped],
      invented: q.invented,
    },
  };
}

export const NET_COMMANDS = {
  ...Object.fromEntries(Object.keys(DONE).map(op => ['net.' + op, (w, q) => (w.net ? run(w, op, q) : noNet())])),
  /** Смена онтологии (§8.4): принимается только в начале новой ветви, с отчётом о потерях. */
  'net.reform'(w, q) {
    if (!w.net) return noNet();
    const r = convert(w, q?.paradigm);
    return r.ds ? r : { w: r.w, kind: 'net.reformed', who: [], facts: r.report, touched: 'all' };
  },
};

/** Такт событийного мира. emit(вид, участники, факты, причины) — записать событие. */
export const stepNet = (w, h, emit) =>
  paradigmOf(w).step(w.net, { p: w.params, t: w.tick * h, h, tick: w.tick - 1, seed: w.seed, emit });
export const netMeasures = w => paradigmOf(w).measures(w.net, w.params, timeIn(w));

/** Имена причинной силы не имеют и в хеш не входят. */
const nameless = v =>
  Array.isArray(v)
    ? v.map(nameless)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([k]) => k !== 'name')
            .map(([k, x]) => [k, nameless(x)])
        )
      : v;
/** Наблюдение за коллективами — описание, а не часть мира: в хеш оно тоже не входит. */
export const canonNet = ({ watch, ...net }) => nameless(net);
/** Проверка из файла: путь и причина либо null. */
export function checkNet(w) {
  const P = paradigmOf(w),
    { rules, ...net } = w.net ?? {};
  if (rules !== NET_RULES['net.' + w.params.paradigm]) return 'net.rules';
  const spec = P.spec(),
    rest = Object.fromEntries(Object.entries(net).filter(([k]) => !(P.specSkip ?? []).includes(k))),
    bad = mismatch(rest, spec);
  if (bad) return bad;
  return P.check(w.net, w.params) ? null : 'net';
}
