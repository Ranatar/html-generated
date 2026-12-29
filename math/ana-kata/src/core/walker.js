// Посетитель дома при любом тяготении. Состояние — в локальных координатах текущей ячейки: глаз p, взгляд fwd,
// верх up, скорость vel, скорость скольжения slide. Несомый репер T (для голономии) и стрелка-гироскоп
// переносятся склейками и не крутятся вместе с посетителем.
//
// Режимы: walk — стоит или скользит на опорной грани (той, в которую давит касательное тяготение);
// float — в воздухе: падает под тяготением или парит в невесомости (толкаться можно только у опоры);
// climb — на лестнице. Опорная грань может оказаться стеной; если под ногами проём — посетитель падает в него.
import { dot, sub, add, scale, norm, normalize, axpy, cross3, identity, matVec, rotationAngle } from './vecn.js';
import { crossFace, toGlobal } from './manifold.js';
import { passable, HALF, DOOR_H } from './rooms.js';
import { support, slideAccel } from './gravity.js';
import { rayCapsule } from './trace.js';

export const EYE = 1.6, BODY_R = 0.25, FLOAT_R = 0.3;
const UP = [0, 1, 0];                      // архитектурный верх: вдоль него стоят лестницы и столбы
const SOLID = new Set(['cols', 'gyro', 'rail', 'ladder']);
const projOut = (v, n) => axpy(v, -dot(v, n), n);
const rotAbout = (v, axis, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(scale(v, c), scale(cross3(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
};
const angleBetween = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(normalize(a), normalize(b)))));
const anyPerp = (v) => normalize(projOut(Math.abs(v[1]) < 0.9 ? UP : [1, 0, 0], v));

// Ближайшие точки двух отрезков.
function segSeg(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  if (a < 1e-12 && e < 1e-12) { s = 0; t = 0; } else if (a < 1e-12) { s = 0; t = Math.max(0, Math.min(1, f / e)); } else {
    const c = dot(d1, r);
    if (e < 1e-12) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else {
      const b = dot(d1, d2), den = a * e - b * b;
      s = den > 1e-12 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); } else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
    }
  }
  const c1 = axpy(p1, s, d1), c2 = axpy(p2, t, d2);
  return { d: norm(sub(c1, c2)), c1, c2 };
}

export function createWalker(H, inst, start = {}) {
  const W = {
    H, inst,
    cell: start.cell ?? H.byKey.E,
    p: start.p ? start.p.slice() : [0, -HALF + EYE, 0],
    fwd: normalize(start.fwd || [1, 0, 0]),
    up: UP.slice(),
    vel: [0, 0, 0], slide: [0, 0, 0],
    mode: 'walk', sup: -1, state: '', S: null,
    T: identity(3), refCell: start.cell ?? H.byKey.E,
    arrow: null,          // {v} — несомая стрелка; null — стоит на подставке в Юге
    standDir: inst.info.gyro ? inst.info.gyro.dir.slice() : [1, 0, 0], // куда смотрит стрелка на подставке (локально в Юге)
    holdHorizon: false,   // в невесомости держать «верх» вдоль оси комнаты, без крена
    anim: null,           // {kind:'climb'|'align', …}
    auto: null,           // автопилот: список команд
    distance: 0, crossings: 0, lastCross: null, lastEntry: -1, grip: null,
  };
  settle(W, true);
  return W;
}

export const rightOf = (W) => normalize(cross3(W.fwd, W.up));
export const gravityUp = (W) => { const S = support(W.H.M, W.cell, W.H.g); return S.weightless ? null : S.up; };
const footOf = (W) => axpy(W.p, -EYE, W.up);

