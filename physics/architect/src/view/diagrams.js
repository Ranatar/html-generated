// Диаграммы мира: Герцшпрунга — Рассела, кривая вращения, импульсы пульсара, распределение масс.
import { num, ticks as round } from '../ui/dom.js';
import { lambdaShare } from '../laws/cosmology.js';
import { starState, luminosity, dwarfTemperature, STAR_RANGE } from '../laws/stellar.js';
import { rotationSpeed, massParts } from '../systems/gravity.js';
import { brightness, sees } from '../observation/pulsar.js';
import { heatColor } from './sprites.js';
import { norm, sub } from '../core/vec.js';

export const DIAGRAMS = {
  hr: { label: 'Светимость и температура', need: 'В мире нет звёзд.', fits: b => b.some(x => x.star || x.dwarf) },
  rotation: {
    label: 'Кривая вращения',
    need: 'Выберите галактику, гало или массивное тело.',
    fits: b => b.some(x => massParts(x) || x.m > 0),
  },
  pulses: { label: 'Импульсы пульсара', need: 'В мире нет нейтронных звёзд.', fits: b => b.some(x => x.pulsar) },
  shares: {
    label: 'Доли вещества и Λ',
    cosmic: true,
    need: 'Закон расширения не задан долями: выберите «по долям вещества и Λ».',
    fits: (b, f) => f.params.expansion === 'lcdm',
  },
  masses: {
    label: 'Распределение масс',
    need: 'В мире нет массивных тел.',
    fits: (b, f) => b.some(x => x.m > 0) || f?.cosmos?.grid?.halos.length > 0,
  },
};
const DIM = '#9ba8be',
  INK = '#e8ebf2',
  GRID = 'rgba(120,146,190,.16)',
  FONT = '11px "Segoe UI",system-ui,sans-serif';

function axes(g, W, H, { x, y, xl, yl, logX, logY, flipX }) {
  const L = 66,
    R = 12,
    T = 20,
    B = 32,
    fx = logX ? Math.log10 : v => v,
    fy = logY ? Math.log10 : v => v;
  const X = v => {
      const k = (fx(v) - fx(x[0])) / (fx(x[1]) - fx(x[0]));
      return L + (flipX ? 1 - k : k) * (W - L - R);
    },
    Y = v => T + ((fy(y[1]) - fy(v)) / (fy(y[1]) - fy(y[0]))) * (H - T - B);
  const ticks = ([a, b], log) => {
    if (log) {
      const out = [];
      for (
        let e = Math.ceil(Math.log10(a));
        e <= Math.floor(Math.log10(b));
        e += Math.max(1, Math.ceil((Math.log10(b) - Math.log10(a)) / 5))
      )
        out.push(10 ** e);
      return (out.length > 1 ? out : [a, b]).map(v => [v, num(v, 3)]);
    }
    return round(a, b, 4);
  };
  g.font = FONT;
  g.lineWidth = 1;
  g.fillStyle = DIM;
  for (const [v, name] of ticks(y, logY)) {
    g.strokeStyle = GRID;
    g.beginPath();
    g.moveTo(L, Y(v));
    g.lineTo(W - R, Y(v));
    g.stroke();
    g.textAlign = 'right';
    g.fillText(name, L - 6, Y(v) + 4);
  }
  for (const [v, name] of ticks(x, logX)) {
    g.textAlign = X(v) > W - R - 14 ? 'right' : 'center';
    g.fillText(name, X(v), H - 18);
  }
  g.textAlign = 'left';
  g.fillText(yl, 4, 12);
  g.textAlign = 'right';
  g.fillText(xl, W - R, H - 4);
  return { X, Y };
}
const dot = (g, x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const poly = (g, pts, c, w, dash = []) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.setLineDash(dash);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.setLineDash([]);
};

