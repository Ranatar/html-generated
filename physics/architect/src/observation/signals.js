// Сигналы: фронт уходит от места события со скоростью c и не зависит от дальнейшей судьбы источника.
// Прибор регистрирует фронт один раз — в момент, когда тот догоняет его траекторию.
import { sub, dot, norm, addScaled } from '../core/vec.js';

export const INSTRUMENTS = {
  gravity: {
    label: 'Гравитационный детектор',
    hears: 'gravity',
    unit: 'доля',
    reads: ['слияния компактных тел', 'расстояние'],
    error: 'нет: показание точное, ниже порога — молчание',
    delay: 'расстояние / c',
    note: 'Слышит слияния компактных тел. Отклик падает как 1/расстояние.',
  },
  optical: {
    label: 'Телескоп-сторож',
    hears: 'light',
    unit: 'поток',
    reads: ['вспышки сверхновых', 'расстояние'],
    error: 'нет: показание точное, ниже порога — молчание',
    delay: 'расстояние / c',
    note: 'Ловит вспышки сверхновых. Поток падает как 1/расстояние².',
  },
};
/** Какие события излучают сигнал. */
export const EMITTERS = {
  'compact.merged': e => ({ kind: 'gravity', strength: e.facts.energy }),
  'star.supernova': e => ({ kind: 'light', strength: e.facts.flash ? 1e6 : 0 }),
};

/**
 * Доставка за такт: прибор движется по отрезку from → to, фронт радиуса c·(t − t0).
 * @returns {number|null} доля такта, на которой фронт догнал прибор
 */
export function arrival(signal, from, to, t0, h, c) {
  const d = sub(from, signal.x),
    w = sub(to, from),
    s0 = (t0 - signal.t) * c,
    k = c * h;
  if (norm(d) <= s0) return 0;
  if (norm(addScaled(d, w, 1)) > s0 + k) return null;
  // |d + w·u| = s0 + k·u
  const A = dot(w, w) - k * k,
    B = dot(d, w) - s0 * k,
    C = dot(d, d) - s0 * s0;
  if (Math.abs(A) < 1e-300) return Math.min(1, Math.max(0, -C / (2 * B)));
  const D = Math.sqrt(Math.max(0, B * B - A * C)),
    u = [(-B - D) / A, (-B + D) / A].filter(x => x >= -1e-12 && x <= 1 + 1e-12).sort((x, y) => x - y)[0];
  return u === undefined ? 1 : Math.min(1, Math.max(0, u));
}

const response = (kind, strength, d) =>
  kind === 'gravity' ? strength / Math.max(d, 1e-9) : strength / (4 * Math.PI * Math.max(d * d, 1e-12));

/** @returns {{signals, instruments, events}} before — тела до такта, tick0 — его номер */
export function deliver(w, before, tick0, was = new Map()) {
  if (!w.signals.length) return { signals: w.signals, instruments: w.instruments, events: [] };
  const events = [],
    h = w.step.num / w.step.den,
    t0 = tick0 * h,
    t1 = t0 + h,
    c = w.params.c;
  const place = new Map(before.map(b => [b.id, b.x])),
    now = new Map(w.entities.map(b => [b.id, b.x]));
  const instruments = w.instruments.map(q => {
    const to = q.body ? now.get(q.body) : q.x;
    if (!to) return q; // носитель погиб — прибор молчит, его архив остаётся
    if (q.broken) {
      const heard = w.signals.filter(
        s => s.kind === INSTRUMENTS[q.kind].hears && !q.passed.includes(s.id) && norm(sub(to, s.x)) <= (t1 - s.t) * c
      );
      return heard.length ? { ...q, passed: [...q.passed, ...heard.map(s => s.id)] } : q;
    } // неисправный прибор фронт пропускает, но молчание его не показание
    const from = (q.body && (place.get(q.body) ?? place.get(was.get(q.id)))) || to;
    let { log, passed } = q;
    for (const s of w.signals) {
      if (s.kind !== INSTRUMENTS[q.kind].hears || passed.includes(s.id)) continue;
      // сигнал мог родиться внутри этого такта: тогда фронт идёт лишь его остаток
      const u0 = Math.max(0, Math.min(1, (s.t - t0) / h)),
        start = addScaled(from, sub(to, from), u0),
        R = Math.max(0, (t0 - s.t) * c),
        gap = norm(sub(start, s.x));
      if (gap < R - 1e-9 * (R + 1)) {
        passed = [...passed, s.id];
        continue;
      } // прибор поставили уже за фронтом: сигнал здесь прошёл до него
      const part = arrival(s, start, to, Math.max(t0, s.t), h * (1 - u0), c);
      if (part === null) continue;
      passed = [...passed, s.id];
      const u = u0 + part * (1 - u0);
      const at = addScaled(from, sub(to, from), u),
        d = norm(sub(at, s.x)),
        value = response(s.kind, s.strength, d) * (q.gain ?? 1),
        t = t0 + u * h;
      if (value < q.threshold || d > (q.range ?? Infinity)) continue; // ниже порога: прибор ничего не узнал
      log = [
        ...log,
        {
          signal: s.id,
          event: s.event,
          emitted: s.t,
          received: t,
          distance: d,
          value,
          threshold: q.threshold,
          ...(q.gain === undefined ? {} : { gain: q.gain }),
        },
      ];
      events.push({
        kind: 'signal.received',
        participants: q.body ? [q.body] : [],
        ruleId: 'signal.front',
        fraction: u,
        causes: [s.event],
        facts: {
          instrument: q.id,
          name: q.name,
          signal: s.kind,
          emitted: s.t,
          received: t,
          delay: t - s.t,
          distance: d,
          value,
        },
      });
    }
    return passed === q.passed ? q : { ...q, log, passed };
  });
  // фронт хранится, пока впереди него есть хоть одно тело или непройденный прибор: прибор могут поставить и позже
  const ahead = s => {
    const R = (t1 - s.t) * c;
    return (
      w.entities.some(b => norm(sub(b.x, s.x)) > R) ||
      instruments.some(q => q.x && !q.passed.includes(s.id) && norm(sub(q.x, s.x)) > R)
    );
  };
  const signals = w.signals.filter(s => ahead(s)).slice(-500);
  return {
    signals,
    instruments: instruments.map(q =>
      q.passed.some(id => !signals.some(s => s.id === id))
        ? { ...q, passed: q.passed.filter(id => signals.some(s => s.id === id)) }
        : q
    ),
    events,
  };
}