// Встать на опору, если стопа на ней (при создании — сразу выпрямившись); иначе — в воздух.
function settle(W, init = false) {
  const S = support(W.H.M, W.cell, W.H.g);
  W.S = S;
  if (S.weightless) { W.mode = 'float'; W.sup = -1; W.state = 'парит'; return; }
  const f = W.H.M.cells[W.cell].faces[S.face];
  let foot = footOf(W);
  if (init) {
    // при создании стопа — под глазом по текущему верху; затем тело выпрямляется против тяготения
    W.up = S.up.slice();
    W.fwd = norm(projOut(W.fwd, W.up)) > 1e-6 ? normalize(projOut(W.fwd, W.up)) : anyPerp(W.up);
    if (Math.abs(f.h - dot(f.m, foot)) >= 0.03) foot = footOf(W);
  }
  const gap = f.h - dot(f.m, foot);
  // только что перешагнул порог, а пол соседа сходится с гранью входа на одном ребре (излом у порога):
  // стопа у самого ребра, и до нового пола — доли метра; ставим её на него, а не роняем
  const ent = !init && W.lastEntry >= 0 ? W.H.M.cells[W.cell].faces[W.lastEntry] : null;
  const kink = ent && ent !== f && ent.vertIds.filter((v) => f.vertIds.includes(v)).length >= 2;
  if ((Math.abs(gap) < 0.03 || (kink && Math.abs(gap) < 0.15)) && !overHole(W, S.face, foot)) {
    W.mode = 'walk'; W.sup = S.face;
    let ft = axpy(foot, gap, f.m);
    if (kink && Math.abs(gap) > 1e-6) {
      // на новом полу стопа должна остаться по эту сторону грани входа, иначе следующий шаг вернёт назад
      const over = dot(ent.m, ft) - ent.h + 0.03;
      if (over > 0) { const inward = normalize(projOut(scale(ent.m, -1), f.m)), k = -dot(ent.m, inward); if (k > 1e-6) ft = axpy(ft, over / k, inward); }
    }
    W.p = axpy(ft, EYE, W.up);
  } else { W.mode = 'float'; W.sup = -1; W.state = 'падает'; }
}
// Стоит ли стопа над проёмом опорной грани (центр тела дальше 0,15 м от края отверстия).
function overHole(W, fi, foot) {
  const f = W.H.M.cells[W.cell].faces[fi];
  return passable(W.H, W.cell, fi, axpy(foot, f.h - dot(f.m, foot), f.m), 0.15);
}

// Плавное выравнивание верха к цели (длительность — по углу).
function alignTo(W, toUp) {
  const ang = angleBetween(W.up, toUp);
  if (ang < 1e-4) { if (!W.anim) W.up = normalize(toUp); return; }
  if (W.anim && (W.anim.kind === 'climb' || (W.anim.kind === 'align' && angleBetween(W.anim.toUp, toUp) < 1e-4))) return;
  const tf = projOut(W.fwd, toUp);
  W.anim = { kind: 'align', t: 0, dur: 0.6 * Math.min(1.6, Math.max(0.5, ang / (Math.PI / 2))), fromUp: W.up.slice(), fromFwd: W.fwd.slice(), toUp: normalize(toUp), toFwd: norm(tf) > 1e-6 ? normalize(tf) : anyPerp(toUp) };
}

// Перенос всего состояния через грань fi.
function cross(W, fi) {
  const al = W.anim && W.anim.kind === 'align';
  const x = crossFace(W.H.M, W.cell, fi, W.p, [W.fwd, W.up, W.vel, W.slide, ...W.T, ...(W.arrow ? [W.arrow.v] : []), ...(al ? [W.anim.fromUp, W.anim.fromFwd, W.anim.toUp, W.anim.toFwd] : [])]);
  const from = W.cell;
  W.cell = x.cell; W.p = x.p;
  [W.fwd, W.up, W.vel, W.slide] = x.vecs.slice(0, 4);
  W.T = x.vecs.slice(4, 7);
  let k = 7;
  if (W.arrow) W.arrow.v = x.vecs[k++];
  if (al) [W.anim.fromUp, W.anim.fromFwd, W.anim.toUp, W.anim.toFwd] = x.vecs.slice(k, k + 4);
  W.crossings++;
  W.lastCross = { from, to: W.cell };
  W.lastEntry = x.entry;
  return x.entry;
}

