// Команды — единственный путь правки мира. Пакет применяется целиком или не применяется вовсе.
import { shapeOf } from '../systems/shapes.js';
import { evict } from '../systems/evict.js';
import { nestCommands } from '../systems/nested-commands.js';
import { DECLARED_COMMANDS } from '../systems/declared.js';
import { EXOTIC_COMMANDS } from '../systems/exotic.js';
import { MIND_COMMANDS } from '../systems/minds.js';
import { SOCIETY_COMMANDS } from '../systems/society-commands.js';
import {
  createWorld,
  crossed,
  implant,
  withHabitats,
  settle,
  inDomains,
  bodyOf,
  checkBody,
  makeBody,
  makeInstrument,
  sortedBodies,
  timeOf,
  unknownFields,
} from './world.js';
import { KIND_INFO, COMPONENTS, derive, buildParts, plain } from '../laws/components.js';
import { INSTRUMENTS } from '../observation/signals.js';
import { isVec3 } from './vec.js';
import { bodyId, cmpId } from './ids.js';
import { checkParam, diag, PARAMS } from '../laws/params.js';
import { checkMatrix } from '../systems/geometry.js';
import { checkBranes } from '../systems/branes.js';
import { disturb } from '../systems/structure.js';
import { addChannel, addDomain, relaw, send, shares, wrongExit, stampSent, tagEvent } from './cosmos.js';
import { exitFits } from '../laws/cosmology.js';
import { charge, costOf, permit, tally } from '../roles/roles.js';
import { studyCommands } from '../roles/study.js';
import { endHosted } from '../systems/nested.js';
import { step } from './step.js';
import { STRUCTURE_COMMANDS } from '../systems/structures.js';
import { NET_COMMANDS, PARADIGMS } from '../paradigms/index.js';
import { TASKS, touchTasks } from '../scenarios/tasks.js';

const EDITABLE = ['name', 'kind', 'm', 'r', 'x', 'v'];
const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));

