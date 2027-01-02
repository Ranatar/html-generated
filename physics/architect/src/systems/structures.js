// Червоточины и струны мира: создание, правка, удаление, проверка файла. Лежат в w.structures, если они есть.
import { diag } from '../laws/params.js';
import { KIND_INFO } from '../laws/components.js';
import { isVec3, norm, sub, unit, vec } from '../core/vec.js';
import { cutGate, LOSS } from './gates.js';
import { STRING_MODES } from './strings.js';

export const STRUCTURE_RULES = { 'gate.pass': 1, 'gate.loss': 1, 'string.line': 1, 'zone.law': 1 };
export const STRUCTURE_LIMITS = { gates: 32, strings: 32, zones: 32 };
export const makeStructures = () => ({
  rules: STRUCTURE_RULES,
  counters: { gate: 0, string: 0, transit: 0, zone: 0 },
  gates: [],
  strings: [],
  transit: [],
  zones: [],
});
export const cargo = w => w.structures?.transit.map(q => q.body) ?? [];
/** Тела мира вместе с теми, что в пути: жители и приборы продолжают относиться к ним. */
export const present = (w, bodies = w.entities) => {
  const c = cargo(w);
  return c.length ? [...bodies, ...c].sort((a, b) => (a.id < b.id ? -1 : 1)) : bodies;
};
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi,
  no = (code, k, m, fix) => ({ ds: [diag(code, k ? `payload.${k}` : 'payload', m, fix)] }),
  isName = x => typeof x === 'string' && x.trim() && x.length <= 120;
const CLASSES = [...Object.keys(KIND_INFO), 'tracer'];
const base = w => w.structures ?? makeStructures(),
  put = (w, s, kind, who, facts, more = {}) => ({ w: { ...w, structures: s }, kind, who, facts, touched: [], ...more });
const odd = (q, known, path) => {
  const k = Object.keys(q ?? {}).find(x => !known.includes(x));
  return k === undefined
    ? null
    : no('structure.field', `${path}${k}`, `Поля «${k}» здесь не бывает.`, `Есть: ${known.join(', ')}.`);
};

function mouth(q, k) {
  if (!q || typeof q !== 'object') return no('gate.mouth', k, 'Нужны оба входа: место, направление и радиус.');
  const bad = odd(q, ['x', 'n', 'r', 'open'], k + '.');
  if (bad) return bad;
  if (!isVec3(q.x) || q.x.some(c => Math.abs(c) > 1e12))
    return no('gate.place', `${k}.x`, 'Место входа — три конечных числа.');
  if (q.n !== undefined && (!isVec3(q.n) || !(norm(q.n) > 0)))
    return no('gate.normal', `${k}.n`, 'Направление входа — ненулевой вектор.');
  if (!num(q.r, 1e-9, 1e9)) return no('gate.radius', `${k}.r`, 'Радиус входа — положительное число.');
  if (q.open !== undefined && typeof q.open !== 'boolean') return no('gate.open', `${k}.open`, 'Нужно true или false.');
  return { end: { x: vec(...q.x), n: unit(q.n ?? [0, 0, 1]), r: q.r + 0, open: q.open ?? true } };
}
function checkGate(g) {
  if (!isName(g.name)) return no('gate.name', 'name', 'Имя — строка до 120 знаков.');
  if (!num(g.delay, 0, 1e9)) return no('gate.delay', 'delay', 'Задержка — неотрицательное число.');
  if (!num(g.capacity, 0, 1e12))
    return no('gate.capacity', 'capacity', 'Пропускная способность — неотрицательная масса.');
  if (!num(g.cooldown, 0, 1e9))
    return no('gate.cooldown', 'cooldown', 'Запрет повторного входа — неотрицательное время.');
  if (
    !Array.isArray(g.classes) ||
    !g.classes.every(k => CLASSES.includes(k)) ||
    new Set(g.classes).size !== g.classes.length
  )
    return no(
      'gate.classes',
      'classes',
      'Допустимые виды — список видов тел без повторов.',
      `Есть: ${CLASSES.join(', ')}. Пустой список — любые.`
    );
  if (!Object.hasOwn(LOSS, String(g.loss)))
    return no('gate.loss', 'loss', 'Политика потери выхода: return, lose или hold.');
  const same = norm(sub(g.a.x, g.b.x)) <= Math.max(g.a.r, g.b.r);
  return same
    ? no('gate.same', 'b.x', 'Входы совпадают или накладываются друг на друга.', 'Разнесите их дальше радиуса.')
    : null;
}
function checkString(s) {
  if (!isName(s.name)) return no('string.name', 'name', 'Имя — строка до 120 знаков.');
  for (const k of ['a', 'b'])
    if (!isVec3(s[k]) || s[k].some(c => Math.abs(c) > 1e12))
      return no('string.place', k, 'Конец струны — три конечных числа.');
  if (!(norm(sub(s.a, s.b)) > 0)) return no('string.length', 'b', 'Концы струны совпадают.');
  if (!Object.hasOwn(STRING_MODES, String(s.mode))) return no('string.mode', 'mode', 'Режим: active или decor.');
  if (!num(s.tension, 0, 1e9)) return no('string.tension', 'tension', 'Натяжение — неотрицательное число.');
  return num(s.core, 1e-9, 1e9) ? null : no('string.core', 'core', 'Толщина струны — положительное число.');
}
const noGate = id => no('gate.missing', 'id', `Червоточины «${id}» нет.`),
  noString = id => no('string.missing', 'id', `Струны «${id}» нет.`);

