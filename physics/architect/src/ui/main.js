// Сборка страницы: верхняя строка, сцена, цикл рисования, указатель.
import { h, $, num, text, show } from './dom.js';
import { app, start, refresh, colorOf, dashOf, body, ask, say, units, namesIn } from './app.js';
import { act, bindKeys, flyStep, frameAll, toggle } from './actions.js';
import { home, candidates } from './dialogs.js';
import { draftBody, anchorOf } from './draft.js';
import { openStorage, bindAutosave, crashDialog, saveDiagnostics } from './files.js';
import { buildLeft } from './panel-left.js';
import { buildRight } from './panel-right.js';
import { buildDock } from './dock.js';
import { createStage, conic } from '../view/stage.js';
import { shownScale, legendOf } from '../view/cosmic.js';
import { placesAt } from '../view/chart.js';
import { LEVELS } from '../view/quality.js';
import { describe } from './journal.js';
import { zones } from './traits.js';
import { choice } from './forms.js';
import { luminosity } from '../laws/stellar.js';
import { elements } from '../systems/orbit.js';
import { add, sub, scale } from '../core/vec.js';
import { applyTheme } from './themes.js';
import { ROLES } from '../roles/roles.js';
import { placeMouth, structureCard } from './dialogs-structures.js';
import { probeDialog } from './dialogs-living.js';
import { toggleCell } from './net-forms.js';
import { innerSky } from '../view/net.js';
import { predict } from '../roles/study.js';
import { buildBeside, paintBeside } from './beside.js';

const canvas = $('#view'),
  cam = app.camera,
  stage = createStage(canvas, cam);

/** Прогноз по формуле верен только для двух одиноких тел без смягчения и шума. */
function foreseen(f) {
  const heavy = f.bodies.filter(b => b.m > 0);
  return (
    !!f.orbit?.eVec &&
    heavy.length === 2 &&
    !heavy.some(b => b.galaxy || b.halo || b.cloud) &&
    f.params.epsilon === 0 &&
    f.params.noiseSigma === 0
  );
}
function buildTop() {
  const title = h('span', { class: 'title' }),
    role = h('span', { class: 'role', title: 'Роль в этой партии' }),
    state = h('span', { class: 'state', role: 'status' });
  const menu = h(
    'div',
    { class: 'tools' },
    h('button', { onclick: () => act('save'), id: 'save' }, 'Сохранить'),
    h('button', { onclick: () => act('exports'), id: 'exports' }, 'Выгрузить'),
    h('button', { onclick: () => act('open'), id: 'open' }, 'Открыть'),
    h('button', { onclick: () => act('view'), id: 'look' }, 'Вид'),
    h('button', { onclick: () => act('help'), 'aria-label': 'Справка' }, '?')
  );
  $('#top').append(h('button', { class: 'brand', onclick: home }, 'Архитектор Вселенной'), title, role, state, menu);
  app.listeners.add(() => {
    const f = app.frame,
      on = f && !f.empty && !$('#work').hidden;
    show($('#top'), !!on);
    if (!on) return;
    text(title, f.domain ? [app.title, ...f.where.map(q => q.name)].join(' / ') : app.title);
    text(role, ROLES[f.role].label);
    role.title = ROLES[f.role].text;
    text(
      state,
      app.storageError
        ? 'Автосохранение не работает — сохраняйте в файл'
        : f.dirty
          ? 'Есть несохранённое'
          : app.saved
            ? `Сохранено в ${app.saved.toLocaleTimeString('ru-RU', { timeStyle: 'short' })}`
            : ''
    );
    state.className = 'state' + (app.storageError ? ' warn' : '');
  });
}

/** Сколько места занято в браузере: спрашивается раз в полминуты. */
let roomText = '',
  roomAt = -1e9;