const HANDLERS = {
  'body.add'(w, p) {
    if (w.cosmos) return { ds: [inDomains('payload')] };
    if (w.net) return { ds: [noBodies()] };
    const id = bodyId(w.counters.body + 1);
    const b = makeBody(p ?? {}, id, w.params);
    const ds = [...unknownFields(p, 'payload'), ...checkBody(b, w.entities, w.params, 'payload')];
    if (ds.length) return { ds };
    return {
      w: { ...w, entities: sortedBodies([...w.entities, b]), counters: { ...w.counters, body: w.counters.body + 1 } },
      kind: 'body.added',
      who: [id],
      facts: { after: b },
      touched: [id],
    };
  },
  'body.remove'(w, p) {
    const b = bodyOf(w, p?.id);
    if (!b) return { ds: [diag('body.missing', 'payload.id', `Тела «${p?.id}» нет в мире.`)] };
    return {
      w: { ...w, entities: w.entities.filter(o => o !== b) },
      kind: 'body.removed',
      who: [b.id],
      facts: { before: b },
      touched: [b.id],
    };
  },
  /** fuel: 'fraction' — при смене массы звезды сохранить долю топлива (по умолчанию), 'absolute' — сам запас. */
  'body.edit'(w, p) {
    const b = bodyOf(w, p?.id);
    if (!b) return { ds: [diag('body.missing', 'payload.id', `Тела «${p?.id}» нет в мире.`)] };
    const set = p.set;
    if (!set || typeof set !== 'object' || !Object.keys(set).length)
      return { ds: [diag('body.empty', 'payload.set', 'Не указано, что менять.')] };
    const kind = set.kind ?? b.kind,
      info = Object.hasOwn(KIND_INFO, String(kind)) ? KIND_INFO[kind] : null,
      parts = info?.parts ?? [];
    const extra = Object.keys(set).filter(k => !EDITABLE.includes(k) && !parts.includes(k));
    if (extra.length)
      return {
        ds: [
          diag(
            'body.field',
            `payload.set.${extra[0]}`,
            `Поле «${extra[0]}» нельзя менять.`,
            `Можно: ${[...EDITABLE, ...parts].join(', ')}.`
          ),
        ],
      };
    if (parts.includes('galaxy') && set.m !== undefined)
      return {
        ds: [
          diag(
            'galaxy.mass',
            'payload.set.m',
            'Масса галактики — сумма её частей.',
            'Меняйте звёзды, газ, гало или ядро.'
          ),
        ],
      };
    if (p.fuel !== undefined && !['fraction', 'absolute'].includes(p.fuel))
      return { ds: [diag('star.policy', 'payload.fuel', 'Политика топлива: fraction или absolute.')] };
    const norm = makeBody(
      {
        ...pick(b, EDITABLE),
        ...pick(
          set,
          Object.keys(set).filter(k => EDITABLE.includes(k))
        ),
        tracer: b.tracer,
      },
      b.id
    );
    let next = {
      ...b,
      ...pick(
        norm,
        Object.keys(set).filter(k => EDITABLE.includes(k))
      ),
    };
    if (kind !== b.kind && info) {
      for (const id of Object.keys(COMPONENTS)) delete next[id];
      next = { ...next, ...buildParts(kind, {}, next) };
    }
    for (const id of parts) {
      if (set[id] === undefined) continue;
      if (!set[id] || typeof set[id] !== 'object' || Array.isArray(set[id]))
        return { ds: [diag('part.shape', `payload.set.${id}`, 'Нужен набор полей.')] };
      const service = Object.keys(set[id]).find(
        k => !Object.hasOwn(COMPONENTS[id].fields, k) && !(id === 'climate' && (k === 'north' || k === 'south'))
      );
      if (service)
        return { ds: [diag('part.field', `payload.set.${id}.${service}`, `Поле «${service}» нельзя менять.`)] };
      next = { ...next, [id]: { ...next[id], ...plain(set[id]) } };
    }
    let fuelAdded = 0;
    if (next.star && b.star && set.m !== undefined && set.star?.fuel === undefined) {
      const keep = p.fuel === 'absolute' ? Math.min(next.m, b.star.fuel) : (b.star.fuel / b.m) * next.m;
      next = { ...next, star: { ...next.star, fuel: Number.isFinite(keep) ? keep : b.star.fuel } };
    }
    if (next.star && b.star) fuelAdded = next.star.fuel - b.star.fuel;
    if (next.star && next.star !== b.star && next.star.phase === 'main' && next.star.fuel === 0 && b.star?.fuel > 0)
      next = { ...next, star: { ...next.star, fuel: 0 } };
    try {
      next = derive(next, w.params);
    } catch {
      /* негодные поля отметит проверка */
    }
    const ds = checkBody(next, w.entities, w.params, 'payload.set');
    if (ds.length) return { ds };
    const shown = Object.keys(set).concat(next.r !== b.r && !('r' in set) ? ['r'] : []);
    return {
      w: { ...w, entities: w.entities.map(o => (o === b ? next : o)) },
      kind: 'body.edited',
      who: [b.id],
      touched: Object.keys(set).some(k => k !== 'name') ? [b.id] : [],
      facts: {
        before: pick(
          b,
          shown.filter(k => b[k] !== undefined)
        ),
        after: pick(next, shown),
        ...(fuelAdded ? { fuelAdded, fuelPolicy: p.fuel ?? 'fraction' } : {}),
      },
    };
  },
  /** Импульс j, [масса·скорость]: скорость тела меняется на j/m. */
  'body.impulse'(w, p) {
    const b = bodyOf(w, p?.id);
    if (!b) return { ds: [diag('body.missing', 'payload.id', `Тела «${p?.id}» нет в мире.`)] };
    if (!isVec3(p.j) || p.j.every(c => c === 0))
      return { ds: [diag('body.impulse', 'payload.j', 'Импульс — три конечных числа, не все нули.')] };
    if (!(b.m > 0))
      return { ds: [diag('body.massless', 'payload.id', 'Трассеру импульс не передать: у него нет массы.')] };
    const next = { ...b, v: b.v.map((c, i) => c + p.j[i] / b.m) },
      ds = checkBody(next, w.entities, w.params, 'payload', false);
    if (ds.length) return { ds };
    return {
      w: { ...w, entities: w.entities.map(o => (o === b ? next : o)) },
      kind: 'body.pushed',
      who: [b.id],
      facts: { name: b.name, impulse: p.j, before: b.v, after: next.v },
      touched: [b.id],
    };
  },
  'instrument.add'(w, p) {
    if (w.net) return { ds: [noBodies()] };
    if (w.cosmos)
      return {
        ds: [
          diag(
            'instrument.cosmos',
            'kind',
            'Между областями приборов нет: сигнал идёт только по каналам.',
            'Поставьте прибор внутри области.'
          ),
        ],
      };
    if (!p || !Object.hasOwn(INSTRUMENTS, String(p.kind)))
      return {
        ds: [
          diag(
            'instrument.kind',
            'payload.kind',
            'Неизвестный прибор.',
            `Есть: ${Object.keys(INSTRUMENTS).join(', ')}.`
          ),
        ],
      };
    if (p.body ? !bodyOf(w, p.body) : !isVec3(p.x))
      return { ds: [diag('instrument.place', 'payload', 'Прибору нужно тело или точка.')] };
    if (p.threshold !== undefined && !(Number.isFinite(p.threshold) && p.threshold >= 0))
      return { ds: [diag('instrument.threshold', 'payload.threshold', 'Порог — неотрицательное число.')] };
    const n = w.counters.instrument + 1,
      q = makeInstrument({ name: INSTRUMENTS[p.kind].label, ...p }, 'i' + String(n).padStart(3, '0'));
    if (typeof q.name !== 'string' || q.name.length > 120)
      return { ds: [diag('instrument.name', 'payload.name', 'Имя — строка до 120 знаков.')] };
    return {
      w: { ...w, instruments: [...w.instruments, q], counters: { ...w.counters, instrument: n } },
      kind: 'instrument.added',
      who: q.body ? [q.body] : [],
      facts: { instrument: q.id, name: q.name, type: q.kind },
      touched: [],
    };
  },
  /** Настройка прибора: порог, дальность, калибровка (во сколько раз показание отличается от отклика) и неисправность. */
  'instrument.edit'(w, p) {
    const q = w.instruments.find(x => x.id === p?.id),
      z = p?.set;
    if (!q) return { ds: [diag('instrument.missing', 'payload.id', `Прибора «${p?.id}» нет.`)] };
    const plus = x => Number.isFinite(x) && x > 0 && x <= 1e12,
      fit = {
        name: x => typeof x === 'string' && x.trim() && x.length <= 120,
        threshold: x => Number.isFinite(x) && x >= 0,
        range: plus,
        gain: plus,
        broken: x => typeof x === 'boolean',
      };
    if (!z || typeof z !== 'object' || !Object.keys(z).length)
      return { ds: [diag('instrument.set', 'payload.set', 'Не указано, что изменить.')] };
    const odd = Object.keys(z).find(k => !Object.hasOwn(fit, k) || !fit[k](z[k]));
    if (odd)
      return {
        ds: [
          diag(
            'instrument.field',
            `payload.set.${odd}`,
            Object.hasOwn(fit, odd) ? `Негодное значение: ${odd}.` : `Поля «${odd}» у прибора нет.`,
            `Есть: ${Object.keys(fit).join(', ')}.`
          ),
        ],
      };
    const t = timeOf(w),
      next = { ...q, ...z },
      downs = q.downs ?? [];
    if (z.broken === true && !q.broken) next.downs = [...downs, [t, null]].slice(-50);
    if (z.broken === false && q.broken) next.downs = downs.map((d, i) => (i === downs.length - 1 ? [d[0], t] : d));
    return {
      w: { ...w, instruments: w.instruments.map(x => (x === q ? next : x)) },
      kind: 'instrument.edited',
      who: q.body ? [q.body] : [],
      facts: {
        instrument: q.id,
        name: next.name,
        before: Object.fromEntries(Object.keys(z).map(k => [k, q[k] ?? { gain: 1, broken: false }[k] ?? null])),
        after: z,
      },
      touched: [],
    };
  },
  'instrument.remove'(w, p) {
    const q = w.instruments.find(x => x.id === p?.id);
    if (!q) return { ds: [diag('instrument.missing', 'payload.id', `Прибора «${p?.id}» нет.`)] };
    return {
      w: { ...w, instruments: w.instruments.filter(x => x !== q) },
      kind: 'instrument.removed',
      who: [],
      facts: { instrument: q.id, name: q.name, records: q.log.length },
      touched: [],
    };
  },
  'param.set'(w, p) {
    const bad = checkParam(w.profile, p?.name, p?.value, 'payload.value');
    if (bad) return { ds: [bad] };
    const params = { ...w.params, [p.name]: typeof p.value === 'number' ? p.value + 0 : p.value };
    if (w.cosmos?.branes && p.name === 'braneTouch' && params.branes === 'on' && !(w.cosmos.branes.gap >= p.value))
      return {
        ds: [
          diag(
            'brane.gap',
            'payload.value',
            `Слои сейчас на расстоянии ${Number(w.cosmos.branes.gap.toPrecision(4))}: порог должен быть меньше.`
          ),
        ],
      };
    if (w.cosmos && params.omegaM + params.omegaR > 1 + 1e-12) return { ds: [shares()] };
    if (w.cosmos && !exitFits(params)) return { ds: [wrongExit()] };
    if (params.partAt > params.joinAt) return { ds: [crossed('payload.value')] };
    if (PARAMS[p.name].fixed)
      return {
        ds: [
          diag(
            'param.fixed',
            'payload.name',
            `«${PARAMS[p.name].label}» нельзя сменить посреди истории.`,
            'Создайте ветвь со сменой парадигмы: она покажет, что при этом теряется.'
          ),
        ],
      };
    const fit = w.net ? PARADIGMS[params.paradigm].refit?.(w.net, params) : null;
    if (fit?.ds) return fit;
    const entities = w.entities.map(b => derive(b, params));
    if (p.name === 'evolution' && p.value === 'on') {
      const ds = entities.flatMap(b => checkBody(b, entities, params, `entities.${b.id}`));
      if (ds.length)
        return {
          ds: [
            {
              ...ds[0],
              message: `Эволюцию нельзя включить: «${bodyOf(w, ds[0].path.split('.')[1])?.name}». ${ds[0].message}`,
            },
          ],
        };
    }
    return {
      w: {
        ...w,
        params,
        entities,
        ...(fit ? { net: fit.net } : {}),
        ...(w.cosmos
          ? { cosmos: steer(relaw(w.cosmos, timeOf(w), params, params.expansion !== w.params.expansion), p) }
          : {}),
      },
      kind: 'param.changed',
      who: [],
      facts: { name: p.name, before: w.params[p.name], after: p.value },
      touched: 'all',
    };
  },
  'domain.add'(w, p, { create }) {
    if (!w.cosmos) return { ds: [noCosmos()] };
    const r = addDomain(w.cosmos, p, w.tick, create, 'payload');
    return r.cosmos
      ? {
          w: { ...w, cosmos: r.cosmos },
          kind: 'domain.added',
          who: [r.id],
          facts: { name: r.cosmos.domains[r.cosmos.domains.length - 1].name },
          touched: [r.id],
        }
      : { ds: r.ds };
  },
  'domain.remove'(w, p) {
    const c = w.cosmos,
      d = c?.domains.find(x => x.id === p?.id);
    if (!d) return { ds: [c ? diag('domain.missing', 'payload.id', `Области «${p?.id}» нет.`) : noCosmos()] };
    const cut = c.channels.filter(q => q.from === d.id || q.to === d.id).map(q => q.id);
    return {
      w: {
        ...w,
        cosmos: {
          ...c,
          domains: c.domains.filter(x => x !== d),
          channels: c.channels.filter(q => !cut.includes(q.id)),
        },
      },
      kind: 'domain.removed',
      who: [d.id],
      facts: { name: d.name, channels: cut, mass: d.world.entities.reduce((s, b) => s + b.m, 0) },
      touched: [d.id],
    };
  },
  'channel.add'(w, p) {
    if (!w.cosmos) return { ds: [noCosmos()] };
    const r = addChannel(w.cosmos, p, 'payload');
    return r.cosmos
      ? {
          w: { ...w, cosmos: r.cosmos },
          kind: 'channel.added',
          who: [p.from, p.to],
          facts: { channel: r.id, name: r.cosmos.channels[r.cosmos.channels.length - 1].name },
          touched: [],
        }
      : { ds: r.ds };
  },
  'channel.remove'(w, p) {
    const q = w.cosmos?.channels.find(x => x.id === p?.id);
    if (!q) return { ds: [w.cosmos ? diag('channel.missing', 'payload.id', `Канала «${p?.id}» нет.`) : noCosmos()] };
    return {
      w: { ...w, cosmos: { ...w.cosmos, channels: w.cosmos.channels.filter(x => x !== q) } },
      kind: 'channel.removed',
      who: [q.from, q.to],
      facts: { channel: q.id, name: q.name },
      touched: [],
    };
  },
  'channel.send'(w, p) {
    if (!w.cosmos) return { ds: [noCosmos()] };
    const r = send(w.cosmos, p?.channel, p?.amount, { tick: w.tick, t: timeOf(w), settle, source: p?.source });
    return r.cosmos
      ? {
          w: { ...w, cosmos: r.cosmos },
          kind: 'channel.sent',
          who: [r.facts.from],
          facts: r.facts,
          touched: [],
          after: (x, e) => ({ ...x, cosmos: stampSent(x.cosmos, r, e) }),
        }
      : { ds: r.ds };
  },
  /** Возмутить газ сетки: amplitude — размах, length — корреляционная длина; amplitude 0 сглаживает. Масса не меняется. */
  'grid.disturb'(w, p) {
    const g = w.cosmos?.grid;
    if (!g) return { ds: [w.cosmos ? diag('grid.none', 'kind', 'В этом мире нет сетки газа.') : noCosmos()] };
    const q = { amplitude: p?.amplitude ?? 0.3, length: p?.length ?? 0, slope: p?.slope ?? 0 };
    for (const [k, lo, hi, m] of [
      ['amplitude', 0, 10, 'Размах — от 0 до 10.'],
      ['length', 0, 1e6, 'Корреляционная длина — неотрицательное число.'],
      ['slope', -6, 6, 'Наклон спектра — от −6 до 6.'],
    ])
      if (!(Number.isFinite(q[k]) && q[k] >= lo && q[k] <= hi))
        return { ds: [diag('grid.disturb', `payload.${k}`, m)] };
    return {
      w: { ...w, cosmos: { ...w.cosmos, grid: disturb(g, { ...q, tick: w.tick + '.' + w.revision }, w.seed) } },
      kind: q.amplitude > 0 ? 'grid.disturbed' : 'grid.smoothed',
      who: [],
      facts: q,
      touched: [],
    };
  },
  'brane.edit'(w, p) {
    const b = w.cosmos?.branes;
    if (!b || w.params.branes !== 'on')
      return { ds: [diag('brane.none', 'kind', 'Браны в этом мире выключены.', 'Включите их в законах.')] };
    const next = { gap: p?.gap ?? b.gap, speed: p?.speed ?? b.speed, layers: p?.layers ?? b.layers },
      ds = Object.keys(p ?? {}).some(k => !(k in next))
        ? [diag('brane.shape', 'payload', 'Менять можно расстояние, скорость и слои.')]
        : checkBranes(next, w.params, 'payload');
    return ds.length
      ? { ds }
      : {
          w: {
            ...w,
            cosmos: {
              ...w.cosmos,
              branes: {
                ...b,
                ...next,
                gap: next.gap + 0,
                speed: next.speed + 0,
                layers: next.layers.map(x => ({ name: x.name, stock: x.stock + 0 })),
              },
            },
          },
          kind: 'brane.edited',
          who: [],
          facts: {
            before: { gap: b.gap, speed: b.speed, stocks: b.layers.map(x => x.stock) },
            after: { gap: next.gap, speed: next.speed, stocks: next.layers.map(x => x.stock) },
          },
          touched: [],
        };
  },
  'quantum.edit'(w, p) {
    const g = w.cosmos?.quantum;
    if (!g || w.params.quantum !== 'on')
      return {
        ds: [diag('quantum.none', 'kind', 'Квантовая геометрия в этом мире выключена.', 'Включите её в законах.')],
      };
    if (Object.keys(p ?? {}).join() !== 'matrix')
      return {
        ds: [
          diag(
            'quantum.shape',
            'payload',
            'Менять можно только матрицу переходов: состояния заданы при создании мира.'
          ),
        ],
      };
    const ds = checkMatrix(g.states, p.matrix, 'payload');
    // ожидание дальше считается по новой матрице от нынешнего распределения
    return ds.length
      ? { ds }
      : {
          w: { ...w, cosmos: { ...w.cosmos, quantum: { ...g, matrix: p.matrix.map(r => r.map(x => x + 0)) } } },
          kind: 'quantum.edited',
          who: [],
          facts: { before: g.matrix, after: p.matrix },
          touched: [],
        };
  },
  ...Object.fromEntries(
    Object.entries({
      ...MIND_COMMANDS,
      ...SOCIETY_COMMANDS,
      ...STRUCTURE_COMMANDS,
      ...EXOTIC_COMMANDS,
      ...DECLARED_COMMANDS,
    }).map(([k, run]) => [
      k,
      (w, p) => (w.cosmos ? { ds: [inDomains('payload')] } : w.net ? { ds: [noBodies()] } : run(w, p, timeOf(w))),
    ])
  ),
  ...Object.fromEntries(
    Object.entries(nestCommands({ create: createWorld, settle, push: (w, p) => HANDLERS['body.impulse'](w, p) })).map(
      ([k, run]) => [
        k,
        (w, p) => (w.cosmos ? { ds: [inDomains('payload')] } : w.net ? { ds: [noBodies()] } : run(w, p, timeOf(w))),
      ]
    )
  ),
  ...NET_COMMANDS,
  /** Занос жизни рукой игрока: заселение, а не зарождение. */
  'life.implant'(w, p) {
    const r = implant(withHabitats(w), p, timeOf(w), 'implant', 'payload');
    if (r.ds) return r;
    return {
      w: r.w,
      kind: 'life.implanted',
      who: [p.body],
      facts: { line: r.id, count: p.n ?? 20 },
      touched: [p.body],
    };
  },
  /** Поправить среду: запасы планеты или её воду. Разница — вмешательство автора. */
  'habitat.set'(w0, p) {
    const w = withHabitats(w0),
      h = w.life?.list.find(x => x.body === p?.body),
      set = p?.set ?? {};
    if (!h) return { ds: [diag('life.body', 'payload.body', 'Здесь нет среды для жизни.')] };
    const odd = Object.keys(set).find(k => !['material', 'waste', 'made'].includes(k)),
      wrong = Object.keys(set).find(
        k => !(Number.isFinite(set[k]) && (k === 'made' ? Math.abs(set[k]) <= 0.5 : set[k] >= 0 && set[k] <= 1e9))
      );
    if (odd || wrong || !Object.keys(set).length)
      return {
        ds: [
          diag(
            'life.stock',
            `payload.set.${odd ?? wrong ?? ''}`,
            odd ? `Поле «${odd}» нельзя менять.` : 'Запас — число от 0 до миллиарда, поправка воздуха — от −0,5 до 0,5.'
          ),
        ],
      };
    const sum = k => h.cells.reduce((s, c) => s + c[k], 0),
      before = Object.fromEntries(Object.keys(set).map(k => [k, k === 'made' ? h.made : sum(k)])),
      next = {
        ...h,
        ...(set.made !== undefined ? { made: set.made + 0 } : {}),
        cells: h.cells.map(c => ({
          ...c,
          ...(set.material !== undefined ? { material: set.material * c.area } : {}),
          ...(set.waste !== undefined ? { waste: set.waste * c.area } : {}),
        })),
      };
    return {
      w: { ...w, life: { ...w.life, list: w.life.list.map(x => (x === h ? next : x)) } },
      kind: 'habitat.edited',
      who: [p.body],
      facts: { before, after: set },
      touched: [p.body],
    };
  },
  ...studyCommands({
    step: w => step(w),
    timeOf,
    add: (w, q) => {
      const x = HANDLERS['body.add'](w, q);
      return x.ds ? x : { w: x.w, id: x.who[0] };
    },
  }),
  'task.start'(w, p) {
    const def = Object.hasOwn(TASKS, p?.kind) ? TASKS[p.kind] : null;
    if (!def) return { ds: [diag('task.unknown', 'payload.kind', `Нет задания «${p?.kind}».`)] };
    const ds = def.check(w, p.args ?? {});
    if (ds.length) return { ds };
    const n = w.counters.attempt + 1;
    const task = {
      attempt: 'a' + String(n).padStart(3, '0'),
      kind: p.kind,
      args: p.args ?? {},
      status: 'active',
      reason: null,
      startTick: w.tick,
      endTick: null,
      progress: def.begin(w, p.args ?? {}),
    };
    const old = w.tasks.find(t => t.status === 'active');
    const tasks = w.tasks.map(t =>
      t.status === 'active' ? { ...t, status: 'cancelled', reason: 'Начата другая попытка', endTick: w.tick } : t
    );
    return {
      w: { ...w, tasks: [...tasks, task], counters: { ...w.counters, attempt: n } },
      kind: 'task.started',
      who: [],
      facts: { attempt: task.attempt, task: p.kind },
      touched: [],
      before: old ? [{ kind: 'task.cancelled', facts: { attempt: old.attempt, reason: 'Начата другая попытка' } }] : [],
    };
  },
  'task.cancel'(w) {
    const t = w.tasks.find(x => x.status === 'active');
    if (!t) return { ds: [diag('task.none', 'kind', 'Нет идущего задания.')] };
    return {
      w: {
        ...w,
        tasks: w.tasks.map(x =>
          x === t ? { ...x, status: 'cancelled', reason: 'Отменено игроком', endTick: w.tick } : x
        ),
      },
      kind: 'task.cancelled',
      who: [],
      facts: { attempt: t.attempt },
      touched: [],
    };
  },
};