export const STRUCTURE_COMMANDS = {
  /** a, b: {x, n, r} — вход, направление наружу, радиус; capacity — наибольшая масса в пути; classes — [] значит любые. */
  'gate.add'(w, q) {
    const bad = odd(q, ['name', 'a', 'b', 'delay', 'capacity', 'classes', 'cooldown', 'loss'], '');
    if (bad) return bad;
    const s = base(w);
    if (s.gates.length >= STRUCTURE_LIMITS.gates)
      return no('gate.limit', '', `Червоточин не больше ${STRUCTURE_LIMITS.gates}.`);
    const a = mouth(q?.a, 'a'),
      b = mouth(q?.b, 'b');
    if (a.ds) return a;
    if (b.ds) return b;
    const n = s.counters.gate + 1,
      g = {
        id: 'h' + String(n).padStart(3, '0'),
        name: q.name ?? `Червоточина ${n}`,
        a: a.end,
        b: b.end,
        delay: (q.delay ?? 0.5) + 0,
        capacity: (q.capacity ?? 1e12) + 0,
        classes: q.classes ?? [],
        cooldown: (q.cooldown ?? 0.5) + 0,
        loss: q.loss ?? 'return',
        cool: [],
        passed: 0,
      },
      err = checkGate(g);
    return (
      err ??
      put(w, { ...s, counters: { ...s.counters, gate: n }, gates: [...s.gates, g] }, 'gate.added', [], {
        gate: g.id,
        name: g.name,
      })
    );
  },
  'gate.edit'(w, q, t) {
    const s = base(w),
      g = s.gates.find(x => x.id === q?.id),
      set = q?.set;
    if (!g) return noGate(q?.id);
    const known = ['name', 'a', 'b', 'delay', 'capacity', 'classes', 'cooldown', 'loss'];
    if (!set || typeof set !== 'object' || !Object.keys(set).length)
      return no('gate.empty', 'set', 'Не указано, что менять.');
    const bad = odd(set, known, 'set.');
    if (bad) return bad;
    const ends = {};
    for (const k of ['a', 'b'])
      if (set[k]) {
        const m = mouth({ ...g[k], ...set[k] }, `set.${k}`);
        if (m.ds) return m;
        if (m.end.open !== g[k].open)
          return no(
            'gate.open',
            `set.${k}.open`,
            'Закрывайте и открывайте вход отдельной командой.',
            'gate.cut и gate.restore.'
          );
        ends[k] = m.end;
      }
    if ((set.a || set.b) && s.transit.some(x => x.gate === g.id))
      return no('gate.busy', 'set', 'В пути груз: входы сейчас не передвинуть.', 'Дождитесь выхода груза.');
    const next = { ...g, ...set, ...ends },
      err = checkGate(next);
    if (err) return err;
    const s1 = { ...s, gates: s.gates.map(x => (x === g ? next : x)) },
      lost = ['a', 'b'].filter(k => !next[k].open && s.transit.some(x => x.gate === g.id && x.from !== k));
    // политику сменили, пока груз удерживался у исчезнувшего выхода: новая решает его судьбу сразу
    if (next.loss !== 'hold' && lost.length) {
      let now = { structures: s1, back: [], events: [] };
      for (const k of lost) {
        const r = cutGate(now.structures, next, k, { t });
        now = { structures: r.structures, back: [...now.back, ...r.back], events: [...now.events, ...r.events] };
      }
      return release(w, now, 'gate.edited', {
        gate: g.id,
        name: next.name,
        before: { loss: g.loss },
        after: { loss: next.loss },
      });
    }
    return put(w, s1, 'gate.edited', [], {
      gate: g.id,
      name: next.name,
      before: Object.fromEntries(Object.keys(set).map(k => [k, g[k]])),
      after: Object.fromEntries(Object.keys(set).map(k => [k, next[k]])),
    });
  },
  /** Разрушить один вход. Груз, который шёл к нему, получает свою судьбу сразу. */
  'gate.cut'(w, q, t) {
    const s = base(w),
      g = s.gates.find(x => x.id === q?.id);
    if (!g) return noGate(q?.id);
    if (!['a', 'b'].includes(q.end)) return no('gate.end', 'end', 'Вход: a или b.');
    if (!g[q.end].open) return no('gate.closed', 'end', 'Этот вход уже закрыт.');
    return release(w, cutGate(s, g, q.end, { t }), 'gate.cut', { gate: g.id, name: g.name, end: q.end });
  },
  'gate.restore'(w, q) {
    const s = base(w),
      g = s.gates.find(x => x.id === q?.id);
    if (!g) return noGate(q?.id);
    if (!['a', 'b'].includes(q.end)) return no('gate.end', 'end', 'Вход: a или b.');
    if (g[q.end].open) return no('gate.opened', 'end', 'Этот вход и так открыт.');
    return put(
      w,
      {
        ...s,
        gates: s.gates.map(x => (x === g ? { ...g, [q.end]: { ...g[q.end], open: true } } : x)),
        transit: s.transit.map(x => (x.gate === g.id ? { ...x, waiting: false } : x)),
      },
      'gate.restored',
      [],
      { gate: g.id, name: g.name, end: q.end }
    );
  },
  'gate.remove'(w, q, t) {
    const s = base(w),
      g = s.gates.find(x => x.id === q?.id);
    if (!g) return noGate(q?.id);
    if (g.loss === 'hold' && s.transit.some(x => x.gate === g.id))
      return no(
        'gate.busy',
        'id',
        'Внутри удерживается груз: удалить червоточину нельзя.',
        'Восстановите выход, дождитесь груза или смените политику.'
      );
    const one = cutGate(s, g, 'a', { t }),
      two = cutGate(one.structures, g, 'b', { t });
    return release(
      w,
      {
        structures: { ...two.structures, gates: two.structures.gates.filter(x => x.id !== g.id) },
        back: [...one.back, ...two.back],
        events: [...one.events, ...two.events],
      },
      'gate.removed',
      { gate: g.id, name: g.name, passed: g.passed }
    );
  },
  /** a, b — концы; tension — масса на единицу длины; core — толщина, сглаживающая поле; mode: active | decor. */
  'string.add'(w, q) {
    const bad = odd(q, ['name', 'a', 'b', 'tension', 'core', 'mode'], '');
    if (bad) return bad;
    const s = base(w);
    if (s.strings.length >= STRUCTURE_LIMITS.strings)
      return no('string.limit', '', `Струн не больше ${STRUCTURE_LIMITS.strings}.`);
    const n = s.counters.string + 1,
      x = {
        id: 'l' + String(n).padStart(3, '0'),
        name: q?.name ?? `Струна ${n}`,
        a: isVec3(q?.a) ? vec(...q.a) : q?.a,
        b: isVec3(q?.b) ? vec(...q.b) : q?.b,
        tension: q?.tension ?? 0.1,
        core: q?.core ?? 0.05,
        mode: q?.mode ?? 'active',
      },
      err = checkString(x);
    return (
      err ??
      put(
        w,
        { ...s, counters: { ...s.counters, string: n }, strings: [...s.strings, x] },
        'string.added',
        [],
        { string: x.id, name: x.name, mode: x.mode },
        acts(x)
      )
    );
  },
  'string.edit'(w, q) {
    const s = base(w),
      x = s.strings.find(k => k.id === q?.id),
      set = q?.set;
    if (!x) return noString(q?.id);
    if (!set || typeof set !== 'object' || !Object.keys(set).length)
      return no('string.empty', 'set', 'Не указано, что менять.');
    const bad = odd(set, ['name', 'a', 'b', 'tension', 'core', 'mode'], 'set.');
    if (bad) return bad;
    const n = { ...x, ...set },
      err = checkString(n);
    return (
      err ??
      put(
        w,
        { ...s, strings: s.strings.map(k => (k === x ? n : k)) },
        'string.edited',
        [],
        { string: x.id, name: n.name, before: Object.fromEntries(Object.keys(set).map(k => [k, x[k]])), after: set },
        acts(x).touched || acts(n).touched ? { touched: 'all' } : {}
      )
    );
  },
  'string.remove'(w, q) {
    const s = base(w),
      x = s.strings.find(k => k.id === q?.id);
    return x
      ? put(
          w,
          { ...s, strings: s.strings.filter(k => k !== x) },
          'string.removed',
          [],
          { string: x.id, name: x.name },
          acts(x)
        )
      : noString(q?.id);
  },
};
const ZONE = ['name', 'x', 'r', 'drag', 'push', 'from', 'until'],
  noZone = id => no('zone.missing', 'id', `Местного закона «${id}» нет.`);
