// Точка входа: состояния загрузки, ввод, маршрут, список комнат. Состояние — здесь, камера — core/rig.js, картинка — render/engine.js.
import {
  ZONES,
  zoneById,
  zonePath,
  neighbours,
  zoneAt,
  DIM,
  FLOORS,
  SECTIONS,
  SPIRAL,
  indoor,
  CELLAR,
  growCellar,
} from '../core/house.js';
import { Rig, ORBITS } from '../core/rig.js';
import { sampleTrack, stroll, spiralStep, groundHit, rayBox } from '../core/walk.js';
import { leafSolids, grownSolids, solid as makeSolid } from '../core/solids.js';
import { grownPiers } from '../rooms/cellar.js';
import { mountPlay } from './play.js';
import { makeWalker, eyeOf } from '../core/validate.js';
import { HOURS, clockText, datePair, dayOfYear, clockTrue, clockStrikes, sunAt } from '../core/light.js';
import { ROOMS, roomByZone, VIEWS, viewById, ROUTE, LOCI, GROUPS } from '../rooms/index.js';
import { floorOf } from '../build/index.js';
import { Engine } from '../render/engine.js';
import { planSvg, placeYou } from './plan.js';
import { ACTIONS as ROOM_ACTS, PIANO, WINDOWS } from '../rooms/actions.js';
import { STORY_ACTS, mountStory } from './story.js';
const ACTIONS = [...ROOM_ACTS, ...STORY_ACTS];
import { LOW, HIGH } from '../render/keys.js';
import {
  noteOn,
  waterOn,
  waterOff,
  waterDistance,
  thud,
  quiet,
  bell,
  click,
  outdoors,
  gramophone,
  discDistance,
  ambience,
  thunder,
  step as footstep,
  setVolume,
  setPianoVoice,
  audio,
  musicBus,
  drip,
  whistle,
} from './sound.js';
import * as Music from './music.js';
import { note as sampleNote, hasSet } from './sampler.js';
import * as MusicSets from './sampler.js';
import { RECORDS } from '../story/records.js';
import { cellarBox, seventhVoice } from './palace-music.js';
import { DOCS } from '../story/texts.js';
import { mountPalace } from './palace-panel.js';
import { mountBelongings } from './belongings.js';
import { mountTime } from './time.js';
import { mountDreams } from './dreams.js';

const $ = id => document.getElementById(id),
  D = window.VILLA || {},
  params = new URLSearchParams(location.search);