const noBodies = () =>
  diag('net.bodies', 'payload', 'В событийном мире нет тел.', 'Добавляйте узлы и связи командами net.*.');
/** Новая скорость сближения действует на слои сразу. */
const steer = (c, p) =>
  p.name === 'braneSpeed' && c.branes ? { ...c, branes: { ...c.branes, speed: p.value + 0 } } : c;
const noCosmos = () => diag('cosmos.none', 'kind', 'В этом мире нет областей.', 'Они есть у космологического профиля.');

export const byOrder = (a, b) => a.tick - b.tick || a.seq - b.seq || cmpId(a.id, b.id);

/**
 * Записать событие. Причины — то, что последним меняло участников (w.trace), плюс переданные явно.
 * fraction — доля такта, на которой оно случилось; because — тело, от которого зависит исход.
 */
export function pushEvent(w, { because, fraction, ...e }) {
  const n = w.counters.event + 1,
    id = 'e' + String(n).padStart(6, '0'),
    who = e.participants ?? [];
  const causes = [
    ...new Set(
      [...(e.causes ?? []), ...who.map(b => w.trace[b]), ...[because].flat().map(b => b && w.trace[b])].filter(Boolean)
    ),
  ];
  const event = {
    id,
    tick: w.tick,
    time: timeOf(w) - (fraction === undefined ? 0 : ((1 - fraction) * w.step.num) / w.step.den),
    participants: [],
    visibility: 'all',
    ...e,
    causes,
  };
  const quiet = e.kind.startsWith('task.') || e.kind.startsWith('signal.') || !who.length;
  return [
    {
      ...w,
      counters: { ...w.counters, event: n },
      trace: quiet ? w.trace : { ...w.trace, ...Object.fromEntries(who.map(b => [b, id])) },
    },
    event,
  ];
}