// Шаг по опорной грани: перемещение стопы d (в плоскости грани) с учётом стен, проёмов и твёрдых тел.
function walkMove(W, d) {
  const H = W.H, c = H.M.cells[W.cell], sf = c.faces[W.sup];
  let foot = add(footOf(W), d);
  // тело стоит по местному тяготению сразу, даже пока взгляд ещё выравнивается после излома у порога
  const bu = W.S && !W.S.weightless ? W.S.up : W.up;
  // твёрдые тела: столбы, подставка стрелки, ограждения и лестницы — капсула тела против капсулы предмета
  for (const cp of W.inst.caps) {
    if (cp.cell !== W.cell || !SOLID.has(cp.inst)) continue;
    const q = segSeg(axpy(foot, 0.05, bu), axpy(foot, EYE, bu), cp.a, cp.b), rr = cp.r + BODY_R;
    if (q.d >= rr) continue;
    let n = projOut(sub(q.c1, q.c2), sf.m);
    if (norm(n) < 1e-9) n = projOut(sub(foot, cp.a), sf.m);
    if (norm(n) < 1e-9) continue;
    foot = axpy(foot, rr - q.d, normalize(n));
    (W.contacts || (W.contacts = [])).push(scale(normalize(n), -1));
  }
  // стены: проём или упор
  for (let i = 0; i < c.faces.length; i++) {
    if (i === W.sup) continue;
    const f = c.faces[i];
    const eye = axpy(foot, EYE, bu), mid = axpy(foot, EYE / 2, bu);
    const sF = dot(f.m, foot) - f.h, sE = dot(f.m, eye) - f.h, s = Math.max(sF, sE);
    if (s <= -BODY_R) continue;
    const onE = axpy(eye, -sE, f.m);
    const lift = projOut(bu, f.m);
    const onF = axpy(axpy(foot, -sF, f.m), 0.05, norm(lift) > 1e-9 ? normalize(lift) : lift);
    if (passable(H, W.cell, i, onE, BODY_R) && passable(H, W.cell, i, onF, 0)) {
      // порог у самого пола (грань делит ребро с опорой): переходим, когда грань пересекла стопа —
      // тогда до пола соседа за изломом считанные сантиметры; иначе — когда середина тела
      const atFloor = f.vertIds.filter((v) => sf.vertIds.includes(v)).length >= 2;
      if ((atFloor ? sF : dot(f.m, mid) - f.h) > 0) { W.p = axpy(foot, EYE, W.up); cross(W, i); return 'crossed'; }
    } else { foot = axpy(foot, -(s + BODY_R), f.m); (W.contacts || (W.contacts = [])).push(f.m); }
  }
  // стопа — на опорной плоскости
  foot = axpy(foot, sf.h - dot(sf.m, foot), sf.m);
  W.p = axpy(foot, EYE, W.up);
  if (overHole(W, W.sup, foot)) { W.mode = 'float'; W.sup = -1; W.state = 'падает'; return 'fell'; }
  return null;
}

// Шаг в воздухе: тело — шар у глаза; при тяготении стопа приземляется на опорную грань.
function floatMove(W, d) {
  const H = W.H, c = H.M.cells[W.cell];
  let p = add(W.p, d);
  for (let i = 0; i < c.faces.length; i++) {
    const f = c.faces[i];
    const s = dot(f.m, p) - f.h;
    if (s <= -FLOAT_R) continue;
    const onFace = axpy(p, -s, f.m);
    if (passable(H, W.cell, i, onFace, FLOAT_R * 0.6)) {
      if (s > 0) { W.p = p; cross(W, i); arrive(W); return 'crossed'; }
    } else {
      p = axpy(p, -(s + FLOAT_R), f.m);
      const vn = dot(W.vel, f.m);
      if (vn > 0) W.vel = axpy(W.vel, -vn, f.m);
    }
  }
  W.p = p;
  // приземление
  const S = support(H.M, W.cell, H.g);
  if (!S.weightless) {
    const f = c.faces[S.face], foot = footOf(W), sF = dot(f.m, foot) - f.h;
    if (sF >= 0 && !overHole(W, S.face, foot)) {
      W.mode = 'walk'; W.sup = S.face; W.S = S; W.state = 'стоит';
      W.slide = projOut(W.vel, f.m); W.vel = [0, 0, 0];
      W.p = axpy(axpy(foot, -sF, f.m), EYE, W.up);
      return 'landed';
    }
  }
  return null;
}