function room() {
  if (performance.now() - roomAt > 30000) {
    roomAt = performance.now();
    navigator.storage
      ?.estimate?.()
      .then(e => {
        roomText = `Хранилище: занято ${num(e.usage / 1048576, 3)} из ${num(e.quota / 1048576, 4)} МиБ`;
      })
      .catch(() => {});
  }
  return roomText || 'Хранилище: размер неизвестен';
}
/** Плоская сцена: событийный мир или небо группы. Камера и слои к ней не относятся. */
const flat = f => !!f.net || !!f.inner;
function buildStageTools() {
  $('#stage').append(h('button', { id: 'unhide', onclick: () => act('chrome') }, 'Вернуть панели'));
  const LAYERS = [
    ['trails', 'Следы', f => f.bodies.length > 0],
    ['forecast', 'Прогноз', f => foreseen(f) || (!!f.sealed && !!f.study && !!app.modelShown)],
    ['vectors', 'Скорости', f => f.bodies.length > 0 && !f.sealed],
    ['grid', 'Сетка', f => !flat(f)],
    ['zones', 'Зона тепла', f => f.params.climate === 'on'],
    ['halo', 'Тёмная материя', f => f.bodies.some(b => b.galaxy || b.halo)],
    ['field', 'Поле', f => f.params.G > 0 && f.bodies.some(b => b.m > 0) && !f.sealed],
    ['lens', 'Линзы (украшение)', f => f.bodies.some(b => b.kind === 'blackhole' || b.kind === 'quasar')],
    ['signals', 'Сигналы', f => f.instruments.length > 0 || app.waves.length > 0 || !!f.society],
    ['ghosts', 'Другие ветви', f => f.branches.length > 1],
    ['causes', 'Причины', f => !!app.card && f.bodies.length > 0],
    ['relations', 'Связи', f => !!f.society?.links.length || !!f.minds?.links.length],
    ['hidden', 'Скрытое', f => !!f.study?.hidden?.length],
  ];
  const buttons = LAYERS.map(([k, l]) => h('button', { 'data-layer': k, onclick: () => toggle(k) }, l));
  const coords = h(
    'button',
    {
      id: 'comoving',
      title: 'Сопутствующие координаты не растут вместе с масштабом',
      onclick: () => {
        app.comoving = !app.comoving;
        refresh(true);
      },
    },
    'Без расширения'
  );
  const size = h(
    'button',
    {
      onclick: () => {
        app.trueScale = !app.trueScale;
        refresh(true);
      },
    },
    'Размеры 1 : 1'
  );
  const reset = h('button', { onclick: () => act('reset') }, 'Показать всё'),
    above = h('button', { onclick: () => act('top') }, 'Сверху'),
    around = h(
      'button',
      { id: 'orbitCamera', title: 'Вращение вокруг выбранного тела или середины мира', onclick: () => act('orbit') },
      'Орбита'
    ),
    flight = h(
      'button',
      {
        id: 'flight',
        title: 'Свободная камера: W, S, A, D, Q, X и мышь',
        onclick: () => {
          act('free');
          canvas.focus({ preventScroll: true });
        },
      },
      'Полёт'
    );
  const origin = choice(
    [
      ['inertial', 'Отсчёт: неподвижный'],
      ['center', 'Отсчёт: центр масс'],
    ],
    v => {
      app.origin = v;
      refresh(true);
    },
    { 'aria-label': 'Система отсчёта', id: 'origin' }
  );
  const heirBtn = h('button', {
    id: 'heir',
    onclick: () => {
      cam.state.follow = app.heir;
      app.selected = app.heir;
      app.heir = null;
      refresh(true);
    },
  });
  $('#viewtools').append(heirBtn, ...buttons, coords, size, origin, reset, above, around, flight);
  const legend = $('#legend'),
    notice = $('#notice'),
    words = h('div'),
    monitor = h(
      'div',
      { id: 'monitor', hidden: true },
      words,
      h('button', { class: 'small', onclick: saveDiagnostics }, 'Сохранить отчёт')
    );
  $('#stage').append(monitor);
  let noticeKey = '',
    originKey = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(app.layers[b.dataset.layer]));
      show(b, !LAYERS[i][2] || !!LAYERS[i][2](f));
    });
    const top = !!f.cosmos && !f.domain;
    show(size, !top && !flat(f) && !f.sealed);
    show(origin, !top && !flat(f));
    show(reset, !flat(f));
    show(above, !flat(f));
    show(around, !flat(f));
    show(flight, !flat(f));
    flight.setAttribute('aria-pressed', String(cam.state.fly));
    around.setAttribute('aria-pressed', String(!cam.state.fly && !cam.state.follow));
    show(coords, top && f.params.expansion !== 'static');
    coords.setAttribute('aria-pressed', String(app.comoving));
    if (app.heir && !body(app.heir)) app.heir = null;
    show(heirBtn, !!app.heir);
    if (app.heir) text(heirBtn, `Следить: ${body(app.heir).name}`);
    size.setAttribute('aria-pressed', String(app.trueScale));
    if (app.origin !== 'inertial' && app.origin !== 'center' && !body(app.origin)) app.origin = 'inertial';
    const ok = app.origin + (body(app.origin)?.name ?? '');
    if (ok !== originKey) {
      originKey = ok;
      while (origin.options.length > 2) origin.remove(2);
      if (body(app.origin)) origin.append(h('option', { value: app.origin }, `Отсчёт: ${body(app.origin).name}`));
    }
    if (origin.value !== app.origin) origin.value = app.origin;
    text(
      legend,
      f.net
        ? ''
        : f.inner
          ? 'Что известно группе. Места условные: расстояний она не знает'
          : f.sealed
            ? 'Показаны последние измерения, а не настоящие положения'
            : top
              ? legendOf(f.cosmos, app.comoving)
              : app.enlarged && !app.trueScale
                ? 'Тела увеличены'
                : ''
    );
    show(monitor, app.diagnostics);
    if (app.diagnostics)
      text(
        words,
        [
          `Картинка: ${app.quality.fps} кадров/с, ${num(app.quality.cost, 2)} мс на кадр, качество «${LEVELS[app.quality.level].label.toLowerCase()}»${app.quality.auto ? ' (автоматически)' : ''}`,
          `Расчёт: ${app.mode === 'worker' ? 'отдельный поток' : app.mode === 'main' ? 'основной поток — ' + (app.modeWhy ?? '') : 'сбой'}, ${num(f.rate, 3)} ${units().T} в секунду`,
          `Тел: ${f.total}, такт ${f.step.num}/${f.step.den} ${units().T}, зерно ${f.seed}`,
          `Дрейф энергии ${num(f.balance.energy, 2)}`,
          room(),
        ].join('\n')
      );
    const n = app.toast
      ? { key: app.toast.message, text: app.toast.message, level: app.toast.level }
      : f.halted
        ? { key: f.halted.code, text: `Мир остановлен. ${f.halted.message}`, level: 'error' }
        : f.notice?.level === 'event' && !f.running
          ? {
              key: f.notice.event.id + f.branch,
              text: describe(f.notice.event, namesIn(f.notice.event)),
              level: ['task.done', 'life.origin'].includes(f.notice.event.kind) ? 'good' : 'event',
              event: f.notice.event.id,
            }
          : f.notice?.level === 'limit'
            ? { key: 'limit', text: f.notice.message, level: 'event' }
            : f.notice?.level === 'error'
              ? { key: f.notice.code, text: f.notice.message, level: 'error' }
              : null;
    if ((n?.key ?? '') !== noticeKey) {
      noticeKey = n?.key ?? '';
      notice.className = n ? n.level : '';
      notice.replaceChildren(
        ...(n
          ? [
              n.text,
              n.event
                ? h(
                    'button',
                    {
                      class: 'small',
                      onclick: () => {
                        app.dockTab = 'log';
                        app.panel = 'dock';
                        app.openCard(n.event);
                      },
                    },
                    'Почему?'
                  )
                : null,
            ].filter(Boolean)
          : [])
      );
    }
  });
}