const store = {
  get(k) {
    try {
      return localStorage.getItem('villa.' + k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('villa.' + k, v);
    } catch {
      /* память недоступна — не страшно */
    }
  },
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('still');
const small = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
const quality = params.get('q') || store.get('quality') || (small ? 'eco' : 'high');
const SHEETS = ['rooms', 'palace', 'found', 'light', 'help'];
const S = { mode: 'orbit', view: null, zone: null, hour: HOURS.day, floor: 0, target: null, front: true };
const rig = new Rig({ reduced }),
  walker = makeWalker(ROOMS, floorOf);
let engine = null,
  palace = null,
  games = null,
  time = null,
  story = null,
  belong = null,
  dreams = null,
  minis = [];
const MAIN = ['front', 'foyer', 'living', 'dining', 'kitchen', 'bedroom', 'bath', 'garden']; // клавиши 1–8 — прежние восемь видов
const now = () => performance.now();

// ── маршрут
const lookOf = v => v.look,
  foot = v => {
    const e = eyeOf(v, floorOf);
    return [e[0], e[1] - DIM.eye, e[2]];
  };
/** Перейти к точке. Соседняя зона — пешком через проём, дальняя — сменой пространства. */
function goTo(id, look = null, done = null) {
  const v = viewById[id];
  if (!v) return false;
  if (S.play) games.leave(true);
  const to = foot(v),
    aimAt = look || lookOf(v),
    from = S.mode === 'visit' && !rig.fade ? [rig.pos[0], rig.pos[1] - DIM.eye, rig.pos[2]] : null;
  const same = from && Math.hypot(from[0] - to[0], from[2] - to[2]) < 0.15 && Math.abs(from[1] - to[1]) < 0.2,
    near = from && S.zone && (zonePath(S.zone, v.zone) || []).length <= 3;
  S.target = id;
  const arrive = () => {
    S.view = id;
    S.target = null;
    S.zone = v.zone;
    refresh();
    if (done) done();
  };
  const e = [to[0], to[1] + DIM.eye, to[2]];
  if (same) {
    rig.turn(aimAt, now());
    rig.move.done = arrive;
  } else {
    const y = from && walker.floor(from[0], from[2], from[1], 0.6),
      p = near && y !== null ? walker.path([from[0], y, from[2]], to) : null;
    if (p) {
      const t = sampleTrack(walker, p);
      rig.walk(t.points, t.length, aimAt, now(), arrive);
    } else rig.jump(e, aimAt, now(), arrive);
  }
  if (S.mode !== 'visit') {
    S.mode = 'visit';
  }
  refresh();
  return true;
}
function orbit(name = 'front') {
  if (S.play) games.leave(true);
  S.mode = 'orbit';
  S.view = null;
  S.zone = null;
  S.target = null;
  S.orbit = name;
  rig.toOrbit(name, now());
  refresh();
}
function plan(floor = (S.zone && zoneById[S.zone].floor) || 0) {
  if (S.play) games.leave(true);
  if (S.mode === 'visit') S.back = S.view || (S.zone && roomByZone[S.zone].views[0].id);
  S.mode = 'plan';
  S.floor = floor;
  S.target = null;
  rig.toPlan(floor, now());
  refresh();
}
function visit() {
  if (S.mode !== 'visit') goTo(S.back || S.view || ROUTE[0]);
}
function step(d) {
  if (S.mode !== 'visit') return goTo(S.back || ROUTE[0]);
  const cur = S.target || S.view;
  let i = ROUTE.indexOf(cur);
  if (i < 0) i = ROUTE.findIndex(r => viewById[r].zone === (S.zone || 'court')) - (d > 0 ? 1 : 0);
  return goTo(ROUTE[(i + d + ROUTE.length) % ROUTE.length]);
}
function reset() {
  if (S.mode === 'orbit') orbit(S.orbit || 'front');
  else if (S.mode === 'plan') {
    rig.mode = 'visit';
    rig.toPlan(S.floor, now());
  } else {
    rig.fov = 60;
    goTo(S.view || S.target || (S.zone && roomByZone[S.zone].views[0].id) || ROUTE[0]);
  }
}
let settleAt = 0,
  idleAt = 0,
  hearAt = 0;
/** Поставить час. Отражения переснимаются, когда ползунок остановился. */
function setHour(h, instant = false, drift = false) {
  h = ((h % 24) + 24) % 24;
  engine.applyHour(h);
  S.hour = h;
  if (drift) {
    if (settleAt <= now()) settleAt = now() + 6000;
  } else settleAt = instant ? 0 : now() + 260;
  if (!drift && time && time.mode === 'stand') store.set('hour', h.toFixed(2));
  if (instant) engine.settle(S.zone);
  const e = engine.air.elevation;
  $('b-light').textContent = clockText(h);
  $('hour').value = h;
  $('hour-text').textContent = clockText(h);
  const mo = engine.air.moon;
  $('hour-sun').textContent =
    e > 0
      ? `солнце на ${Math.round(e)}° над горизонтом`
      : mo.elevation > 0
        ? `Луна на ${Math.round(mo.elevation)}°, освещена на ${Math.round(mo.lit * 100)}%`
        : e > -6
          ? 'сумерки'
          : 'ночь, Луна за горизонтом';
  document
    .querySelectorAll('[data-hour]')
    .forEach(b => b.setAttribute('aria-pressed', !!time && Math.abs(time.preset(b.dataset.hour) - h) < 0.05));
  rig.dirty = true;
}
function mood(m = S.hour > 18 || S.hour < 6 ? 'day' : 'evening') {
  if (time && time.mode === 'clock') time.setMode('stand');
  setHour(HOURS[m], true);
}

// ── интерфейс
let toastAt = 0;
/** Короткое сообщение сверху, гаснет само. */
/** Подвал растёт: первый целиком вспомненный дворец (не меньше семи мест) — ещё ряд плит за краем, до восьми. */
function rowsSaved() {
  try {
    const r = JSON.parse(store.get('cellarRows') || '[]');
    return Array.isArray(r) ? r.slice(0, 8) : [];
  } catch {
    return [];
  }
}
function cellarRows() {
  const r = rowsSaved(),
    ini = store.get('initials') || '';
  growCellar(r.length);
  walker.setExtra(grownSolids(grownPiers(r.length)), 'cellar');
  engine.setCellarRows(
    r.length,
    r.map(q => [ini, q.date, '«' + q.name + '»'].filter(Boolean).join('  '))
  );
}
function grow(p) {
  const r = rowsSaved();
  if (r.length >= 8) return false;
  r.push({ date: new Date().toLocaleDateString('ru-RU'), name: p.name });
  store.set('cellarRows', JSON.stringify(r));
  cellarRows();
  toast(
    r.length === 1 ? 'Внизу, у края, пол стал длиннее на одну плиту.' : 'Внизу, у края, прибавилась ещё одна плита.'
  );
  return true;
}
function setInitials(t) {
  store.set('initials', t.trim().slice(0, 12));
  cellarRows();
}
function toast(t) {
  const b = $('toast');
  b.textContent = t;
  b.hidden = false;
  clearTimeout(toastAt);
  toastAt = setTimeout(() => {
    b.hidden = true;
  }, 9000);
}
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
function refresh() {
  document.body.dataset.mode = S.mode;
  for (const b of $('modes').children) b.setAttribute('aria-current', b.dataset.mode === S.mode);
  const v = viewById[S.target || S.view],
    z = v ? zoneById[v.zone] : S.mode === 'visit' && S.zone ? zoneById[S.zone] : null;
  $('where').textContent =
    S.play === 'scope'
      ? 'Телескоп'
      : S.mode === 'orbit'
        ? ORBITS[S.orbit || 'front'].title
        : S.mode === 'plan'
          ? (SECTIONS[S.floor] || FLOORS[S.floor]).title
          : v
            ? z.title === v.title || innerWidth <= 860
              ? v.title
              : `${z.title}: ${v.title.toLowerCase()}`
            : z
              ? z.title
              : '';
  const nx = $('next');
  nx.replaceChildren();
  const add = (t, f, cur) => {
    const b = el('button', { textContent: t, onclick: f });
    if (cur) b.setAttribute('aria-current', 'true');
    nx.append(b);
  };
  if (S.mode === 'orbit')
    for (const [k, o] of Object.entries(ORBITS)) add(o.title, () => orbit(k), k === (S.orbit || 'front'));
  else if (S.mode === 'plan') {
    FLOORS.filter(f => !f.hidden).forEach(f => add(f.title, () => plan(f.index), f.index === S.floor));
    for (const [k, s] of Object.entries(SECTIONS)) add(s.title, () => plan(k), k === S.floor);
  } else if (z) {
    for (const n of neighbours(z.id).filter(
      (q, i, a) => !zoneById[q.zone].hidden && a.findIndex(r => r.zone === q.zone) === i
    ))
      add(zoneById[n.zone].title, () => goTo(roomByZone[n.zone].views[0].id));
    add('Наружу, к фасаду', () => orbit());
  }
  const on = nx.querySelector('[aria-current="true"]');
  if (on) nx.scrollLeft = on.offsetLeft - nx.offsetLeft - 20;
  edge();
  document
    .querySelectorAll('.p-zone')
    .forEach(r => r.classList.toggle('here', !!z && S.mode === 'visit' && r.dataset.zone === z.id));
  const f = z && z.floor !== null ? z.floor : S.mode === 'plan' && !SECTIONS[S.floor] ? S.floor : 0;
  minis.forEach((m, i) => {
    m.style.display = i === f ? '' : 'none';
  });
  $('mini').style.visibility = S.mode === 'plan' ? 'hidden' : '';
  $('rooms')
    .querySelectorAll('[data-view]')
    .forEach(b => b.setAttribute('aria-current', b.dataset.view === (S.target || S.view) && S.mode === 'visit'));
  if (engine) engine.doorGoal = S.front ? 1 : 0;
  if (S.mode === 'visit' && v) history.replaceState(null, '', '#' + v.id);
  else history.replaceState(null, '', location.pathname + location.search);
  buildMarks();
  rig.dirty = true;
}
/** Подсказать, что ряд кнопок прокручивается: край растворяется, пока за ним что-то есть. */
function edge() {
  const n = $('next');
  n.classList.toggle('more', n.scrollWidth - n.clientWidth - n.scrollLeft > 6);
  n.classList.toggle('less', n.scrollLeft > 6);
}
let marks = [];
function buildMarks() {
  const box = $('marks');
  box.replaceChildren();
  marks = [];
  if (S.mode === 'plan' && !SECTIONS[S.floor])
    for (const q of ZONES.filter(q => q.floor === S.floor)) {
      const [x0, z0, x1, z1] = q.rect,
        b = el('button', {
          className: 'room',
          textContent: q.title,
          onclick: () => goTo(roomByZone[q.id].views[0].id),
        });
      box.append(b);
      marks.push({
        b,
        at: [
          (x0 + x1) / 2,
          FLOORS[S.floor].y + 1.3,
          q.id === 'landing'
            ? -6.4
            : q.id === 'foyer'
              ? 7.4
              : (z0 + z1) / 2 + (z1 > 5 ? 2.2 : -2.2) * (q.id === 'gallery' ? 0 : 1),
        ],
        plan: true,
      });
    }
  if (S.mode !== 'visit' || S.target || !S.zone) return;
  const z = S.zone;
  for (const n of neighbours(z).filter(q => !zoneById[q.zone].hidden || zoneById[z].hidden)) {
    const fy =
      n.link.kind === 'stair'
        ? zoneById[z].floor === 1
          ? 4.6
          : 1.7
        : n.link.kind === 'steps' || n.link.kind === 'path'
          ? floorOf(z) + 1.0
          : FLOORS[zoneById[z].floor ?? zoneById[n.zone].floor ?? 0].y + 1.55;
    const at =
      n.link.kind === 'spiral'
        ? [
            SPIRAL.x - (z === 'attic' ? 0.9 : 0.2),
            z === 'attic' ? 2 * DIM.storey + 1.2 : DIM.storey + 1.5,
            SPIRAL.z + 0.9,
          ]
        : n.link.kind === 'stair'
          ? [0, fy, zoneById[z].floor === 1 ? -3.4 : 3.3]
          : [n.link.at[0], fy, n.link.at[1]];
    const b = el('button', {
      textContent: zoneById[n.zone].title,
      onclick: () => goTo(roomByZone[n.zone].views[0].id),
    });
    box.append(b);
    marks.push({ b, at });
  }
  for (const v of VIEWS.filter(q => q.zone === z))
    if (v.id !== S.view) {
      const p = foot(v),
        b = el('button', { className: 'dot', onclick: () => goTo(v.id) }, el('span', { textContent: v.title }));
      b.setAttribute('aria-label', v.title);
      box.append(b);
      marks.push({ b, at: [p[0], p[1] + 0.05, p[2]] });
    }
}
/** Видна ли точка: луч глазом не упирается в стены (по телам столкновений). */
function sight(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.ceil(L / 0.12);
  for (let i = 1; i < n - 3; i++) {
    const t = i / n,
      x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t,
      z = a[2] + (b[2] - a[2]) * t;
    for (const s of walker.near(x, z))
      if ((s.wall || s.id === 'slab') && y > s.y0 && y < s.y1 && Math.abs(x - s.x) < s.hx && Math.abs(z - s.z) < s.hz)
        return false;
  }
  return true;
}
function placeMarks() {
  engine.palaceOn = !!S.palaceOn;
  // карточки — бумага в мире (их заслоняют стены), видны в комнатах, которые сейчас рисуются
  for (const g of engine.palace.children) g.visible = S.palaceOn && engine.sees(g.userData.zone);
  const used = [];
  for (const m of marks) {
    const p = engine.project(m.at);
    let ok = m.plan
      ? p.x > 0 && p.x < innerWidth && p.y > 60 && p.y < innerHeight - 90
      : p.front && p.x > 30 && p.x < innerWidth - 30 && p.y > 110 && p.y < innerHeight - 120 && sight(rig.pos, m.at);
    let y = p.y;
    if (ok && !m.plan) {
      for (const u of used) if (Math.abs(u[0] - p.x) < 130 && Math.abs(u[1] - y) < 46) y = u[1] - 48;
      used.push([p.x, y]);
    }
    m.b.style.visibility = ok && !rig.busy ? 'visible' : 'hidden';
    m.box = ok && !rig.busy && !m.plan ? [p.x, y, (m.w = m.w || m.b.offsetWidth)] : null;
    m.b.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}
function sheet(id, open) {
  if (id === 'palace' && open !== false) {
    S.palaceOn = true;
    rig.dirty = true;
  }
  queueMicrotask(() => {
    document.body.dataset.sheet = SHEETS.find(s => !$(s).hidden) || '';
    if (engine) {
      engine.shift =
        document.body.dataset.sheet === 'palace' && innerWidth <= 860 && innerHeight > innerWidth ? 0.27 : 0;
      rig.dirty = true;
    }
  });
  for (const s of SHEETS) {
    const on = s === id ? (open ?? $(s).hidden) : false;
    if ($(s).hidden === !on) continue;
    $(s).hidden = !on;
    const tab = $('b-' + s);
    if (tab) tab.setAttribute('aria-expanded', on);
    if (on) {
      const f = $(s).querySelector('.body button, .body textarea, .body input') || $(s).querySelector('.close');
      if (f && !small) f.focus();
    } else if ($(s).contains(document.activeElement) || document.activeElement === document.body)
      (tab || $('stage')).focus();
  }
}
function buildRooms() {
  const col = (title, f, zones, extra) => {
    const c = el('div', {}, el('h3', { textContent: title }));
    if (f !== null) c.insertAdjacentHTML('beforeend', planSvg(f));
    const l = el('div', { className: 'places' });
    for (const z of zones)
      for (const v of roomByZone[z.id].views) {
        const b = el(
          'button',
          {
            onclick: () => {
              sheet('rooms', false);
              goTo(v.id);
            },
          },
          v.title
        );
        b.dataset.view = v.id;
        if (z.stage !== 'A')
          b.append(el('small', { textContent: z.stage === 'B' ? 'обстановка в работе' : 'комната на будущее' }));
        l.append(b);
      }
    c.append(l);
    if (extra) c.append(extra);
    return c;
  };
  const c = el(
    'div',
    { className: 'cols' },
    col(
      'Двор и сад',
      null,
      ZONES.filter(z => z.floor === null)
    ),
    col(
      'Первый этаж',
      0,
      ZONES.filter(z => z.floor === 0)
    ),
    col(
      'Второй этаж',
      1,
      ZONES.filter(z => z.floor === 1),
      col(
        'Чердак',
        null,
        ZONES.filter(z => z.floor === 2)
      )
    )
  );
  $('rooms').querySelector('.body').append(c);
  $('mini').innerHTML = planSvg(0, { labels: false }) + planSvg(1, { labels: false }) + planSvg(2, { labels: false });
  minis = [...$('mini').children];
  document.addEventListener('click', e => {
    const z = e.target.closest && e.target.closest('.p-zone');
    if (z && !$('fallback').contains(z)) {
      sheet('rooms', false);
      goTo(roomByZone[z.dataset.zone].views[0].id);
    }
  });
}

// ── ходьба: WASD или нажатие на пол
const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']),
  held = new Set(),
  vel = [0, 0];
let was = null;
/** Посетитель сошёл с точки осмотра: дальше его место определяют координаты. */
function loose() {
  S.view = null;
  S.target = null;
  S.zone = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]) || S.zone;
  refresh();
}
function roam(dt) {
  const k = c => (held.has(c) ? 1 : 0),
    f = k('KeyW') - k('KeyS'),
    r = k('KeyD') - k('KeyA'),
    L = Math.hypot(f, r) || 1,
    v = f || r ? (k('ShiftLeft') || k('ShiftRight') ? 4.2 : 2.1) : 0,
    s = Math.sin(rig.yaw),
    c = Math.cos(rig.yaw),
    a = 1 - Math.exp(-dt * 9);
  vel[0] += (((-s * f + c * r) / L) * v - vel[0]) * a;
  vel[1] += (((-c * f - s * r) / L) * v - vel[1]) * a;
  if (v && (rig.busy ? rig.move.kind !== 'cut' : true) && (S.view || S.target)) {
    rig.stop();
    loose();
  }
  if (Math.hypot(vel[0], vel[1]) > 0.02 && !rig.busy) {
    const y = rig.foot ?? rig.pos[1] - DIM.eye,
      dx = vel[0] * dt,
      dz = vel[1] * dt,
      q = spiralStep(rig.pos[0], rig.pos[2], y, dx, dz) || stroll(walker, rig.pos[0], rig.pos[2], y, dx, dz);
    if (q) {
      rig.pos = [q.x, rig.pos[1], q.z];
      rig.foot = q.foot;
      if (q.turn) rig.yaw += q.turn;
    }
    rig.dirty = true;
    const z = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]);
    if (z && z !== S.zone) loose();
  } else if (rig.busy) rig.foot = null;
  if (rig.foot !== null && rig.foot !== undefined && !rig.busy) {
    const g = rig.foot + DIM.eye - rig.pos[1];
    if (Math.abs(g) > 0.002) {
      rig.pos[1] += g * (1 - Math.exp(-dt * 11));
      rig.dirty = true;
    }
  }
  // закрытая дверь распахивается перед идущим к ней
  if (was) {
    const mx = rig.pos[0] - was[0],
      mz = rig.pos[2] - was[2];
    if (Math.hypot(mx, mz) > 1e-3 && !(rig.busy && rig.move.kind === 'cut'))
      for (const id of [...engine.shut, ...(S.front ? [] : ['door-main'])]) {
        const d = byId[id],
          ex = d.at[0] - rig.pos[0],
          ez = d.at[2] - rig.pos[2];
        if (Math.abs(d.at[1] - rig.pos[1]) < 1.2 && Math.hypot(ex, ez) < 1.8 && ex * mx + ez * mz > 0) act(d, false);
      }
  }
  was = rig.pos.slice();
}
/** Звуки вокруг: вода, граммофон и улица за открытым окном слышны по расстоянию. */
/** Ночь, когда часы в столовой идут верно: лестница в приямке доводит до двери. */
const cellarOpen = () => !!engine && clockTrue(engine.day, engine.year, S.hour) && engine.air.sun === 0;
/** Лестница в приямке: ниже середины марша она возвращает идущего вниз на верхнюю ступень — короткое затемнение, взгляд тот же. */
function stairLoop() {
  const c = CELLAR,
    [x, y, z] = rig.pos,
    foot = y - DIM.eye;
  if (S.looping || x < c.x0 - 0.1 || x > c.x1 + 0.1 || z > c.zTop || z < c.landing || foot > c.loop || cellarOpen())
    return;
  const n = (+store.get('stairs') || 0) + 1;
  store.set('stairs', n);
  S.looping = true;
  const at = [x, c.yTop + DIM.eye, c.zTop + 0.35],
    d = [-Math.sin(rig.yaw) * Math.cos(rig.pitch), Math.sin(rig.pitch), -Math.cos(rig.yaw) * Math.cos(rig.pitch)],
    look = at.map((v, k) => v + d[k]);
  const say =
    n === 1
      ? 'Лестница вывела наверх.'
      : n === 3
        ? 'Ступени те же. Верх тот же.'
        : n === 7
          ? 'Сколько ни спускайся — наверху.'
          : null;
  rig.jump(at, look, now(), () => {
    S.looping = false;
    rig.foot = c.yTop;
    loose();
    if (say) toast(say);
  });
}
/** Пластинка, игравшая сама, стихает с утром: в шесть часов после ночи, в которую её поставили в четвёртый раз (или если время повернули назад). */
function discMorning() {
  const d = S.discSelf;
  if (!d) return;
  const t = (S.year || 0) * 400 * 24 + S.day * 24 + S.hour,
    dawn = d.t - d.h + (d.h < 6 ? 6 : 30);
  if (t >= dawn || t < d.t - 0.01) {
    S.discSelf = null;
    discOff();
    if (S.zone === 'attic') toast('Утро. Пластинка остановилась сама.');
  }
}
/** Чайник на зажжённой конфорке закипает и свистит, пока огонь не погасят. */
function kettle() {
  if (!S.kettleAt || !engine.burner.visible) return;
  const k = S.zone === 'kitchen' ? 1 : S.zone && indoor(S.zone) ? 0.35 : 0.12;
  if (now() >= S.kettleAt) {
    if (!S.kettleOn) {
      S.kettleOn = true;
      if (S.zone === 'kitchen') toast('Чайник закипел и свистит.');
    }
    if (Math.abs((S.kettleK || 0) - k) > 0.01) {
      S.kettleK = k;
      whistle(true, k);
    }
  }
}
/** За воротами — дорога, и она приводит к тем же воротам. */
function passGate(a) {
  const n = (+store.get('road') || 0) + 1;
  store.set('road', n);
  const say = [
    'Дорога за воротами шла прямо, не сворачивая, — и вывела к воротам.',
    'Вы шли дольше. Горы не приблизились. Снова ворота.',
    'Дорога ведёт к воротам. Как и было написано.',
    'Ворота не заперты. Дорога за ними ведёт сюда же.',
  ][Math.min(n, 4) - 1];
  rig.jump(a.eye, a.look, now(), () => {
    loose();
    toast(say);
  });
  footstep('gravel');
}
function listen() {
  const far = p => Math.hypot(p[0] - rig.pos[0], (p[1] - rig.pos[1]) * 2.5, p[2] - rig.pos[2]);
  for (const [id, t] of engine.taps) if (t.on) waterDistance(id, far(byId[id].at));
  if (engine.playing)
    discDistance(
      S.mode === 'visit' ? (S.discSelf ? Math.min(far(byId.gramophone.at), 13) : far(byId.gramophone.at)) : 30
    );
  if (S.zone !== 'attic') S.discRuns = 0;
  if (S.finaleGain) {
    S.finaleGain.gain.setTargetAtTime(Math.max(0.28, 1 / (1 + (far(STUDY_AT) / 7) ** 2)), audio().currentTime, 0.3);
  }
  discMorning();
  let o = 0;
  if (S.mode === 'visit')
    for (const w of WINDOWS)
      if (opened.has(w.id)) {
        const d = far(w.at);
        if (d < 9) o = Math.max(o, 1 / (1 + (d / 2.4) ** 2));
      }
  {
    const wd = (S.weather || { wind: 0.1 }).wind,
      by = {};
    for (const q of WINDOWS) if (opened.has(q.id)) by[q.zone] = 1;
    for (const zz of Object.keys(engine.drafts || {})) engine.setDraft(zz, by[zz] ? 0.35 + wd : 0);
  }
  const w = S.weather || { rain: 0, wind: 0.1, snow: 0, cover: 0 },
    z = S.mode === 'visit' ? S.zone : null,
    inside = !!z && indoor(z),
    upper = inside && (zoneById[z].floor || 0) >= 1,
    near = q => z === q || neighbours(z || '').some(n => n.zone === q && !engine.shut.has(n.link.id));
  const outLevel = S.mode !== 'visit' ? 0.5 : inside ? o : 1,
    winter = S.weather && S.weather.cover > 0.5,
    night = S.hour > 18.4 || S.hour < 5.5;
  outdoors(outLevel * (w.rain > 0.3 ? 0.15 : 1) * (winter ? (night ? 0 : 0.35) : 1), night);
  ambience({
    hiss: w.rain * (inside ? 0.12 + 0.6 * o : 1) * (S.mode === 'visit' ? 1 : 0.6),
    roof: w.rain * (z === 'attic' ? 1 : upper ? 0.35 : inside ? 0.15 : 0),
    wind: w.wind * (inside ? (z === 'attic' ? 0.45 : 0.1 + 0.5 * o) : S.mode === 'visit' ? 1 : 0.5),
    tick: near('dining') ? ((z === 'dining' ? 1 : 0.3) / (1 + (far(byId.clock.at) / 3) ** 2)) * 1.6 : 0,
    fire: z === 'living' && !engine.fireOff ? 1 / (1 + (far(byId.fire.at) / 3) ** 2) : 0,
  });
  if (S.mode === 'visit' && !S.play) {
    const d = Math.hypot(rig.pos[0] - (listen.p || rig.pos)[0], rig.pos[2] - (listen.p || rig.pos)[2]);
    listen.walk = (listen.walk || 0) + Math.min(d, 1);
    if (listen.walk > 0.7) {
      listen.walk = 0;
      if (!inside && w.cover > 0.5) footstep('snow');
      else if ((z === 'attic' || z === 'landing' || z === 'gallery') && Math.random() < 0.12) footstep('creak');
    }
  }
  listen.p = rig.pos.slice();
}
/** Короткое нажатие: предмет, знак памяти, пол или ступень. Открытый проём — путь, а не дверь: закрывает её нажатие на само полотно. */
function tapAt(x, y) {
  if (S.mode !== 'visit') return;
  if (S.play === 'chess') return games.chessTap(x, y);
  if (S.play && S.play !== 'seat') return;
  const { o, d } = engine.ray(x, y);
  let best = null,
    bt = 6;
  const along = (p, r, far) => {
    const q = p.map((v, i) => v - o[i]),
      t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
    return t > 0.2 && t < far && Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) < r ? t : 1e9;
  };
  for (const g of engine.palace.children)
    if (g.visible && (S.mode !== 'visit' || sight(rig.pos, g.userData.at)) && along(g.userData.at, 0.22, 12) < 1e9) {
      palace.pick(engine.palace.children.indexOf(g));
      return;
    }
  for (const a of ACTIONS)
    if (here(a) && a !== S.seat) {
      let t = 1e9;
      // открытая дверь ловит щелчок только створками: проём свободен для шага
      if ((a.kind === 'door' || a.kind === 'front') && isOn(a)) {
        for (const b of LEAVES[a.id] || []) {
          const q = rayBox(b, o, d);
          if (q !== null && q < 4.2 && Math.abs(b.y0 - (rig.pos[1] - DIM.eye)) < 1.5) t = Math.min(t, q);
        }
      } else t = along(a.at, a.r, 4.2);
      if (t < bt && sight(rig.pos, a.at)) {
        bt = t;
        best = a;
      }
    }
  const hit = groundHit(o, d);
  if (best && bt < (hit ? hit.t + (best.kind === 'seat' ? 0.1 : 0.4) : 9)) return act(best);
  if (S.play || !hit || hit.t > 16 || !sight(rig.pos, [hit.at[0], hit.at[1] + 0.05, hit.at[2]])) return;
  const p = hit.at,
    y0 = rig.pos[1] - DIM.eye,
    f = walker.floor(rig.pos[0], rig.pos[2], y0, 0.6);
  if (f === null || walker.blocker(...p)) return;
  const path = walker.path([rig.pos[0], f, rig.pos[2]], p, 30000);
  if (!path) return;
  const T = sampleTrack(walker, path),
    a = path[path.length - 2],
    L = Math.hypot(p[0] - a[0], p[2] - a[2]) || 1;
  rig.walk(
    T.points,
    T.length,
    [p[0] + ((p[0] - a[0]) / L) * 5, p[1] + DIM.eye - 0.35, p[2] + ((p[2] - a[2]) / L) * 5],
    now(),
    loose
  );
  S.view = null;
  rig.foot = null;
  refresh();
}