// Вход в комнату из воздуха. Вошёл снизу сквозь люк своего пола — хватаешься за край и встаёшь рядом с люком
// (у тессеракта — у подножия лестницы). Влетел сверху и падал бы прямо в люк пола — тоже встаёшь рядом.
// Иначе — летишь дальше под тяготением.
function arrive(W) {
  const room = W.H.rooms[W.cell];
  const S = support(W.H.M, W.cell, W.H.g);
  W.S = S;
  if (S.weightless) { W.mode = 'float'; W.state = 'парит'; return; }
  const fh = room.floorHatch;
  const ok = fh && room.floor === S.face && slideAccel(S, W.H.frictionDeg) === 0;
  let beside = false;
  if (ok) {
    if (W.lastEntry === fh.face) beside = true;
    else {
      // куда упадёшь: проекция вдоль верха комнаты на пол
      const f = W.H.M.cells[W.cell].faces[fh.face], Y = [0, 1, 0], ky = dot(f.m, Y);
      if (ky < -1e-6) { const q = axpy(W.p, -(dot(f.m, W.p) - f.h) / ky, Y); if (norm(sub(q, fh.c)) < fh.r + 0.35) beside = true; }
    }
  }
  if (!beside) { W.mode = 'float'; W.state = 'падает'; return; }
  const f = W.H.M.cells[W.cell].faces[fh.face];
  // рядом с люком — в сторону середины пола (у тессеракта там лестница)
  let dir = projOut(sub(f.center, fh.c), f.m);
  if (norm(dir) < 1e-6) dir = room.ladders[0] ? projOut(sub(room.ladders[0].foot, fh.c), f.m) : anyPerp(f.m);
  dir = normalize(dir);
  const foot = axpy(fh.c, fh.r + 0.6, dir);
  const fromUp = W.up.slice(), fromFwd = W.fwd.slice();
  W.p = axpy(foot, EYE, fromUp); // выравнивание ниже держит стопу на месте и выпрямляет тело
  W.vel = [0, 0, 0]; W.slide = [0, 0, 0];
  W.mode = 'walk'; W.sup = S.face; W.state = 'стоит';
  const heading = normalize(projOut(scale(foot, -1), S.up));
  W.anim = { kind: 'align', t: 0, dur: 0.6, fromUp, fromFwd, toUp: S.up.slice(), toFwd: norm(heading) > 0 ? heading : anyPerp(S.up) };
}

