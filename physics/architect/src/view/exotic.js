// Формы на других носителях и вложенные миры на сцене: ореол узла, нити сети, контур роя, малый мир у своего хоста.
const SHADE = { plasma: '255,170,110', network: '150,215,255', swarm: '190,235,150' };
export function drawExotic(g, camera, d) {
  const at = new Map(d.bodies.map(b => [b.id, b])),
    place = id => {
      const b = at.get(id);
      return b ? camera.project(b.x) : null;
    },
    label = (p, t, c) => {
      if (!d.labels || !p) return;
      g.fillStyle = c;
      g.font = '12px "Segoe UI",system-ui,sans-serif';
      g.textAlign = 'center';
      g.fillText(t, p.x, p.y);
    };
  const inStar = new Map();
  for (const f of d.forms ?? []) {
    const c = SHADE[f.kind],
      a = 0.25 + 0.65 * f.order,
      pts = (f.places ?? []).map(x => camera.project(x)).filter(Boolean);
    if (!pts.length) continue;
    g.save();
    g.lineWidth = 1.5;
    if (!f.stable) g.setLineDash([3, 4]);
    if (f.kind === 'plasma') {
      const k = inStar.get(f.nodes[0]) ?? 0;
      inStar.set(f.nodes[0], k + 1);
      const p = pts[0],
        R = 16 + 5 * k,
        t = d.calm ? 0 : d.t * 1.5 + k;
      g.strokeStyle = `rgba(${c},${a})`;
      g.beginPath();
      g.ellipse(p.x, p.y, R, R * 0.45, t % (2 * Math.PI), 0, 2 * Math.PI);
      g.stroke();
      if (!k) label({ x: p.x, y: p.y + R + 16 }, f.name, `rgba(${c},.95)`);
    }
    if (f.kind === 'network') {
      g.strokeStyle = `rgba(${c},${a})`;
      for (const [u, v] of f.links) {
        const p = place(u),
          q = place(v);
        if (!p || !q) continue;
        const near = at.get(u).x.reduce((s, x, i) => s + (x - at.get(v).x[i]) ** 2, 0) <= d.reach * d.reach;
        g.globalAlpha = near ? 1 : 0.25;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(q.x, q.y);
        g.stroke();
      }
      g.globalAlpha = 1;
      const m = middle(pts);
      label({ x: m.x, y: m.y - 8 }, f.name, `rgba(${c},.95)`);
    }
    if (f.kind === 'swarm') {
      const m = middle(pts),
        R = Math.max(8, ...pts.map(p => Math.hypot(p.x - m.x, p.y - m.y))) + 7;
      g.strokeStyle = `rgba(${c},${a})`;
      g.fillStyle = `rgba(${c},${0.08 * f.order})`;
      g.beginPath();
      g.arc(m.x, m.y, R, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
      label({ x: m.x, y: m.y - R - 6 }, f.name, `rgba(${c},.95)`);
    }
    g.restore();
  }
  // дочерний мир рисуется у своего хоста: настоящие положения его тел в настоящем масштабе между собой
  const shift = new Map();
  for (const s of d.sims ?? []) {
    if (!s.bodies) continue;
    const p = place(s.home);
    if (!p) continue;
    const k = shift.get(s.home) ?? 0;
    shift.set(s.home, k + 1);
    const x = p.x + 34 + 52 * k,
      y = p.y - 34,
      R = 22,
      far = Math.max(1e-9, ...s.bodies.map(b => Math.hypot(b.x[0], b.x[1])));
    g.save();
    g.strokeStyle = s.phase === 'running' ? 'rgba(240,210,140,.9)' : 'rgba(229,122,98,.9)';
    g.lineWidth = 1.2;
    if (s.phase !== 'running') g.setLineDash([3, 3]);
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(x - R * 0.7, y + R * 0.7);
    g.stroke();
    g.fillStyle = 'rgba(10,16,30,.85)';
    g.beginPath();
    g.arc(x, y, R, 0, 2 * Math.PI);
    g.fill();
    g.stroke();
    g.setLineDash([]);
    for (const b of s.bodies) {
      g.fillStyle = b.kind === 'star' ? '#f4d58a' : '#a9c7e8';
      g.beginPath();
      g.arc(x + (b.x[0] / far) * (R - 5), y - (b.x[1] / far) * (R - 5), b.kind === 'star' ? 2.6 : 1.7, 0, 2 * Math.PI);
      g.fill();
    }
    g.restore();
    label({ x, y: y - R - 5 }, s.name, 'rgba(240,210,140,.95)');
  }
}
const middle = pts => ({
  x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
  y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
});