/** На узком экране главное из нижней панели постоянно на виду: шаг, скорость, время и ветвь. */
function buildMini() {
  const mini = h('div', { class: 'mini' }),
    branch = h('button', {
      class: 'branch-now',
      title: 'Открыть историю ветвей',
      onclick: () => {
        app.panel = app.panel === 'dock' ? null : 'dock';
        refresh(true);
      },
    }),
    bar = $('.transport'),
    moved = [$('#one'), $('#speed'), $('.clock')],
    home = $('#until'),
    narrow = matchMedia('(max-width: 860px)');
  $('#tabs').prepend(mini);
  const place = () => {
    if (narrow.matches) mini.append(...moved, branch);
    else for (const el of moved) bar.insertBefore(el, el === moved[2] ? home.nextSibling : home);
  };
  narrow.addEventListener('change', place);
  place();
  app.listeners.add(() => {
    const f = app.frame;
    if (f && !f.empty) text(branch, f.branches.find(b => b.id === f.branch)?.name ?? '');
  });
}
function buildTabs() {
  const items = [
    ['left', 'Опыт'],
    ['right', 'Свойства'],
    ['dock', 'История'],
  ];
  const bs = items.map(([k, l]) =>
    h(
      'button',
      {
        onclick: () => {
          app.panel = app.panel === k ? null : k;
          refresh(true);
        },
      },
      l
    )
  );
  $('#tabs').append(h('button', { class: 'primary', onclick: () => act('play') }, 'Пуск'), ...bs);
  app.listeners.add(() => {
    document.body.dataset.panel = app.panel ?? '';
    bs.forEach((b, i) => b.setAttribute('aria-pressed', String(app.panel === items[i][0])));
    if (app.frame) text($('#tabs .primary'), app.frame.running ? 'Пауза' : 'Пуск');
  });
}