function checkZone(z) {
  if (!isName(z.name)) return no('zone.name', 'name', 'Имя — строка до 120 знаков.');
  if (!isVec3(z.x) || z.x.some(c => Math.abs(c) > 1e12)) return no('zone.place', 'x', 'Центр — три конечных числа.');
  if (!num(z.r, 1e-9, 1e12)) return no('zone.radius', 'r', 'Радиус — положительное число.');
  if (!num(z.drag, 0, 1e6)) return no('zone.drag', 'drag', 'Торможение — неотрицательное число.');
  if (!isVec3(z.push) || z.push.some(c => Math.abs(c) > 1e6))
    return no('zone.push', 'push', 'Ускорение — три конечных числа.');
  if (!num(z.from, 0, 1e12) || (z.until !== null && !(Number.isFinite(z.until) && z.until > z.from)))
    return no('zone.time', 'until', 'Конец действия — позже начала либо null.');
  return z.drag === 0 && norm(z.push) === 0
    ? no('zone.empty', 'drag', 'Закон ничего не меняет: задайте торможение или ускорение.')
    : null;
}
Object.assign(STRUCTURE_COMMANDS, {
  /** Местный закон: шар x, r; drag — торможение, 1/время; push — постоянное ускорение; from, until — эпоха действия. */
  'zone.add'(w, q, t) {
    const bad = odd(q, ZONE, '');
    if (bad) return bad;
    const s = base(w);
    if (s.zones.length >= STRUCTURE_LIMITS.zones)
      return no('zone.limit', '', `Местных законов не больше ${STRUCTURE_LIMITS.zones}.`);
    const n = s.counters.zone + 1,
      z = {
        id: 'z' + String(n).padStart(3, '0'),
        name: q?.name ?? `Местный закон ${n}`,
        x: isVec3(q?.x) ? vec(...q.x) : q?.x,
        r: q?.r,
        drag: (q?.drag ?? 0) + 0,
        push: isVec3(q?.push) ? vec(...q.push) : (q?.push ?? [0, 0, 0]),
        from: q?.from ?? t,
        until: q?.until ?? null,
      },
      err = checkZone(z);
    return (
      err ??
      put(w, { ...s, counters: { ...s.counters, zone: n }, zones: [...s.zones, z] }, 'zone.added', [], {
        zone: z.id,
        name: z.name,
        r: z.r,
      })
    );
  },
  'zone.edit'(w, q) {
    const s = base(w),
      z = s.zones.find(k => k.id === q?.id),
      set = q?.set;
    if (!z) return noZone(q?.id);
    if (!set || typeof set !== 'object' || !Object.keys(set).length)
      return no('zone.empty', 'set', 'Не указано, что менять.');
    const bad = odd(set, ZONE, 'set.');
    if (bad) return bad;
    const n = { ...z, ...set },
      err = checkZone(n);
    return (
      err ??
      put(w, { ...s, zones: s.zones.map(k => (k === z ? n : k)) }, 'zone.edited', [], {
        zone: z.id,
        name: n.name,
        before: Object.fromEntries(Object.keys(set).map(k => [k, z[k]])),
        after: set,
      })
    );
  },
  'zone.remove'(w, q) {
    const s = base(w),
      z = s.zones.find(k => k.id === q?.id);
    return z
      ? put(w, { ...s, zones: s.zones.filter(k => k !== z) }, 'zone.removed', [], { zone: z.id, name: z.name })
      : noZone(q?.id);
  },
});
/** Правка действующей струны меняет поле для всех тел; украшения — ни для кого. */
const acts = x => (x.mode === 'active' ? { touched: 'all' } : {});
/** Вернувшиеся тела снова в мире; потерянные — во внешнем счёте. */
function release(w, r, kind, facts) {
  const ids = r.events.flatMap(e => e.participants);
  return {
    w: {
      ...w,
      structures: r.structures,
      entities: r.back.length ? [...w.entities, ...r.back].sort((a, b) => (a.id < b.id ? -1 : 1)) : w.entities,
    },
    kind,
    who: ids,
    facts,
    touched: ids,
    follow: r.events,
  };
}

