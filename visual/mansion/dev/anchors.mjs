// Опоры мест памяти: где на месте лежит вещь. Луч вниз от точки места до первой горизонтальной грани;
// если её нет — луч вбок до ближайшей стены. Тип поверхности — по названию места, материалу и высоте.
// Ручные поправки — в OVERRIDE. Результат: src/rooms/anchors.js. Запуск: node dev/anchors.mjs
import fs from 'node:fs';
import { buildHouse } from '../src/build/index.js';
import { caster } from '../src/build/raycast.js';
import { LOCI, VIEWS } from '../src/rooms/index.js';
import { FLOORS } from '../src/core/house.js';
import { SURFACES } from '../src/core/palace.js';
import { tokenMesh } from '../src/build/tokens.js';
import { CARD, cardMode, bounds } from '../src/render/cards.js';

const cast = caster(buildHouse().batches);

// тип поверхности по названию: первое совпадение
const BY_TITLE = [
  [/фонтан|бассейн|купальн|ванна/i, 'water'],
  [/перил|балюстрад/i, 'rail'],
  [/рояль|граммофон/i, 'instrument'],
  [/камин/i, 'mantel'],
  [/дверь|фрамуг|карта|зеркал|часы у двери|колонн/i, 'wall'],
  [/шкаф|полк|стеллаж|горка|витрин|стремянк/i, 'shelf'],
  [/скамь|диван|кресл|кушетк|канапе|шезлонг|банкетк|изголовье|спинк/i, 'seat'],
  [/ступен|кольцо|солнечные часы|ваза на|ваза у/i, 'stone'],
  [/под люстрой|пальм|статуя|манекен|конь|сундук|душев|сфера|телескоп|макет|голова/i, 'floor'],
];
const OVERRIDE = {
  // вещь не кладётся на сам предмет места (лампу, машинку, крышу макета, вазу с апельсинами, кольцо) — рядом, на его опору
  'living-4': { p: [-7.75, 0.01, 6.25], surface: 'floor' },
  'study-5': { p: [8.3, 4.3, 8.38], surface: 'table' },
  'attic-1': { p: [1.9, 7.92, -1.72], surface: 'table' },
  'terrace-1': { p: [-5.75, 0.74, -11.3], surface: 'table' },
  'garden-4': { p: [-19.85, -0.75, -28.5], surface: 'stone' },
  // места, где вещь лучше лежит не там, куда смотрит луч
  'court-1': { p: [1.976, -0.17, 28.628], surface: 'stone' }, // на краю чаши, лицом ко двору
  'kitchen-3': { from: [7.92, 1.22, -5.75] },
  'court-2': { p: [-4.12, 0.05, 14.06], surface: 'stone' }, // на плите перед вазой (на самой вазе — подстриженный куст)
  'garden-2': { surface: 'stone' },
  'foyer-3': { surface: 'floor' },
  'bedroom-1': { surface: 'drawer' },
  'dressing-1': { surface: 'drawer' },
  'dining-2': { surface: 'drawer' },
  'bedroom-3': { surface: 'bed' },
  'attic-1': { surface: 'table' },
  'library-4': { p: [-6.1, 0, -7.0], surface: 'floor' }, // у подножия сферы, а не на её кольце
  'gallery-1': { surface: 'stone' },
  'dining-1': { surface: 'wall' },
  // мягкая мебель объёмная: луч выбирал подлокотник кресла — ищем подушку в окне высот
  'library-3': { cushion: true, from: [-10.85, 0.9, -6.95] },
};
const floorY = l => {
  const z = { court: -1, portico: -1, garden: -1, side: -1, terrace: -1 }[l.zone];
  if (z !== undefined) return z;
  /* снаружи земля ниже нуля: луч ищет её сам */ return FLOORS.reduce(
    (a, f) => (!f.hidden && l.at[1] >= f.y - 0.2 && f.y > a ? f.y : a),
    -9
  );
};
const out = {},
  report = [];
const r3 = v => +v.toFixed(3),
  VIEW = Object.fromEntries(VIEWS.map(v => [v.id, v]));