// ---------- рисование ----------
/** Сколько прошлого держать в следе: около двух оборотов пары или 12 единиц времени. */
const trailSpan = f =>
  f.orbit?.period && f.bodies.length < 30
    ? Math.min(400, Math.max(1, 1.9 * (f.profile === 'planetary.v1' ? 1 : f.orbit.period)))
    : 12;
/** Положение начала отсчёта в момент t по ряду; null — отсчёт неподвижный. */
function originAt(f, list) {
  if (app.origin === 'inertial') return null;
  if (app.origin === 'center') return t => f.balance.center.map((c, i) => c - f.balance.drift[i] * (f.t - t));
  const now = body(app.origin)?.x;
  return now ? (t, at) => at?.[app.origin] ?? placesAt(list, t)?.[app.origin] ?? now : null;
}
function paths(list, f, span, color, alpha, width, ids, limit, shift, now, dash = null) {
  const from = f.t - span,
    part = list.filter(s => s.t >= from && s.t <= f.t + 1e-9),
    skip = Math.max(1, Math.ceil(part.length / limit)),
    out = [];
  for (const id of ids) {
    const pts = [];
    for (let i = 0; i < part.length; i++) {
      if (i % skip && i !== part.length - 1) continue;
      const x = part[i].at[id];
      if (x) pts.push(shift ? add(sub(x, shift(part[i].t, part[i].at)), now) : x);
    }
    if (pts.length > 1) out.push({ points: pts, color, width, alpha, dash });
  }
  return out;
}
const pickSeries = (s, f, span) =>
  s.tail[0]?.t <= f.t - span || s.tail[0]?.tick === s.list[0]?.tick ? s.tail : s.list;

