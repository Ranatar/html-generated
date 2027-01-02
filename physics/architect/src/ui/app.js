// Состояние интерфейса и связь с исполнителем. Мир живёт там; здесь — только последний кадр и ряды для рисования.
import { createClient } from '../runtime/client.js';
import { createExtensions } from '../runtime/extensions.js';
import { createCamera } from '../view/camera.js';
import { createQuality } from '../view/quality.js';
import { unitOf } from '../laws/params.js';
import { seriesIn } from '../history/recorder.js';
import { BRANCH_COLORS } from './dom.js';
import { THEMES } from './themes.js';

const PREFS = 'architect-view';
/** Вид запоминается в браузере; если хранилище недоступно, просто берутся значения по умолчанию. */
const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem(PREFS)) ?? {};
  } catch {
    return {};
  }
})();

/* global __WORKER_SRC__ */
/** Текст рабочего потока: он же — для потоков серии. */
export const WORKER = __WORKER_SRC__;
export const app = {
  frame: null,
  raw: new Map(),
  series: new Map(),
  comoving: false,
  lab: null, // raw — ряды как пришли; series — ряды того мира, что на экране
  selected: null,
  mode: 'worker',
  speed: 1,
  metric: 'e',
  dockTab: 'chart',
  diagram: 'hr',
  panel: null,
  layers: {
    trails: true,
    forecast: true,
    vectors: true,
    grid: true,
    labels: true,
    ghosts: true,
    zones: true,
    halo: true,
    signals: true,
    causes: true,
    relations: true,
    hidden: true,
    field: false,
    lens: false,
    ...saved.layers,
  },
  trueScale: false,
  calm: saved.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
  origin: 'inertial',
  draft: null,
  hoverTime: null,
  guide: {},
  prediction: '',
  title: '',
  saved: null,
  storageError: null,
  card: null,
  journal: { kind: 'all', body: '', text: '', rule: '', source: '', watcher: '' },
  listeners: new Set(),
  camera: createCamera(),
  client: null,
  extensions: createExtensions(),
  waves: [],
  gone: new Map(),
  diagnostics: false,
  paint: null,
  theme: THEMES[saved.theme] ? saved.theme : 'lab',
  gateDraft: null,
  map: null,
  mapOn: false,
  modelShown: null,
  beside: null,
  sharedCamera: true,
  probe: null,
  errors: [],
  config: null,
  editor: null, // расстановка, карта и модель — только показ; config — описание мира, созданного здесь
};
export function remember() {
  try {
    localStorage.setItem(
      PREFS,
      JSON.stringify({
        layers: app.layers,
        calm: app.calm,
        theme: app.theme,
        quality: app.quality.auto ? 'auto' : app.quality.level,
      })
    );
  } catch {
    /* вид просто не запомнится */
  }
}
app.quality = createQuality({
  level: ['low', 'medium', 'high'].includes(saved.quality) ? saved.quality : 'high',
  auto: !['low', 'medium', 'high'].includes(saved.quality),
  onChange: () => {
    app.onQuality?.();
    remember();
    refresh(true);
  },
});

/** Волны на сцене — расширение-представление: слушает события и рисует кольца. Приборы от него не зависят. */
app.extensions.register({
  id: 'wavefronts',
  class: 'view',
  label: 'Фронты волн',
  on: {
    'compact.merged': (e, p) => app.waves.push({ kind: 'gravity', x: e.facts.at, t: e.time, branch: p.branch }),
    'star.supernova': (e, p) => {
      const b = p.place(e.participants);
      if (b) app.waves.push({ kind: 'light', x: b, t: e.time, branch: p.branch });
    },
  },
});

/** Единицы профиля. T — короткая подпись времени. */
export const units = () => {
  const u = app.frame?.units ?? { length: 'L', mass: 'M', time: 'T' };
  return { L: u.length, M: u.mass, T: u.time === 'год' ? 'г.' : u.time };
};
export const unitFor = text => (app.frame ? unitOf(app.frame.profile, text) : text);

/** Перерисовать панели: не чаще, чем разрешает качество, если не просят сразу. */
let pending = 0;
export function refresh(now = false) {
  if (now) {
    clearTimeout(pending);
    pending = 0;
    app.listeners.forEach(f => f());
    return;
  }
  if (!pending)
    pending = setTimeout(() => {
      pending = 0;
      app.listeners.forEach(f => f());
    }, app.quality.now.refresh);
}
export const colorOf = branchId =>
  BRANCH_COLORS[(branchId === 'main' ? 0 : Number(branchId.slice(1))) % BRANCH_COLORS.length];