const horiz = (a, b) => { const d = sub(a, b); return Math.hypot(d[0], d[2]); };
// Лестница рядом: стоишь на полу комнаты (на скользком — только у лестницы ямы), до её подножия меньше 1,3 м.
export function ladderNear(W) {
  if (W.mode !== 'walk') return null;
  const room = W.H.rooms[W.cell];
  if (room.floor < 0 || W.sup !== room.floor) return null;
  const sliding = slideAccel(W.S || support(W.H.M, W.cell, W.H.g), W.H.frictionDeg) > 0;
  for (const L of room.ladders) {
    if (sliding && !L.pit) continue;
    if (horiz(W.p, L.foot) < (L.pit ? 1.6 : 1.3)) return L;
    // яма с горизонтальным нижним краем: где бы вдоль него ни остановился — лестница рядом
    if (L.pitEdge) { const foot = footOf(W), [a, b] = L.pitEdge, ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(foot, a), ab) / dot(ab, ab))); if (norm(sub(foot, axpy(a, t, ab))) < 1.0) return L; }
  }
  return null;
}
// Лестница вниз: у окна, к которому снизу подходит лестница (стоишь под ним, ближе 1,3 м).
export function ladderDownNear(W) {
  if (W.mode !== 'walk') return null;
  const room = W.H.rooms[W.cell];
  if (!room.laddersDown || room.floor < 0 || W.sup !== room.floor) return null;
  for (const D of room.laddersDown) if (horiz(W.p, D.stand) < 1.3) return D;
  return null;
}
// Люк в полу рядом: можно спуститься (C).
export function hatchNear(W) {
  if (W.mode !== 'walk') return null;
  const room = W.H.rooms[W.cell], fh = room.floorHatch;
  if (!fh || W.sup !== fh.face) return null;
  return horiz(W.p, fh.c) < fh.r + 1.3 ? fh : null;
}
export function climb(W, upward) {
  if (upward) {
    const L = ladderNear(W);
    if (!L) return false;
    W.anim = { kind: 'climb', t: 0, dur: 1.4 * Math.max(0.6, L.len / 4), from: W.p.slice(), to: (L.disc || L.top).slice(), face: L.face, upward: true, fromFwd: W.fwd.slice() };
  } else {
    // и люк, и лестница вниз рядом — что ближе
    let fh = hatchNear(W), D = ladderDownNear(W);
    if (fh && D) { if (horiz(W.p, D.stand) < horiz(W.p, fh.c) - fh.r) fh = null; else D = null; }
    if (!fh && !D) return false;
    if (fh) W.anim = { kind: 'climb', t: 0, dur: 1.4, from: W.p.slice(), to: fh.c.slice(), face: fh.face, upward: false, fromFwd: W.fwd.slice() };
    else W.anim = { kind: 'climb', t: 0, dur: 1.4 * Math.max(0.6, D.len / 4), from: W.p.slice(), to: D.at.slice(), face: D.face, upward: false, fromFwd: W.fwd.slice(), toFoot: D.foot };
  }
  W.mode = 'climb';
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
      const foot = W.mode === 'walk' ? footOf(W) : null;
      W.up = normalize(add(scale(a.fromUp, 1 - e), scale(a.toUp, e)));
      if (norm(W.up) < 1e-6) W.up = a.toUp.slice();
      const nf = projOut(add(scale(a.fromFwd, 1 - e), scale(a.toFwd, e)), W.up);
      if (norm(nf) > 1e-6) W.fwd = normalize(nf);
      if (k >= 1) { W.anim = null; W.up = a.toUp.slice(); W.fwd = normalize(projOut(W.fwd, W.up)); }
      if (foot) W.p = axpy(foot, EYE, W.up); // стопа на месте, тело выпрямляется
    } else if (a.kind === 'climb') {
      W.p = add(scale(a.from, 1 - e), scale(a.to, e));
      if (k >= 1) {
        // чуть за грань — по её нормали — и через неё
        W.p = axpy(a.to, 1e-6, W.H.M.cells[W.cell].faces[a.face].m);
        const entry = cross(W, a.face);
        W.anim = null;
        if (a.toFoot) {
          // слез по лестнице: стоишь у её подножия, лицом к ней
          const S = support(W.H.M, W.cell, W.H.g);
          W.S = S; W.vel = [0, 0, 0]; W.slide = [0, 0, 0];
          const toC = normalize(projOut(scale(a.toFoot, -1), S.up));
          const foot = axpy(a.toFoot, 0.55, norm(toC) > 1e-6 ? toC : anyPerp(S.up));
          W.up = S.up.slice(); W.p = axpy(foot, EYE, W.up);
          const fw = projOut(sub(a.toFoot, foot), W.up); W.fwd = norm(fw) > 1e-6 ? normalize(fw) : anyPerp(W.up);
          W.mode = 'walk'; W.sup = S.face; W.state = 'стоит';
          return;
        }
        // внутрь новой комнаты — перпендикулярно грани входа, взгляд туда же
        const into = scale(W.H.M.cells[W.cell].faces[entry].m, -1);
        W.p = axpy(W.p, 0.45, into);
        W.vel = scale(into, 0.5); W.slide = [0, 0, 0];
        W.mode = 'float'; W.sup = -1;
        const S = support(W.H.M, W.cell, W.H.g);
        W.S = S; W.state = S.weightless ? 'парит' : 'падает';
        const side = normalize(cross3(into, Math.abs(into[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        W.fwd = into; W.up = normalize(cross3(side, into));
        if (!S.weightless) { W.p = axpy(W.p, -0.45, into); arrive(W); }
      }
      return;
    }
  }
  if (W.auto && !(W.auto[0] && W.auto[0].climb !== undefined)) runAuto(W, input, dt);
  const run = input.run ? 2.1 : 1;
  if (W.mode === 'walk') walkFrame(W, input, dt, run);
  else if (W.mode === 'float') floatFrame(W, input, dt, run);
}

function look(W, input) {
  if (input.yaw) W.fwd = normalize(rotAbout(W.fwd, W.up, -input.yaw));
  if (input.pitch) {
    const nf = normalize(rotAbout(W.fwd, rightOf(W), input.pitch));
    if (Math.abs(dot(nf, W.up)) < 0.985) W.fwd = nf;
  }
}

// Направления шага в плоскости опоры: «вперёд» по взгляду и «вправо».
function planeAxes(W) {
  const m = W.H.M.cells[W.cell].faces[W.sup].m;
  let h0 = projOut(W.fwd, W.up);
  if (norm(h0) < 1e-6) h0 = projOut(W.fwd, m);
  const hp = normalize(projOut(h0, m));
  const r = normalize(projOut(cross3(h0, W.up), m));
  return { hp, r, m };
}

function walkFrame(W, input, dt, run) {
  const H = W.H;
  const S = support(H.M, W.cell, H.g);
  W.S = S;
  // тяготение повернули (или другая комната): опора прежняя? иначе — в воздух
  if (S.weightless || S.face !== W.sup) {
    settle(W);
    if (W.mode !== 'walk') { W.vel = add(W.vel, W.slide); W.slide = [0, 0, 0]; return; }
  }
  alignTo(W, S.up);
  look(W, input);
  const { hp, r, m } = planeAxes(W);
  const v = add(scale(hp, (input.fx || 0) * 2.2 * run), scale(r, (input.sx || 0) * 2.2 * run));
  const a = slideAccel(S, W.H.frictionDeg);
  if (a > 0 && S.downhill) {
    W.slide = projOut(axpy(W.slide, a * dt, S.downhill), m);
    const sp = norm(W.slide); if (sp > 8) W.slide = scale(W.slide, 8 / sp);
    W.state = 'скользит';
  } else { W.slide = [0, 0, 0]; W.state = 'стоит'; }
  const d = scale(add(v, W.slide), dt);
  const n = Math.max(1, Math.ceil(norm(d) / 0.08));
  W.contacts = [];
  for (let i = 0; i < n; i++) {
    const res = walkMove(W, scale(d, 1 / n));
    if (res === 'crossed') { settle(W); if (W.mode !== 'walk') { W.vel = add(v, W.slide); W.slide = [0, 0, 0]; } break; }
    if (res === 'fell') { W.vel = add(v, W.slide); W.slide = [0, 0, 0]; break; }
  }
  // упёрся в стену — скорость скольжения в неё гасится
  if (W.mode === 'walk') {
    for (const m of W.contacts) { const k = dot(W.slide, m); if (k > 0) W.slide = axpy(W.slide, -k, m); }
    if (W.state === 'скользит' && norm(W.slide) < 0.05 && W.contacts.length) W.state = 'упёрся';
  }
  W.contacts = [];
  W.distance += norm(d);
}

function floatFrame(W, input, dt, run) {
  const S = support(W.H.M, W.cell, W.H.g);
  W.S = S;
  if (S.weightless) {
    W.state = 'парит';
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
  } else {
    // падение: тяготение тянет, верх выпрямляется; толкаться не от чего
    W.state = 'падает'; W.grip = null;
    W.vel = axpy(W.vel, dt, S.gl);
    alignTo(W, S.up);
    look(W, input);
  }
  const sp = norm(W.vel), cap = S.weightless ? 3.5 * run : 25;
  if (sp > cap) W.vel = scale(W.vel, cap / sp);
  const d = scale(W.vel, dt);
  const n = Math.max(1, Math.ceil(norm(d) / 0.08));
  for (let i = 0; i < n; i++) { const res = floatMove(W, scale(d, 1 / n)); if (res || W.mode !== 'float') break; }
  W.distance += norm(d);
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

// Автопилот: команды {turn: рад}, {walk: м}, {climb}, {fly: с}, {wait: с}; выполняются как обычное движение.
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
    if (W.mode !== 'walk') { W.auto.shift(); return; }
    const step = Math.min(cmd.walk, 1.6 * dt);
    const n = Math.max(1, Math.ceil(step / 0.05));
    for (let i = 0; i < n; i++) {
      const res = walkMove(W, scale(planeAxes(W).hp, step / n));
      if (res === 'crossed') settle(W);
      if (W.mode !== 'walk') break;
    }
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
  if (!g) return 'far';
  const near = W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6;
  if (W.arrow) {
    if (near) { W.arrowAngle = angleToStand(W); W.standDir = normalize(projOut(W.arrow.v, UP)); W.arrow = null; return 'put'; }
    return 'far';
  }
  if (near) { W.arrow = { v: W.standDir.slice() }; return 'take'; }
  return 'far';
}
// Угол стрелки относительно исходного направления на подставке (если в Юге).
export function angleToStand(W) {
  const g = W.inst.info.gyro;
  if (!W.arrow || !g || W.cell !== g.cell) return null;
  const a = normalize(projOut(W.arrow.v, UP)), b = g.dir;
  return Math.atan2(dot(cross3(b, a), UP), dot(a, b));
}

// Камера и тело для отрисовки.
export function cameraOf(W) {
  return { cell: W.cell, pos: W.p.slice(), fwd: W.fwd.slice(), up: normalize(projOut(W.up, W.fwd)), right: rightOf(W) };
}
export function avatarOf(W) {
  const heading = normalize(projOut(W.fwd, W.up));
  return { cell: W.cell, feet: axpy(W.p, -EYE, W.up), up: W.up, fwd: norm(heading) > 0 ? heading : W.fwd };
}
export const globalPos = (W) => toGlobal(W.H.M, W.cell, W.p);
export { DOOR_H, rayCapsule, matVec };
