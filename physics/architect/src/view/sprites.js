// Как выглядят тела. Только рисование: размеры и цвета берутся из проекции мира, обратно ничего не идёт.
import { beamAt } from '../observation/pulsar.js';
import { luminosity, starState } from '../laws/stellar.js';
import { massParts } from '../systems/gravity.js';
import { add, scale } from '../core/vec.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Цвет чёрного тела (приближение Хелланда, как в прототипе). */
export function heatColor(T) {
  const t = clamp(T, 1000, 40000) / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592),
    g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492),
    b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return [r, g, b].map(c => Math.round(clamp(c, 0, 255)));
}
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mixc = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const WHITE = [255, 255, 255];

const PLANET_TONES = [
  [111, 169, 214], [201, 150, 98], [126, 178, 120], [176, 132, 168], [208, 184, 122], [110, 186, 184],
];
/** Цвет планеты: с климатом — по температуре (лёд, вода, песок, жар), иначе по номеру. */
function planetColor(b, climateOn) {
  if (climateOn && b.climate) {
    const T = (b.climate.north + b.climate.south) / 2,
      stops = [
        [60, [150, 190, 230]],
        [180, [206, 224, 240]],
        [265, [190, 214, 232]],
        [290, [84, 146, 190]],
        [330, [190, 160, 96]],
        [600, [196, 104, 62]],
        [1200, [240, 110, 50]],
      ];
    for (let i = 1; i < stops.length; i++)
      if (T <= stops[i][0]) {
        const [a, ca] = stops[i - 1],
          [z, cz] = stops[i];
        return mixc(ca, cz, clamp((T - a) / (z - a), 0, 1));
      }
    return [255, 170, 90];
  }
  return PLANET_TONES[Number(b.id.slice(1)) % PLANET_TONES.length];
}

/** Наименьший видимый радиус в пикселях. */
const MIN = { star: 11, planet: 5.5, moon: 4, whitedwarf: 5, neutronstar: 4.5, blackhole: 7, quasar: 8, body: 3.2 };
/** Экранный радиус: настоящий, но не меньше заметного. */
export function screenRadius(b, k, trueScale, crowd) {
  const real = b.r * k;
  if (trueScale) return Math.max(real, 1.2);
  if (b.tracer) return Math.max(real, 2.2);
  return Math.max(real, (MIN[b.kind] ?? 5) * (crowd ? 0.35 : 1));
}

function radial(g, s, R, stops) {
  const q = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
  for (const [p, c] of stops) q.addColorStop(p, c);
  g.fillStyle = q;
  g.beginPath();
  g.arc(s.x, s.y, R, 0, 7);
  g.fill();
}
const ring = (g, s, R, style, width = 1, dash = []) => {
  g.strokeStyle = style;
  g.lineWidth = width;
  g.setLineDash(dash);
  g.beginPath();
  g.arc(s.x, s.y, R, 0, 7);
  g.stroke();
  g.setLineDash([]);
};

/**
 * @param o {{light, color, ghost, crowd, calm, t, params, project, trueScale, showHalo}}
 * @returns радиус попадания указателем
 */