// ── действия с предметами
const byId = Object.fromEntries(ACTIONS.map(a => [a.id, a])),
  LEAVES = {},
  opened = new Set();
for (const b of leafSolids()) (LEAVES[b.id.slice(5)] = LEAVES[b.id.slice(5)] || []).push(b);
// дверь подвала открывают и снаружи, со дна приямка (он в зоне боковой дорожки), — но не с верха лестницы
byId['cellar-door'].sides = ['cellar', 'side'];
byId['cellar-door'].hide = () => rig.pos[1] - DIM.eye > CELLAR.yBot + 0.6;
const here = a => !(a.hide && a.hide()) && (a.sides ? a.sides.includes(S.zone) : a.zone === S.zone),
  isOn = a =>
    a.kind === 'front'
      ? !!S.front
      : a.kind === 'lamp'
        ? engine.lampState(a.group)
        : a.kind === 'door'
          ? !engine.shut.has(a.id)
          : a.kind === 'tap'
            ? engine.taps.get(a.id).on
            : a.kind === 'fire'
              ? !engine.fireOff
              : a.kind === 'window'
                ? opened.has(a.id)
                : a.kind === 'disc'
                  ? !!engine.playing
                  : a.kind === 'box'
                    ? !!S.box
                    : a.kind === 'burner'
                      ? engine.burner.visible
                      : a.kind === 'lid'
                        ? engine.lidOpen(a.id)
                        : a === S.seat;
