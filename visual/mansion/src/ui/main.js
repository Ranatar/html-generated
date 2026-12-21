// Точка входа: состояния загрузки, ввод, маршрут, список комнат. Состояние — здесь, камера — core/rig.js, картинка — render/engine.js.
import { ZONES, zoneById, zonePath, neighbours, zoneAt, DIM, FLOORS, SECTIONS } from '../core/house.js';
import { Rig, ORBITS } from '../core/rig.js';
import { sampleTrack } from '../core/walk.js';
import { makeWalker, eyeOf } from '../core/validate.js';
import { HOURS, clockText } from '../core/light.js';
import { ROOMS, roomByZone, VIEWS, viewById, ROUTE, LOCI } from '../rooms/index.js';
import { floorOf } from '../build/index.js';
import { Engine } from '../render/engine.js';
import { planSvg, placeYou } from './plan.js';
import { mountPalace } from './palace-panel.js';

const $ = id => document.getElementById(id), D = window.VILLA || {}, params = new URLSearchParams(location.search);
const store = { get(k) { try { return localStorage.getItem('villa.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('villa.' + k, v); } catch { /* память недоступна — не страшно */ } } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('still');
const small = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
const quality = params.get('q') || store.get('quality') || (small ? 'eco' : 'high');
const SHEETS = ['rooms', 'palace', 'light', 'help'];
const S = { mode: 'orbit', view: null, zone: null, hour: HOURS.day, floor: 0, target: null };
const rig = new Rig({ reduced }), walker = makeWalker(ROOMS, floorOf); let engine = null, palace = null, minis = [];
const MAIN = ['front', 'foyer', 'living', 'dining', 'kitchen', 'bedroom', 'bath', 'garden'];   // клавиши 1–8 — прежние восемь видов
const now = () => performance.now();

// ── маршрут
const lookOf = v => v.look, foot = v => { const e = eyeOf(v, floorOf); return [e[0], e[1] - DIM.eye, e[2]]; };
/** Перейти к точке. Соседняя зона — пешком через проём, дальняя — сменой пространства. */
function goTo(id, look = null, done = null) {
  const v = viewById[id]; if (!v) return false; const to = foot(v), aimAt = look || lookOf(v), from = S.mode === 'visit' && !rig.fade ? [rig.pos[0], rig.pos[1] - DIM.eye, rig.pos[2]] : null;
  const same = from && Math.hypot(from[0] - to[0], from[2] - to[2]) < 0.15 && Math.abs(from[1] - to[1]) < 0.2, near = from && S.zone && (zonePath(S.zone, v.zone) || []).length <= 2;
  S.target = id; const arrive = () => { S.view = id; S.target = null; S.zone = v.zone; refresh(); if (done) done(); };
  const e = [to[0], to[1] + DIM.eye, to[2]];
  if (same) { rig.turn(aimAt, now()); rig.move.done = arrive; }
  else { const y = from && walker.floor(from[0], from[2], from[1], 0.6), p = near && y !== null ? walker.path([from[0], y, from[2]], to) : null; if (p) { const t = sampleTrack(walker, p); rig.walk(t.points, t.length, aimAt, now(), arrive); } else rig.jump(e, aimAt, now(), arrive); }
  if (S.mode !== 'visit') { S.mode = 'visit'; }
  refresh(); return true;
}
function orbit(name = 'front') { S.mode = 'orbit'; S.view = null; S.zone = null; S.target = null; S.orbit = name; rig.toOrbit(name, now()); refresh(); }
function plan(floor = S.zone && zoneById[S.zone].floor || 0) { if (S.mode === 'visit') S.back = S.view; S.mode = 'plan'; S.floor = floor; S.target = null; rig.toPlan(floor, now()); refresh(); }
function visit() { if (S.mode !== 'visit') goTo(S.back || S.view || ROUTE[0]); }
function step(d) {
  if (S.mode !== 'visit') return goTo(S.back || ROUTE[0]);
  const cur = S.target || S.view; let i = ROUTE.indexOf(cur); if (i < 0) i = ROUTE.findIndex(r => viewById[r].zone === (S.zone || 'court')) - (d > 0 ? 1 : 0);
  return goTo(ROUTE[(i + d + ROUTE.length) % ROUTE.length]);
}
function reset() { if (S.mode === 'orbit') orbit(S.orbit || 'front'); else if (S.mode === 'plan') { rig.mode = 'visit'; rig.toPlan(S.floor, now()); } else { rig.fov = 60; goTo(S.view || S.target || ROUTE[0]); } }
let settleAt = 0, idleAt = 0;
/** Поставить час. Отражения переснимаются, когда ползунок остановился. */
function setHour(h, instant = false) { h = Math.max(HOURS.min, Math.min(HOURS.max, h)); engine.applyHour(h); S.hour = h; settleAt = instant ? 0 : now() + 260; if (instant) engine.settle(S.zone); const e = engine.air.elevation; $('b-light').textContent = clockText(h); $('hour').value = h; $('hour-text').textContent = clockText(h); $('hour-sun').textContent = e > 0 ? `солнце на ${Math.round(e)}° над горизонтом` : 'солнце зашло'; document.querySelectorAll('[data-hour]').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.hour - h) < 0.05)); rig.dirty = true; }
function mood(m = S.hour > 18 ? 'day' : 'evening') { setHour(HOURS[m], true); }

// ── интерфейс
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function refresh() {
  document.body.dataset.mode = S.mode; for (const b of $('modes').children) b.setAttribute('aria-current', b.dataset.mode === S.mode);
  const v = viewById[S.target || S.view], z = v ? zoneById[v.zone] : null;
  $('where').textContent = S.mode === 'orbit' ? ORBITS[S.orbit || 'front'].title : S.mode === 'plan' ? (SECTIONS[S.floor] || FLOORS[S.floor]).title : v ? (z.title === v.title || innerWidth <= 860 ? v.title : `${z.title}: ${v.title.toLowerCase()}`) : '';
  const nx = $('next'); nx.replaceChildren(); const add = (t, f, cur) => { const b = el('button', { textContent: t, onclick: f }); if (cur) b.setAttribute('aria-current', 'true'); nx.append(b); };
  if (S.mode === 'orbit') for (const [k, o] of Object.entries(ORBITS)) add(o.title, () => orbit(k), k === (S.orbit || 'front'));
  else if (S.mode === 'plan') { FLOORS.forEach(f => add(f.title, () => plan(f.index), f.index === S.floor)); for (const [k, s] of Object.entries(SECTIONS)) add(s.title, () => plan(k), k === S.floor); }
  else if (z) { for (const n of neighbours(z.id).filter((q, i, a) => a.findIndex(r => r.zone === q.zone) === i)) add(zoneById[n.zone].title, () => goTo(roomByZone[n.zone].views[0].id)); add('Наружу, к фасаду', () => orbit()); }
  const on = nx.querySelector('[aria-current="true"]'); if (on) nx.scrollLeft = on.offsetLeft - nx.offsetLeft - 20; edge();
  document.querySelectorAll('.p-zone').forEach(r => r.classList.toggle('here', !!z && S.mode === 'visit' && r.dataset.zone === z.id));
  const f = z && z.floor !== null ? z.floor : S.mode === 'plan' && !SECTIONS[S.floor] ? S.floor : 0; minis.forEach((m, i) => { m.style.display = i === f ? '' : 'none'; }); $('mini').style.visibility = S.mode === 'plan' ? 'hidden' : '';
  $('rooms').querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-current', b.dataset.view === (S.target || S.view) && S.mode === 'visit'));
  if (engine) engine.doorGoal = S.mode === 'visit' && z && ['portico', 'foyer', 'court'].includes(z.id) && (S.target || S.view) !== 'court' ? 1 : S.mode === 'visit' && z && zoneById[z.id].floor !== null ? 1 : 0;
  if (S.mode === 'visit' && v) history.replaceState(null, '', '#' + v.id); else history.replaceState(null, '', location.pathname + location.search);
  buildMarks(); rig.dirty = true;
}
/** Подсказать, что ряд кнопок прокручивается: край растворяется, пока за ним что-то есть. */
function edge() { const n = $('next'); n.classList.toggle('more', n.scrollWidth - n.clientWidth - n.scrollLeft > 6); n.classList.toggle('less', n.scrollLeft > 6); }
let marks = [];
function buildMarks() {
  const box = $('marks'); box.replaceChildren(); marks = []; if (S.mode === 'plan' && !SECTIONS[S.floor]) for (const q of ZONES.filter(q => q.floor === S.floor)) { const [x0, z0, x1, z1] = q.rect, b = el('button', { className: 'room', textContent: q.title, onclick: () => goTo(roomByZone[q.id].views[0].id) }); box.append(b); marks.push({ b, at: [(x0 + x1) / 2, FLOORS[S.floor].y + 1.3, q.id === 'landing' ? -6.4 : q.id === 'foyer' ? 7.4 : (z0 + z1) / 2 + (z1 > 5 ? 2.2 : -2.2) * (q.id === 'gallery' ? 0 : 1)], plan: true }); }
  if (S.mode !== 'visit' || S.target || !S.view) return; const z = S.zone;
  for (const n of neighbours(z)) { const fy = n.link.kind === 'stair' ? (zoneById[z].floor === 1 ? 4.6 : 1.7) : n.link.kind === 'steps' || n.link.kind === 'path' ? floorOf(z) + 1.0 : FLOORS[zoneById[z].floor ?? zoneById[n.zone].floor ?? 0].y + 1.55; const at = n.link.kind === 'stair' ? [0, fy, zoneById[z].floor === 1 ? -3.4 : 3.3] : [n.link.at[0], fy, n.link.at[1]]; const b = el('button', { textContent: zoneById[n.zone].title, onclick: () => goTo(roomByZone[n.zone].views[0].id) }); box.append(b); marks.push({ b, at }); }
  for (const v of VIEWS.filter(q => q.zone === z)) if (v.id !== S.view) { const p = foot(v), b = el('button', { className: 'dot', onclick: () => goTo(v.id) }, el('span', { textContent: v.title })); b.setAttribute('aria-label', v.title); box.append(b); marks.push({ b, at: [p[0], p[1] + 0.05, p[2]] }); }
}
/** Видна ли точка: луч глазом не упирается в стены (по телам столкновений). */
function sight(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(L / 0.12); for (let i = 1; i < n - 3; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; for (const s of walker.near(x, z)) if ((s.wall || s.id === 'slab') && y > s.y0 && y < s.y1 && Math.abs(x - s.x) < s.hx && Math.abs(z - s.z) < s.hz) return false; } return true; }
function placeMarks() {
  const visit = S.mode === 'visit'; for (const g of engine.palace.children) g.visible = !visit || sight(rig.pos, g.userData.at);
  const used = []; for (const m of marks) { const p = engine.project(m.at); let ok = m.plan ? p.x > 0 && p.x < innerWidth && p.y > 60 && p.y < innerHeight - 90 : p.front && p.x > 30 && p.x < innerWidth - 30 && p.y > 110 && p.y < innerHeight - 120 && sight(rig.pos, m.at); let y = p.y; if (ok && !m.plan) { for (const u of used) if (Math.abs(u[0] - p.x) < 130 && Math.abs(u[1] - y) < 46) y = u[1] - 48; used.push([p.x, y]); } m.b.style.visibility = ok && !rig.busy ? 'visible' : 'hidden'; m.b.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
}
function sheet(id, open) { queueMicrotask(() => { document.body.dataset.sheet = SHEETS.find(s => !$(s).hidden) || ''; if (engine) { engine.shift = document.body.dataset.sheet === 'palace' && innerWidth <= 860 && innerHeight > innerWidth ? 0.27 : 0; rig.dirty = true; } }); for (const s of SHEETS) { const on = s === id ? (open ?? $(s).hidden) : false; if ($(s).hidden === !on) continue; $(s).hidden = !on; $('b-' + s).setAttribute('aria-expanded', on); if (on) { const f = $(s).querySelector('.body button, .body textarea, .body input') || $(s).querySelector('.close'); if (f && !small) f.focus(); } else if ($(s).contains(document.activeElement) || document.activeElement === document.body) $('b-' + s).focus(); } }
function buildRooms() {
  const col = (title, f, zones, extra) => { const c = el('div', {}, el('h3', { textContent: title })); if (f !== null) c.insertAdjacentHTML('beforeend', planSvg(f)); const l = el('div', { className: 'places' }); for (const z of zones) for (const v of roomByZone[z.id].views) { const b = el('button', { onclick: () => { sheet('rooms', false); goTo(v.id); } }, v.title); b.dataset.view = v.id; if (z.stage !== 'A') b.append(el('small', { textContent: z.stage === 'B' ? 'обстановка в работе' : 'комната на будущее' })); l.append(b); } c.append(l); if (extra) c.append(extra); return c; };
  const c = el('div', { className: 'cols' }, col('Двор и сад', null, ZONES.filter(z => z.floor === null)), col('Первый этаж', 0, ZONES.filter(z => z.floor === 0)), col('Второй этаж', 1, ZONES.filter(z => z.floor === 1))); $('rooms').querySelector('.body').append(c);
  $('mini').innerHTML = planSvg(0, { labels: false }) + planSvg(1, { labels: false }); minis = [...$('mini').children];
  document.addEventListener('click', e => { const z = e.target.closest && e.target.closest('.p-zone'); if (z && !$('fallback').contains(z)) { sheet('rooms', false); goTo(roomByZone[z.dataset.zone].views[0].id); } });
}

// ── ввод: Pointer Events; щипок → один палец продолжается без повторного касания
function bindInput() {
  const c = $('stage'), P = new Map(); let pinch = null, moved = 0;
  const two = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) pinch = two(); moved = 0; });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (P.size === 1) { if (e.buttons & 2 || e.shiftKey) rig.pan(dx, dy); else rig.drag(dx, dy); } else if (P.size === 2 && pinch) { const q = two(); if (q.d > 10 && pinch.d > 10) rig.zoom(pinch.d / q.d); rig.pan(q.x - pinch.x, q.y - pinch.y); pinch = q; } });
  const up = e => { P.delete(e.pointerId); pinch = P.size === 2 ? two() : null; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(t, up);
  c.addEventListener('wheel', e => { e.preventDefault(); rig.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0018)); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('dblclick', () => { if (S.mode === 'plan') { /* план: двойной щелчок ничего не ломает */ } });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, typing = t.matches && t.matches('input:not([type=range]), textarea'); if (e.key === 'Escape') { if (SHEETS.some(s => !$(s).hidden)) sheet(null); else if (rig.stop()) { S.view = null; S.target = null; S.zone = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]) || S.zone; const v = roomByZone[S.zone].views[0]; S.view = v.id; refresh(); } return; } if (typing) return;
    const a = 0.09, K = { ArrowLeft: () => rig.look(a, 0), ArrowRight: () => rig.look(-a, 0), ArrowUp: () => rig.look(0, a * 0.7), ArrowDown: () => rig.look(0, -a * 0.7), '+': () => rig.zoom(0.9), '=': () => rig.zoom(0.9), '-': () => rig.zoom(1.11) };
    if (K[e.key]) { if (t.closest && t.closest('.sheet')) return; e.preventDefault(); return K[e.key](); } if (e.repeat) return;
    const C = { KeyN: () => step(1), KeyP: () => step(-1), PageDown: () => step(1), PageUp: () => step(-1), KeyO: () => orbit(), KeyM: () => plan(), KeyV: visit, KeyL: () => mood(), BracketLeft: () => setHour(S.hour - 1, true), BracketRight: () => setHour(S.hour + 1, true), KeyK: () => sheet('rooms'), KeyD: () => sheet('palace'), KeyH: () => sheet('help'), KeyR: reset }; if (C[e.code]) { e.preventDefault(); return C[e.code](); }
    if (/^[1-8]$/.test(e.key)) { const m = MAIN[+e.key - 1]; if (m === 'front') orbit('front'); else goTo(m); } });
  for (const b of $('modes').children) b.onclick = () => ({ orbit, plan: () => plan(), visit })[b.dataset.mode](b.dataset.mode === 'orbit' ? undefined : undefined);
  $('b-prev').onclick = () => step(-1); $('b-next').onclick = () => step(1); $('b-reset').onclick = reset; $('hour').oninput = e => setHour(+e.target.value); document.querySelectorAll('[data-hour]').forEach(b => { b.onclick = () => setHour(+b.dataset.hour, true); }); for (const s of SHEETS) { $('b-' + s).onclick = () => sheet(s); $(s).querySelector('.close').onclick = () => sheet(s, false); }
  const q = $('b-quality'); q.textContent = quality === 'high' ? 'Включить экономный режим' : 'Включить высокое качество'; q.onclick = () => { store.set('quality', quality === 'high' ? 'eco' : 'high'); const u = new URL(location.href); u.searchParams.delete('q'); location.replace(u.href); location.reload(); };
}

