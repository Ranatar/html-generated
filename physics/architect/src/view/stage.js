// Сцена: пространственная картина на обычном холсте — без видеокарты и без потери контекста.
// Тела крупнее настоящих помечаются; настоящий радиус виден при масштабе «1 : 1».
import { add, scale, sub, norm, cross } from '../core/vec.js';
import { drawBody } from './sprites.js';
import { drawCosmos, drawSpeculative } from './cosmic.js';
import { drawNet } from './net.js';
import { drawExotic } from './exotic.js';
import { drawStructures } from './structures.js';
import { num } from '../ui/dom.js';

const INK = '#e8ebf2',
  GRID = '120,146,190',
  FONT = '"Segoe UI",system-ui,sans-serif';
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',');
export const niceStep = x => {
  const p = 10 ** Math.floor(Math.log10(x)),
    m = x / p;
  return (m < 2 ? 1 : m < 5 ? 2 : 5) * p;
};

export function createStage(canvas, camera) {
  const g = canvas.getContext('2d');
  let W = 1,
    H = 1,
    hits = [],
    ratio = 2;
  // неподвижный фон из редких звёзд — оформление, с миром не связан
  const sky = Array.from({ length: 260 }, (_, i) => {
    const a = i * 2.399963,
      z = 1 - (2 * i + 1) / 260,
      r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), r * Math.sin(a), z, 0.25 + ((i * 7919) % 97) / 140];
  });

  function resize() {
    const r = canvas.getBoundingClientRect(),
      k = Math.min(window.devicePixelRatio || 1, ratio);
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    canvas.width = Math.round(W * k);
    canvas.height = Math.round(H * k);
    g.setTransform(k, 0, 0, k, 0, 0);
    camera.size(W, H);
  }

  function line(points, style, width, dash) {
    g.beginPath();
    let pen = false;
    for (const p of points) {
      const s = p && camera.project(p);
      if (!s) {
        pen = false;
        continue;
      }
      if (pen) g.lineTo(s.x, s.y);
      else g.moveTo(s.x, s.y);
      pen = true;
    }
    g.strokeStyle = style;
    g.lineWidth = width;
    g.setLineDash(dash ?? []);
    g.stroke();
    g.setLineDash([]);
  }
  /** След с затуханием к прошлому. */
  function trail(points, color, width, alpha, dash) {
    const n = points.length,
      parts = Math.min(24, n - 1),
      c = rgb(color);
    for (let i = 0; i < parts; i++) {
      const a = Math.floor((i * (n - 1)) / parts),
        b = Math.floor(((i + 1) * (n - 1)) / parts);
      if (b > a)
        line(
          points.slice(a, b + 1),
          `rgba(${c},${(alpha * (0.12 + (0.88 * (i + 1)) / parts)).toFixed(3)})`,
          width,
          dash
        );
    }
  }
  const circle = (c, R, n = 96) =>
    Array.from({ length: n + 1 }, (_, k) => [
      c[0] + R * Math.cos((k * 2 * Math.PI) / n),
      c[1] + R * Math.sin((k * 2 * Math.PI) / n),
      c[2],
    ]);
  const label = (text, x, y, color, size = 11, align = 'left') => {
    g.fillStyle = color;
    g.font = `${size}px ${FONT}`;
    g.textAlign = align;
    g.fillText(text, x, y);
  };

  function plate(unitName) {
    const unit = niceStep(camera.state.distance / 5),
      c = camera.state.target,
      d = camera.state.distance;
    const o = norm(c) > d * 3 ? [c[0], c[1], 0] : [0, 0, 0];
    for (let i = 1; i <= 6; i++) {
      const R = unit * i;
      line(circle(o, R), `rgba(${GRID},${0.26 - i * 0.03})`, 1);
      const s = camera.project([o[0] + R * Math.SQRT1_2, o[1] - R * Math.SQRT1_2, 0]);
      if (s) label(num(R, 3) + (i === 1 ? ' ' + unitName : ''), s.x + 4, s.y + 11, `rgba(${GRID},.75)`);
    }
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6,
        e = [Math.cos(a), Math.sin(a), 0];
      line(
        [add(o, scale(e, unit * (k % 3 ? 5.85 : 0))), add(o, scale(e, unit * 6))],
        `rgba(${GRID},${k % 3 ? 0.4 : 0.14})`,
        1
      );
    }
    for (const [e, name] of [
      [[1, 0, 0], 'x'],
      [[0, 1, 0], 'y'],
      [[0, 0, 1], 'z'],
    ]) {
      const end = add(o, scale(e, unit * (name === 'z' ? 1 : 6.25))),
        s = camera.project(end);
      if (name === 'z') line([o, end], `rgba(${GRID},.3)`, 1);
      if (s) label(name, s.x + 3, s.y - 3, `rgba(${GRID},.95)`, 12);
    }
  }
  /** Линейка: длина, которая верна на расстоянии точки, куда смотрит камера. */
  function ruler(unitName) {
    const s = camera.project(camera.state.target);
    if (!s) return;
    const L = niceStep(110 / s.k),
      w = L * s.k,
      x = 14,
      y = 34;
    g.strokeStyle = 'rgba(232,235,242,.8)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y - 4);
    g.lineTo(x, y);
    g.lineTo(x + w, y);
    g.lineTo(x + w, y - 4);
    g.stroke();
    label(`${num(L, 3)} ${unitName}`, x + w + 7, y + 3, 'rgba(232,235,242,.85)', 12);
  }

  /** least — наименьшая длина: медленное тело пары иначе выглядело бы неподвижным. Такая стрелка пунктирная. */
  function arrow(from, vec, color, least = 0) {
    const a = camera.project(from),
      b = camera.project(add(from, vec));
    if (!a || !b) return;
    let dx = b.x - a.x,
      dy = b.y - a.y,
      l = Math.hypot(dx, dy);
    const short = l < 6 && l > 0 && least > 0;
    if (short) {
      dx *= least / l;
      dy *= least / l;
      l = least;
      b.x = a.x + dx;
      b.y = a.y + dy;
    }
    if (l < 6) return;
    const ux = dx / l,
      uy = dy / l;
    if (short) g.setLineDash([2, 2]);
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x - ux * 7, b.y - uy * 7);
    g.stroke();
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(b.x, b.y);
    g.lineTo(b.x - ux * 9 - uy * 3.6, b.y - uy * 9 + ux * 3.6);
    g.lineTo(b.x - ux * 9 + uy * 3.6, b.y - uy * 9 - ux * 3.6);
    g.fill();
  }

  /** Кольцо пригодности вокруг звезды в опорной плоскости. */
  function band(z) {
    const cap = camera.state.distance * 20,
      out = circle(z.center, Math.min(z.outer, cap)).map(p => camera.project(p)),
      inn = circle(z.center, z.inner).map(p => camera.project(p));
    if (out.some(p => !p) || inn.some(p => !p)) return;
    g.beginPath();
    out.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    inn.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    g.fillStyle = 'rgba(120,190,130,.13)';
    g.fill('evenodd');
    line(circle(z.center, z.inner), 'rgba(150,210,150,.4)', 1, [2, 4]);
    if (z.outer < cap) line(circle(z.center, z.outer), 'rgba(150,210,150,.4)', 1, [2, 4]);
  }

  /** Общества на сцене: сколько людей на планете, каналы, передачи и корабли в пути. */
  function peopleOn(d) {
    const at = new Map(d.bodies.map(b => [b.id, b])),
      home = new Map(d.society.groups.map(q => [q.id, at.get(q.body)?.x]));
    if (d.layers.relations)
      for (const q of d.society.links) {
        const a = home.get(q.a),
          b = home.get(q.b);
        if (a && b && a !== b) line([a, b], 'rgba(140,200,170,.35)', 1, [2, 5]);
      }
    for (const m of d.society.messages) {
      const to = home.get(m.to),
        R = m.speed * (d.society.now - m.t),
        way = to && sub(to, m.x),
        l = way ? norm(way) : 0;
      if (!(l > 0)) continue; // точка — место фронта на пути к получателю
      const s = camera.project(add(m.x, scale(way, Math.min(1, R / l))));
      if (s) {
        g.fillStyle = 'rgba(160,226,190,.95)';
        g.beginPath();
        g.arc(s.x, s.y, 2.6, 0, 7);
        g.fill();
      }
    }
    for (const q of d.society.probes) {
      const s = camera.project(q.x),
        hunt = q.cargo === 'catch',
        to = (hunt ? d.society.probes.find(x => x.id === q.target) : at.get(q.target))?.x;
      if (!s) continue;
      hits.push({ id: q.id, x: s.x, y: s.y, R: 5, z: s.z });
      if (to) line([q.x, to], hunt ? 'rgba(240,150,110,.55)' : 'rgba(232,214,160,.28)', 1, hunt ? [6, 3] : [3, 5]);
      g.fillStyle = hunt ? '#f0966e' : '#f0dca0';
      g.beginPath();
      g.moveTo(s.x, s.y - 5);
      g.lineTo(s.x + 4, s.y + 4);
      g.lineTo(s.x - 4, s.y + 4);
      g.closePath();
      g.fill();
      if (d.layers.labels && q.people) label(`${q.people} чел.`, s.x + 7, s.y + 4, 'rgba(240,226,180,.9)', 11);
    }
    const seats = new Map();
    for (const q of d.society.groups) seats.set(q.body, (seats.get(q.body) ?? 0) + 1);
    for (const [id, n] of seats) {
      const s = at.get(id) && camera.project(at.get(id).x);
      if (!s) continue;
      for (let i = 0; i < Math.min(n, 6); i++) {
        g.fillStyle = '#a0e2be';
        g.fillRect(s.x + 9 + i * 6, s.y - 12, 4, 4);
      }
    }
  }

  /** Украшение: свет фоновых звёзд отклоняется у чёрной дыры, θ = (β + √(β² + 4θ²))/2. Кольцо, как у Эйнштейна, растёт как √(M/D), D — расстояние от глаза; сам множитель взят с запасом, чтобы кольцо было видно. На мир не действует. */
  const ringOf = (m, z) => Math.min(160, Math.max(6, 45 * Math.sqrt(m / z)));
  function bend(s, q) {
    const RING = q.ring,
      dx = s.x - q.x,
      dy = s.y - q.y,
      l = Math.hypot(dx, dy);
    if (l > 400) return;
    const r = (l + Math.sqrt(l * l + 4 * RING * RING)) / 2,
      k = l > 1e-6 ? r / l : 0;
    s.x = q.x + (k ? dx * k : RING);
    s.y = q.y + dy * k;
  }
  /** Поле тяготения: направление и сила ускорения пробного тела в плоскости z цели. Длина — по логарифму, цвет — по силе. */
  function field(d) {
    const src = d.bodies.filter(b => b.m > 0).slice(0, 60),
      n = 15,
      c = camera.state.target,
      half = camera.state.distance * 0.45,
      rows = [];
    if (!src.length || !(d.params.G > 0)) return;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = [c[0] + half * ((2 * i) / (n - 1) - 1), c[1] + half * ((2 * j) / (n - 1) - 1), c[2]];
        let a = [0, 0, 0];
        for (const b of src) {
          const r = sub(b.x, x),
            R = Math.sqrt(norm(r) ** 2 + d.params.epsilon ** 2 + b.r ** 2);
          a = add(a, scale(r, (d.params.G * b.m) / Math.max(R ** 3, 1e-30)));
        }
        rows.push([x, a, norm(a)]);
      }
    const top = Math.max(...rows.map(q => q[2])),
      step = (2 * half) / n;
    for (const [x, a, v] of rows) {
      if (!(v > 0)) continue;
      const k = Math.max(0.15, 1 + Math.log10(v / top) / 4),
        end = add(x, scale(a, (step * 0.8 * k) / v));
      line([x, end], `rgba(150,190,240,${(0.2 + 0.5 * k).toFixed(2)})`, 1.2);
      const e = camera.project(end);
      if (e) {
        g.fillStyle = `rgba(190,215,250,${(0.3 + 0.5 * k).toFixed(2)})`;
        g.fillRect(e.x - 1.5, e.y - 1.5, 3, 3);
      }
    }
  }
  /** @param d всё, что показать; см. ui/main.js, paint() */
  function draw(d) {
    g.clearRect(0, 0, W, H);
    const holes =
      d.layers.lens && d.bodies
        ? d.bodies
            .filter(b => b.kind === 'blackhole' || b.kind === 'quasar')
            .map(b => {
              const s = camera.project(b.x);
              return s && { ...s, ring: ringOf(b.m, s.z) };
            })
            .filter(Boolean)
        : [];
    if (d.quality.sky)
      for (const [x, y, z, a] of sky) {
        const s = camera.project(add(camera.state.target, scale([x, y, z], camera.state.distance * 40)));
        if (s) {
          for (const q of holes) bend(s, q);
          g.fillStyle = `rgba(200,214,240,${a})`;
          g.fillRect(s.x, s.y, 1.2, 1.2);
        }
      }
    if (d.net) {
      hits = drawNet(g, W, H, d.net, { selected: d.selected, labels: d.layers.labels, pick: d.picked ?? [] });
      return { enlarged: false };
    }
    const bare =
      d.cosmos &&
      d.speculative &&
      (d.speculative.branes || d.speculative.quantum) &&
      !d.cosmos.cosmos.grid &&
      !d.cosmos.cosmos.domains.length &&
      !d.cosmos.cosmos.markers.length;
    if (d.layers.grid && !bare) plate(d.unit);
    if (d.structures || d.gateDraft || d.map) drawStructures(g, camera, line, { ...d, labels: d.layers.labels });
    for (const q of holes) {
      g.strokeStyle = 'rgba(200,214,240,.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(q.x, q.y, q.ring, 0, 7);
      g.stroke();
    }
    if (d.layers.field && d.bodies.length) field(d);
    for (const z of d.zones) band(z);
    if (d.layers.forecast) for (const p of d.forecast) line(p, 'rgba(232,235,242,.55)', 1, [5, 6]);
    if (d.layers.trails) for (const t of d.trails) trail(t.points, t.color, t.width, t.alpha, t.dash);
    for (const w of d.waves) {
      const s = camera.project(w.x);
      if (s && w.R > 0) {
        g.strokeStyle = w.kind === 'light' ? `rgba(255,236,190,${w.alpha})` : `rgba(170,150,240,${w.alpha})`;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(s.x, s.y, Math.min(w.R * s.k, 20000), 0, 7);
        g.stroke();
      }
    }
    if (d.exotic)
      drawExotic(g, camera, { ...d.exotic, bodies: d.bodies, labels: d.layers.labels, calm: d.calm, t: d.t });
    if (d.center && d.layers.vectors) {
      const s = camera.project(d.center);
      if (s) {
        g.strokeStyle = 'rgba(232,235,242,.8)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(s.x - 5, s.y);
        g.lineTo(s.x + 5, s.y);
        g.moveTo(s.x, s.y - 5);
        g.lineTo(s.x, s.y + 5);
        g.stroke();
      }
    }
    if (d.dust) {
      const colors = ['rgba(236,206,150,.8)', 'rgba(140,190,236,.8)', 'rgba(206,214,230,.8)'];
      for (let c = 0; c < 3; c++) {
        g.fillStyle = colors[c];
        for (let i = 0, n = d.dust.length / 3; i < n; i += d.quality.dust) {
          if ((d.dustGroup?.[i] ?? 2) !== c) continue;
          const s = camera.project([d.dust[i * 3], d.dust[i * 3 + 1], d.dust[i * 3 + 2]]);
          if (s) g.fillRect(s.x - 0.8, s.y - 0.8, 1.7, 1.7);
        }
      }
    }
    hits = [];
    const light = d.light && camera.project(d.light),
      crowd = d.bodies.length > 60,
      items = [];
    for (const ghost of d.ghosts)
      for (const b of ghost.bodies) {
        const s = camera.project(b.x);
        if (s) items.push({ b, s, ghost });
      }
    for (const b of d.bodies) {
      const s = camera.project(b.x);
      if (s) items.push({ b, s });
    }
    items.sort((p, q) => q.s.z - p.s.z);
    let enlarged = false;
    const taken = [],
      names = [];
    for (const { b, s, ghost } of items) {
      const R = drawBody(g, b, s, {
        light,
        color: ghost?.color,
        ghost: !!ghost,
        crowd,
        calm: d.calm,
        t: d.t,
        params: d.params,
        project: camera.project,
        trueScale: d.trueScale,
        showHalo: d.layers.halo,
      });
      if (ghost) continue;
      if (b.r > 0 && R > b.r * s.k * 1.05) enlarged = true;
      hits.push({ id: b.id, x: s.x, y: s.y, R: Math.min(R, 60), z: s.z });
      if (b.id === d.selected) {
        g.strokeStyle = INK;
        g.lineWidth = 1.4;
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.arc(s.x, s.y, Math.min(R, 300) + 6, (i * Math.PI) / 2 + 0.35, ((i + 1) * Math.PI) / 2 - 0.35);
          g.stroke();
        }
      }
      if (d.layers.labels && !b.tracer && (!crowd || b.id === d.selected)) {
        names.push({ b, x: s.x, y: s.y, R: Math.min(R, 60), w: Math.min(28, b.name.length) * 7.4 + 6 });
      }
    }
    // подписи: сначала выбранное тело, затем по убыванию массы; место — под телом, над ним или нигде
    names.sort((p, q) => (q.b.id === d.selected) - (p.b.id === d.selected) || q.b.m - p.b.m);
    for (const n of names)
      for (const y of [n.y + n.R + 18, n.y - n.R - 9]) {
        if (taken.some(t => Math.abs(t.x - n.x) < (t.w + n.w) / 2 && Math.abs(t.y - y) < 15)) continue;
        taken.push({ x: n.x, y, w: n.w });
        label(n.b.name.slice(0, 28), n.x, y, n.b.id === d.selected ? INK : 'rgba(215,221,234,.82)', 13, 'center');
        break;
      }
    const mark = (id, x, R) => {
      const s = camera.project(x);
      if (s) hits.push({ id, x: s.x, y: s.y, R: Math.min(40, Math.max(6, R * s.k)), z: s.z });
    };
    for (const q of d.structures?.gates ?? []) {
      mark(q.id, q.a.x, q.a.r);
      mark(q.id, q.b.x, q.b.r);
    }
    for (const q of d.structures?.strings ?? []) mark(q.id, scale(add(q.a, q.b), 0.5), 0);
    for (const q of d.structures?.zones ?? []) mark(q.id, q.x, 0);
    if (d.cosmos) hits.push(...drawCosmos(g, camera, { ...d.cosmos, selected: d.selected, labels: d.layers.labels }));
    if (d.cosmos && d.speculative) drawSpeculative(g, W, H, d.cosmos.cosmos, d.speculative);
    for (const q of d.instruments) {
      const s = camera.project(q.x);
      if (s) {
        g.strokeStyle = 'rgba(176,160,240,.95)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(s.x - 6, s.y + 5);
        g.lineTo(s.x, s.y - 6);
        g.lineTo(s.x + 6, s.y + 5);
        g.closePath();
        g.stroke();
        if (d.layers.labels) label(q.name, s.x, s.y + 19, 'rgba(196,186,244,.9)', 12, 'center');
      }
    }
    if (d.layers.vectors) for (const a of d.arrows) arrow(a.from, a.vec, a.color, a.least);
    if (d.society) peopleOn(d);
    for (const [a, b] of d.causes ?? []) line([a, b], 'rgba(240,178,140,.85)', 1.4, [2, 4]);
    for (const [a, b, k] of d.relations ?? [])
      line([a, b], `rgba(190,160,235,${(0.25 + 0.6 * k).toFixed(3)})`, 1 + 2 * k);
    for (const b of d.hidden ?? []) {
      const s = camera.project(b.x);
      if (!s) continue;
      g.strokeStyle = 'rgba(240,142,120,.95)';
      g.lineWidth = 1.6;
      g.setLineDash([4, 3]);
      g.beginPath();
      g.arc(s.x, s.y, 15, 0, 7);
      g.stroke();
      g.setLineDash([]);
      label('было скрыто', s.x, s.y - 20, 'rgba(240,142,120,.95)', 12, 'center');
    }
    if (d.draft) {
      const s = camera.project(d.draft.x);
      if (s) {
        drawBody(g, d.draft, s, { ghost: true, color: INK, project: camera.project });
        if (d.draft.path) line(d.draft.path, 'rgba(232,235,242,.7)', 1.2, [2, 5]);
        arrow(d.draft.x, d.draft.arrow, INK);
      }
    }
    ruler(d.unit);
    return { enlarged };
  }

  return {
    resize,
    draw,
    setRatio(r) {
      if (r !== ratio) {
        ratio = r;
        resize();
      }
    },
    /** Все тела под курсором, ближайшие к камере первыми: [{id, distance}]. */
    pick(x, y, slack = 8) {
      return hits
        .filter(p => Math.hypot(p.x - x, p.y - y) <= Math.max(p.R + slack, 14))
        .sort((a, b) => a.z - b.z)
        .map(p => ({ id: p.id, distance: p.flat ? undefined : p.z }));
    },
  };
}

/** Прогноз двухтельной орбиты: путь второго тела относительно первого — коническое сечение. */
export function conic(orbit, points = 160) {
  const { eVec, e, normal, periapsis } = orbit;
  if (!eVec || !(norm(normal) > 0) || !(periapsis > 0)) return [];
  const p = periapsis * (1 + e);
  const X =
    e > 1e-9
      ? scale(eVec, 1 / e)
      : (() => {
          const t = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0],
            u = cross(normal, t);
          return scale(u, 1 / norm(u));
        })();
  const Y = cross(normal, X);
  const limit = e < 1 ? Math.PI : Math.acos(-1 / e) * 0.97;
  const out = [];
  for (let i = 0; i <= points; i++) {
    const a = -limit + (2 * limit * i) / points,
      r = p / (1 + e * Math.cos(a));
    out.push(add(scale(X, r * Math.cos(a)), scale(Y, r * Math.sin(a))));
  }
  return out;
}
export const distance = (a, b) => norm(sub(a, b));
