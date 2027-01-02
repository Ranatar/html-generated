// Единый список действий: кнопки, клавиши и справка берут их отсюда.
import { app, ask, say, refresh, body, remember } from './app.js';
import { saveExperiment } from './files.js';
import { openSeries } from './dialogs-series.js';
import { domainDialog } from './dialogs-cosmos.js';
import { addNodeDialog } from './net-forms.js';
import {
  openDialog,
  helpDialog,
  openFileDialog,
  addBodyDialog,
  confirmDialog,
  exportDialog,
  viewDialog,
  instrumentDialog,
  taskDialog,
} from './dialogs.js';
import { impulseDialog } from './panel-party.js';
import { lossesOf } from './traits.js';

const cam = app.camera;
const live = () => app.frame && !app.frame.empty && !document.getElementById('work').hidden;
export const SPEEDS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64];
function speed(dir) {
  const i = SPEEDS.reduce(
    (b, s, k) => (Math.abs(Math.log(s / app.speed)) < Math.abs(Math.log(SPEEDS[b] / app.speed)) ? k : b),
    0
  );
  app.speed = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, i + dir))];
  ask('speed', { value: app.speed });
  refresh(true);
}
/** Показать всё: без аргумента охват — по телам, отброшенные далеко одиночки не растягивают вид. */
export function frameAll(radius) {
  app.fitSpace = true;
  const f = app.frame;
  if (!f || f.empty) return;
  const c = f.balance.center;
  const far = f.bodies
    .filter(b => b.m > 0)
    .map(
      b => Math.hypot(...b.x.map((x, i) => x - c[i])) + (b.cloud?.scale ?? b.halo?.scale ?? b.galaxy?.haloScale ?? 0)
    )
    .sort((a, b) => a - b);
  const space = f.cosmos && !f.domain ? f.cosmos : null,
    grow = space ? (app.comoving || Math.abs(space.lnScale) > 14 ? 1 : Math.exp(space.lnScale)) : 1;
  const R =
    typeof radius === 'number'
      ? radius
      : space
        ? grow *
          Math.max(
            0.2,
            ...[...space.markers, ...space.domains.map(d => d.x)].map(x => Math.hypot(...x)),
            space.grid ? space.grid.size * 0.75 : 0
          ) *
          1.15
        : Math.max(
            f.profile === 'planetary.v1' ? 0.1 : 0.3,
            far[f.bodies.length > 60 ? Math.floor(far.length * 0.9) : far.length - 1] ?? 1
          );
  cam.reset(R * 1.15);
  cam.lookAt(c);
}
export function toggle(key) {
  app.layers[key] = !app.layers[key];
  remember();
  refresh(true);
}