/** Проверка из файла. checkBody — проверка тела в пути. */
export function validStructures(s, w, soundBody) {
  const nat = x => Number.isSafeInteger(x) && x >= 0,
    id = (x, k, c) =>
      typeof x === 'string' && new RegExp(`^${k}\\d{3,}$`).test(x) && Number(x.slice(1)) <= s.counters[c],
    uniq = a => new Set(a).size === a.length,
    exact = (o, ks) => o && Object.keys(o).sort().join() === [...ks].sort().join();
  if (
    !s ||
    !exact(s, ['rules', 'counters', 'gates', 'strings', 'transit', 'zones']) ||
    JSON.stringify(s.rules) !== JSON.stringify(STRUCTURE_RULES) ||
    !exact(s.counters, ['gate', 'string', 'transit', 'zone']) ||
    !Object.values(s.counters).every(nat)
  )
    return false;
  if (
    ![s.gates, s.strings, s.transit].every(Array.isArray) ||
    s.gates.length > STRUCTURE_LIMITS.gates ||
    s.strings.length > STRUCTURE_LIMITS.strings ||
    ![s.gates, s.strings, s.transit].every(a => uniq(a.map(x => x?.id)))
  )
    return false;
  const end = e => exact(e, ['x', 'n', 'r', 'open']) && !mouth(e, 'a').ds && Math.abs(norm(e.n) - 1) < 1e-9;
  if (
    !s.gates.every(
      g =>
        exact(g, ['id', 'name', 'a', 'b', 'delay', 'capacity', 'classes', 'cooldown', 'loss', 'cool', 'passed']) &&
        id(g.id, 'h', 'gate') &&
        end(g.a) &&
        end(g.b) &&
        !checkGate(g) &&
        nat(g.passed) &&
        Array.isArray(g.cool) &&
        g.cool.every(c => exact(c, ['body', 'until']) && typeof c.body === 'string' && Number.isFinite(c.until))
    )
  )
    return false;
  if (
    !s.strings.every(
      x => exact(x, ['id', 'name', 'a', 'b', 'tension', 'core', 'mode']) && id(x.id, 'l', 'string') && !checkString(x)
    )
  )
    return false;
  if (
    !Array.isArray(s.zones) ||
    s.zones.length > STRUCTURE_LIMITS.zones ||
    !uniq(s.zones.map(x => x?.id)) ||
    !s.zones.every(z => exact(z, ['id', ...ZONE]) && id(z.id, 'z', 'zone') && !checkZone(z))
  )
    return false;
  const here = new Set(w.entities.map(b => b.id));
  return (
    s.transit.every(
      q =>
        exact(q, ['id', 'gate', 'from', 'body', 'place', 'v', 'entered', 'due', 'waiting']) &&
        id(q.id, 'x', 'transit') &&
        s.gates.some(g => g.id === q.gate) &&
        ['a', 'b'].includes(q.from) &&
        isVec3(q.place) &&
        isVec3(q.v) &&
        Number.isFinite(q.entered) &&
        Number.isFinite(q.due) &&
        typeof q.waiting === 'boolean' &&
        soundBody(q.body) &&
        !here.has(q.body.id)
    ) && uniq(s.transit.map(q => q.body.id))
  );
}
/** Для хеша: имена и украшения причинной силы не имеют. Если кроме них ничего нет, сооружений для хеша нет вовсе. */
export function canonStructures(s) {
  const strings = s.strings.filter(x => x.mode === 'active'),
    { gate, transit, zone } = s.counters;
  if (!strings.length && !gate && !transit && !zone) return null;
  const bare = ({ name, ...x }) => x;
  return {
    rules: s.rules,
    counters: { gate, transit, zone },
    zones: s.zones.map(bare),
    gates: s.gates.map(bare),
    strings: strings.map(({ id, ...x }) => bare(x)),
    transit: s.transit.map(({ body, ...q }) => ({ ...q, body: bare(body) })),
  };
}