const DO = {
  lid: (a, on) => {
    engine.setLid(a.id, on);
    rig.dirty = true;
    on ? thud(a.id === 'fridge' ? 0.9 : 0.7) : click(0.55, 0.25);
  },
  gate: a => passGate(a),
  sleep: a => dreams.sleep(a),
  doc: a => story.read(a),
  lamp: a => {
    time.toggle(a);
    click(0.6, 0.15);
  },
  front: (a, on, sound) => {
    S.front = !on;
    engine.doorGoal = S.front ? 1 : 0;
    if (sound) thud(on ? 0.7 : 1.2);
  },
  door: (a, on, sound) => {
    engine.setDoor(a.id, on);
    if (sound) thud(on ? 0.8 : 1.3);
  },
  tap: (a, on) => {
    engine.setTap(a.id, !on);
    on ? waterOff(a.id) : waterOn(a.id, a.n > 1);
  },
  spin: a => engine.spin(a.id),
  window: (a, on) => {
    on ? opened.delete(a.id) : opened.add(a.id);
    engine.setSash(a.sash, !on);
    click(0.7, 0.25);
    thud(1.5);
  },
  fire: (a, on) => {
    engine.fireOff = on;
    engine.fire.userData.k = on ? 0 : engine.air.fire;
  },
  piano: () => sitDown(),
  seat: a => (a === S.seat ? games.leave() : games.sit(a)),
  chess: a => games.chess(a),
  type: a => games.typewriter(a),
  scope: a => games.scope(a),
  book: a => games.read(a),
  plan: () => plan(zoneById[S.zone].floor || 0),
  orbit: () => orbit(),
  hour: () => sheet('light'),
  disc: (a, on) => {
    // Ирена: не ставить больше трёх раз подряд (не выходя с чердака) — на четвёртый пластинка играет сама и не останавливается до утра
    if (on) {
      if (S.discSelf) {
        toast('Игла не поднимается: пластинка играет сама. До утра её не остановить.');
        return;
      }
      discOff();
      return;
    }
    const rec = S.record || 'irena';
    S.discRuns = rec === 'irena' ? (S.discRuns || 0) + 1 : 0;
    discOn(rec);
    if (S.discRuns >= 4) {
      S.discRuns = 0;
      S.discSelf = { t: (S.year || 0) * 400 * 24 + S.day * 24 + S.hour, h: S.hour };
      toast(
        'Игла опустилась сама, раньше, чем вы отпустили рычаг. Теперь прелюдию слышно по всему дому — и до утра её не снять.'
      );
    }
  },
  rock: a => {
    engine.rock(a.id);
    thud(0.7);
  },
  burner: (a, on) => {
    S.kettleAt = on ? 0 : now() + 26000;
    if (on) {
      whistle(false);
      S.kettleOn = false;
      S.kettleK = 0;
    }
    engine.burner.visible = !on;
    on ? waterOff('burner') : (click(1.3, 0.3), waterOn('burner', true));
    if (!on) waterDistance('burner', 4);
  },
  flush: () => {
    waterOn('flush', true);
    setTimeout(() => waterOff('flush'), 3200);
  },
  belong: a => belong && belong.take(a.bid),
  record: () => {
    const list = records(),
      i = list.findIndex(r => r.id === (S.record || 'irena')),
      r = list[(i + 1) % list.length],
      was = engine.playing;
    S.record = r.id;
    if (was) discOff();
    S.discRuns = 0;
    const own = DOCS.find(d => d.id === 'irena-record');
    story.paper(
      r.envelope ? { hand: r.keeper || 'house', title: 'Конверт: ' + r.title, text: r.envelope } : { ...own }
    );
    toast('На диске: ' + r.title + (was ? '. Поставьте иглу снова.' : '.'));
  },
  box: (a, on) => {
    if (on) {
      S.box.stop();
      S.box = null;
      return;
    }
    const rows = rowsSaved().length;
    click(0.5, 0.2);
    S.box = cellarBox(rows, { onend: () => (S.box = null) });
    if (!S.box)
      toast(
        rows
          ? 'Ключ провернулся, но шкатулка молчит.'
          : 'Ключ проворачивается, пружина заведена — а играть шкатулке нечего. Ни одного такта.'
      );
    else if (rows < 8)
      toast(
        `Шкатулка играет ${rows === 1 ? 'один такт' : rows + ' такта'} — и замолкает. Дальше её песня не дописана.`
      );
  },
  wind: () => {
    // ключ Аурели: часы бьют по разу за каждого, кто держал дом, — шесть хранителей и вы
    for (let i = 0; i < belong.wind.strikes; i++) strike(i, 0.32);
    toast('Ключ повернулся туго, на полтора оборота. Часы пробили семь — по разу за каждого, кто держал этот дом.');
  },
  chime: () => {
    const h = clockStrikes(S.hour, engine.day, engine.year);
    for (let i = 0; i < h; i++) strike(i, 0.32);
  },
};
/** Пластинки в стопке: прелюдия Ирены — всегда, остальные — когда найдена бумага руки хозяина. */
const records = () =>
  RECORDS.filter(r =>
    r.id === 'irena'
      ? true
      : r.id === 'finale'
        ? !!(story && story.done)
        : DOCS.some(d => d.hand === r.keeper && story && story.found.has(d.id))
  );