// ── кадр: рисуем, только когда что-то изменилось или в кадре живут вода, огонь, дверь
let last = 0, slow = 0, frames = 0, count = 0; const times = [];
function resize() { engine.resize(innerWidth, innerHeight); rig.dirty = true; }
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden || !engine || engine.lost) { last = t; return; } const dt = Math.min(0.1, (t - last) / 1000); last = t; draw(t, dt);
}
function draw(t, dt) {
  rig.update(t); const pose = rig.pose(); if (pose.mode === 'visit' && !S.target) { /* зона известна */ } const inZone = pose.mode === 'visit' ? zoneAt(pose.pos[0], pose.pos[1], pose.pos[2]) : null;
  if (engine.stale && t >= settleAt) { engine.settle(inZone); rig.dirty = true; } if (inZone && engine.ready(inZone)) rig.dirty = true; else if (!rig.busy && t > idleAt) { idleAt = t + 350; if (engine.idleCapture()) rig.dirty = true; } const live = engine.live(pose, inZone) && !reduced; if (!rig.dirty && !live) return false; rig.dirty = false; const snap = reduced || (rig.busy && rig.move.kind === 'cut') || dt === 0; if (engine.adapt(pose, inZone, dt, snap)) rig.dirty = true;
  engine.cull(pose.mode === 'visit' && !engine.renderer.shadowMap.needsUpdate ? inZone : null); engine.setView(pose); placeMarks(); const a = now(); engine.render(reduced ? 1.3 : t / 1000, dt); $('veil').style.opacity = rig.fade; count++;
  const you = pose.mode === 'visit'; for (const s of document.querySelectorAll('.plan')) if (s.offsetParent !== null) placeYou(s, pose.pos || [0, 0, 0], pose.yaw || 0, you && +s.dataset.floor === (pose.pos[1] > 3.4 ? 1 : 0));
  if (dt > 0 && dt < 0.099) { times.push(dt * 1000); if (times.length > 600) times.shift(); } if (live && !params.has('fix')) { frames++; if (dt > 0.036) slow++; if (frames >= 45) { if (slow > 30 && engine.dpr > 0.6) { engine.dpr = Math.max(0.6, engine.dpr * 0.8); resize(); } frames = slow = 0; } } void a; return true;
}