/** Опора по типу поверхности от точки o. */
function anchorFrom(l, o, surface, fy) {
  let p = null,
    n = null,
    how = '';
  if (surface === 'drawer') {
    // фасад мебели со стороны точки обзора, на высоте ящика
    const v = VIEW[l.view],
      d0 = [v.at[0] - o[0], v.at[1] - o[2]],
      L = Math.hypot(...d0),
      d = [d0[0] / L, d0[1] / L],
      y = fy + 0.55,
      q = [o[0] + d[0] * 1.2, y, o[2] + d[1] * 1.2],
      h = cast(q, [-d[0], 0, -d[1]], 1.6, 0.0064);
    if (h) {
      let nn = [h.n[0], h.n[2]];
      const nl = Math.hypot(...nn) || 1;
      nn = nn.map(x => x / nl);
      if (nn[0] * d[0] + nn[1] * d[1] < 0) nn = nn.map(x => -x);
      return {
        p: [r3(q[0] - d[0] * (h.d - 0.005)), r3(y), r3(q[2] - d[1] * (h.d - 0.005))],
        n: nn.map(r3),
        surface,
        how: 'фасад:' + h.mat,
      };
    }
    surface = 'table';
  }
  // сверху — выше всех горизонтальных граней в круге 0,6 м, не мельче 8×8 см и не ниже 0,25 м над полом (мебель); ближе к центру — лучше
  let top = null;
  if (surface !== 'wall')
    for (let r = 0; r <= 0.6; r += 0.12)
      for (let a = 0; a < (r ? 12 : 1); a++) {
        const q = [o[0] + r * Math.cos((a * Math.PI) / 6), o[1] + 0.3, o[2] + r * Math.sin((a * Math.PI) / 6)],
          h = cast(q, [0, -1, 0], q[1] - fy + 0.05, surface === 'rail' || OVERRIDE[l.id]?.cushion ? 0.0008 : 0.0064); // грани мягкой подушки мелкие
        if (!h || h.n[1] < 0.9) continue;
        const y = q[1] - h.d,
          water = /water|Water/.test(h.mat),
          ok =
            surface === 'water'
              ? water
              : surface === 'floor'
                ? fy < -0.5 || y - fy < 0.12
                : OVERRIDE[l.id]?.cushion
                  ? y - fy > 0.3 && y - fy < 0.62 // подушка сиденья, а не спинка или подлокотник мягкой мебели
                  : y - fy > 0.25 || surface === 'stone';
        if (!ok) continue;
        const score = (surface === 'water' ? 0 : y) - r * 0.8;
        if (!top || score > top.score) top = { score, y, q, mat: h.mat };
      }
  if (top) {
    const e = cast(top.q, [0, -1, 0], top.q[1] - top.y + 0.01),
      y = e && e.n[1] > 0.5 ? top.q[1] - e.d : top.y;
    p = [r3(top.q[0]), r3(y), r3(top.q[2])];
    how = 'вниз:' + (e ? e.mat : top.mat);
  } // мелкая деталь сверху (обод, планка) — вещь ложится на неё, а не в неё
  else if (surface !== 'wall') {
    const h = cast([o[0], o[1] + 0.3, o[2]], [0, -1, 0], o[1] - fy + 0.4, 0.0064);
    p = [o[0], r3(h ? o[1] + 0.3 - h.d : fy), o[2]];
    how = 'пол:' + (h ? h.mat : '—');
    if (!['water', 'stone', 'rail'].includes(surface)) surface = 'floor';
  }
  if (!p) {
    let best = null;
    for (let a = 0; a < 16; a++) {
      const v = [Math.cos((a * Math.PI) / 8), 0, Math.sin((a * Math.PI) / 8)],
        h = cast([o[0], o[1] - 0.25, o[2]], v, 1.6, 0.0064);
      if (h && Math.abs(h.n[1]) < 0.3 && (!best || h.d < best.d)) best = { ...h, v };
    }
    if (best) {
      p = [r3(o[0] + best.v[0] * (best.d - 0.004)), r3(o[1] - 0.25), r3(o[2] + best.v[2] * (best.d - 0.004))];
      n = [-best.v[0], -best.v[2]].map(r3);
      how = 'вбок:' + best.mat;
      surface = surface === 'water' || surface === 'rail' ? surface : 'wall';
    } else {
      p = [o[0], fy, o[2]];
      how = 'пол по умолчанию';
      surface = 'floor';
    }
  }
  // на полу вещь кладётся на полшага ближе к точке обзора, чтобы не входить в мебель места
  if (surface === 'floor' && !n) {
    const v = VIEW[l.view],
      d0 = [v.at[0] - p[0], v.at[1] - p[2]],
      L = Math.hypot(...d0);
    if (L > 0.8) {
      const q = [p[0] + (d0[0] / L) * 0.5, p[1] + 0.6, p[2] + (d0[1] / L) * 0.5],
        h = cast(q, [0, -1, 0], 1.2, 0.0064);
      if (h && h.n[1] > 0.9 && Math.abs(q[1] - h.d - p[1]) < 0.08) {
        p = [r3(q[0]), r3(q[1] - h.d), r3(q[2])];
        how += ' +к зрителю';
      }
    }
  }
  if ((surface === 'seat' || surface === 'bed') && p) p = [p[0], r3(p[1] + 0.02), p[2]]; // подушки пухлее своих граней
  return { p, n, surface, how };
}
/** Бронзовая ладонь: ближайшая стена или опора на высоте 1,25 м над полом; снаружи без стен — на земле рядом с вещью. */
function handFrom(o, fy) {
  let best = null;
  const q = [o[0], fy + 1.25, o[2]];
  for (let a = 0; a < 24; a++) {
    const v = [Math.cos((a * Math.PI) / 12), 0, Math.sin((a * Math.PI) / 12)],
      h = cast(q, v, 2.2, 0.02);
    if (h && Math.abs(h.n[1]) < 0.25 && (!best || h.d < best.d)) best = { ...h, v };
  }
  if (!best) return null;
  let n = [best.n[0], best.n[2]];
  const L = Math.hypot(...n) || 1;
  n = n.map(x => x / L);
  if (n[0] * best.v[0] + n[1] * best.v[2] > 0) n = n.map(x => -x);
  return {
    p: [r3(q[0] + best.v[0] * best.d + n[0] * 0.012), r3(q[1]), r3(q[2] + best.v[2] * best.d + n[1] * 0.012)],
    n: n.map(r3),
  };
}
// карточка: с какой стороны вещи ей стоять — проверка лучами по самой большой вещи, какая может лечь на эту поверхность
const ENVELOPE = Object.fromEntries(
  Object.entries(SURFACES).map(([k, set]) => {
    const bs = set.map(t => bounds(tokenMesh(t)));
    return [
      k,
      {
        r: Math.max(...bs.map(b => b.hi[0])),
        l: Math.max(...bs.map(b => -b.lo[0])),
        f: Math.max(...bs.map(b => b.hi[2])),
        top: Math.max(...bs.map(b => b.hi[1])),
        lo: Math.min(...bs.map(b => b.lo[1])),
      },
    ];
  })
);
/**
 * Где карточке стоять у места: для каждой стороны (r — справа от вещи для смотрящего, l — слева) — сдвиг вглубь z (у стены — высота y)
 * и промежуток [a, b] отступа внутреннего края карточки от опоры, где под ней есть поверхность, над ней пусто, между нею и вещью
 * нет стены и её видно от точки обзора. Вещи разные, поэтому сторону и отступ выбирает страница по ширине своей вещи.
 */