export const ACTIONS = {
  play: { label: 'Пуск и пауза', keys: ['Space'], show: 'Пробел', run: () => ask('play', { on: !app.frame.running }) },
  step: { label: 'Один такт', keys: ['Period'], show: '.', run: () => ask('step', { n: 1 }) },
  slower: { label: 'Медленнее', keys: ['BracketLeft'], show: '[', run: () => speed(-1) },
  faster: { label: 'Быстрее', keys: ['BracketRight'], show: ']', run: () => speed(1) },
  left: {
    label: 'Повернуть вид',
    keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
    show: 'Стрелки',
    stageOnly: true,
    run: e => {
      const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.code];
      if (e.shiftKey) cam.pan(-d[0], -d[1]);
      else cam.rotate(...d);
    },
  },
  pan: { label: 'Сдвинуть вид', keys: [], show: 'Shift + стрелки' },
  zoomIn: {
    label: 'Приблизить',
    keys: ['Equal', 'NumpadAdd'],
    show: '+',
    run: () => {
      app.fitSpace = false;
      cam.zoom(0.85);
    },
  },
  zoomOut: {
    label: 'Отдалить',
    keys: ['Minus', 'NumpadSubtract'],
    show: '−',
    run: () => {
      app.fitSpace = false;
      cam.zoom(1 / 0.85);
    },
  },
  follow: {
    label: 'Следить за выбранным телом',
    keys: ['KeyF'],
    show: 'F',
    run: () => {
      const c = cam.state;
      if (!app.selected) {
        say('Сначала выберите тело.');
        return;
      }
      c.follow = c.follow === app.selected ? null : app.selected;
      c.fly = false;
      say(c.follow ? `Камера следит: ${body(c.follow)?.name}` : 'Слежение выключено');
    },
  },
  orbit: {
    label: 'Орбитальная камера: вокруг выбранного тела или середины мира',
    keys: ['KeyO'],
    show: 'O',
    run: () => {
      const f = app.frame,
        b = body(app.selected);
      cam.fly(false);
      cam.state.follow = null;
      cam.lookAt(b ? b.x : f.cosmos && !f.domain ? [0, 0, 0] : f.balance.center);
      say(b ? `Камера обращается вокруг тела «${b.name}».` : 'Камера обращается вокруг середины мира.');
      refresh(true);
    },
  },
  top: {
    label: 'Вид сверху',
    keys: ['KeyT'],
    show: 'T',
    run: () => {
      cam.fly(false);
      cam.top();
      refresh(true);
    },
  },
  reset: { label: 'Показать всё', keys: ['KeyR'], show: 'R', run: () => frameAll() },
  free: {
    label: 'Свободная камера',
    keys: ['KeyP'],
    show: 'P',
    run: () => {
      if (cam.state.fly) {
        cam.fly(false);
        say('Полёт окончен: камера снова вращается вокруг точки перед собой.');
      } else {
        cam.fly(true);
        app.origin = 'inertial';
        app.fitSpace = false;
        say(
          'Свободная камера. W, S, A, D — лететь, Q и X — вверх и вниз, мышь или стрелки — осмотреться, колесо — вперёд и назад.'
        );
      }
      refresh(true);
    },
  },
  flight: {
    label: 'Полёт свободной камеры: вперёд, назад, влево, вправо, вверх, вниз; с Shift быстрее',
    keys: [],
    show: 'W S A D Q X',
  },
  monitor: {
    label: 'Диагностика расчёта',
    keys: ['KeyM'],
    show: 'M',
    run: () => {
      app.diagnostics = !app.diagnostics;
      refresh(true);
    },
  },
  grid: { label: 'Сетка', keys: ['KeyG'], show: 'G', run: () => toggle('grid') },
  chrome: {
    label: 'Скрыть и вернуть панели',
    keys: ['KeyH'],
    show: 'H',
    run: () => {
      document.body.classList.toggle('bare');
      window.dispatchEvent(new Event('resize'));
    },
  },
  add: {
    label: 'Добавить тело',
    keys: ['KeyN'],
    show: 'N',
    run: () =>
      app.frame.sealed
        ? say('Эта роль не создаёт тел.')
        : app.frame.net
          ? addNodeDialog()
          : app.frame.cosmos && !app.frame.domain
            ? domainDialog()
            : addBodyDialog(),
  },
  tabs: {
    label: 'Вкладки: график, диаграммы, сравнение, хроника',
    keys: ['Digit1', 'Digit2', 'Digit3', 'Digit4'],
    show: '1–4',
    run: e => {
      app.dockTab = ['chart', 'diagram', 'table', 'log'][Number(e.code.slice(5)) - 1];
      refresh(true);
    },
  },
  body5: {
    label: 'Инструмент: новое тело, узел или область',
    keys: ['Digit5'],
    show: '5',
    run: () => ACTIONS.add.run(),
  },
  gauge: {
    label: 'Инструмент: прибор',
    keys: ['Digit6'],
    show: '6',
    run: () =>
      app.frame.sealed || app.frame.net || (app.frame.cosmos && !app.frame.domain)
        ? say('В этом мире приборы так не ставят.')
        : instrumentDialog(),
  },
  push: {
    label: 'Инструмент: импульс выбранному телу',
    keys: ['Digit7'],
    show: '7',
    run: () => (['sandbox', 'demiurge'].includes(app.frame.role) ? impulseDialog() : say('Эта роль тел не толкает.')),
  },
  goal: { label: 'Инструмент: задание', keys: ['Digit8'], show: '8', run: () => taskDialog() },
  trials: { label: 'Инструмент: серия опытов', keys: ['Digit9'], show: '9', run: () => ACTIONS.series.run() },
  hand: {
    label: 'Отложить инструмент и снять выбор',
    keys: ['Digit0'],
    show: '0',
    run: () => {
      app.draft = null;
      app.gateDraft = null;
      app.card = null;
      app.selected = null;
      refresh(true);
    },
  },
  remove: {
    label: 'Удалить выбранное тело',
    keys: ['Delete'],
    show: 'Delete',
    run: async () => {
      if (app.frame.net) {
        const n = app.frame.net.nodes.find(x => x.id === app.selected);
        if (!n) {
          say('Сначала выберите узел.');
          return;
        }
        if (
          await confirmDialog(
            `Удалить «${n.name}»?`,
            'Его связи исчезнут вместе с ним. Вернуть можно ветвью до правки.',
            'Удалить'
          )
        ) {
          const r = await ask('command', { kind: 'net.remove', payload: { id: n.id } });
          if (r.ok) app.selected = null;
          refresh(true);
        }
        return;
      }
      const b = body(app.selected),
        d = !app.frame.domain && app.frame.cosmos?.domains.find(x => x.id === app.selected);
      if (d) {
        if (
          await confirmDialog(
            `Удалить область «${d.name}»?`,
            `В ней тел: ${d.bodies}. Каналы этой области исчезнут вместе с ней, посылки в пути пропадут.`,
            'Удалить'
          )
        ) {
          const r = await ask('command', { kind: 'domain.remove', payload: { id: d.id } });
          if (r.ok) {
            app.selected = null;
            refresh(true);
          }
        }
        return;
      }
      if (!b) {
        say('Сначала выберите тело.');
        return;
      }
      if (
        await confirmDialog(
          `Удалить «${b.name}»?`,
          [
            lossesOf(b, app.frame),
            app.frame.past
              ? 'Вы смотрите прошлое: удаление создаст новую ветвь из этого места.'
              : 'Вернуть тело можно кнопкой «Вернуть» или ветвью из прошлого.',
          ]
            .filter(Boolean)
            .join(' '),
          'Удалить'
        )
      ) {
        const r = await ask('command', { kind: 'body.remove', payload: { id: b.id } });
        if (r.ok) {
          app.selected = null;
          refresh(true);
        }
      }
    },
  },
  undo: { label: 'Вернуть последнюю правку (в новой ветви)', keys: ['KeyZ'], ctrl: true, show: 'Ctrl + Z', run: undo },
  save: { label: 'Сохранить опыт в файл', keys: ['KeyS'], ctrl: true, show: 'Ctrl + S', run: saveExperiment },
  exports: { label: 'Выгрузить таблицы, отчёт, картинки', keys: ['KeyE'], show: 'E', run: exportDialog },
  series: { label: 'Серия опытов', keys: ['KeyB'], show: 'B', run: openSeries },
  view: { label: 'Качество и спокойный режим', keys: ['KeyV'], show: 'V', run: viewDialog },
  open: { label: 'Открыть файл', keys: [], show: '', run: openFileDialog },
  help: { label: 'Справка', keys: ['F1'], show: 'F1', always: true, run: () => openDialog(helpDialog()) },
  escape: {
    label: 'Отменить или закрыть',
    keys: ['Escape'],
    show: 'Esc',
    run: () => {
      if (document.body.classList.contains('bare')) {
        act('chrome');
        return;
      }
      if (app.gateDraft) app.gateDraft = null;
      else if (app.draft) app.draft = null;
      else if (app.card) app.card = null;
      else app.selected = null;
      refresh(true);
    },
  },
};