function one(w, cmd, inner = false) {
  const h = Object.hasOwn(HANDLERS, cmd.kind) ? HANDLERS[cmd.kind] : null;
  if (!h) return { ds: [diag('command.kind', 'kind', `Неизвестная команда «${cmd.kind}».`)] };
  const refused = inner ? null : permit(w, cmd);
  if (refused) return { ds: [refused] };
  const odd = shapeOf(cmd.kind, cmd.payload);
  if (odd.length) return { ds: odd };
  const r = h(w, cmd.payload, { create: createWorld }),
    cost = r.ds || inner || w.party.role !== 'demiurge' ? 0 : costOf(w, cmd);
  return r.ds || inner
    ? r
    : cost
      ? { ...r, w: tally(charge(r.w, cost), cmd.kind), facts: { ...r.facts, cost } }
      : { ...r, w: tally(r.w, cmd.kind) };
}

/** Команда внутрь области: там она исполняется как обычная, а события попадают в общую хронику. */
function inside(w0, cmd) {
  const c = w0.cosmos,
    d = c?.domains.find(x => x.id === cmd.payload?.domain),
    k = cmd.payload?.command;
  if (!d)
    return {
      w: w0,
      events: [],
      ds: [c ? diag('domain.missing', 'payload.domain', `Области «${cmd.payload?.domain}» нет.`) : noCosmos()],
    };
  const parts = k?.kind === 'batch' && Array.isArray(k.payload?.commands) ? k.payload.commands : [k];
  let host = w0;
  for (const q of parts) {
    const q1 = { kind: String(q?.kind), payload: q?.payload },
      bad = permit(d.world, q1, host);
    if (bad) return { w: w0, events: [], ds: [bad] };
    if (host.party.role === 'demiurge') host = charge(host, costOf(d.world, q1, true));
    host = tally(host, q1.kind);
  }
  const r = execute(d.world, { id: cmd.id, kind: k?.kind, payload: k?.payload }, true);
  if (r.ds.length) return { w: w0, events: [], ds: r.ds.map(x => ({ ...x, path: `payload.command.${x.path}` })) };
  const list = r.events.map(e =>
    tagEvent(d, e, { entities: [...d.world.entities, ...r.w.entities] }, { tick: w0.tick, t: timeOf(w0) })
  );
  // остановленная область после правки идёт дальше: её часы отсчитываются заново
  const base = d.world.halted ? { tick: w0.tick, own: r.w.tick } : d.base;
  return {
    w: {
      ...host,
      revision: w0.revision + 1,
      halted: null,
      applied: [...w0.applied, cmd.id],
      counters: { ...w0.counters, event: w0.counters.event + list.length },
      cosmos: { ...c, domains: c.domains.map(x => (x === d ? { ...d, base, world: r.w } : x)) },
    },
    events: list,
    ds: [],
  };
}