function cardSpot(r, yaw, v) {
  const mode = cardMode(r.surface),
    { w: W, h: H } = CARD,
    p = r.p;
  if (mode === 'hang') return null;
  const a = r.n ? Math.atan2(r.n[0], r.n[1]) : yaw,
    ex = [Math.cos(a), 0, -Math.sin(a)],
    ez = [Math.sin(a), 0, Math.cos(a)],
    at = (x, y, z) => [p[0] + ex[0] * x + ez[0] * z, p[1] + y, p[2] + ex[2] * x + ez[2] * z],
    eye = [v.at[0], p[1] + 0.5, v.at[1]],
    ray = (from, to) => {
      const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
        L = Math.hypot(...d);
      return {
        h: cast(
          from,
          d.map(x => x / L),
          L,
          0.0004
        ),
        L,
      };
    },
    seen = q => {
      const { h, L } = ray(q, eye);
      return !h || h.d > L - 0.35;
    },
    clear = (from, to) => !ray(from, to).h,
    soft = r.surface === 'seat' || r.surface === 'bed';
  // одна проба: сторона sg (+1/−1), отступ внутреннего края i, сдвиг вглубь (или высота у стены) t
  const fits =
    mode === 'pin'
      ? (sg, i, y) => {
          const x = sg * (i + W / 2),
            wall = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, w]) => {
              const h = cast(at(x + (u * W) / 2.2, y + (w * H) / 2.2, 0.05), [-ez[0], 0, -ez[2]], 0.1, 0.0004);
              return h && Math.abs(h.d - 0.05) < 0.015;
            });
          return wall && seen(at(x, y, 0.02)) && clear(at(0, y, 0.03), at(x, y, 0.03));
        }
      : (sg, i, z) => {
          const x = sg * (i + W / 2),
            support = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every(([u, w]) => {
              const q = at(x + (u * W) / 2, 0.06, z + w * 0.045),
                h = cast(q, [0, -1, 0], 0.16, 0.0004);
              return (
                h &&
                Math.abs(h.n[1]) > 0.7 &&
                Math.abs(q[1] - h.d - p[1]) < (soft ? 0.06 : 0.03) &&
                (r.surface === 'water') === /water|Water/.test(h.mat)
              );
            }),
            roomy =
              support &&
              [-0.45, 0, 0.45].every(u => {
                const q = at(x + u * W, soft ? 0.04 : 0.01, z);
                return (
                  !cast(q, [0, 1, 0], H + 0.02, 0.0004) &&
                  clear(at(0, soft ? 0.09 : 0.05, 0), at(x + u * W, soft ? 0.09 : 0.05, z))
                );
              });
          return roomy && (r.surface === 'water' || seen(at(x, H / 2, z + 0.03)));
        };
  const E = mode === 'pin' ? null : ENVELOPE[r.surface],
    depths = mode === 'pin' ? [0] : [0.02, -0.04, 0.08, -0.1],
    out = {};
  for (const [side, sg] of [
    ['r', 1],
    ['l', -1],
  ]) {
    let best = null;
    for (const t of depths) {
      let lo = null,
        hi = null;
      for (let i = 0.04; i <= 0.36; i += 0.02) {
        const ok = fits(sg, i, t);
        if (ok && lo === null) lo = i;
        if (ok) hi = i;
        if (!ok && lo !== null) break;
      }
      if (lo !== null && (!best || lo < best[1] - 1e-6 || (Math.abs(lo - best[1]) < 1e-6 && hi > best[2])))
        best = [r3(t), r3(lo), r3(hi)];
    }
    if (best) out[side] = best;
  }
  if (mode !== 'pin' && fits(1, -W / 2, E.f + 0.07)) out.f = r3(E.f + 0.07);
  if (Object.keys(out).length) return out;
  // места нет: на полке, камине, тесном столе карточка свисает на нитке с переднего края поверхности под вещью
  if (mode !== 'pin') {
    for (let e = 0.02; e <= 0.8; e += 0.01) {
      const q = at(0, 0.06, e),
        h = cast(q, [0, -1, 0], 0.16, 0.0004);
      if (h && Math.abs(q[1] - h.d - p[1]) < 0.04) continue;
      const c = at(0, -0.035 - H / 2, e + 0.008);
      if (!cast(at(0, -0.035 - H / 2, e + 0.004), ez, 0.03, 0.0004) && (seen(c) || seen(at(0, 0.02, e))))
        return { lip: r3(e) };
      break;
    }
  }
  return { unchecked: true };
}
for (const l of LOCI) {
  const ov = OVERRIDE[l.id] || {},
    o = ov.from || l.at.slice(),
    fy = floorY(l),
    surface0 = ov.surface || (BY_TITLE.find(([r]) => r.test(l.title)) || [0, 'table'])[1];
  const r = ov.p ? { p: ov.p, n: ov.n || null, surface: surface0, how: 'вручную' } : anchorFrom(l, o, surface0, fy),
    v = VIEW[l.view];
  // вещь повёрнута лицом к точке обзора места
  const yaw = r.n ? null : r3(Math.atan2(v.at[0] - r.p[0], v.at[1] - r.p[2])),
    hand = ov.hand !== undefined ? ov.hand : handFrom(l.at, fy);
  const card = cardSpot(r, yaw, v);
  out[l.id] = Object.assign(
    { p: r.p, surface: r.surface },
    r.n ? { n: r.n } : { yaw },
    hand ? { h: hand } : {},
    card && !card.unchecked ? { c: card } : {}
  );
  report.push(
    `${l.id.padEnd(18)} ${r.surface.padEnd(10)} ${r.how.padEnd(22)} ${hand ? 'ладонь на стене' : 'ладонь на полу'}  карточка ${card ? (card.unchecked ? '—' : JSON.stringify(card)) : 'на нитке'}  ${l.title}`
  );
}
fs.writeFileSync(
  new URL('../src/rooms/anchors.js', import.meta.url),
  '// Создано dev/anchors.mjs — опоры мест дворца: точка, где лежит вещь, тип поверхности, нормаль стены, сторона карточки (c).\nexport default ' +
    JSON.stringify(out).replace(/\},"/g, '},\n"') +
    ';\n'
);
console.log(report.join('\n'));
