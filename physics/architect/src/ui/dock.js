// Нижняя часть: управление временем, дорожки ветвей, график, сравнение, хроника.
import { h, $, num, fixed, text, show } from './dom.js';
import { app, ask, refresh, colorOf, body } from './app.js';
import { act, SPEEDS } from './actions.js';
import { createChart, at } from '../view/chart.js';
import { METRICS } from '../history/recorder.js';
import { firstDivergence } from '../history/compare.js';
import { describe, ORIGIN } from './journal.js';

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const ROW = 26;
/** Допуск «первого расхождения»: больше ошибки счёта, меньше любого заметного отличия. */
const TOLERANCE = 1e-6;

export function buildDock() {
  const root = $('#dock');
  const play = h('button', { class: 'primary play', id: 'play', onclick: () => act('play') }), one = h('button', { onclick: () => act('step'), title: 'Один такт (.)' }, 'Такт');
  const speed = h('select', { 'aria-label': 'Скорость просмотра', onchange: () => { app.speed = Number(speed.value); ask('speed', { value: app.speed }); } }, SPEEDS.map((s) => h('option', { value: String(s) }, `${num(s)} T в секунду`)));
  const clock = h('output', { class: 'clock' }), rate = h('span', { class: 'dim' });
  const liveBtn = h('button', { class: 'small', onclick: () => ask('seek', { tick: null }) }, 'К настоящему'), branchBtn = h('button', { class: 'small', onclick: () => ask('fork', { tick: app.frame.tick }) }, 'Ветвь отсюда');
  const stops = h('input', { type: 'checkbox', checked: true, onchange: () => ask('stops', { on: stops.checked }) });
  const names = h('div', { class: 'names' }), lanes = svg('svg', { class: 'lanes', role: 'img', 'aria-label': 'Дорожки ветвей по модельному времени' }), rails = h('div', { class: 'rails' }, names, lanes);
  const slider = h('input', { type: 'range', min: 0, step: 1, class: 'sr', 'aria-label': 'Время в активной ветви' });
  const tabs = h('div', { class: 'seg', role: 'tablist' }, [['chart', 'График'], ['table', 'Сравнение'], ['log', 'Хроника']].map(([k, l]) => h('button', { role: 'tab', 'data-tab': k, onclick: () => { app.dockTab = k; if (k === 'table' && app.frame.branches.length > 1) app.guide.compared = true; refresh(true); } }, l)));
  const metric = h('select', { 'aria-label': 'Величина', onchange: () => { app.metric = metric.value; refresh(true); } }, Object.entries(METRICS).map(([k, m]) => h('option', { value: k }, m.label))); metric.value = app.metric;
  const canvas = h('canvas', { class: 'chart' }), chart = createChart(canvas), table = h('div', { class: 'scroll pane' }), log = h('div', { class: 'scroll pane' });
  root.append(h('div', { class: 'transport' }, play, one, speed, clock, rate, liveBtn, branchBtn, h('label', { class: 'check' }, stops, 'Останавливаться на событиях')), slider,
    h('div', { class: 'dock-body' }, rails, h('div', { class: 'tray' }, h('div', { class: 'tray-head' }, tabs, metric), canvas, table, log)));

  // перемотка: следующий запрос уходит только после ответа на предыдущий
  let wanted = null, seeking = false;
  async function seek(branch, tick) {
    wanted = { branch, tick };
    if (seeking) return;
    seeking = true;
    while (wanted) { const q = wanted; wanted = null; if (q.branch !== app.frame.branch) await ask('select', { branch: q.branch }); await ask('seek', { tick: q.tick }); }
    seeking = false;
  }
  let scale = null, drag = null;
  const fromEvent = (e) => { const r = lanes.getBoundingClientRect(); return { t: Math.max(0, (e.clientX - r.left - scale.L) / scale.k), row: Math.floor((e.clientY - r.top) / ROW) }; };
  const perT = () => app.frame.step.den / app.frame.step.num;
  const toTick = (b, t) => { const q = app.frame.branches.find((x) => x.id === b); const k = Math.round(t * perT()); return k >= q.tick ? null : Math.max(0, k); };
  lanes.addEventListener('pointerdown', (e) => { const p = fromEvent(e), b = app.frame.branches[p.row]; if (!b) return; drag = b.id; lanes.setPointerCapture(e.pointerId); seek(b.id, toTick(b.id, p.t)); });
  lanes.addEventListener('pointermove', (e) => { if (drag) seek(drag, toTick(drag, fromEvent(e).t)); });
  lanes.addEventListener('pointerup', () => { drag = null; });
  lanes.addEventListener('pointercancel', () => { drag = null; });
  slider.addEventListener('input', () => seek(app.frame.branch, Number(slider.value)));
  canvas.addEventListener('pointermove', (e) => { app.hoverTime = chart.timeAt(e.clientX - canvas.getBoundingClientRect().left); draw(); });
  canvas.addEventListener('pointerleave', () => { app.hoverTime = null; draw(); });
  canvas.addEventListener('click', () => { if (app.hoverTime !== null) seek(app.frame.branch, toTick(app.frame.branch, app.hoverTime)); });

  const series = () => app.frame.branches.map((b) => ({ id: b.id, color: colorOf(b.id), active: b.id === app.frame.branch, dash: b.id === app.frame.branch ? null : [6, 3], list: app.series.get(b.id)?.list ?? [] })).sort((a, b) => a.active - b.active);
  function draw() { if (!canvas.hidden && app.frame && !app.frame.empty) { const m = METRICS[app.metric]; chart.draw({ series: series(), metric: app.metric, unit: m.unit, label: m.label, span: m.span, now: app.frame.t, hover: app.hoverTime }); } }

  function drawLanes(f) {
    const W = lanes.clientWidth || 300, L = 8, t1 = Math.max(1, ...f.branches.map((b) => b.t)), k = (W - L - 12) / t1;
    scale = { L, k };
    lanes.setAttribute('height', f.branches.length * ROW);
    const rowOf = Object.fromEntries(f.branches.map((b, i) => [b.id, i])), y = (id) => rowOf[id] * ROW + ROW / 2, X = (t) => L + t * k;
    const kids = [];
    for (const b of f.branches) {
      const t0 = b.forkTick / perT(), on = b.id === f.branch, c = colorOf(b.id), x0 = X(t0);
      if (b.parent) kids.push(svg('path', { d: `M${x0} ${y(b.parent)}C${x0} ${y(b.id) - 8} ${x0 + 1} ${y(b.id)} ${x0 + 9} ${y(b.id)}`, fill: 'none', stroke: c, 'stroke-width': 1.5 }));
      kids.push(svg('line', { x1: b.parent ? x0 + 9 : x0, y1: y(b.id), x2: Math.max(X(b.t), b.parent ? x0 + 9 : x0), y2: y(b.id), stroke: c, 'stroke-width': on ? 4 : 2, 'stroke-linecap': 'round', opacity: on ? 1 : 0.65 }));
      kids.push(svg('circle', { cx: Math.max(X(b.t), b.parent ? x0 + 9 : x0), cy: y(b.id), r: on ? 4.5 : 3, fill: c }));
    }
    for (const e of f.events) if (e.kind !== 'task.started') kids.push(svg('path', { d: `M${X(e.time)} ${y(f.branch) - 9}l3 5h-6z`, fill: e.origin === 'law' ? '#e8ebf2' : colorOf(f.branch) }));
    kids.push(svg('line', { x1: X(f.t), x2: X(f.t), y1: 0, y2: f.branches.length * ROW, stroke: '#e8ebf2', 'stroke-width': 1, 'stroke-dasharray': f.past ? '3 3' : 'none' }));
    lanes.replaceChildren(...kids);
  }

  function drawTable(f) {
    const q = f.t, last = (id) => at(app.series.get(id)?.list ?? [], q) ?? app.series.get(id)?.list.slice(-1)[0];
    table.replaceChildren(h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Ветвь', 'Изменено', 'Разошлись', 'e', 'Расстояние', 'Энергия', 'Круг'].map((x) => h('th', {}, x)))),
      h('tbody', {}, f.branches.map((b) => {
        const s = last(b.id), d = b.parent && app.series.get(b.id) && app.series.get(b.parent) ? firstDivergence(app.series.get(b.parent).list, app.series.get(b.id).list, app.metric, TOLERANCE) : null;
        return h('tr', { class: b.id === f.branch ? 'on' : '' }, h('td', {}, h('i', { class: 'swatch', style: `background:${colorOf(b.id)}` }), b.name), h('td', {}, b.change ? `${b.change.label} × ${num(b.change.value)}` : b.parent ? `правок: ${b.changes}` : 'исходная'), 
          h('td', {}, !d ? '—' : d.tick === null ? `нет (${d.common} общих отсчётов)` : h('button', { class: 'small', onclick: () => seek(b.id, d.tick) }, `t = ${num(d.t, 4)} T`)),
          h('td', {}, num(s?.e, 4)), h('td', {}, num(s?.distance, 4)), h('td', {}, num(s?.orbitEnergy, 4)), h('td', { class: b.done ? 'good' : '' }, b.done ? 'пройден' : 'нет'));
      }))), h('p', { class: 'dim' }, `«Разошлись» — первое отличие от родительской ветви по величине «${METRICS[app.metric].label.toLowerCase()}» с допуском 10⁻⁶; её можно сменить в списке рядом. Значения — на момент t = ${num(q, 4)} T.`));
  }

  let logKey = '', nameKey = '', tableAt = 0;
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    text(play, f.running ? 'Пауза' : 'Пуск'); play.setAttribute('aria-pressed', String(f.running));
    if (speed.value !== String(app.speed)) speed.value = String(app.speed);
    text(clock, `t = ${fixed(f.t, 3)} T`);
    text(rate, f.running && f.rate > 0 && f.rate < f.speed * 0.9 ? `успеваю ${num(f.rate, 2)} T/с` : f.past ? 'просмотр прошлого' : `такт ${f.tick}`);
    show(liveBtn, f.past); if (stops.checked !== f.stopOnEvents) stops.checked = f.stopOnEvents;
    slider.max = f.headTick; if (document.activeElement !== slider) slider.value = f.tick;
    const nk = f.branches.map((b) => b.id + b.name).join() + f.branch;
    if (nk !== nameKey) { nameKey = nk; names.replaceChildren(...f.branches.map((b) => h('button', { class: b.id === f.branch ? 'on' : '', 'aria-pressed': String(b.id === f.branch), title: 'Двойной щелчок — переименовать', onclick: () => b.id !== app.frame.branch && ask('select', { branch: b.id }), ondblclick: () => { const s = prompt('Название ветви', b.name); if (s) ask('rename', { branch: b.id, name: s }); } }, h('i', { class: 'swatch', style: `background:${colorOf(b.id)}` }), b.name))); }
    drawLanes(f);
    for (const t of tabs.children) t.setAttribute('aria-selected', String(t.dataset.tab === app.dockTab));
    show(canvas, app.dockTab === 'chart'); show(table, app.dockTab === 'table'); show(log, app.dockTab === 'log'); show(metric, app.dockTab !== 'log');
    draw();
    if (app.dockTab === 'table' && (performance.now() - tableAt > 400 || !f.running) && !table.contains(document.activeElement)) { tableAt = performance.now(); drawTable(f); }
    const lk = f.gen + f.branch + f.eventCount;
    if (app.dockTab === 'log' && lk !== logKey) {
      logKey = lk;
      const name = (id) => body(id)?.name ?? id;
      log.replaceChildren(f.events.length ? h('ul', { class: 'log' }, [...f.events].reverse().map((e) => h('li', {}, h('button', { class: 'small', onclick: () => seek(f.branch, e.tick) }, `${fixed(e.time, 2)} T`), h('span', { class: 'tag ' + e.origin }, ORIGIN[e.origin] ?? e.origin), describe(e, name)))) : h('p', { class: 'dim' }, 'В этой ветви пока ничего не случилось.'));
    }
  });
  window.addEventListener('resize', () => refresh(true));
}