/** Применить одну команду к текущему такту. При отказе мир возвращается тем же объектом. */
function execute(w0, cmd, nested = false) {
  if (cmd.kind === 'domain.command') return inside(w0, cmd);
  const list = cmd.kind === 'batch' ? cmd.payload?.commands : [cmd];
  if (!Array.isArray(list) || !list.length)
    return { w: w0, events: [], ds: [diag('command.batch', 'payload.commands', 'Пакет пуст.')] };
  let w = w0;
  const events = [],
    touched = new Set();
  let all = false;
  for (let i = 0; i < list.length; i++) {
    if (list[i]?.kind === 'batch')
      return { w: w0, events: [], ds: [diag('command.batch', `payload.commands[${i}]`, 'Пакеты не вкладываются.')] };
    const r = one(w, list[i] ?? {}, nested);
    if (r.ds)
      return {
        w: w0,
        events: [],
        ds: r.ds.map(d => (cmd.kind === 'batch' ? { ...d, path: `payload.commands[${i}].${d.path}` } : d)),
      };
    w = r.w;
    if (r.touched === 'all') all = true;
    else r.touched.forEach(id => touched.add(id));
    let e;
    for (const f of r.before ?? []) {
      [w, e] = pushEvent(w, { phase: 'commands', ruleId: 'command.' + list[i].kind, origin: 'author', ...f });
      events.push(e);
    }
    [w, e] = pushEvent(w, {
      phase: 'commands',
      kind: r.kind,
      participants: r.who,
      ruleId: 'command.' + list[i].kind,
      origin: 'author',
      facts: { ...r.facts, command: cmd.id },
    });
    events.push(e);
    for (const f of r.follow ?? []) {
      const near = e.id;
      let x;
      [w, x] = pushEvent(w, { phase: 'commands', origin: 'law', ...f, causes: [near] });
      events.push(x);
    }
    if (r.after) w = r.after(w, e);
    // тела не стало — его жители уходят вместе с ним в той же правке, а не тактом позже
    const gone = evict(w, timeOf(w));
    w = gone.w;
    const orphans = endHosted(w, gone.events, timeOf(w));
    w = orphans.w;
    for (const f of [...gone.events, ...orphans.events]) {
      const near = e.id;
      [w, e] = pushEvent(w, { phase: 'commands', origin: 'law', ...f, causes: [near] });
      events.push(e);
    }
  }
  if (all || touched.size) {
    w = settle(w0, w);
    const r = touchTasks(w, all ? null : touched);
    w = { ...w, tasks: r.tasks };
    for (const f of r.events) {
      let e;
      [w, e] = pushEvent(w, { phase: 'commands', ...f, origin: 'law', causes: events.map(x => x.id) });
      events.push(e);
    }
  }
  return { w: { ...w, revision: w0.revision + 1, halted: null, applied: [...w.applied, cmd.id] }, events, ds: [] };
}