function paint() {
  const f = app.frame;
  if (!f || f.empty || $('#work').hidden) return;
  const c = cam.state,
    q = app.quality.now;
  if (c.follow) {
    const b = body(c.follow),
      way = f.structures?.transit.some(q => q.body.id === c.follow);
    if (b) cam.lookAt(b.x);
    else if (!way) {
      const heir = f.bodies.find(x => x.parents.includes(c.follow));
      c.follow = null;
      app.heir = heir?.id ?? null;
      say(
        heir
          ? `Тело, за которым следила камера, исчезло. Его преемник — ${heir.name}: следить за ним можно кнопкой под сценой.`
          : 'Тело, за которым следила камера, исчезло. Преемника у него нет, камера остановлена.'
      );
    }
  }
  if (flat(f)) {
    stage.draw({
      net: f.net ?? innerSky(f.inner),
      selected: app.selected,
      layers: app.layers,
      calm: app.calm,
      quality: q,
    });
    app.enlarged = false;
    return;
  }
  const own = app.series.get(f.branch),
    trails = [],
    ghosts = [],
    color = colorOf(f.branch),
    span = trailSpan(f),
    ids = f.bodies.filter(b => b.m > 0 || f.bodies.length <= 24).map(b => b.id);
  const shift = own && originAt(f, own.list),
    now = shift && (app.origin === 'center' ? f.balance.center : body(app.origin).x);
  if (shift && !c.follow) {
    if (app.lastOrigin) cam.lookAt(add(c.target, sub(now, app.lastOrigin)));
    app.lastOrigin = now;
  } else app.lastOrigin = null;
  if (app.layers.ghosts)
    for (const b of f.branches) {
      if (b.id === f.branch) continue;
      const s = app.series.get(b.id);
      if (!s) continue;
      const fine = pickSeries(s, f, span);
      trails.push(...paths(fine, f, span, colorOf(b.id), 0.5, 1.2, ids, q.trail, shift, now, dashOf(b.id)));
      const at = placesAt(fine, f.t);
      if (at && f.bodies.length <= 60)
        ghosts.push({ color: colorOf(b.id), bodies: f.bodies.filter(x => at[x.id]).map(x => ({ ...x, x: at[x.id] })) });
    }
  if (own)
    trails.push(
      ...paths(
        pickSeries(own, f, span),
        f,
        span,
        color,
        f.bodies.length > 24 ? 0.5 : 0.95,
        f.bodies.length > 24 ? 1 : 2,
        ids,
        q.trail,
        shift,
        now,
        dashOf(f.branch)
      )
    );
  // исследователь видит следы своих измерений и рядом — путь проб по своей модели
  if (f.sealed && f.study)
    Object.values(f.study.tracks).forEach((t, i) => {
      if (t.length > 1)
        trails.push({
          points: t.slice(-400).map(r => r.slice(1)),
          color: ['#e0ad4f', '#66b7dd', '#9fca72', '#b995e6'][i % 4],
          width: 1.4,
          alpha: 0.9,
        });
    });
  // прогноз: только для изолированной пары — в остальных случаях формула неверна
  const forecast = [],
    o = f.orbit,
    pair = f.pair?.map(body);
  if (app.layers.forecast && foreseen(f)) {
    const M = pair[0].m + pair[1].m,
      rel = conic(o);
    for (const k of [-pair[1].m / M, pair[0].m / M])
      if (Math.abs(k) > 0.01) forecast.push(rel.map(p => add(f.balance.center, scale(p, k))));
  }
  if (f.sealed && f.study && app.layers.forecast) forecast.push(...modelPaths(f));
  const base = app.origin === 'inertial' ? [0, 0, 0] : app.origin === 'center' ? f.balance.drift : body(app.origin).v,
    arrows = [];
  const vmax = Math.max(1e-12, ...f.bodies.map(b => Math.hypot(...sub(b.v, base)))),
    unit = (c.distance * 0.16) / vmax;
  if (f.bodies.length <= 60)
    for (const b of f.bodies)
      if (!b.tracer || b.id === app.selected || f.dustCount <= 8)
        arrows.push({
          from: b.x,
          vec: scale(sub(b.v, base), unit),
          color: b.id === app.selected ? '#e8ebf2' : color,
          least: b.m > 0 && f.bodies.length <= 24 ? 14 : 0,
        });
      else if (body(app.selected))
        arrows.push({
          from: body(app.selected).x,
          vec: scale(sub(body(app.selected).v, base), unit),
          color: '#e8ebf2',
        });
  let draft = null;
  if (app.draft) {
    const b = draftBody(),
      a = anchorOf(),
      rel = sub(b.v, a.v),
      v = Math.hypot(...rel);
    draft = { ...b, arrow: scale(rel, v > 0 ? (c.distance * 0.16) / Math.max(v, vmax) : 0) };
    if (
      !a.galaxy &&
      !a.halo &&
      !a.cloud &&
      f.params.G > 0 &&
      f.params.epsilon === 0 &&
      a.m + b.m > 0 &&
      a.x.some((x, i) => x !== b.x[i])
    ) {
      const el = elements(a, b, f.params.G);
      if (Number.isFinite(el.e)) draft.path = conic(el).map(p => add(a.x, p));
    }
  }
  const lights = f.bodies
      .filter(b => b.star || b.quasar)
      .sort((a, b) => luminosity(b, f.params) - luminosity(a, f.params)),
    planet = body(app.selected)?.climate ? body(app.selected) : f.bodies.find(b => b.climate);
  const waves = !app.layers.signals
    ? []
    : app.waves
        .filter(w => w.branch === f.branch && f.local.t > w.t)
        .map(w => {
          const R = (f.local.t - w.t) * f.params.c;
          return { ...w, R, alpha: Math.max(0, Math.min(app.calm ? 0.35 : 0.8, 1.6 - R / (c.distance * 4))) };
        })
        .filter(w => w.alpha > 0.02);
  // причины: от тел, участвовавших раньше, к телам открытого события; связи: носители субъектов; скрытое: чего исследователь не видел
  const where = id => body(id)?.x ?? null,
    causes = [],
    relations = [];
  if (app.layers.causes && app.card) {
    const to = app.card.event.facts.at ?? app.card.event.participants.map(where).find(Boolean);
    if (to)
      for (const e of app.card.before) {
        const from = e.facts.at ?? e.participants.map(where).find(Boolean);
        if (from && from.some((c, i) => c !== to[i])) causes.push([from, to]);
      }
  }
  if (app.layers.relations && f.minds) {
    const at = new Map(f.minds.carriers.map(c => [c.id, where(c.body)]));
    for (const q of f.minds.links) {
      const a_ = at.get(q.a),
        b_ = at.get(q.b);
      if (a_ && b_ && a_ !== b_) relations.push([a_, b_, q.strength]);
    }
  }
  const hidden = app.layers.hidden ? (f.study?.hidden ?? []).map(id => body(id)).filter(Boolean) : [];
  const sites = f.instruments
    .map(i => ({ name: i.name, x: i.body ? body(i.body)?.x : i.x, body: i.body }))
    .filter(i => i.x && !i.body);
  app.enlarged = stage.draw({
    bodies: f.bodies,
    dust: f.dust,
    dustGroup: app.dustGroup,
    trails,
    ghosts,
    forecast,
    arrows,
    selected: app.selected,
    center: f.balance.center,
    draft,
    layers: app.layers,
    trueScale: app.trueScale,
    calm: app.calm,
    quality: q,
    unit: units().L,
    params: f.params,
    t: f.local.t,
    cosmos:
      f.cosmos && !f.domain
        ? { cosmos: f.cosmos, k: shownScale(f.cosmos, app.comoving), cold: f.params.haloCold }
        : null,
    exotic:
      f.exotic?.length || f.nested
        ? {
            forms: f.exotic ?? [],
            reach: f.params.networkReach,
            sims: (f.nested?.sims ?? [])
              .filter(q => q.bodies)
              .map(q => ({ ...q, home: f.society?.groups.find(x => x.id === q.host)?.body })),
          }
        : null,
    causes,
    relations,
    hidden,
    structures: f.structures,
    gateDraft: app.gateDraft,
    map: app.map,
    speculative: { branes: f.params.branes === 'on', quantum: f.params.quantum === 'on' },
    light: lights[0]?.x,
    zones: app.layers.zones && f.bodies.length <= 60 ? zones(f, planet) : [],
    waves,
    instruments: sites,
    society: f.society && app.layers.signals ? { ...f.society, c: f.params.c, now: f.local.t } : null,
  }).enlarged;
}
app.paint = paint;
/** Пути проб по модели игрока; пересчитываются, когда меняется модель или прибавилось измерений. */
let paths_ = { key: '', list: [] };
function modelPaths(f) {
  const m = app.modelShown,
    key = `${f.gen}|${f.branch}|${JSON.stringify(m)}|${f.study.probes.length}|${Math.floor(f.t * 2)}`;
  if (!m) return [];
  if (key === paths_.key) return paths_.list;
  const list = f.study.probes
    .filter(p => f.t > p.t)
    .map(p => {
      const n = 90,
        times = Array.from({ length: n }, (_, i) => p.t + ((f.t - p.t) * (i + 1)) / n);
      return [p.x, ...predict(m, p, times, 1, 1 / 90)];
    });
  paths_ = { key, list };
  return list;
}
/** Космос расширяется быстрее, чем помещается в кадр: камера отступает, пока масштаб не меняли вручную. */
function keepInView() {
  const f = app.frame,
    c = f?.cosmos;
  if (!c || f.domain || !app.fitSpace) return;
  const R =
      shownScale(c, app.comoving) *
      Math.max(
        0,
        ...[...c.markers, ...c.domains.map(d => d.x)].map(x => Math.hypot(...x)),
        c.grid ? c.grid.size * 0.62 : 0
      ),
    need = R * 2.5;
  if (need > cam.state.distance) cam.zoom(Math.min(1.15, need / cam.state.distance));
}
let last_ = 0;
function loop(time) {
  flyStep((time - last_) / 1000);
  last_ = time;
  requestAnimationFrame(loop);
  const t = performance.now();
  keepInView();
  paint();
  paintBeside();
  if (!$('#work').hidden) app.quality.frame(performance.now() - t, time);
}