let discHold = null;
/** Поставить пластинку: файл декодируется при первом разе; пока звучит — мотивы молчат (ранг пластинки). */
function discOn(rec) {
  engine.playing = true;
  discHold = Music.hold(Music.RANK.record);
  const r = RECORDS.find(x => x.id === rec);
  Music.decode((r && r.file) || 'record-' + rec).then(buf => {
    if (engine.playing && S.discPlaying !== rec) {
      S.discPlaying = rec;
      gramophone(true, buf);
      // «Прелюдия хранителей» на граммофоне: седьмой голос — с первого оборота, если есть дворец
      if (rec === 'finale' && buf)
        seventhVoice(palace && palace.book && palace.book.list[0], audio().currentTime + 0.9);
    }
  });
}
function discOff() {
  engine.playing = false;
  S.discPlaying = null;
  gramophone(false);
  if (discHold) discHold.release();
  discHold = null;
}
const STUDY_AT = [8.7, FLOORS[1].y + 1.0, 4.5]; // письменный стол в кабинете
/** «Прелюдия хранителей» (docs/plan-music.md, Д6): звучит из кабинета, когда в финале зажигается свет;
 *  громкость — по расстоянию до кабинета; седьмой голос — ноты первого дворца посетителя. */
async function startFinale() {
  const c = Music.has('finale') && audio();
  if (!c) return;
  const g = c.createGain();
  g.gain.value = 1;
  g.connect(musicBus());
  const h = await Music.play('finale', {
    rank: Music.RANK.finale,
    dest: g,
    delay: 1.2,
    onended: () => (S.finaleGain = null),
  });
  if (!h) return;
  S.finaleGain = g;
  const first = palace && palace.book && palace.book.list[0];
  S.seventh = seventhVoice(first, h.at, g);
}
/** Удар часов в столовой: записанный трубчатый колокол (ми первой октавы), без набора — синтез. */
function strike(i, vel) {
  if (hasSet('tubular')) sampleNote('tubular', 64, 0.6, { when: 0.1 + i * 1.25, dur: 4.6, gain: vel * 2.2, wet: 0.7 });
  else bell(330, vel, 0.1 + i * 1.25);
}
function act(a, sound = true) {
  rig.dirty = true;
  DO[a.kind](a, isOn(a), sound);
}
const actBtn = new Map(),
  REACH = { piano: 3.4, chess: 3, seat: 1.9, window: 2.1, type: 2.4, belong: 2.1 },
  MINOR = { seat: 150, window: 130, lamp: 170, belong: 60 };
