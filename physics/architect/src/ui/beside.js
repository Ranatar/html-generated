// Второй мир рядом с первым: другая ветвь в тот же момент, со своей или общей камерой. Мир отсюда не меняется.
import { h, $, num, text, show } from './dom.js';
import { app, refresh, colorOf, units, dashOf } from './app.js';
import { choice } from './forms.js';
import { createStage } from '../view/stage.js';
import { createCamera } from '../view/camera.js';
import { shownScale } from '../view/cosmic.js';
import { placesAt } from '../view/chart.js';
import { scale } from '../core/vec.js';

const cam = createCamera();
let stage = null,
  canvas = null,
  note = null,
  asked = '',
  busy = false,
  world = null;
/** Ветвь рядом либо null. */
export const beside = () =>
  app.beside &&
  app.frame?.branches?.some(b => b.id === app.beside) &&
  app.beside !== app.frame.branch &&
  !app.frame.sealed
    ? app.beside
    : null;

/** Мир той ветви в показанный момент: целиком — когда время стоит; на ходу — не чаще раза в полсекунды. */
async function pull(f, id) {
  const key = `${f.gen}|${id}|${f.domain}|${f.tick}|${f.branches.find(b => b.id === id).changes}`,
    now = performance.now();
  if (busy || key === asked || (f.running && now - (world?.at ?? 0) < 500)) return;
  busy = true;
  const r = await app.client.ask('peek', { branch: id, tick: f.tick });
  busy = false;
  asked = key;
  world = r.ok && app.frame.gen === f.gen ? { ...r.frame, at: performance.now() } : null;
}
export function paintBeside() {
  const f = app.frame,
    id = beside();
  if (canvas.hidden === !!id) {
    canvas.hidden = note.hidden = !id;
    $('#stage').classList.toggle('pair', !!id);
    asked = '';
    world = null;
    window.dispatchEvent(new Event('resize'));
  }
  if (!id) return;
  pull(f, id);
  const w = world;
  if (!w || w.branch !== id) return;
  const own = app.camera.state;
  if (app.sharedCamera) {
    const c = cam.state;
    Object.assign(c, { theta: own.theta, phi: own.phi, distance: own.distance, follow: null });
    cam.lookAt(own.follow ? (w.bodies.find(b => b.id === own.follow)?.x ?? own.target) : own.target);
  }
  const s = app.series.get(id),
    at = f.running && s ? placesAt(s.tail, f.t) : null,
    bodies = at ? w.bodies.map(b => (at[b.id] ? { ...b, x: at[b.id] } : b)) : w.bodies,
    q = app.quality.now,
    c = cam.state;
  const from = f.t - 12,
    part = s ? (s.tail[0]?.t <= from ? s.tail : s.list).filter(r => r.t >= from && r.t <= w.t + 1e-9) : [],
    skip = Math.max(1, Math.ceil(part.length / q.trail));
  const trails = bodies
    .filter(b => b.m > 0 && bodies.length <= 60)
    .map(b => ({
      points: part
        .filter((_, i) => i % skip === 0 || i === part.length - 1)
        .map(r => r.at[b.id])
        .filter(Boolean),
      color: colorOf(id),
      width: 2,
      alpha: 0.9,
      dash: dashOf(id),
    }))
    .filter(t => t.points.length > 1);
  const vmax = Math.max(1e-12, ...bodies.map(b => Math.hypot(...b.v))),
    arrows =
      bodies.length <= 60
        ? bodies
            .filter(b => !b.tracer)
            .map(b => ({ from: b.x, vec: scale(b.v, (c.distance * 0.16) / vmax), color: colorOf(id) }))
        : [];
  stage.draw(
    w.net
      ? { net: w.net, selected: app.selected, layers: app.layers, calm: app.calm, quality: q }
      : {
          bodies,
          dust: w.dust,
          dustGroup: app.dustGroup,
          trails,
          ghosts: [],
          forecast: [],
          arrows,
          selected: app.selected,
          center: w.balance.center,
          draft: null,
          layers: app.layers,
          trueScale: app.trueScale,
          calm: app.calm,
          quality: q,
          unit: units().L,
          params: w.params,
          t: w.local.t,
          cosmos:
            w.cosmos && !w.domain
              ? { cosmos: w.cosmos, k: shownScale(w.cosmos, app.comoving), cold: w.params.haloCold }
              : null,
          structures: w.structures,
          zones: [],
          waves: [],
          instruments: [],
          society: null,
          light: bodies.find(b => b.star || b.quasar)?.x,
        }
  );
  text(
    note,
    `${f.branches.find(b => b.id === id).name}, t = ${num(w.t, 4)} ${units().T}${w.t < f.t - 1e-9 ? ' — дальше эта ветвь не посчитана' : ''}`
  );
}
export function buildBeside() {
  canvas = h('canvas', {
    id: 'view2',
    hidden: true,
    tabindex: 0,
    'aria-label': 'Вторая ветвь рядом. Стрелки вращают, плюс и минус меняют масштаб.',
  });
  note = h('div', { id: 'note2', hidden: true });
  $('#stage').append(canvas, note);
  stage = createStage(canvas, cam);
  window.addEventListener('resize', () => stage.resize());
  const which = choice(
    [],
    v => {
      app.beside = v || null;
      refresh(true);
      window.dispatchEvent(new Event('resize'));
    },
    { id: 'beside', 'aria-label': 'Показать рядом другую ветвь' }
  );
  const shared = h(
    'button',
    {
      id: 'sharedCamera',
      title: 'Общая камера поворачивает оба мира вместе',
      onclick: () => {
        app.sharedCamera = !app.sharedCamera;
        if (!app.sharedCamera) sameView();
        refresh(true);
      },
    },
    'Общая камера'
  );
  $('#viewtools').append(which, shared);
  let key = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const others = f.sealed ? [] : f.branches.filter(b => b.id !== f.branch),
      k = others.map(b => b.id + b.name).join();
    if (k !== key) {
      key = k;
      which.replaceChildren(
        h('option', { value: '' }, 'Рядом: нет'),
        ...others.map(b => h('option', { value: b.id }, `Рядом: ${b.name}`))
      );
    }
    which.value = beside() ?? '';
    show(which, others.length > 0);
    show(shared, !!beside());
    shared.setAttribute('aria-pressed', String(app.sharedCamera));
    stage.setRatio(app.quality.now.ratio ?? 2);
  });
  const to = () => (app.sharedCamera ? app.camera : cam);
  let last = null;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    last = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointermove', e => {
    if (!last) return;
    const d = [e.clientX - last[0], e.clientY - last[1]];
    last = [e.clientX, e.clientY];
    if (e.shiftKey || e.buttons & 6) to().pan(...d);
    else to().rotate(...d);
  });
  for (const k of ['pointerup', 'pointercancel'])
    canvas.addEventListener(k, () => {
      last = null;
    });
  canvas.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      to().zoom(Math.exp(e.deltaY * 0.0012));
    },
    { passive: false }
  );
  canvas.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.code],
      z = { Equal: 0.85, NumpadAdd: 0.85, Minus: 1 / 0.85, NumpadSubtract: 1 / 0.85 }[e.code];
    if (!d && !z) return;
    e.preventDefault();
    e.stopPropagation();
    if (z) to().zoom(z);
    else if (e.shiftKey) to().pan(-d[0], -d[1]);
    else to().rotate(...d);
  });
}
/** Своя камера начинает с того, что видно сейчас. */
const sameView = () => {
  Object.assign(cam.state, { ...app.camera.state, follow: null, fly: false });
  cam.lookAt(app.camera.state.target);
};