/** Штрих ветви: вместе с цветом, чтобы линии различались и без него. У исходной линия сплошная. */
const DASHES = [null, [8, 4], [2, 4], [10, 3, 2, 3], [14, 5], [5, 3, 1, 3], [3, 7], [10, 3, 2, 3, 2, 3]];
export const dashOf = branchId => DASHES[(branchId === 'main' ? 0 : Number(branchId.slice(1))) % DASHES.length];

let lastKey = '';
function onFrame(f) {
  const first = !app.frame || app.frame.gen !== f.gen;
  if (first) {
    app.beside = null;
    app.raw.clear();
    app.series.clear();
    app.comoving = false;
    app.hoverTime = null;
    app.waves = [];
    app.gone = new Map();
    app.dustGroup = null;
    app.card = null;
    app.extensions.attach(f.gen);
    if (app.origin !== 'inertial' && app.origin !== 'center') app.origin = 'inertial';
  }
  const moved = !first && app.frame.domain !== f.domain;
  app.frame = f;
  if (moved) {
    app.selected = null;
    app.card = null;
    app.draft = null;
    app.dustGroup = null;
    app.waves = [];
    app.origin = 'inertial';
    inView();
    app.onEnter?.();
  }
  if (!f.empty) {
    if (f.dust && app.dustGroup?.length !== f.dustCount) groupDust(f);
    const place = ids => f.bodies.find(b => ids.includes(b.id))?.x ?? f.signals[f.signals.length - 1]?.x ?? null;
    app.extensions.publish(f.gen, f.events, { branch: f.branch, t: f.t, place });
    for (const e of f.events) if (e.kind === 'body.removed') app.gone.set(e.participants[0], e);
  }
  const key = [
    f.gen,
    f.domain,
    f.branch,
    f.running,
    f.past,
    f.revision,
    f.eventCount,
    f.branches?.length,
    f.notice?.level,
    f.seeking,
  ].join();
  refresh(key !== lastKey);
  lastKey = key;
}
/** Цвет пыли — по галактике, к которой трассер был ближе всего в начале; дальше он не меняется. */
function groupDust(f) {
  const big = f.bodies.filter(b => b.galaxy),
    n = f.dust.length / 3,
    out = new Uint8Array(n).fill(2);
  if (big.length > 1)
    for (let i = 0; i < n; i++) {
      let best = Infinity;
      big.slice(0, 2).forEach((b, k) => {
        const d = (f.dust[i * 3] - b.x[0]) ** 2 + (f.dust[i * 3 + 1] - b.x[1]) ** 2 + (f.dust[i * 3 + 2] - b.x[2]) ** 2;
        if (d < best) {
          best = d;
          out[i] = k;
        }
      });
    }
  app.dustGroup = out;
}

export function start() {
  app.client = createClient(WORKER, {
    onMode(mode, why) {
      app.mode = mode;
      app.modeWhy = why;
      refresh();
      if (mode === 'failed') {
        app.errors.push(String(why ?? 'сбой расчёта'));
        app.onCrash?.(why);
      }
    },
    onFrame,
  });
  setInterval(pull, 200);
}

let pulling = false,
  pulledKey = '',
  wave = null;
/** Догрузить ряды: только то, чего ещё нет. force — дождаться идущей загрузки и взять самое свежее: так делает выгрузка. */
export async function pull(force = false) {
  if (pulling && !force) return;
  while (pulling) await wave;
  wave = fetchRows(force);
  await wave;
}
async function fetchRows(force) {
  const f = app.frame;
  if (!f || f.empty) return;
  const key = `${f.gen}|${!!f.sealed}|${f.revision}|${f.branches.map(b => b.id + b.tick).join()}`;
  if (!force && key === pulledKey) return;
  pulling = true;
  const have = Object.fromEntries(
    [...app.raw].map(([id, s]) => [id, { stride: s.stride, tick: s.list[s.list.length - 1]?.tick ?? -1 }])
  );
  const r = await app.client.ask('series', { have });
  pulling = false;
  if (!r.ok || app.frame.gen !== r.gen) return;
  pulledKey = key;
  for (const id of [...app.raw.keys()]) if (!r.series[id]) app.raw.delete(id);
  for (const [id, s] of Object.entries(r.series)) {
    const old = app.raw.get(id);
    if (s.full || !old) {
      app.raw.set(id, { stride: s.stride, list: s.list, tail: s.tail });
      continue;
    }
    const from = have[id].tick;
    old.list = old.list.filter(x => x.tick < from).concat(s.list);
    old.tail = old.tail
      .filter(x => x.tick < from)
      .concat(s.tail)
      .slice(-1500);
  }
  inView();
  refresh();
}
/** Ряды мира, который на экране: космоса целиком или открытой области. */
function inView() {
  const d = app.frame.domain;
  app.series = d
    ? new Map([...app.raw].map(([id, s]) => [id, { ...s, list: seriesIn(s.list, d), tail: seriesIn(s.tail, d) }]))
    : new Map(app.raw);
}