// ---------- указатель ----------
/** Корабль, червоточина, струна и местный закон — не тела: вместо выбора открывается их карточка. */
export function openHit(id) {
  const f = app.frame;
  if (!id || f.sealed) return false;
  if (f.society?.probes.some(q => q.id === id)) {
    probeDialog(id);
    return true;
  }
  const s = f.structures;
  if (s && [...s.gates, ...s.strings, ...s.zones].some(q => q.id === id)) {
    structureCard(id);
    return true;
  }
  return false;
}
app.openHit = openHit;
function bindPointer() {
  const points = new Map();
  let moved = 0,
    pinch = 0;
  const local = e => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size === 1) moved = 0;
    pinch = 0;
  });
  canvas.addEventListener('pointermove', e => {
    const p = points.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    moved += Math.hypot(dx, dy);
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size === 2) {
      const [a, b] = [...points.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) {
        cam.zoom(pinch / d);
        app.fitSpace = false;
      }
      pinch = d;
      cam.pan(dx / 2, dy / 2);
      moved += 10;
    } else if (moved > 6) {
      if (e.shiftKey || e.buttons & 6) cam.pan(dx, dy);
      else cam.rotate(dx, dy);
    }
  });
  const up = e => {
    const was = points.delete(e.pointerId);
    pinch = 0;
    if (!was || e.type === 'pointercancel' || points.size || moved > 6 || e.button > 0) return;
    const [x, y] = local(e);
    if (app.gateDraft) {
      const d = app.gateDraft,
        p = cam.unproject(x, y, d[d.stage]?.x[2] ?? 0);
      if (p) placeMouth(p);
      return;
    }
    if (app.frame.net?.grid) {
      const c = stage.pick(x, y, 0)[0];
      if (c) toggleCell(Number(c.id.slice(4)));
      return;
    }
    if (app.frame.sealed && app.frame.study && !app.frame.past && !stage.pick(x, y, 6).length) {
      const p = cam.unproject(x, y, 0);
      if (!p) {
        say('Плоскость z = 0 видна с ребра: поверните вид, чтобы указать место пробы.', 'error');
        return;
      }
      if (p) {
        app.probe.x = p.map(v => (Math.abs(v) < 1e-9 ? 0 : Number(v.toPrecision(3))));
        refresh(true);
      }
      return;
    }
    if (app.draft) {
      const axis = app.draft.axis ?? 2,
        p = cam.unproject(x, y, app.draft.x[axis], axis);
      const round = c => (Math.abs(c) < 1e-9 ? 0 : Number(c.toPrecision(4)));
      if (p) {
        app.draft.x = p.map((v, i) => (i === axis ? app.draft.x[i] : round(v)));
        refresh(true);
      } else
        say(
          'Плоскость щелчка видна почти с ребра, точку в ней не указать. Выберите другую плоскость в форме или поверните вид.',
          'error'
        );
      return;
    }
    const found = stage.pick(x, y, e.pointerType === 'touch' ? 18 : 8);
    if (found.length > 1) {
      candidates(found, x, y);
      return;
    }
    if (openHit(found[0]?.id)) return;
    app.selected = found[0]?.id ?? null;
    if (app.selected && app.panel) app.panel = 'right';
    refresh(true);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      app.fitSpace = false;
      cam.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0022));
    },
    { passive: false }
  );
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}

app.onEnter = () => frameAll();
applyTheme(app.theme);
openStorage();
buildTop();
buildStageTools();
buildLeft();
buildRight();
buildDock();
buildTabs();
buildMini();
buildBeside();
bindPointer();
bindKeys();
bindAutosave();
app.onCrash = crashDialog;
window.addEventListener('error', e => {
  app.errors.push(`${e.message} (${e.lineno}:${e.colno})`);
  app.errors.splice(0, Math.max(0, app.errors.length - 20));
});
app.onQuality = () => stage.setRatio(app.quality.now.ratio);
stage.setRatio(app.quality.now.ratio);
{
  const seen = new ResizeObserver(() => {
    if (!$('#work').hidden) stage.resize();
  });
  seen.observe($('#stage'));
  seen.observe(canvas);
} // сам холст тоже: рядом со второй сценой он вдвое уже
start();
home();
refresh(true);
requestAnimationFrame(loop);
window.architect = { app, ask }; // для проверок из консоли
