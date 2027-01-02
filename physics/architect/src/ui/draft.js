// Новое тело до подтверждения: силуэт, скорость и прогноз. Мир меняется только командой.
import { app, body } from './app.js';
import { KIND_INFO, buildParts } from '../laws/components.js';
import { rotationSpeed } from '../systems/gravity.js';
import { circularVelocity } from '../systems/orbit.js';
import { add, scale, sub, norm, cross, unit } from '../core/vec.js';

/** Опорная точка: тело или центр масс мира. Центр масс ведёт себя как тело со всей массой мира. */
export function anchorOf() {
  const d = app.draft,
    f = app.frame;
  return body(d.anchor) ?? { id: 'center', x: f.balance.center, v: f.balance.drift, m: f.balance.mass, r: 0 };
}
export function draftBody() {
  const d = app.draft,
    p = app.frame.params,
    a = anchorOf(),
    tracer = d.m === 0 && ['body', 'planet', 'moon'].includes(d.kind);
  const src = {
    kind: d.kind,
    name: d.name || `${KIND_INFO[d.kind].title} ${app.frame.total + 1}`,
    m: d.m,
    r: d.r,
    x: d.x,
    tracer,
  };
  const full = { ...src, ...buildParts(d.kind, d.parts ?? {}, { m: d.m }) };
  if (full.galaxy) {
    const g = full.galaxy;
    full.m = g.stars + g.gas + g.halo + g.core;
  }
  const rel = sub(d.x, a.x),
    R = norm(rel);
  let v = [0, 0, 0];
  if (d.motion === 'custom') v = d.v;
  else if (d.motion === 'rest') v = a.v;
  else if (p.G > 0 && R > 0) {
    // наклон поворачивает плоскость орбиты вокруг линии «опорное тело — новое тело»
    const t = ((d.tilt ?? 0) * Math.PI) / 180,
      e = unit(rel),
      flat = unit(cross(Math.abs(e[2]) > 0.999 ? [1, 0, 0] : [0, 0, 1], e)),
      up = cross(e, flat),
      dir = add(scale(flat, Math.cos(t)), scale(up, Math.sin(t)));
    const extended = a.galaxy || a.halo || a.cloud,
      speed = extended ? rotationSpeed(a, R, p.G) : norm(sub(circularVelocity(a, full, p.G, p.epsilon), a.v));
    v = add(a.v, scale(dir, d.back ? -speed : speed));
  }
  return { ...full, v };
}
