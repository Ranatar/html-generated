// Событийный мир на сцене: узлы, связи, сетка объёма, кривая вероятности. Координаты — от −1 до 1, камера не участвует.
const FONT = '"Segoe UI",system-ui,sans-serif',
  INK = '#e8ebf2',
  GROUPS = ['#66b7dd', '#e0ad4f', '#9fca72', '#e57a62', '#b995e6', '#e9a3c0', '#6fd0b4', '#c9c3ad'];
const mix = k => `rgba(224,173,79,${(0.12 + 0.88 * Math.max(0, Math.min(1, k))).toFixed(3)})`;

/** @returns список мест для выбора: [{id, x, y, R, z}] */
export function drawNet(g, W, H, net, { selected, labels = true, pick = [] }) {
  const s = Math.min(W, H) * 0.4,
    wide = Math.min(W * 0.4, s * 1.55),
    cx = W / 2,
    cy = H / 2 - 8,
    P = x => [cx + x[0] * wide, cy + x[1] * s],
    at = new Map(net.nodes.map(n => [n.id, P(n.x)])),
    hits = [],
    big = net.nodes.length > 40 ? 0.6 : 1;
  const text = (t, x, y, color = 'rgba(215,221,234,.85)', size = 13) => {
    g.fillStyle = color;
    g.font = `${size}px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(t, x, y);
  };
  if (net.grid) return drawGrid(g, W, H, net.grid, pick, text);
  if (net.curve?.length) drawCurve(g, W, H, net, text);
  for (const q of net.links) {
    const a = at.get(q.a),
      b = at.get(q.b);
    if (!a || !b) continue;
    g.strokeStyle = `rgba(150,175,220,${(0.18 + 0.72 * q.w).toFixed(3)})`;
    g.lineWidth = 0.8 + 3.2 * q.w;
    g.setLineDash(q.dash ? [5, 5] : []);
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
    g.setLineDash([]);
    if (q.load) text(`${q.load} бит`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, '#f0dca0', 12);
  }
  for (const n of net.nodes) {
    const [x, y] = at.get(n.id),
      R = (10 + 14 * n.size) * big,
      c = n.group === null || n.group === undefined ? '#8b97ad' : GROUPS[n.group % GROUPS.length];
    g.beginPath();
    g.arc(x, y, R, 0, 7);
    g.fillStyle = '#0d1727';
    g.fill();
    g.fillStyle = mix(n.fill);
    g.beginPath();
    g.arc(x, y, R * Math.sqrt(Math.max(0.02, Math.min(1, n.fill))), 0, 7);
    g.fill();
    g.strokeStyle = c;
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(x, y, R, 0, 7);
    g.stroke();
    if (n.id === selected || pick.includes(n.id)) {
      g.strokeStyle = INK;
      g.lineWidth = 1.4;
      g.setLineDash(pick.includes(n.id) ? [3, 3] : []);
      g.beginPath();
      g.arc(x, y, R + 6, 0, 7);
      g.stroke();
      g.setLineDash([]);
    }
    if (labels && (net.nodes.length <= 30 || n.id === selected))
      text(n.name.length > 22 ? n.name.slice(0, 21) + '…' : n.name, x, y + R + 16, n.id === selected ? INK : undefined);
    if (n.mark) text(n.mark, x, y - R - 7, '#f0dca0', 12);
    hits.push({ id: n.id, x, y, R, z: 0, flat: true });
  }
  return hits;
}
/** Объём: метки, граница и то, что восстанавливается по записи. Ячейка — тоже выбираемое место. */
function drawGrid(g, W, H, q, pick, text) {
  const two = W > 620,
    side = Math.min((two ? W / 2 : W) * 0.8, H * 0.66) / Math.max(q.width, q.height),
    hits = [],
    edge = new Set(q.border),
    cell = (ox, oy, marks, other, real) => {
      for (let i = 0; i < q.width * q.height; i++) {
        const x = ox + (i % q.width) * side,
          y = oy + Math.floor(i / q.width) * side,
          on = marks.includes(i),
          wrong = on !== other.includes(i);
        g.fillStyle = on
          ? wrong && !real
            ? '#e57a62'
            : '#e0ad4f'
          : edge.has(i)
            ? 'rgba(102,183,221,.2)'
            : 'rgba(120,146,190,.07)';
        g.fillRect(x + 1, y + 1, side - 2, side - 2);
        if (wrong && (real ? !two : !on)) {
          g.strokeStyle = '#e57a62';
          g.lineWidth = 2;
          g.setLineDash([3, 3]);
          g.strokeRect(x + 3, y + 3, side - 6, side - 6);
          g.setLineDash([]);
        }
        if (real) {
          hits.push({ id: 'cell' + i, x: x + side / 2, y: y + side / 2, R: side / 2, z: 0, flat: true });
          if (pick.includes('cell' + i)) {
            g.strokeStyle = '#e8ebf2';
            g.lineWidth = 2;
            g.strokeRect(x + 2, y + 2, side - 4, side - 4);
          }
        }
      }
    };
  const top = H / 2 - (q.height * side) / 2,
    w = q.width * side;
  cell((two ? W / 4 : W / 2) - w / 2, top, q.marks, q.restored, true);
  text(two ? 'Объём. Голубым — граница' : 'Объём. Пунктиром — где запись ошибается', two ? W / 4 : W / 2, top - 12);
  if (two) {
    cell((3 * W) / 4 - w / 2, top, q.restored, q.marks, false);
    text('Что восстановлено по записи', (3 * W) / 4, top - 12);
  }
  return hits;
}
/** Вероятность и доля ансамбля: линия — закон, точки — опрос. */
function drawCurve(g, W, H, net, text) {
  const colors = ['#e0ad4f', '#66b7dd', '#9fca72', '#e57a62'],
    L = W * 0.1,
    T = H * 0.68,
    h = H * 0.2,
    w = W * 0.8,
    ts = net.curve.map(c => c.t),
    t0 = Math.min(...ts),
    t1 = Math.max(t0 + 1e-9, ...ts);
  g.strokeStyle = 'rgba(120,146,190,.35)';
  g.lineWidth = 1;
  g.strokeRect(L, T, w, h);
  text('Доля на втором уровне: линия — sin²(ΔE·t/2ℏ), точки — ансамбль', W / 2, T - 8, undefined, 12);
  net.nodes.forEach((n, k) => {
    const own = net.curve.filter(c => c.node === n.id);
    g.strokeStyle = g.fillStyle = colors[k % 4];
    g.lineWidth = 1.6;
    g.beginPath();
    own.forEach((c, i) => {
      const x = L + (w * (c.t - t0)) / (t1 - t0),
        y = T + h * (1 - c.chance);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
    for (const c of own) {
      g.beginPath();
      g.arc(L + (w * (c.t - t0)) / (t1 - t0), T + h * (1 - c.share), 2, 0, 7);
      g.fill();
    }
  });
}
/** Небо глазами группы: то, что есть в её архиве. Расположение условное: мест группа не знает. */
export const innerSky = q => ({
  nodes: [
    {
      id: 'self',
      name: q.name,
      x: [0, 0],
      size: 1,
      fill: q.alive ? Math.min(1, q.people / 1000) : 0,
      group: 0,
      mark: 'мы',
      note: '',
    },
    ...[...q.sky, ...(q.groups ?? [])].map((s, i, all) => ({
      id: s.id,
      name: s.name,
      x: [0.85 * Math.cos((2 * Math.PI * i) / all.length - 1.2), 0.85 * Math.sin((2 * Math.PI * i) / all.length - 1.2)],
      size: 0.5,
      fill: s.last ? Math.exp(-s.last.age / 10) : 0,
      group: { star: 1, planet: 2, home: 2, group: 0 }[s.kind],
      mark: null,
      note: '',
    })),
  ],
  links: (q.groups ?? []).map(s => ({ a: 'self', b: s.id, w: 0.4, dash: true })),
});
