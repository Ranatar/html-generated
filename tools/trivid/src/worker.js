// Рендер в отдельном потоке: объёмы кэшируются по ключу, кадры считаются по запросу.
import { render } from './core/render.js';
import { makeCamera } from './core/camera.js';

const vols = new Map();
self.onmessage = e => {
  const m = e.data;
  if (m.type === 'vol') { vols.set(m.key, m.vol); if (vols.size > 64) vols.delete(vols.keys().next().value); return; }
  if (m.type === 'render') {
    const v = vols.get(m.key); if (!v) { self.postMessage({ type: 'miss', req: m.req }); return; }
    const t0 = performance.now(), cam = makeCamera({ W: v.W, H: v.H, D: v.D }, m.s, m.angle), out = render(v, cam, m.s, m.palette);
    const msg = { type: 'done', req: m.req, tag: m.tag, W: out.W, H: out.H, rgba: out.rgba, hitI: out.hitI, face: out.face, pid: out.pid, ms: performance.now() - t0 }, tr = [out.rgba.buffer, out.hitI.buffer, out.face.buffer, out.pid.buffer];
    if (out.nrm) { msg.nrm = out.nrm; msg.alb = out.alb; tr.push(out.nrm.buffer, out.alb.buffer); }
    self.postMessage(msg, tr);
  }
};
