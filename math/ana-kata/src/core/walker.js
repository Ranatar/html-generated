// Посетитель дома: ходьба в комнатах с тяготением, полёт в невесомых, переходы по склейкам, лестницы у люков.
// Состояние — в локальных координатах текущей ячейки: глаз p, взгляд fwd, верх up, скорость vel.
// Несомый репер T (для голономии) и стрелка-гироскоп переносятся склейками и не крутятся вместе с посетителем.
import { dot, sub, add, scale, norm, normalize, axpy, cross3, identity, matVec, rotationAngle } from './vecn.js';
import { crossFace, toGlobal } from './manifold.js';
import { passable, localGravity, HALF, DOOR_H } from './rooms.js';
import { rayCapsule } from './trace.js';

export const EYE = 1.6, BODY_R = 0.25, FLOAT_R = 0.3;
const UP = [0, 1, 0];
const projOut = (v, n) => axpy(v, -dot(v, n), n);
const rotAbout = (v, axis, a) => {
  // Родриг
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(scale(v, c), scale(cross3(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
};

export function createWalker(H, inst, start = {}) {
  const W = {
    H, inst,
    cell: start.cell ?? H.byKey.E,
    p: start.p ? start.p.slice() : [0, -HALF + EYE, 0],
    fwd: normalize(start.fwd || [1, 0, 0]),
    up: UP.slice(),
    vel: [0, 0, 0],
    mode: 'walk',
    T: identity(3), refCell: start.cell ?? H.byKey.E,
    arrow: null,          // {v} — несомая стрелка; null — стоит на подставке в Юге
    standDir: inst.info.gyro.dir.slice(), // куда смотрит стрелка на подставке (локально в Юге)
    holdHorizon: false,   // в невесомости держать «верх» вдоль оси комнаты, без крена
    anim: null,           // {kind:'climb'|'align', …}
    auto: null,           // автопилот: список команд
    distance: 0, crossings: 0, lastCross: null,
  };
  W.mode = H.rooms[W.cell].weightless ? 'float' : 'walk';
  return W;
}

export const rightOf = (W) => normalize(cross3(W.fwd, W.up));
export const gravityUp = (W) => { const g = localGravity(W.H, W.cell); return norm(g) > 1e-6 ? normalize(scale(g, -1)) : null; };

// Перенос всего состояния через грань fi.
function cross(W, fi) {
  const x = crossFace(W.H.M, W.cell, fi, W.p, [W.fwd, W.up, W.vel, ...W.T, ...(W.arrow ? [W.arrow.v] : [])]);
  const from = W.cell;
  W.cell = x.cell; W.p = x.p;
  [W.fwd, W.up, W.vel] = x.vecs.slice(0, 3);
  W.T = x.vecs.slice(3, 6);
  if (W.arrow) W.arrow.v = x.vecs[6];
  W.crossings++;
  W.lastCross = { from, to: W.cell };
  return x.entry;
}

function nearestPlaneCheck(c, p) {
  // грань с наибольшим «выходом» точки
  let best = -Infinity, bi = -1;
  c.faces.forEach((f, i) => { const s = dot(f.m, p) - f.h; if (s > best) { best = s; bi = i; } });
  return { s: best, face: bi };
}

// Шаг ходьбы: перемещение d (локальное, горизонтальное) с учётом стен, проёмов, ограждений и столбов.
function walkStep(W, d) {
  const H = W.H;
  let p = add(W.p, d);
  const c = H.M.cells[W.cell];
  // столбы и подставки
  for (const cp of W.inst.caps) {
    if (cp.cell !== W.cell || !(cp.inst === 'cols' || cp.inst === 'gyro')) continue;
    const q = [cp.a[0], p[1], cp.a[2]], dv = [p[0] - q[0], 0, p[2] - q[2]], dd = norm(dv), rr = cp.r + BODY_R;
    if (dd < rr && dd > 1e-9) p = add(p, scale(dv, (rr - dd) / dd));
  }
  // ограждение люка в полу: круг
  const hd = H.rooms[W.cell].hatchDown;
  if (hd) {
    const dx = p[0] - hd.cx, dz = p[2] - hd.cz, dd = Math.hypot(dx, dz), rr = hd.r + 0.05 + BODY_R;
    if (dd < rr) p = dd > 1e-9 ? [hd.cx + dx * rr / dd, p[1], hd.cz + dz * rr / dd] : [hd.cx + rr, p[1], hd.cz];
  }
  // стены: проём или упор
  for (let i = 0; i < c.faces.length; i++) {
    const f = c.faces[i];
    if (Math.abs(f.m[1]) > 0.5) continue; // пол и потолок — отдельно
    const s = dot(f.m, p) - f.h;
    if (s <= -BODY_R) continue;
    const onFace = axpy(p, -s, f.m);
    const foot = [onFace[0], -HALF + 0.05, onFace[2]];
    if (passable(H, W.cell, i, onFace, BODY_R) && passable(H, W.cell, i, foot, 0)) {
      if (s > 0) { W.p = p; cross(W, i); return; }
    } else p = axpy(p, -(s + BODY_R), f.m);
  }
  W.p = p;
}

// Есть ли за что ухватиться: поручень в пределах вытянутой руки или стена рядом.
export function gripNear(W, reach = 0.85) {
  const c = W.H.M.cells[W.cell];
  for (const f of c.faces) if (f.h - dot(f.m, W.p) < 0.6) return 'стена';
  for (const cp of W.inst.caps) {
    if (cp.cell !== W.cell || cp.inst !== 'rail') continue;
    const ab = sub(cp.b, cp.a), t = Math.max(0, Math.min(1, dot(sub(W.p, cp.a), ab) / Math.max(dot(ab, ab), 1e-12)));
    if (norm(sub(W.p, axpy(cp.a, t, ab))) < reach) return 'поручень';
  }
  return null;
}

// Шаг полёта в невесомой комнате.
function floatStep(W, d) {
  const H = W.H, c = H.M.cells[W.cell];
  let p = add(W.p, d);
  for (let i = 0; i < c.faces.length; i++) {
    const f = c.faces[i];
    const s = dot(f.m, p) - f.h;
    if (s <= -FLOAT_R) continue;
    const onFace = axpy(p, -s, f.m);
    if (passable(H, W.cell, i, onFace, FLOAT_R * 0.6)) {
      if (s > 0) { W.p = p; cross(W, i); arrive(W); return; }
    } else {
      p = axpy(p, -(s + FLOAT_R), f.m);
      const vn = dot(W.vel, f.m);
      if (vn > 0) W.vel = axpy(W.vel, -vn, f.m);
    }
  }
  W.p = p;
}

// Прибытие в комнату с тяготением из невесомой: встать у лестницы, лицом к середине комнаты.
function arrive(W) {
  const room = W.H.rooms[W.cell];
  if (room.weightless) { W.mode = 'float'; return; }
  const hd = room.hatchDown;
  const L = hd.ladder;
  // точка у подножия лестницы снаружи люка
  const cx = hd.cx, cz = hd.cz;
  const out = normalize([L.mid[0] - cx, 0, L.mid[1] - cz]);
  const foot = [L.mid[0] + out[0] * 0.55, -HALF + EYE, L.mid[1] + out[2] * 0.55];
  const fromUp = W.up.slice(), fromFwd = W.fwd.slice();
  W.p = foot;
  W.vel = [0, 0, 0];
  W.mode = 'walk';
  const heading = normalize(projOut(scale(foot, -1), UP));
  W.anim = { kind: 'align', t: 0, dur: 0.6, fromUp, fromFwd, toUp: UP.slice(), toFwd: norm(heading) > 0 ? heading : [1, 0, 0] };
}

// Может ли посетитель подняться/спуститься по лестнице здесь.
export function ladderNear(W) {
  if (W.mode !== 'walk') return null;
  const hd = W.H.rooms[W.cell].hatchDown;
  if (!hd) return null;
  const L = hd.ladder;
  const dx = W.p[0] - L.mid[0], dz = W.p[2] - L.mid[1];
  return Math.hypot(dx, dz) < 1.3 ? hd : null;
}
export function climb(W, upward) {
  const room = W.H.rooms[W.cell];
  const h = upward ? room.hatchUp : room.hatchDown;
  if (!h || !ladderNear(W)) return false;
  const c = W.H.M.cells[W.cell];
  const center = [h.cx, h.y, h.cz];
  W.anim = { kind: 'climb', t: 0, dur: 1.4, from: W.p.slice(), to: center, face: h.face, upward, fromFwd: W.fwd.slice() };
  W.mode = 'climb';
  void c;
  return true;
}

// Пошаговое обновление: input = {fx, sx, ux, yaw, pitch, roll, run}.
export function stepWalker(W, input, dt) {
  dt = Math.min(dt, 0.05);
  if (W.auto && W.auto[0] && W.auto[0].climb !== undefined && !W.anim) runAuto(W, input, dt);
  if (W.anim) {
    const a = W.anim;
    a.t += dt;
    const k = Math.min(1, a.t / a.dur), e = k * k * (3 - 2 * k);
    if (a.kind === 'align') {
      W.up = normalize(add(scale(a.fromUp, 1 - e), scale(a.toUp, e)));
      if (norm(W.up) < 1e-6) W.up = a.toUp.slice();
      W.fwd = normalize(projOut(add(scale(a.fromFwd, 1 - e), scale(a.toFwd, e)), W.up));
      if (k >= 1) W.anim = null;
    } else if (a.kind === 'climb') {
      // подход к люку и подъём/спуск к его середине
      W.p = add(scale(a.from, 1 - e), scale(a.to, e));
      if (k >= 1) {
        // сквозь грань
        const inward = a.upward ? [0, 1, 0] : [0, -1, 0];
        W.p = axpy(a.to, 1e-6, inward);
        const entry = cross(W, a.face);
        W.anim = null;
        W.mode = W.H.rooms[W.cell].weightless ? 'float' : 'walk';
        // внутрь новой комнаты — перпендикулярно грани входа, взгляд туда же
        const into = scale(W.H.M.cells[W.cell].faces[entry].m, -1);
        W.p = axpy(W.p, 0.45, into);
        W.vel = scale(into, 0.5);
        if (W.mode === 'float') { const side = normalize(cross3(into, Math.abs(into[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); W.fwd = into; W.up = normalize(cross3(side, into)); }
      }
      return;
    }
  }
  if (W.auto && !(W.auto[0] && W.auto[0].climb !== undefined)) runAuto(W, input, dt);
  const run = input.run ? 2.1 : 1;
  if (W.mode === 'walk') {
    // поворот вокруг местного верха, наклон взгляда — с ограничением
    if (input.yaw) W.fwd = normalize(rotAbout(W.fwd, W.up, -input.yaw));
    if (input.pitch) {
      const r = rightOf(W);
      const nf = normalize(rotAbout(W.fwd, r, input.pitch));
      if (Math.abs(dot(nf, W.up)) < 0.985) W.fwd = nf;
    }
    const heading = normalize(projOut(W.fwd, W.up));
    const r = normalize(cross3(heading, W.up));
    const v = add(scale(heading, (input.fx || 0) * 2.2 * run), scale(r, (input.sx || 0) * 2.2 * run));
    const d = scale(v, dt);
    const n = Math.max(1, Math.ceil(norm(d) / 0.08));
    for (let i = 0; i < n; i++) { walkStep(W, scale(d, 1 / n)); if (W.mode !== 'walk') break; }
    W.distance += norm(d);
    W.p[1] = -HALF + EYE;
  } else if (W.mode === 'float') {
    if (input.yaw) W.fwd = normalize(rotAbout(W.fwd, W.up, -input.yaw));
    if (input.pitch) { const r = rightOf(W); W.fwd = normalize(rotAbout(W.fwd, r, input.pitch)); W.up = normalize(rotAbout(W.up, r, input.pitch)); }
    if (input.roll && !W.holdHorizon) W.up = normalize(rotAbout(W.up, W.fwd, input.roll));
    if (W.holdHorizon && Math.abs(W.fwd[1]) < 0.97) {
      // «держать горизонт»: верх плавно тянется к оси комнаты; голономия остаётся числом в паспорте
      const target = normalize(projOut(UP, W.fwd));
      W.up = normalize(add(W.up, scale(sub(target, W.up), Math.min(1, 4 * dt))));
    }
    W.up = normalize(projOut(W.up, W.fwd));
    const r = rightOf(W);
    const thrust = add(add(scale(W.fwd, input.fx || 0), scale(r, input.sx || 0)), scale(W.up, input.ux || 0));
    // оттолкнуться и затормозить можно только у поручня или стены; в середине комнаты тело летит по инерции
    W.grip = gripNear(W);
    if (W.grip) {
      W.vel = add(W.vel, scale(thrust, 3.5 * run * dt));
      if (!(input.fx || input.sx || input.ux)) W.vel = scale(W.vel, Math.exp(-2.5 * dt));
    }
    const sp = norm(W.vel);
    if (sp > 3.5 * run) W.vel = scale(W.vel, (3.5 * run) / sp);
    const d = scale(W.vel, dt);
    const n = Math.max(1, Math.ceil(norm(d) / 0.08));
    for (let i = 0; i < n; i++) { floatStep(W, scale(d, 1 / n)); if (W.mode !== 'float') break; }
    W.distance += norm(d);
  }
}

// Автопилот: команды {turn: рад} и {walk: м}; выполняются плавно, как обычная ходьба.
function runAuto(W, input, dt) {
  const cmd = W.auto[0];
  if (!cmd) { W.auto = null; return; }
  if (cmd.climb !== undefined) {
    if (!cmd.started) { cmd.started = true; if (!climb(W, cmd.climb === 'up')) W.auto.shift(); }
    else if (!W.anim) W.auto.shift();
    return;
  }
  if (cmd.fly !== undefined) {
    if (W.mode !== 'float') { W.auto.shift(); return; }
    input.fx = 1; cmd.fly -= dt;
    if (cmd.fly <= 0) W.auto.shift();
    return;
  }
  if (cmd.wait !== undefined) { cmd.wait -= dt; if (cmd.wait <= 0) W.auto.shift(); input.fx = 0; input.sx = 0; return; }
  if (cmd.turn !== undefined) {
    const step = Math.sign(cmd.turn) * Math.min(Math.abs(cmd.turn), 1.6 * dt);
    W.fwd = normalize(rotAbout(W.fwd, W.up, step));
    cmd.turn -= step;
    if (Math.abs(cmd.turn) < 1e-9) W.auto.shift();
  } else if (cmd.walk !== undefined) {
    const step = Math.min(cmd.walk, 1.6 * dt);
    const heading = normalize(projOut(W.fwd, W.up));
    const n = Math.max(1, Math.ceil(step / 0.05));
    for (let i = 0; i < n; i++) walkStep(W, scale(heading, step / n));
    W.p[1] = -HALF + EYE;
    W.distance += step;
    cmd.walk -= step;
    if (cmd.walk < 1e-9) W.auto.shift();
  } else W.auto.shift();
  input.fx = 0; input.sx = 0;
}

// Голономия несомого репера: угол поворота, если посетитель снова в исходной комнате.
export function holonomy(W) {
  if (W.cell !== W.refCell) return null;
  return rotationAngle(W.T);
}
export function resetFrame(W) { W.T = identity(3); W.refCell = W.cell; W.distance = 0; W.crossings = 0; }

// Взять/поставить стрелку-гироскоп.
export function toggleArrow(W) {
  const g = W.inst.info.gyro;
  if (W.arrow) {
    if (W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6) { W.arrowAngle = angleToStand(W); W.standDir = normalize(projOut(W.arrow.v, UP)); W.arrow = null; return 'put'; }
    return 'far';
  }
  if (W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6) { W.arrow = { v: W.standDir.slice() }; return 'take'; }
  return 'far';
}
// Угол стрелки относительно исходного направления на подставке (если в Юге).
export function angleToStand(W) {
  const g = W.inst.info.gyro;
  if (!W.arrow || W.cell !== g.cell) return null;
  const a = normalize(projOut(W.arrow.v, UP)), b = g.dir;
  return Math.atan2(dot(cross3(b, a), UP), dot(a, b));
}

// Камера и тело для отрисовки.
export function cameraOf(W) {
  return { cell: W.cell, pos: W.p.slice(), fwd: W.fwd.slice(), up: normalize(projOut(W.up, W.fwd)), right: rightOf(W) };
}
export function avatarOf(W) {
  const up = W.mode === 'float' ? W.up : UP;
  const heading = normalize(projOut(W.fwd, up));
  return { cell: W.cell, feet: axpy(W.p, -EYE, up), up, fwd: norm(heading) > 0 ? heading : W.fwd };
}
export const globalPos = (W) => toGlobal(W.H.M, W.cell, W.p);
export { DOOR_H, rayCapsule, matVec };