/** Отмена не переписывает историю: она открывает ветвь из состояния до последней правки. */
async function undo() {
  const e = [...app.frame.events].reverse().find(x => x.origin === 'author' && !x.kind.startsWith('task.'));
  if (!e) {
    say('Правок в этой ветви нет.');
    return;
  }
  const r = await ask('undo');
  if (r.ok) say('Открыта ветвь до последней правки.');
}

export function act(id, e) {
  const a = ACTIONS[id];
  if (a?.run && (a.always || id === 'open' || live())) a.run(e);
}

/** Клавиши полёта держат нажатыми, поэтому они идут мимо списка действий: [вперёд, вправо, вверх]. */
const FLIGHT = {
    KeyW: [1, 0, 0],
    KeyS: [-1, 0, 0],
    KeyD: [0, 1, 0],
    KeyA: [0, -1, 0],
    KeyQ: [0, 0, 1],
    KeyX: [0, 0, -1],
  },
  held = new Set();
let fast = false;
/** Сдвиг за кадр; dt — секунды. Скорость соразмерна расстоянию, на которое смотрит камера. */
export function flyStep(dt) {
  if (!held.size) return;
  if (!cam.state.fly) {
    held.clear();
    return;
  }
  const k = Math.min(0.1, dt) * (fast ? 2.8 : 0.7),
    d = [0, 0, 0];
  for (const c of held)
    FLIGHT[c].forEach((x, i) => {
      d[i] += x * k;
    });
  cam.move(...d);
}
export function bindKeys() {
  document.addEventListener('keyup', e => {
    held.delete(e.code);
    fast = e.shiftKey;
  });
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('keydown', e => {
    const t = e.target,
      typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const dialog = document.querySelector('dialog[open]');
    if (cam.state.fly && FLIGHT[e.code] && !typing && !dialog && !e.ctrlKey && !e.metaKey && !e.altKey && live()) {
      e.preventDefault();
      held.add(e.code);
      fast = e.shiftKey;
      return;
    }
    for (const [id, a] of Object.entries(ACTIONS)) {
      if (!a.keys.includes(e.code) || !!a.ctrl !== (e.ctrlKey || e.metaKey) || e.altKey) continue;
      if (dialog || (typing && !a.ctrl && !a.always) || (typing && id === 'undo')) return;
      if (e.code === 'Space' && t instanceof HTMLElement && t.closest('button, summary, a, [role="button"]')) return; // пробел на кнопке или заголовке раздела — это их нажатие
      if (a.stageOnly && t !== document.body && t.id !== 'view') return;
      if (!a.always && !live()) return;
      e.preventDefault();
      act(id, e);
      return;
    }
  });
}