// ── запуск и резерв
function fallback(reason) {
  document.body.dataset.state = 'fallback'; $('splash').hidden = true; $('splash').style.display = 'none'; $('fallback').hidden = false; $('fall-text').textContent = reason + ' Ниже — планы этажей и снимки комнат.'; $('fall-plans').innerHTML = FLOORS.map(f => `<div><h2>${f.title}</h2>${planSvg(f.index, { interactive: false })}</div>`).join('');
  $('fall-list').replaceChildren(...ROOMS.filter(r => zoneById[r.zone].stage !== 'later').map(r => { const src = (D.stills || {})[r.views[0].id], a = el('article'); if (src) a.append(el('img', { src, alt: zoneById[r.zone].title, loading: 'lazy', width: 640, height: 360 })); a.append(el('h2', { textContent: zoneById[r.zone].title }), el('p', { textContent: r.text })); return a; }));
}
async function readLight() {
  if (!D.light) return null; const src = D.light.data ? Uint8Array.from(atob(D.light.data), c => c.charCodeAt(0)) : new Uint8Array(await (await fetch(D.light.url)).arrayBuffer());
  const s = new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream('gzip'))); return { meta: D.light.meta, bytes: new Uint8Array(await s.arrayBuffer()) };
}
async function start() {
  const bar = (p, text) => { $('load-bar').style.width = Math.round(p * 100) + '%'; $('load-text').textContent = 'Готовим ' + text; }, pause = () => new Promise(r => setTimeout(r, 0)); buildRooms();
  try { engine = new Engine($('stage'), quality === 'eco' ? 'eco' : 'high'); } catch (e) { console.warn(e); return fallback('Браузер не смог включить трёхмерную графику (WebGL).'); }
  if (params.has('dpr')) engine.dpr = +params.get('dpr');
  $('stage').addEventListener('webglcontextlost', e => { e.preventDefault(); engine.lost = true; document.body.dataset.state = 'loading'; $('load-text').textContent = 'Видеокарта прервала работу, восстанавливаем'; }); $('stage').addEventListener('webglcontextrestored', () => location.reload());
  try {
    let light = null; try { light = await readLight(); } catch (e) { console.warn('Запечённый свет не прочитан', e); }
    await engine.load(light, bar, pause); engine.pvs = D.pvs; resize(); addEventListener('resize', resize); bindInput(); $('next').addEventListener('scroll', edge); addEventListener('resize', edge);
    palace = mountPalace({ box: $('palace').querySelector('.body'), loci: LOCI, viewById, goTo, engine, rig, store, refresh, view: () => S });
    const h = location.hash.slice(1); if (viewById[h]) { const v = viewById[h], e = eyeOf(v, floorOf); rig.mode = 'visit'; rig.pos = e; rig.fov = 60; Object.assign(rig, { yaw: 0 }); const d = v.look.map((x, i) => x - e[i]); rig.yaw = Math.atan2(-d[0], -d[2]); rig.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); S.mode = 'visit'; S.view = h; S.zone = v.zone; }
    refresh(); engine.snapDoors(); { const l = params.get('light'); if (l) setHour(l in HOURS ? HOURS[l] : +l || HOURS.day, true); else setHour(HOURS.day, true); } draw(now(), 0);
    document.body.dataset.state = 'ready'; if (!params.has('manual')) requestAnimationFrame(t => { last = t; frame(t); });
  } catch (e) { console.error(e); fallback('Дом не удалось собрать: ' + e.message + '.'); }
}
window.villa = { S, rig, goTo, orbit, plan, step, mood, setHour, draw, VIEWS, ROUTE, get engine() { return engine; }, get palace() { return palace; }, stats: () => ({ ...engine.stats(), rendered: count, frame: pct() }) };
function pct() { const s = [...times].sort((a, b) => a - b); return s.length ? { n: s.length, p50: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1) } : null; }
start();