/** Кнопка открытой двери висит у косяка, чтобы проём остался свободен; на узком экране, где косяков не видно, — в проёме. */
function besideDoor(a) {
  const L = a.jambs
    .map(p => [p, engine.project(p)])
    .filter(([, p]) => p.front && p.x > 74 && p.x < innerWidth - 74)
    .sort((p, q) => Math.abs(p[1].x - innerWidth / 2) - Math.abs(q[1].x - innerWidth / 2));
  return L.length ? L[0][0] : a.at;
}
/** Кнопки действий: ближайшие две к середине кадра. Метки переходов уже расставлены, кнопка отступает от них вниз. */
function placeActs() {
  const show =
    S.mode === 'visit' && (!S.play || S.play === 'seat') && !rig.fade
      ? ACTIONS.filter(
          a =>
            here(a) &&
            a !== S.seat &&
            (!a.finale || (story && story.done)) &&
            !(S.play && (a.kind === 'seat' || a.kind === 'door'))
        )
          .map(a => {
            const at = (a.kind === 'door' || a.kind === 'front') && isOn(a) ? besideDoor(a) : a.at;
            return { a, at, d: Math.hypot(at[0] - rig.pos[0], at[2] - rig.pos[2]) };
          })
          .filter(q => q.d < (REACH[q.a.kind] || 2.7))
          .map(q => ({ ...q, p: engine.project(q.at) }))
          .filter(
            q =>
              q.p.front &&
              q.p.x > 70 &&
              q.p.x < innerWidth - 70 &&
              q.p.y > 100 &&
              q.p.y < innerHeight - 110 &&
              sight(rig.pos, q.at)
          )
          .map(q => ({
            ...q,
            k:
              Math.abs(q.p.x - innerWidth / 2) +
              (MINOR[q.a.kind] || 0) +
              ((q.a.kind === 'door' || q.a.kind === 'front') && isOn(q.a) ? 140 : 0),
          }))
          .sort((p, q) => p.k - q.k)
          .slice(0, 2)
      : [];
  S.near = show[0] ? show[0].a : null;
  const ids = new Set(show.map(q => q.a.id)),
    taken = marks.filter(m => m.box).map(m => m.box);
  for (const [id, b] of actBtn)
    if (!ids.has(id)) {
      b.remove();
      actBtn.delete(id);
    }
  show.forEach((q, i) => {
    let b = actBtn.get(q.a.id);
    const t = isOn(q.a) ? q.a.off : q.a.on,
      key = t + i;
    if (!b) {
      b = el('button', { onclick: () => act(q.a) });
      actBtn.set(q.a.id, b);
      $('acts').append(b);
    }
    if (b.dataset.t !== key) {
      b.dataset.t = key;
      b.textContent = t;
      if (!i) b.append(el('kbd', { textContent: 'E' }));
      b.w = b.offsetWidth;
    }
    let y = q.p.y + 34;
    for (let n = 0; n < 6; n++) {
      const c = taken.find(c => Math.abs(c[0] - q.p.x) < (c[2] + b.w) / 2 + 6 && Math.abs(c[1] - y) < 50);
      if (!c) break;
      y = c[1] + 51;
    }
    taken.push([q.p.x, y, b.w]);
    b.style.visibility = y < innerHeight - 90 ? '' : 'hidden';
    b.style.transform = `translate(-50%, -50%) translate(${q.p.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });
}
function useNearest() {
  if (S.near) act(S.near);
  else if (S.play === 'seat') games.leave();
}

// ── рояль
const sounding = new Map(),
  PC = {};
'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period Semicolon Slash'
  .split(' ')
  .forEach((c, i) => {
    PC[c] = i;
  });
'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP'
  .split(' ')
  .forEach((c, i) => {
    PC[c] = 12 + i;
  });
const NAMES = ['до', '', 'ре', '', 'ми', 'фа', '', 'соль', '', 'ля', '', 'си'],
  OCT = [
    'субконтроктава',
    'контроктава',
    'большая октава',
    'малая октава',
    'первая октава',
    'вторая октава',
    'третья октава',
    'четвёртая октава',
    'пятая октава',
  ];
let base = 48;
function press(m, down) {
  if (m < LOW || m > HIGH) return;
  const b = $('k-board').querySelector(`[data-m="${m}"]`);
  if (b) b.classList.toggle('on', down);
  engine.pressKey(m, down);
  rig.dirty = true;
  const old = sounding.get(m);
  if (old) {
    old.stop(down ? 0.05 : 0.22);
    sounding.delete(m);
  }
  if (down) {
    const n = noteOn(m, 0.85);
    if (n) sounding.set(m, n);
  }
}
function pianoKey(e, down) {
  if (e.code === 'Escape' || !(e.code in PC)) {
    if (down && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      shift(e.code === 'ArrowRight' ? 12 : -12);
      return true;
    }
    return false;
  }
  if (!(e.repeat && down)) press(base + PC[e.code], down);
  e.preventDefault();
  return true;
}
function shift(d) {
  for (const m of [...sounding.keys()]) press(m, false);
  base = Math.max(24, Math.min(84, base + d));
  board();
}
function board() {
  const n = innerWidth < 600 ? 12 : 24,
    box = $('k-board'),
    w = [];
  box.replaceChildren();
  for (let m = base; m <= base + n; m++) if (NAMES[m % 12]) w.push(m);
  const W = 100 / w.length;
  for (let m = base; m <= base + n; m++) {
    const white = !!NAMES[m % 12],
      i = w.filter(q => q < m).length,
      k = el('i', { className: white ? 'w' : 'b' });
    k.dataset.m = m;
    k.dataset.n = NAMES[m % 12];
    k.style.left = (white ? i * W : i * W - W * 0.3) + '%';
    k.style.width = (white ? W : W * 0.6) + '%';
    box.append(k);
  }
  $('k-name').textContent = OCT[Math.floor(base / 12) - 1] || '';
}
function mountKeys() {
  const box = $('k-board'),
    P = new Map(),
    at = e => {
      const q = document.elementFromPoint(e.clientX, e.clientY);
      return q && q.dataset && q.dataset.m ? +q.dataset.m : null;
    };
  box.addEventListener('pointerdown', e => {
    e.preventDefault();
    box.setPointerCapture(e.pointerId);
    const m = at(e);
    P.set(e.pointerId, m);
    if (m) press(m, true);
  });
  box.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId)) return;
    const m = at(e),
      o = P.get(e.pointerId);
    if (m === o) return;
    if (o) press(o, false);
    if (m) press(m, true);
    P.set(e.pointerId, m);
  });
  const up = e => {
    const m = P.get(e.pointerId);
    if (m) press(m, false);
    P.delete(e.pointerId);
  };
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, up);
  $('k-down').onclick = () => shift(-12);
  $('k-up').onclick = () => shift(12);
  $('k-close').onclick = () => leavePiano();
  addEventListener('resize', () => {
    if (S.play === 'piano') board();
  });
}
function sitDown() {
  games.enter('piano', { eye: PIANO.seat, look: PIANO.look });
  $('keys').hidden = false;
  board();
}
function leavePiano() {
  games.leave();
}
/** Рояль закрывается вместе с занятием. */
new MutationObserver(() => {
  if (document.body.dataset.play !== 'piano' && !$('keys').hidden) {
    for (const m of [...sounding.keys()]) press(m, false);
    $('keys').hidden = true;
  }
}).observe(document.body, { attributes: true, attributeFilter: ['data-play'] });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    quiet();
    outdoors(0, false);
    if (engine && engine.taps) {
      for (const [id, t] of engine.taps) if (t.on) engine.setTap(id, false);
      whistle(false);
      S.kettleOn = false;
      S.kettleK = 0;
      S.kettleAt = 0;
      engine.burner.visible = false;
      if (engine.playing) {
        discOff();
        S.discSelf = null;
      }
    }
  }
});

// ── ввод: Pointer Events; щипок → один палец продолжается без повторного касания
function bindInput() {
  const c = $('stage'),
    P = new Map();
  let pinch = null,
    moved = 0,
    downAt = 0;
  const two = () => {
    const [a, b] = [...P.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId);
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) pinch = two();
    moved = P.size > 1 ? 99 : 0;
    downAt = now();
    if (S.play === 'piano') {
      const k = engine.keyUnder(e.clientX, e.clientY);
      if (k) {
        P.get(e.pointerId).key = k;
        press(k, true);
      }
    }
  });
  c.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (p.key) {
      const k = engine.keyUnder(e.clientX, e.clientY);
      if (k !== p.key) {
        press(p.key, false);
        p.key = k || -1;
        if (k) press(k, true);
      }
      return;
    }
    if (P.size === 1) {
      if (e.buttons & 2 || e.shiftKey) rig.pan(dx, dy);
      else rig.drag(dx, dy);
    } else if (P.size === 2 && pinch) {
      const q = two();
      if (q.d > 10 && pinch.d > 10) rig.zoom(pinch.d / q.d);
      rig.pan(q.x - pinch.x, q.y - pinch.y);
      pinch = q;
    }
  });
  const up = e => {
    const p = P.get(e.pointerId);
    if (p && p.key) {
      press(p.key, false);
      moved = 99;
    }
    if (p && e.type === 'pointerup' && P.size === 1 && moved < 9 && now() - downAt < 420) tapAt(e.clientX, e.clientY);
    P.delete(e.pointerId);
    pinch = P.size === 2 ? two() : null;
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(t, up);
  // вещь хранителя под курсором мыши подсвечивается вблизи
  c.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !P.size && belong) belong.hover(e.clientX, e.clientY);
  });
  c.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      rig.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0018));
    },
    { passive: false }
  );
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('dblclick', () => {
    if (S.mode === 'plan') {
      /* план: двойной щелчок ничего не ломает */
    }
  });
  addEventListener('keydown', e => {
    if (dreams && dreams.on) {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        dreams.wake();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.play === 'piano' && pianoKey(e, true)) return;
    if (S.play === 'book' && games.bookKey(e)) return;
    const t = e.target,
      typing = t.matches && t.matches('input:not([type=range]), textarea');
    if (e.key === 'Escape') {
      if (S.play && !SHEETS.some(k => !$(k).hidden)) return games.leave();
      if (SHEETS.some(s => !$(s).hidden)) sheet(null);
      else if (rig.stop()) loose();
      return;
    }
    if (typing) return;
    if (MOVE.has(e.code) && S.mode === 'visit' && (!S.play || S.play === 'seat' || S.play === 'belong')) {
      if (S.play && !e.code.startsWith('Shift')) games.leave();
      held.add(e.code);
      rig.dirty = true;
      e.preventDefault();
      return;
    }
    const a = 0.09,
      K = {
        ArrowLeft: () => rig.look(a, 0),
        ArrowRight: () => rig.look(-a, 0),
        ArrowUp: () => rig.look(0, a * 0.7),
        ArrowDown: () => rig.look(0, -a * 0.7),
        '+': () => rig.zoom(0.9),
        '=': () => rig.zoom(0.9),
        '-': () => rig.zoom(1.11),
      };
    if (K[e.key]) {
      if (t.closest && t.closest('.sheet')) return;
      e.preventDefault();
      return K[e.key]();
    }
    if (e.repeat) return;
    const C = {
      KeyN: () => step(1),
      KeyP: () => step(-1),
      PageDown: () => step(1),
      PageUp: () => step(-1),
      KeyO: () => orbit(),
      KeyM: () => plan(),
      KeyV: visit,
      KeyL: () => mood(),
      BracketLeft: () => {
        if (time.mode === 'clock') time.setMode('stand');
        setHour(S.hour - 1, true);
      },
      BracketRight: () => {
        if (time.mode === 'clock') time.setMode('stand');
        setHour(S.hour + 1, true);
      },
      KeyK: () => sheet('rooms'),
      KeyJ: () => sheet('palace'),
      KeyE: useNearest,
      KeyH: () => sheet('help'),
      KeyR: reset,
    };
    if (C[e.code]) {
      e.preventDefault();
      return C[e.code]();
    }
    if (/^[1-8]$/.test(e.key)) {
      const m = MAIN[+e.key - 1];
      if (m === 'front') orbit('front');
      else goTo(m);
    }
  });
  addEventListener('keyup', e => {
    held.delete(e.code);
    if (S.play === 'piano') pianoKey(e, false);
  });
  addEventListener('blur', () => held.clear());
  for (const b of $('modes').children)
    b.onclick = () =>
      ({ orbit, plan: () => plan(), visit })[b.dataset.mode](b.dataset.mode === 'orbit' ? undefined : undefined);
  $('b-prev').onclick = () => step(-1);
  $('b-next').onclick = () => step(1);
  $('b-reset').onclick = reset;
  $('hour').oninput = e => setHour(+e.target.value);
  for (const s of SHEETS) {
    if ($('b-' + s)) $('b-' + s).onclick = () => sheet(s);
    $(s).querySelector('.close').onclick = () => sheet(s, false);
  }
  const q = $('b-quality');
  q.textContent = quality === 'high' ? 'Включить экономный режим' : 'Включить высокое качество';
  q.onclick = () => {
    store.set('quality', quality === 'high' ? 'eco' : 'high');
    const u = new URL(location.href);
    u.searchParams.delete('q');
    location.replace(u.href);
    location.reload();
  };
}

// ── кадр: рисуем, только когда что-то изменилось или в кадре живут вода, огонь, дверь
let last = 0,
  slow = 0,
  frames = 0,
  count = 0;
const times = [];
function resize() {
  engine.resize(innerWidth, innerHeight);
  rig.dirty = true;
}
function frame(t) {
  requestAnimationFrame(frame);
  if (document.hidden || !engine || engine.lost) {
    last = t;
    return;
  }
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  draw(t, dt);
}
function draw(t, dt) {
  if (time) time.tick(t, dt);
  if (story) story.tick(t);
  if (belong) {
    belong.step(dt);
    belong.tick(t);
  }
  rig.update(t);
  if (S.mode === 'visit' && !S.play) {
    roam(dt);
    stairLoop();
    if (S.zone === 'cellar' && !params.has('cellar') && !store.get('cellarPassed')) store.set('cellarPassed', '1');
  }
  if (t > hearAt) {
    hearAt = t + 160;
    listen();
  }
  const pose = rig.pose();
  if (pose.mode === 'visit' && !S.target) {
    /* зона известна */
  }
  const inZone = pose.mode === 'visit' ? zoneAt(pose.pos[0], pose.pos[1], pose.pos[2]) : null;
  if (engine.stale && t >= settleAt) {
    engine.settle(inZone);
    rig.dirty = true;
  }
  if (inZone && engine.ready(inZone)) rig.dirty = true;
  else if (!rig.busy && t > idleAt) {
    idleAt = t + 350;
    if (engine.idleCapture()) rig.dirty = true;
  }
  if (engine.drip(dt, pose.mode === 'visit' && inZone === 'kitchen')) rig.dirty = true;
  if (engine.stepFog()) rig.dirty = true;
  kettle();
  const live = engine.live(pose, inZone) && !reduced;
  if (!rig.dirty && !live) return false;
  rig.dirty = false;
  const snap = reduced || (rig.busy && rig.move.kind === 'cut') || dt === 0;
  if (engine.adapt(pose, inZone, dt, snap)) rig.dirty = true;
  engine.cull(pose.mode === 'visit' && !engine.renderer.shadowMap.needsUpdate ? inZone : null);
  engine.setView(pose);
  placeMarks();
  placeActs();
  const a = now();
  engine.render(reduced ? 1.3 : t / 1000, dt);
  $('veil').style.opacity = rig.fade;
  count++;
  const you = pose.mode === 'visit';
  for (const s of document.querySelectorAll('.plan'))
    if (s.offsetParent !== null)
      placeYou(
        s,
        pose.pos || [0, 0, 0],
        pose.yaw || 0,
        you && +s.dataset.floor === (pose.pos[1] > 7.9 ? 2 : pose.pos[1] > 3.4 ? 1 : 0)
      );
  if (dt > 0 && dt < 0.099) {
    times.push(dt * 1000);
    if (times.length > 600) times.shift();
  }
  if (live && !params.has('fix')) {
    frames++;
    if (dt > 0.036) slow++;
    if (frames >= 45) {
      if (slow > 30 && engine.dpr > 0.6) {
        engine.dpr = Math.max(0.6, engine.dpr * 0.8);
        resize();
      }
      frames = slow = 0;
    }
  }
  void a;
  return true;
}

// ── запуск и резерв
function fallback(reason) {
  document.body.dataset.state = 'fallback';
  $('splash').hidden = true;
  $('splash').style.display = 'none';
  $('fallback').hidden = false;
  $('fall-text').textContent = reason + ' Ниже — планы этажей и снимки комнат.';
  $('fall-plans').innerHTML = FLOORS.filter(f => !f.hidden)
    .map(f => `<div><h2>${f.title}</h2>${planSvg(f.index, { interactive: false })}</div>`)
    .join('');
  $('fall-list').replaceChildren(
    ...ROOMS.filter(r => zoneById[r.zone].stage !== 'later' && !zoneById[r.zone].hidden).map(r => {
      const src = (D.stills || {})[r.views[0].id],
        a = el('article');
      if (src) a.append(el('img', { src, alt: zoneById[r.zone].title, loading: 'lazy', width: 640, height: 360 }));
      a.append(el('h2', { textContent: zoneById[r.zone].title }), el('p', { textContent: r.text }));
      return a;
    })
  );
}
/** Части запечённого света: лампы, равноденствие и две опорные даты вокруг сегодняшней — сразу; остальные — после первого кадра. */
const lightKeys = () => Object.keys((D.light && D.light.url) || {});
async function lightChunk(k) {
  const src = new Uint8Array(await (await fetch(D.light.url[k])).arrayBuffer());
  const s = new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream('gzip')));
  return new Uint8Array(await s.arrayBuffer());
}
async function readLight(first) {
  if (!D.light) return null;
  const chunks = {};
  await Promise.all(
    lightKeys()
      .filter(k => first.has(k))
      .map(async k => {
        chunks[k] = await lightChunk(k);
      })
  );
  return { meta: D.light.meta, chunks };
}
async function start() {
  const bar = (p, text) => {
      $('load-bar').style.width = Math.round(p * 100) + '%';
      $('load-text').textContent = 'Готовим ' + text;
    },
    pause = () => new Promise(r => setTimeout(r, 0));
  buildRooms();
  try {
    engine = new Engine($('stage'), quality === 'eco' ? 'eco' : 'high');
  } catch (e) {
    console.warn(e);
    return fallback('Браузер не смог включить трёхмерную графику (WebGL).');
  }
  if (params.has('dpr')) engine.dpr = +params.get('dpr');
  $('stage').addEventListener('webglcontextlost', e => {
    e.preventDefault();
    engine.lost = true;
    document.body.dataset.state = 'loading';
    $('load-text').textContent = 'Видеокарта прервала работу, восстанавливаем';
  });
  $('stage').addEventListener('webglcontextrestored', () => location.reload());
  try {
    try {
      await Promise.race([
        Promise.all(
          ['Caveat', 'Bad Script', 'Marck Script', 'Neucha'].map(f => document.fonts.load(`24px "${f}"`, 'Аа'))
        ),
        new Promise(r => setTimeout(r, 2500)),
      ]);
    } catch {
      /* рукописные шрифты не важны для запуска */
    }
    const pr = datePair(dayOfYear(new Date())),
      first = new Set(['lamp', 'eq', pr.a, pr.b]);
    let light = null;
    try {
      light = await readLight(first);
    } catch (e) {
      console.warn('Запечённый свет не прочитан', e);
    }
    await engine.load(light, bar, pause);
    engine.pvs = D.pvs;
    setTimeout(async () => {
      for (const k of lightKeys().filter(q => !first.has(q))) {
        try {
          engine.addChunk(k, await lightChunk(k));
          rig.dirty = true;
        } catch (e) {
          console.warn('часть света не прочитана', k, e);
        }
      }
    }, 1500);
    if (D.frost) {
      const img = new Image();
      img.onload = () => {
        engine.setFrost(img);
        rig.dirty = true;
      };
      img.src = D.frost;
    }
    resize();
    addEventListener('resize', resize);
    bindInput();
    $('next').addEventListener('scroll', edge);
    addEventListener('resize', edge);
    mountKeys();
    games = mountPlay({
      S,
      rig,
      engine: () => engine,
      $,
      el,
      store,
      now,
      refresh,
      loose,
      toPalace: t => {
        sheet('palace', true);
        palace.fill(t);
      },
      evening: () => {
        let h = HOURS.evening;
        while (h < 23.75 && sunAt(h, engine.day).elevation > -3) h += 0.25;
        setHour(h, true);
      },
      dark: () => engine.air.sun === 0,
      sheet: id => sheet(id),
      stopWalk: () => {
        held.clear();
        vel[0] = vel[1] = 0;
        rig.foot = null;
      },
    });
    games.setup();
    if (games.typed()) engine.games.type(games.typed());
    palace = mountPalace({
      box: $('palace').querySelector('.body'),
      loci: LOCI,
      viewById,
      goTo,
      engine,
      rig,
      store,
      refresh,
      view: () => S,
      onFull: grow,
      initials: setInitials,
    });
    cellarRows();
    let h = params.has('cellar')
      ? 'cellar'
      : location.hash.slice(1) || (params.has('orbit') || params.has('manual') ? '' : 'court');
    // в подвал по ссылке не попасть, пока через дверь не прошли сами; ?cellar — вход для проверки, без отметки
    if (viewById[h] && zoneById[viewById[h].zone].hidden && !params.has('cellar') && !store.get('cellarPassed')) {
      h = 'side-area';
      if (location.hash) history.replaceState(null, '', location.pathname + location.search + '#side-area');
    }
    if (viewById[h]) {
      const v = viewById[h],
        e = eyeOf(v, floorOf);
      rig.mode = 'visit';
      rig.pos = e;
      rig.fov = 60;
      Object.assign(rig, { yaw: 0 });
      const d = v.look.map((x, i) => x - e[i]);
      rig.yaw = Math.atan2(-d[0], -d[2]);
      rig.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
      S.mode = 'visit';
      S.view = h;
      S.zone = v.zone;
    }
    engine.setLid('fridge', true, true);
    engine.setLid('fridge-drawer', true, true);
    engine.setLid('cellar-door', !params.has('cellar'), true);
    walker.lids = id => engine.lidOpen(id);
    engine.onDrip = () => drip(S.zone === 'kitchen' ? 1 : 0.4);
    engine.onThunder = d => thunder(d, S.mode === 'visit' && S.zone && indoor(S.zone) ? 0.6 : 1);
    setVolume(+(store.get('volume') ?? 1));
    // рояль в гостиной — записанный концертный рояль Sonatina (docs/plan-music.md, Д2)
    setPianoVoice((m, v) => (hasSet('piano') ? sampleNote('piano', m, v, { gain: 0.9, wet: 0.5 }) : null));
    // наборы режутся заранее, чтобы первая клавиша не ждала: после первого жеста, когда звук уже включён
    addEventListener(
      'pointerdown',
      () => setTimeout(() => ['piano', 'tubular'].forEach(k => MusicSets.loadSet(k)), 1500),
      { once: true }
    );
    story = mountStory({
      S,
      rig,
      $,
      el,
      store,
      games,
      sheet: id => sheet(id),
      engine: () => engine,
      toast,
      dark: () => engine.air.sun === 0,
      palaces: () => palace,
      things: () => belong,
      onFinale: () => startFinale(),
    });
    belong = mountBelongings({
      engine,
      rig,
      S,
      store,
      story: () => story,
      games,
      palace: () => palace,
      $,
      el,
      sheet: id => sheet(id),
      toast,
      walker,
      makeSolid,
      sight,
    });
    ACTIONS.push(...belong.actions);
    {
      // стопка пластинок у граммофона: сменить, прочитать конверт (docs/plan-music.md, Д3)
      const g = ACTIONS.find(a => a.id === 'gramophone');
      ACTIONS.push({
        id: 'record-next',
        kind: 'record',
        zone: 'attic',
        at: [g.at[0] + 0.25, g.at[1] - 0.25, g.at[2]],
        r: g.r,
        on: 'Сменить пластинку',
        hide: () => records().length < 2 || !!S.discSelf,
      });
    }
    // шкатулка у стула в подвале: столько тактов, сколько рядов у пола (docs/plan-music.md, Д5)
    ACTIONS.push({
      id: 'cellar-box',
      kind: 'box',
      zone: 'cellar',
      at: [4.85, -3.9 + 0.5, -2.45], // фонарь у стула — он же шкатулка: снизу ключ завода
      r: 0.3,
      on: 'Завести шкатулку',
      off: 'Остановить шкатулку',
    });
    {
      const c = ACTIONS.find(a => a.kind === 'chime');
      if (c)
        ACTIONS.push({
          id: 'clock-wind',
          kind: 'wind',
          zone: c.zone,
          at: [c.at[0], c.at[1] - 0.25, c.at[2]],
          r: c.r,
          on: 'Завести часы ключом',
          hide: () => !store.get('clockKey'),
        });
    }
    story.mount();
    $('help-found').onclick = () => sheet('found');
    refresh();
    engine.snapDoors();
    time = mountTime({ S, engine: () => engine, $, store, rig, now, setHour });
    dreams = mountDreams({ S, $, el, store, engine: () => engine, games, rig, now, setHour, time, story, toast });
    {
      const l = params.get('light'),
        d = params.get('date');
      time.start(l ? (l in HOURS ? HOURS[l] : +l || HOURS.day) : null);
      if (d) {
        const [y, m, q] = d.split('-').map(Number);
        if (y) time.setDate(new Date(y, m - 1, q), true);
      }
      if (params.get('sky')) time.setSky(params.get('sky'));
      if (params.get('lamps')) time.setLamps(params.get('lamps'));
      engine.snapDoors();
      if (params.has('lit')) {
        time.setLamps('manual');
        const on = new Set(params.get('lit').split(','));
        GROUPS.forEach((g, i) => engine.setLamp(i, on.has(g), true));
      }
    }
    draw(now(), 0);
    document.body.dataset.state = 'ready';
    if (!params.has('manual'))
      requestAnimationFrame(t => {
        last = t;
        frame(t);
      });
  } catch (e) {
    console.error(e);
    fallback('Дом не удалось собрать: ' + e.message + '.');
  }
}
window.villa = {
  ACTIONS,
  music: Music,
  musicSets: MusicSets,
  opened,
  get belong() {
    return belong;
  },
  get story() {
    return story;
  },
  get dreams() {
    return dreams;
  },
  get time() {
    return time;
  },
  get games() {
    return games;
  },
  zoneAt,
  act,
  tapAt,
  held,
  press,
  leavePiano,
  S,
  rig,
  goTo,
  orbit,
  plan,
  step,
  mood,
  setHour,
  draw,
  VIEWS,
  ROUTE,
  get engine() {
    return engine;
  },
  get palace() {
    return palace;
  },
  stats: () => ({ ...engine.stats(), rendered: count, frame: pct() }),
};
function pct() {
  const s = [...times].sort((a, b) => a - b);
  return s.length
    ? { n: s.length, p50: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1) }
    : null;
}
start();
