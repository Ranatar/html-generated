// Мировые линии и путешествия на плоскости (t, x).
// Маршрут — последовательность участков: «идти» (постоянная скорость) и «поворот» (постоянное собственное ускорение).
// В ортогональном мире участок с постоянным ускорением — дуга окружности, у нас — дуга гиперболы.
import { C, S, properTime, HALF_PI } from './metric.js';

// Участки:
//   { kind: 'coast', tau }               — тау собственного времени без ускорения;
//   { kind: 'turn', acc, tau }           — тау собственного времени с ускорением acc (угол меняется на acc·tau);
//   { kind: 'set', angle }               — мгновенный поворот на заданный угол (удар; собственное время не идёт).
// Возвращает точки (для рисования), отметки собственного времени и итоги.
export function tracePath(sigma, legs, opts = {}) {
  const step = opts.step || 0.02;
  let t = 0, x = 0, a = opts.angle0 || 0, tau = 0;
  const pts = [{ t, x, a, tau }];
  const ticks = [];
  let nextTick = opts.tick || 1;
  const tickEvery = opts.tick || 1;
  let valid = true;
  const addTicksUntil = (tauEnd, at) => {
    while (nextTick <= tauEnd + 1e-12) { ticks.push(at(nextTick)); nextTick += tickEvery; }
  };
  for (const leg of legs) {
    if (leg.kind === 'set') {
      a = leg.angle;
      pts.push({ t, x, a, tau });
      continue;
    }
    if (leg.kind === 'coast') {
      const c = C(sigma, a), s = S(sigma, a);
      const t0 = t, x0 = x, tau0 = tau;
      addTicksUntil(tau0 + leg.tau, (q) => { const d = q - tau0; return { t: t0 + c * d, x: x0 + s * d, tau: q }; });
      t += c * leg.tau; x += s * leg.tau; tau += leg.tau;
      pts.push({ t, x, a, tau });
      if (sigma < 0 && !isFinite(c)) valid = false;
      continue;
    }
    if (leg.kind === 'turn') {
      const n = Math.max(2, Math.ceil(leg.tau / step));
      const a0 = a, t0 = t, x0 = x, tau0 = tau;
      const at = (q) => {
        const d = q - tau0;
        if (Math.abs(leg.acc) < 1e-12) return { t: t0 + C(sigma, a0) * d, x: x0 + S(sigma, a0) * d, a: a0, tau: q };
        const a1 = a0 + leg.acc * d;
        // dt/dτ = C(a), dx/dτ = S(a), da/dτ = acc:
        //   t = (S(a1) − S(a0))/acc, x = −σ·(C(a1) − C(a0))/acc
        return { t: t0 + (S(sigma, a1) - S(sigma, a0)) / leg.acc, x: x0 - sigma * (C(sigma, a1) - C(sigma, a0)) / leg.acc, a: a1, tau: q };
      };
      for (let i = 1; i <= n; i++) pts.push(at(tau0 + leg.tau * i / n));
      addTicksUntil(tau0 + leg.tau, at);
      const e = at(tau0 + leg.tau);
      t = e.t; x = e.x; a = e.a; tau = e.tau;
      continue;
    }
  }
  return { pts, ticks, end: { t, x, a, tau }, valid };
}

// Собственное время ломаной по точкам (проверка tracePath).
export function polylineProperTime(sigma, pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += properTime(sigma, pts[i].t - pts[i - 1].t, pts[i].x - pts[i - 1].x);
  return s;
}

// Готовые маршруты. Углы — в радианах, время — в годах, расстояние — в световых годах синего света.
export function presetJourneys(sigma) {
  const tri = (v) => (sigma > 0 ? Math.atan(v) : Math.atanh(Math.min(0.999, v)));
  return {
    // 5 св. лет туда за 4 года по домашним часам (v = 1,25): на борту √(4² + 5²) ≈ 6,4 года.
    five: { title: 'Пять световых лет за четыре года', legs: [{ kind: 'set', angle: tri(1.25) }, { kind: 'coast', tau: sigma > 0 ? Math.hypot(4, 5) : 4 / Math.cosh(tri(1.25)) }] },
    // Близнецы: туда и обратно с v = 0,6 по 5 лет домашнего времени.
    twins: {
      title: 'Близнецы: туда и обратно',
      legs: [{ kind: 'set', angle: tri(0.6) }, { kind: 'coast', tau: 5 / C(sigma, tri(0.6)) },
        { kind: 'set', angle: -tri(0.6) }, { kind: 'coast', tau: 5 / C(sigma, tri(0.6)) }],
    },
    // Плавный разгон до бесконечной скорости, полёт поперёк времени, плавный возврат.
    eternity: {
      title: 'Ракета вечности',
      legs: sigma > 0
        ? [{ kind: 'coast', tau: 1 }, { kind: 'turn', acc: 1, tau: HALF_PI }, { kind: 'coast', tau: 6 },
          { kind: 'turn', acc: -2, tau: HALF_PI }, { kind: 'coast', tau: 6 }, { kind: 'turn', acc: 1, tau: HALF_PI }, { kind: 'coast', tau: 1 }]
        : [{ kind: 'coast', tau: 1 }, { kind: 'turn', acc: 1, tau: 2 }, { kind: 'coast', tau: 2 },
          { kind: 'turn', acc: -2, tau: 2 }, { kind: 'coast', tau: 2 }, { kind: 'turn', acc: 1, tau: 2 }, { kind: 'coast', tau: 1 }],
    },
    // Разворот за 90°: мировая линия уходит в прошлое по домашнему времени.
    beyond: {
      title: 'Поворот за девяносто градусов',
      legs: sigma > 0
        ? [{ kind: 'coast', tau: 1.5 }, { kind: 'turn', acc: 0.8, tau: 2.6 }, { kind: 'coast', tau: 3 }]
        : [{ kind: 'coast', tau: 1.5 }, { kind: 'turn', acc: 0.8, tau: 2.6 }, { kind: 'coast', tau: 3 }],
    },
  };
}