/** @param d {{frame, selected, hidden: части галактики, которых нет на второй кривой, speeds: [{r, v}]}} */
export function paintDiagram(kind, g, W, H, { frame: f, selected, observer }) {
  const info = DIAGRAMS[kind],
    bodies = f.bodies;
  if (!info.fits(bodies, f)) {
    g.font = FONT;
    g.fillStyle = DIM;
    g.textAlign = 'left';
    g.fillText(info.need, 8, 20);
    return;
  }
  if (kind === 'hr') {
    const { X, Y } = axes(g, W, H, {
      x: [2000, 50000],
      y: [1e-5, 1e6],
      logX: true,
      logY: true,
      flipX: true,
      xl: 'температура поверхности, K',
      yl: 'светимость, звёзд массы 1',
    });
    const main = [];
    for (let m = STAR_RANGE[0]; m <= STAR_RANGE[1]; m *= 1.15) {
      const s = starState(m, { phase: 'main', progress: 0 }, f.params);
      main.push([X(s.T), Y(s.L)]);
    }
    poly(g, main, 'rgba(160,178,210,.5)', 1.2, [4, 4]);
    for (const b of bodies) {
      const s = b.star
        ? starState(b.m, b.star, f.params)
        : b.dwarf
          ? { L: luminosity(b, f.params), T: dwarfTemperature(b.dwarf.age, f.params.tau0) }
          : null;
      if (!s) continue;
      if (b.star?.phase === 'main') {
        const path = [];
        for (let p = 0; p <= 1; p += 0.05) {
          const q = starState(b.m, { phase: 'giant', progress: p }, f.params);
          path.push([X(q.T), Y(q.L)]);
        }
        poly(g, path, 'rgba(232,160,110,.35)', 1);
      }
      const c = heatColor(s.T),
        x = X(Math.min(49000, Math.max(2050, s.T))),
        y = Y(Math.max(1.2e-5, s.L));
      dot(g, x, y, b.id === selected ? 6 : 4, `rgb(${c.join(',')})`);
      g.fillStyle = b.id === selected ? INK : DIM;
      g.textAlign = 'left';
      g.fillText(b.name.slice(0, 20), x + 8, y + 4);
    }
    return;
  }
  if (kind === 'rotation') {
    const b =
        bodies.find(x => x.id === selected && x.m > 0) ?? [...bodies].filter(x => x.m > 0).sort((a, c) => c.m - a.m)[0],
      parts = massParts(b);
    const size = parts
        ? 4 * Math.max(...parts.map(p => p[1]))
        : Math.max(1e-6, ...bodies.map(o => norm(sub(o.x, b.x)))) * 1.2,
      rs = Array.from({ length: 90 }, (_, i) => (size * (i + 1)) / 90);
    const all = rs.map(r => rotationSpeed(b, r, f.params.G)),
      bare = b.galaxy ? rs.map(r => rotationSpeed(b, r, f.params.G, ['halo'])) : null;
    const pts = [];
    const put = (x, v) => {
      const r = norm(sub(x, b.x));
      if (r <= size) pts.push([r, v]);
    };
    for (const o of bodies) if (o !== b && o.tracer) put(o.x, norm(sub(o.v, b.v)));
    if (f.dust && f.dustSpeed)
      for (let i = 0; i < f.dust.length / 3; i++)
        put(
          [f.dust[i * 3], f.dust[i * 3 + 1], f.dust[i * 3 + 2]],
          Math.hypot(f.dustSpeed[i * 3] - b.v[0], f.dustSpeed[i * 3 + 1] - b.v[1], f.dustSpeed[i * 3 + 2] - b.v[2])
        );
    const top =
      Math.max(1e-9, ...(parts ? all : all.slice(8)), ...pts.map(p => p[1]).filter(v => v < 3 * Math.max(...all))) *
      1.15;
    const { X, Y } = axes(g, W, H, {
      x: [0, size],
      y: [0, top],
      xl: `расстояние, ${f.units.length}`,
      yl: `круговая скорость, ${f.units.length}/${f.units.time}`,
    });
    for (const [r, v] of pts) if (v < top) dot(g, X(r), Y(v), 1.5, 'rgba(206,214,230,.5)');
    poly(
      g,
      rs.map((r, i) => [X(r), Y(Math.min(top, all[i]))]),
      '#e0ad4f',
      2
    );
    if (bare)
      poly(
        g,
        rs.map((r, i) => [X(r), Y(bare[i])]),
        '#66b7dd',
        1.6,
        [5, 4]
      );
    // пояснения — в строке заголовка, чтобы не ложились на кривые
    const note = [
      [b.galaxy ? 'со всей массой' : b.name.slice(0, 24), '#e0ad4f'],
      bare && ['без тёмного гало', '#66b7dd'],
      pts.length && ['точки — трассеры', DIM],
    ].filter(Boolean);
    let nx = W - 12;
    g.textAlign = 'right';
    for (const [s, c] of note.reverse()) {
      g.fillStyle = c;
      g.fillText(s, nx, 12);
      nx -= s.length * 6.3 + 16;
    }
    return;
  }
  if (kind === 'pulses') {
    const star = bodies.find(x => x.id === selected && x.pulsar) ?? bodies.find(x => x.pulsar),
      eye = observer && observer !== star.id ? bodies.find(x => x.id === observer) : null;
    const from = eye ? eye.x : [star.x[0] + 1e6, star.x[1], star.x[2]],
      P = star.pulsar.period,
      t1 = f.t,
      t0 = t1 - 5 * P;
    const { X, Y } = axes(g, W, H, {
      x: [t0, t1],
      y: [0, 1],
      xl: `время, ${f.units.time}`,
      yl: `яркость «${star.name}» — наблюдатель: ${eye ? eye.name : 'далёкий, на оси x'}`,
    });
    const pts = Array.from({ length: 600 }, (_, i) => {
      const t = t0 + ((t1 - t0) * i) / 599;
      return [X(t), Y(brightness(star, from, t))];
    });
    poly(g, pts, '#66b7dd', 1.6);
    const seen = pts.some(p => p[1] < Y(0.001)),
      lit = sees(star, from),
      two = lit.near && lit.far; // видны оба луча — импульсы идут вдвое чаще оборотов
    g.textAlign = 'right';
    g.fillStyle = INK;
    g.fillText(
      seen
        ? `период импульсов ${num(two ? P / 2 : P, 4)} ${f.units.time}${two ? `, видны оба луча; оборот ${num(P, 4)}` : ''}`
        : 'луч проходит мимо наблюдателя: импульсов нет',
      W - 16,
      32
    );
    return;
  }
  if (kind === 'shares') {
    const s = f.cosmos.lnScale,
      lo = Math.min(-2, Math.floor(s) - 1),
      hi = Math.max(2, Math.ceil(s) + 1),
      { X, Y } = axes(g, W, H, { x: [lo, hi], y: [0, 1.02], xl: 'ln a', yl: 'доля в общей плотности' });
    const p = f.params,
      part = x => {
        const r = p.omegaR * Math.exp(-4 * x),
          m = p.omegaM * Math.exp(-3 * x),
          l = Math.max(0, lambdaShare(p)),
          q = r + m + l;
        return [m / q, l / q, r / q];
      };
    [
      ['вещество', '#e0ad4f'],
      ['Λ', '#66b7dd'],
      ['излучение', '#e57a62'],
    ].forEach(([name, color], k) => {
      poly(
        g,
        Array.from({ length: 121 }, (_, i) => {
          const x = lo + ((hi - lo) * i) / 120;
          return [X(x), Y(part(x)[k])];
        }),
        color,
        2
      );
      g.fillStyle = color;
      g.textAlign = 'right';
      g.fillText(name, W - 12 - k * 70, 12);
      dot(g, X(s), Y(part(s)[k]), 3.4, color);
    });
    g.strokeStyle = 'rgba(232,235,242,.6)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(X(s), 20);
    g.lineTo(X(s), H - 32);
    g.stroke();
    return;
  }
  const halo = q =>
    q.gas + q.past.m + q.past.disk + q.past.planets + q.stars.reduce((a, x) => a + x.m + x.disk + x.planets, 0);
  const ms = bodies.some(b => b.m > 0) ? bodies.filter(b => b.m > 0).map(b => b.m) : f.cosmos.grid.halos.map(halo),
    lo = Math.floor(Math.log10(Math.min(...ms))),
    hi = Math.max(lo + 2, Math.ceil(Math.log10(Math.max(...ms)) + 1e-9)),
    n = (hi - lo) * 3,
    bins = new Array(n).fill(0);
  for (const m of ms) bins[Math.min(n - 1, Math.floor((Math.log10(m) - lo) * 3))]++; // границы — по третям порядка, одинаковые для всех ветвей
  const { X, Y } = axes(g, W, H, {
    x: [10 ** lo, 10 ** hi],
    y: [0, Math.max(...bins)],
    logX: true,
    xl: `масса, ${f.units.mass}`,
    yl: bodies.length ? 'число тел' : 'число гало',
  });
  bins.forEach((c, i) => {
    if (c) {
      const a = X(10 ** (lo + i / 3)),
        b = X(10 ** (lo + (i + 1) / 3));
      g.fillStyle = '#e0ad4f';
      g.fillRect(a + 1, Y(c), b - a - 2, Y(0) - Y(c));
    }
  });
}