/** Запрос с показом отказа. */
export async function ask(type, data) {
  const r = await app.client.ask(type, data);
  const bad = r.diagnostics?.find(d => d.severity === 'error');
  if (!r.ok && bad) say(`${bad.message}${bad.fix ? ' ' + bad.fix : ''}`, 'error');
  return r;
}
export async function command(kind, payload) {
  const r = await ask('command', { kind, payload });
  if (r.restarted) say('Архитектор правит только начало: создана новая ветвь с нулевого такта.');
  return r;
}
let sayTimer = 0,
  toast = null; // ссылка своя: окно могло закрыться вместе со строкой внутри
/** Когда рабочий экран закрыт или поверх него открыто окно, сообщение показывается отдельной строкой внизу. */
app.listeners.add(() => {
  const el = (toast ??= document.getElementById('toast')),
    top = [...document.querySelectorAll('dialog[open]')].pop(),
    on = !!app.toast && (!!top || document.getElementById('work').hidden),
    home = top ?? document.body;
  if (el.hidden === on) el.hidden = !on;
  if (on) {
    if (el.parentNode !== home) home.append(el);
    el.textContent = app.toast.message;
    el.className = app.toast.level;
  } else if (el.parentNode !== document.body) document.body.append(el);
});
export function say(message, level = 'info') {
  app.toast = { message, level };
  clearTimeout(sayTimer);
  sayTimer = setTimeout(
    () => {
      app.toast = null;
      refresh(true);
    },
    level === 'error' ? 8000 : 3500
  );
  refresh(true);
}
export const body = id => app.frame?.bodies?.find(b => b.id === id) ?? null;
/** Имена не тел: групп, носителей, субъектов и линий жизни. */
const ALIAS = {
  g: id =>
    app.frame?.society?.groups.find(g => g.id === id)?.name ??
    [...(app.frame?.events ?? [])].reverse().find(e => e.participants[0] === id && e.facts.name)?.facts.name,
  c: id => app.frame?.minds?.carriers.find(c => c.id === id)?.name,
  n: id => app.frame?.nested?.sims.find(q => q.id === id)?.name,
  y: id => app.frame?.nested?.copies.find(q => q.id === id)?.name,
  x: id =>
    app.frame?.exotic?.find(q => q.id === id)?.name ??
    [...(app.frame?.events ?? [])].reverse().find(e => e.participants[0] === id && e.facts.name)?.facts.name,
  s: id => (/^s\d+$/.test(id) ? `субъект ${Number(id.slice(1))}` : null),
  l: id => (/^l\d+$/.test(id) ? `линия ${Number(id.slice(1))}` : null),
};
/** Имя тела, даже если его уже нет: из последних событий. */
export function nameOf(id) {
  const b =
    body(id) ??
    app.frame?.cosmos?.domains.find(d => d.id === id) ??
    app.frame?.net?.nodes.find(n => n.id === id) ??
    app.frame?.net?.agents?.find(a => a.id === id) ??
    app.frame?.structures?.transit.find(q => q.body.id === id)?.body;
  if (b) return b.name;
  const local = ALIAS[id?.[0]]?.(id);
  if (local) return local;
  if (/^h\d+$/.test(id)) return `гало ${Number(id.slice(1))}`;
  for (const e of [...(app.frame?.events ?? [])].reverse()) {
    const p = e.facts.parents?.find?.(x => x.id === id);
    if (p) return p.name;
    if (e.participants[0] === id && e.facts.before?.name) return e.facts.before.name;
  }
  return id;
}
/** Имена участников события: у событий области они записаны в нём самом. */
export const namesIn = e => id =>
  (e.domain && app.frame.domain !== e.domain ? e.names?.[id] : null) ??
  (e.names?.[id] && !body(id) ? e.names[id] : nameOf(id));
/** Открыть область на экране или вернуться к космосу (null). */
export const enter = id => ask('enter', { id });
/** Кем стало тело: идём по слияниям до ныне живущего потомка. */
export function heirOf(id) {
  let now = id;
  for (const e of app.frame?.events ?? []) {
    if (e.kind === 'body.merged' && (e.participants[0] === now || e.participants[1] === now)) now = e.facts.result;
    else if (e.kind === 'galaxy.merged' && e.participants.slice(0, 2).includes(now)) now = e.participants[2];
  }
  return now !== id && body(now) ? now : null;
}