export function drawBody(g, b, s, o) {
  const R = screenRadius(b, s.k, o.trueScale, o.crowd);
  if (o.ghost) {
    const wide = massParts(b),
      r = wide ? Math.max(8, wide[0][1] * s.k) : R;
    ring(g, s, r, o.color, 1.5, [3, 3]);
    return r;
  }
  if (b.galaxy) {
    const a = b.galaxy,
      disc = Math.max(6, a.starScale * s.k);
    if (o.showHalo) {
      radial(g, s, a.haloScale * s.k * 2, [
        [0, 'rgba(132,116,190,.20)'],
        [0.5, 'rgba(132,116,190,.08)'],
        [1, 'rgba(132,116,190,0)'],
      ]);
      ring(g, s, a.haloScale * s.k, 'rgba(160,146,214,.35)', 1, [2, 6]);
    }
    const gas = clamp(a.gas / Math.max(a.stars, 1e-9), 0, 1);
    radial(g, s, a.gasScale * s.k * 2.4, [
      [0, `rgba(108,170,214,${0.1 + 0.22 * gas})`],
      [0.55, `rgba(108,170,214,${0.05 + 0.1 * gas})`],
      [1, 'rgba(108,170,214,0)'],
    ]);
    radial(g, s, disc * 2, [
      [0, 'rgba(255,240,206,.95)'],
      [0.14, 'rgba(250,214,150,.6)'],
      [0.5, 'rgba(226,176,120,.18)'],
      [1, 'rgba(226,176,120,0)'],
    ]);
    return Math.max(12, disc);
  }
  if (b.halo) {
    const a = Math.max(10, b.halo.scale * s.k);
    radial(g, s, a * 2, [
      [0, 'rgba(132,116,190,.26)'],
      [1, 'rgba(132,116,190,0)'],
    ]);
    ring(g, s, a, 'rgba(160,146,214,.5)', 1, [2, 6]);
    return Math.max(12, a);
  }
  if (b.cloud) {
    const c = b.cloud,
      a = Math.max(8, c.scale * s.k),
      thin = clamp(1 - Math.log10(1 + c.scale) / 3, 0.25, 1),
      tone = c.temperature > 3000 ? [236, 142, 104] : c.temperature > 150 ? [196, 150, 176] : [116, 150, 196];
    radial(g, s, a * 1.3, [
      [0, rgba(tone, 0.42 * thin)],
      [0.5, rgba(tone, 0.2 * thin)],
      [0.77, rgba(tone, 0.1 * thin)],
      [1, rgba(tone, 0)],
    ]);
    if (c.glow > 0) {
      const p = clamp(Math.log10(1 + c.glow) / 6, 0, 1),
        limit = o.calm ? 0.25 : 0.8;
      radial(g, s, 30 + 150 * p, [
        [0, rgba(WHITE, limit * p)],
        [0.25, `rgba(255,236,200,${0.5 * limit * p})`],
        [1, 'rgba(255,220,170,0)'],
      ]);
    }
    return Math.min(40, Math.max(12, a));
  }
  if (b.kind === 'star') {
    const known = !!b.star && o.params.tau0 !== undefined,
      tone = heatColor(known ? starState(b.m, b.star, o.params).T : 5800),
      bright = known ? clamp(0.35 + Math.log10(1 + luminosity(b, o.params)) / 8, 0.35, 0.75) : 0.45,
      halo = R * (o.crowd ? 2 : 4) + (o.crowd ? 0 : 6);
    radial(g, s, halo, [
      [0, rgba(tone, bright)],
      [R / halo, rgba(tone, bright * 0.6)],
      [0.55, rgba(tone, bright * 0.12)],
      [1, rgba(tone, 0)],
    ]);
    const q = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
    q.addColorStop(0, rgba(mixc(tone, WHITE, 0.75), 1));
    q.addColorStop(0.65, rgba(mixc(tone, WHITE, 0.25), 1));
    q.addColorStop(1, rgba(mixc(tone, [120, 50, 10], 0.3), 1));
    g.fillStyle = q;
    g.beginPath();
    g.arc(s.x, s.y, R, 0, 7);
    g.fill();
    return R;
  }
  if (b.kind === 'whitedwarf') {
    radial(g, s, R * 3, [
      [0, 'rgba(214,230,255,.7)'],
      [1, 'rgba(214,230,255,0)'],
    ]);
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.arc(s.x, s.y, R * 0.7, 0, 7);
    g.fill();
    return R;
  }
  if (b.kind === 'neutronstar') {
    const axis = beamAt(b.pulsar, o.t),
      len = 46 / s.k,
      c = o.calm ? 0.35 : 0.6;
    for (const k of [1, -1]) {
      const e = o.project(add(b.x, scale(axis, k * len)));
      if (!e) continue;
      const q = g.createLinearGradient(s.x, s.y, e.x, e.y);
      q.addColorStop(0, `rgba(140,200,255,${c})`);
      q.addColorStop(1, 'rgba(140,200,255,0)');
      const dx = e.x - s.x,
        dy = e.y - s.y,
        l = Math.hypot(dx, dy) || 1,
        w = Math.max(2, l * Math.tan((Math.min(40, b.pulsar.width) * Math.PI) / 180)) / l;
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.lineTo(e.x - dy * w, e.y + dx * w);
      g.lineTo(e.x + dy * w, e.y - dx * w);
      g.fill();
    }
    g.fillStyle = '#cfe4ff';
    g.beginPath();
    g.arc(s.x, s.y, R, 0, 7);
    g.fill();
    return R;
  }
  if (b.kind === 'blackhole' || b.kind === 'quasar') {
    if (b.quasar) {
      radial(g, s, R * 9, [
        [0, 'rgba(190,214,255,.6)'],
        [0.3, 'rgba(150,186,255,.18)'],
        [1, 'rgba(150,186,255,0)'],
      ]);
      for (const k of [1, -1]) {
        const e = o.project(add(b.x, [0, 0, (k * 90) / s.k]));
        if (e) {
          const q = g.createLinearGradient(s.x, s.y, e.x, e.y);
          q.addColorStop(0, 'rgba(170,200,255,.8)');
          q.addColorStop(1, 'rgba(170,200,255,0)');
          g.strokeStyle = q;
          g.lineWidth = Math.max(2, R * 0.5);
          g.beginPath();
          g.moveTo(s.x, s.y);
          g.lineTo(e.x, e.y);
          g.stroke();
        }
      }
      g.strokeStyle = 'rgba(255,190,110,.85)';
      g.lineWidth = Math.max(2, R * 0.5);
      g.beginPath();
      g.ellipse(s.x, s.y, R * 2.3, R * 0.9, 0, 0, 7);
      g.stroke();
    }
    radial(g, s, R * 2.4, [
      [0, 'rgba(0,0,0,1)'],
      [0.42, 'rgba(0,0,0,1)'],
      [0.5, 'rgba(255,214,160,.55)'],
      [0.62, 'rgba(255,170,90,.14)'],
      [1, 'rgba(255,170,90,0)'],
    ]);
    g.fillStyle = '#000';
    g.beginPath();
    g.arc(s.x, s.y, R, 0, 7);
    g.fill();
    ring(g, s, R + 0.8, 'rgba(255,220,170,.8)', 1.2);
    return R;
  }
  // планеты, спутники и прочие твёрдые тела: освещены ярчайшей звездой
  const base = b.climate ? planetColor(b, o.params.climate === 'on') : [168, 163, 151],
    L = o.light;
  let lx = -0.3,
    ly = -0.3;
  if (L) {
    const d = Math.hypot(L.x - s.x, L.y - s.y) || 1;
    lx = ((L.x - s.x) / d) * 0.55;
    ly = ((L.y - s.y) / d) * 0.55;
  }
  const q = g.createRadialGradient(s.x + lx * R, s.y + ly * R, R * 0.1, s.x, s.y, R * 1.25);
  q.addColorStop(0, rgba(mixc(base, WHITE, 0.55), 1));
  q.addColorStop(0.5, rgba(base, 1));
  q.addColorStop(1, rgba(mixc(base, [6, 10, 20], 0.75), 1));
  g.fillStyle = q;
  g.beginPath();
  g.arc(s.x, s.y, R, 0, 7);
  g.fill();
  return R;
}