/** Своя копия: чужой объект мог бы измениться после приёма. Заодно отсекает всё, что не переживёт файл. */
export function ownCopy(v, depth = 0) {
  if (depth > 32) return null;
  if (v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number') return v === 0 ? 0 : v; // минус ноль в мир не попадает
  if (Array.isArray(v)) return v.map(x => ownCopy(x, depth + 1));
  if (typeof v !== 'object') return null;
  return Object.fromEntries(
    Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .map(([k, x]) => [k, ownCopy(x, depth + 1)])
  );
}
const finite = v =>
  typeof v === 'number' ? Number.isFinite(v) : v === null || typeof v !== 'object' || Object.values(v).every(finite);

const validShape = c =>
  c && typeof c.id === 'string' && Number.isSafeInteger(c.tick) && Number.isFinite(c.seq) && typeof c.kind === 'string';

/**
 * Принять команды. Команда на текущий такт исполняется сразу (в том числе на паузе), на будущий — ждёт в очереди.
 * @returns {{world, events, diagnostics, accepted: string[]}}
 */
export function apply(world, commands) {
  let w = world;
  const events = [],
    diagnostics = [],
    accepted = [];
  const refuse = (c, d) => diagnostics.push({ ...d, command: c?.id ?? null });
  const good = commands
    .map(ownCopy)
    .filter(
      c =>
        validShape(c) || (refuse(c, diag('command.shape', '', 'У команды должны быть id, такт, номер и вид.')), false)
    );
  for (const c of [...good].sort(byOrder)) {
    if (!finite(c)) {
      refuse(c, diag('command.number', 'payload', 'В команде есть не конечное число.'));
      continue;
    }
    if (w.applied.includes(c.id) || w.pending.some(p => p.id === c.id)) {
      refuse(c, diag('command.duplicate', 'id', `Команда «${c.id}» уже принята.`, undefined, 'warning'));
      continue;
    }
    if (c.branchId && c.branchId !== w.branchId) {
      refuse(c, diag('command.branch', 'branchId', `Команда адресована ветви «${c.branchId}», а не «${w.branchId}».`));
      continue;
    }
    if (c.tick < w.tick) {
      refuse(
        c,
        diag('command.late', 'tick', `Такт ${c.tick} уже прошёл (сейчас ${w.tick}).`, 'Создайте ветвь из этого такта.')
      );
      continue;
    }
    if (c.tick > w.tick) {
      const { branchId, ...rest } = c; // очередь переходит в ветви, адрес ветви ей не нужен
      w = { ...w, revision: w.revision + 1, pending: [...w.pending, rest].sort(byOrder) };
      accepted.push(c.id);
      continue;
    }
    const r = attempt(w, c);
    w = r.w;
    if (r.ds.length) r.ds.forEach(d => refuse(c, d));
    else accepted.push(c.id);
    events.push(...r.events);
  }
  return { world: w, events, diagnostics, accepted };
}

/** Команда из чужих рук может нести что угодно: объект вместо имени или ID. Мир неизменяем, поэтому сбой — это просто отказ. */
function attempt(w, c) {
  try {
    return execute(w, c);
  } catch (err) {
    if (!(err instanceof TypeError || err instanceof RangeError)) throw err;
    return {
      w,
      events: [],
      ds: [
        diag(
          'command.broken',
          'payload',
          'Команда составлена неверно: вместо строки или числа передано что-то другое.'
        ),
      ],
    };
  }
}

/** Фаза 1 шага: исполнить созревшие команды очереди. */
export function runPending(w) {
  if (!w.pending.length || w.pending[0].tick > w.tick) return { world: w, events: [], diagnostics: [] };
  const due = w.pending.filter(c => c.tick <= w.tick);
  const r = apply({ ...w, pending: w.pending.filter(c => c.tick > w.tick) }, due);
  return { world: r.world, events: r.events, diagnostics: r.diagnostics };
}
