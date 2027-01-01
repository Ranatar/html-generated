// Исполнитель: держит историю, продвигает её порциями и отвечает интерфейсу. Один и тот же код работает
// в рабочем потоке и в основном. Реальное время влияет только на то, сколько тактов сделать, но не на сами такты.
import { createWorld, timeOf, bodyOf, physicalHash } from '../core/world.js';
import { createTimeline, activeBranch, advance, issue, fork, worldAt, removeBranch } from '../history/timeline.js';
import { drift, watchedPair } from '../history/recorder.js';
import { firstDivergence, describeChange, innerCommand } from '../history/compare.js';
import { measures } from '../core/cosmos.js';
import { createSeries, summarize } from '../history/series.js';
import { seriesCsv } from '../io/tables.js';
import { createLab, ACTIONS as LAB, projectLab, labFile, isLabFile, readLab } from '../observation/lab.js';
import { ancestry, counterparts, full } from '../history/causes.js';
import { sees } from '../observation/pulsar.js';
import { elements, circularSpeed, circularVelocity } from '../systems/orbit.js';
import { addScaled, add, sub, scale, norm } from '../core/vec.js';
import { TASKS } from '../scenarios/tasks.js';
import { worldFile, experimentFile, readFile, createRestore } from '../io/files.js';
import { readLegacy, reconstruct } from '../io/legacy1.js';
import { diag, PROFILES } from '../laws/params.js';

const FIRST_CHECK_MS = 300, FIRST_CHECK_STEPS = 3000; // порция сверки — 64 такта
const BUDGET_MS = 10, BACKLOG_S = 0.25, FRAME_EVENTS = 400;
const STOP_KINDS = new Set(['task.done', 'task.failed', 'body.merged', 'star.giant', 'star.supernova', 'star.collapsed', 'star.whitedwarf', 'star.born', 'quasar.quenched', 'galaxy.encounter', 'galaxy.merged', 'galaxy.flyby', 'signal.received', 'space.exit', 'channel.delivered', 'channel.lost', 'domain.halted', 'task.open', 'life.origin', 'life.extinct', 'life.arrived', 'group.arose', 'group.vanished', 'society.ended', 'front.hit', 'mind.merged', 'mind.parted']);
/** Команды самого космоса; остальные, пока открыта область, идут внутрь неё. */
const OUTER = /^(domain|channel)\./;

/** Файл опыта над конечными мирами — другой формат; null — это не он. */
function labIn(text) { if (text.length > 4e6) return null; let d; try { d = JSON.parse(text); } catch { return null; } return isLabFile(d) ? readLab(d) : null; }

export function createHost({ post, now }) {
  let tl = null, gen = 0, dirty = false, staged = null;
  let domain = null, lab = null; // какая область открыта на экране; опыт над конечными мирами
  let running = false, speed = 1, credit = 0, last = null, stopOnEvents = true;
  let viewTick = null, viewWorld = null, notice = null, goal = null;
  let batch = null, batches = 0; // серия опытов: считается в свободное время и мира на экране не касается
  let meter = { at: 0, ticks: 0, rate: 0 };

  const head = () => activeBranch(tl).head;
  const shown = () => viewWorld ?? head();
  /** Мир, который сейчас на экране: космос или открытая область. */
  const scene = (w = shown()) => w.cosmos?.domains.find((d) => d.id === domain)?.world ?? w;
  const perSecond = () => { const s = head().step; return speed * s.den / s.num; };

  function adopt(next) { tl = next; gen++; running = false; credit = 0; viewTick = viewWorld = notice = domain = null; dirty = false; meter = { at: now(), ticks: 0, rate: 0 }; }
  function halt(reason) { running = false; credit = 0; goal = null; if (reason) notice = reason; }

  function after(r) {
    if (r.done || r.events.length) dirty = true;
    if (!r.ok) halt({ level: 'error', ...r.diagnostics[0] });
    const e = stopOnEvents && r.events.find((x) => STOP_KINDS.has(x.kind) || (x.kind === 'structure.halo' && x.facts.first));
    if (e) halt({ level: 'event', event: e });
  }

  function pump() {
    const t = now();
    if (staged?.job) { const end = t + BUDGET_MS * 3; while (staged.job && now() < end) check(); }
    const busy = batch && !batch.paused && !batch.stopped && !batch.series.finished;
    if (busy) { const start = now(), end = start + (running ? BUDGET_MS / 2 : BUDGET_MS * 1.5); let k = 0; batch.series.work(() => ++k % 16 === 0 && now() > end); batch.ms += now() - start; }
    if (!tl || !running) { last = t; return !!busy; }
    const dt = Math.max(0, t - (last ?? t)) / 1000;
    last = t;
    if (goal) credit = Math.min(goal.left, 1e5); // к событию — с полной скоростью устройства
    else credit = Math.min(credit + dt * perSecond(), Math.max(1, BACKLOG_S * perSecond()));
    let n = Math.floor(credit);
    if (n > 0) {
      // порциями, чтобы остановиться ровно на событии и не превысить время кадра
      const begin = now();
      const stop = (done) => done % 32 === 0 && done > 0 && now() - begin > BUDGET_MS;
      while (n > 0 && running) {
        const mark = activeBranch(tl).head.counters.event;
        const r = advance(tl, n, (done) => stop(done) || head().counters.event !== mark);
        n -= r.done; credit -= r.done; meter.ticks += r.done;
        if (goal) { goal.left -= r.done; const e = r.events.find((x) => goal.want.has(x.kind)); dirty = true; if (!r.ok) after(r); else if (e) halt({ level: 'event', event: e }); else if (goal.left <= 0) halt({ level: 'limit', message: 'Событие не наступило до конца отведённого времени.' }); } else after(r);
        if (r.done === 0 || now() - begin > BUDGET_MS) break;
      }
    }
    if (t - meter.at >= 500) { meter = { at: t, ticks: 0, rate: meter.ticks / ((t - meter.at) / 1000) * head().step.num / head().step.den }; }
    return true;
  }

  /** Порция сверки файла. */
  function check() {
    const s = staged.job.steps.next();
    if (!s.done) { staged.progress = s.value; return; }
    Object.assign(staged, staged.job.partial(), { job: null });
  }

  function frame() {
    if (!tl) return { type: 'frame', gen, empty: true };
    const root = shown(), w = scene(root), b = activeBranch(tl), pair = watchedPair(w), d = drift(w);
    const listed = w.entities.filter((x) => !x.tracer), dust = w.entities.length - listed.length;
    const points = new Float32Array(dust * 3), speeds = new Float32Array(dust * 3);
    let k = 0;
    for (const x of w.entities) if (x.tracer) for (let i = 0; i < 3; i++) { points[k] = x.x[i]; speeds[k++] = x.v[i]; }
    const el = pair && elements(bodyOf(w, pair[0]), bodyOf(w, pair[1]), w.params.G);
    return {
      type: 'frame', gen, running, speed, seeking: !!goal, rate: meter.rate, dirty, notice, stopOnEvents,
      branch: b.id, tick: root.tick, t: timeOf(root), revision: root.revision, domain: w === root ? null : domain, local: { tick: w.tick, t: timeOf(w), step: w.step }, cosmos: root.cosmos ? space(root) : null, headTick: b.head.tick, headTime: timeOf(b.head), past: viewTick !== null,
      halted: root.halted ?? w.halted, profile: w.profile, units: PROFILES[w.profile].units, scenario: root.party.scenario, role: root.party.role, seed: w.seed, step: root.step, params: w.params,
bodies: (listed.length ? w.entities.filter((x) => !x.tracer || dust <= 64) : w.entities.slice(0, 64)), dust: dust > 64 || !listed.length ? points : null, dustSpeed: dust > 64 || !listed.length ? speeds : null, dustCount: dust,
      total: w.entities.length, encounters: w.encounters, instruments: w.instruments, signals: w.signals.map((q) => ({ id: q.id, kind: q.kind, x: q.x, t: q.t })),
      pulses: w.entities.filter((x) => x.pulsar).map((x) => ({ id: x.id, seenBy: w.entities.filter((o) => o !== x && !o.tracer).filter((o) => { const z = sees(x, o.x); return z.near || z.far; }).map((o) => o.id) })),
      pair, orbit: el && { distance: el.distance, speed: el.speed, e: Number.isFinite(el.e) ? el.e : null, bound: el.bound, energy: el.energy, circular: circularSpeed(w.params.G, bodyOf(w, pair[0]).m + bodyOf(w, pair[1]).m, el.distance, w.params.epsilon), eVec: el.eVec, normal: el.normal, periapsis: el.periapsis, apoapsis: el.apoapsis, period: el.period },
      life: w.life ? w.life.list.map((q) => ({ ...q, past: q.past.slice(-200) })) : null, minds: w.minds ?? null, society: w.society ? people(w.society) : null, batch: batch && batchFrame(),
      balance: { energy: d.energyError, momentum: d.momentumError, angular: d.angularError, center: d.center, drift: d.mass > 0 ? scale(d.momentum, 1 / d.mass) : [0, 0, 0], heat: d.heat, mass: d.mass, external: w.ledger.external.energy, exchange: w.ledger.exchange },
      tasks: w.tasks.map((t) => ({ attempt: t.attempt, kind: t.kind, label: TASKS[t.kind].label, goal: TASKS[t.kind].goal, status: t.status, reason: t.reason, args: t.args, fraction: TASKS[t.kind].fraction(t), text: TASKS[t.kind].status(t), hints: TASKS[t.kind].hints, prepared: t.status === 'active' && w.tick === t.startTick })),
      branches: [...tl.branches.values()].map((x) => ({ id: x.id, name: x.name, parent: x.parent, forkTick: x.forkTick, tick: x.head.tick, t: timeOf(x.head), changes: describeChange(x), change: x.change, done: [x.head, ...(x.head.cosmos?.domains.map((d) => d.world) ?? [])].some((q) => q.tasks.some((k) => k.status === 'done')) })),
      eventCount: b.events.length + b.droppedEvents, events: (w === root ? full(tl, b) : full(tl, b).filter((e) => e.domain === domain)).slice(-FRAME_EVENTS),
    };
  }

  /** Общества для экрана: архивы — числом, целиком они приходят по запросу. */
  const people = (s) => ({ groups: s.groups.map(({ archive, seen, sent, ...g }) => ({ ...g, records: archive.length })), links: s.links, ended: s.ended, counters: s.counters, messages: s.messages.slice(0, 200).map(({ records, ...m }) => ({ ...m, size: records.length })), probes: s.probes.map(({ cargo, ...q }) => ({ ...q, cargo: cargo.kind, people: cargo.people ?? 0 })) }); // eslint-disable-line no-unused-vars
  function batchFrame() {
    const s = batch.series; if (batch.known !== s.done) { batch.known = s.done; batch.summary = summarize(s.plan, s.rows); }
    return { id: batch.id, plan: s.plan, done: s.done, finished: s.finished, paused: batch.paused, stopped: batch.stopped, summary: batch.summary, eta: s.spent > 200 && !s.finished ? s.left * batch.ms / s.spent / 1000 : null };
  }
  /** Космос для сцены и панелей: сетка — в одинарной точности, миры областей — только сводкой. */
  function space(w) {
    const c = w.cosmos, g = c.grid;
    return {
      ...measures(w), phase: c.phase, made: c.made, lost: c.lost, volume: c.volume, markers: c.markers, channels: c.channels,
      parcels: c.parcels.slice(0, 200).map((x) => { const t = timeOf(w); return { ...x, done: x.due !== null ? (x.due > x.sent ? Math.min(1, (t - x.sent) / (x.due - x.sent)) : 1) : x.way > 0 ? 1 - x.left / x.way : 1 }; }),
      domains: c.domains.map((d) => ({ id: d.id, name: d.name, x: d.x, per: d.per, profile: d.world.profile, halted: d.world.halted?.message ?? null, units: PROFILES[d.world.profile].units, t: timeOf(d.world), tick: d.world.tick, bodies: d.world.entities.length, mass: d.world.entities.reduce((s, x) => s + x.m, 0), list: d.world.entities.filter((x) => x.m > 0).slice(0, 60).map((x) => ({ id: x.id, name: x.name, m: x.m })) })),
      grid: g && { n: g.n, size: g.size, gas: Float32Array.from(g.gas), temp: Float32Array.from(g.temp), metal: Float32Array.from(g.metal), halos: g.halos.slice(0, 400).map((q) => ({ id: q.id, cell: q.cell, gas: q.gas, metal: q.metal, born: q.born, stars: q.stars, past: q.past })) },
    };
  }

  const command = (kind0, payload0) => {
    const into = domain && !OUTER.test(kind0) && head().cosmos?.domains.some((d) => d.id === domain);
    const [kind, payload] = into ? ['domain.command', { domain, command: { kind: kind0, payload: payload0 } }] : [kind0, payload0];
    const w = head(), n = w.applied.length + w.pending.length + 1;
    return issue(tl, { id: 'c' + String(n).padStart(5, '0'), tick: w.tick, seq: n, actorId: 'player', kind, payload });
  };
  const need = () => { if (!tl) throw new Error('Мир ещё не создан.'); };
  const closeView = () => { viewTick = viewWorld = null; };

  const HANDLERS = {
    new({ config, task }) {
      const r = createWorld(config);
      if (!r.world) return { ok: false, diagnostics: r.diagnostics };
      adopt(createTimeline(r.world));
      if (task) { const c = command('task.start', task); if (c.diagnostics.length) return { ok: true, diagnostics: c.diagnostics }; dirty = false; }
      return { ok: true, diagnostics: r.diagnostics };
    },
    validate: ({ config }) => ({ ok: true, diagnostics: createWorld(config).diagnostics }),
    play({ on }) { need(); if (on) { closeView(); notice = null; last = now(); } running = !!on; goal = null; credit = 0; meter = { at: now(), ticks: 0, rate: 0 }; return { ok: true }; },
    speed({ value }) { if (Number.isFinite(value) && value > 0) speed = Math.min(value, 1000); return { ok: true }; },
    stops({ on }) { stopOnEvents = !!on; return { ok: true }; },
    step({ n = 1 }) { need(); halt(); closeView(); notice = null; after(advance(tl, Math.min(Math.max(1, n | 0), 1000000))); return { ok: true }; },
    /** Правка. Если открыт просмотр прошлого, она создаёт ветвь из этого места. */
    command({ kind, payload }) {
      need();
      let branched = null;
      const back = tl.active, past = [viewTick, viewWorld];
      if (viewTick !== null) { branched = fork(tl, { tick: viewTick }); closeView(); }
      const r = command(kind, payload);
      if (r.diagnostics.length && branched) { removeBranch(tl, branched.id); tl.active = back; branched = null; [viewTick, viewWorld] = past; }
      if (r.accepted.length) { dirty = true; notice = null; }
      return { ok: r.accepted.length > 0, diagnostics: r.diagnostics, branch: branched?.id ?? null };
    },
    fork({ from, tick, name, change, commands }) {
      need(); halt(); closeView();
      const back = tl.active, b = fork(tl, { from, tick, name, change });
      if (!b) return { ok: false, diagnostics: [diag('branch.point', 'tick', 'Этого такта нет в истории.')] };
      if (commands?.length) {
        const r = command('batch', { commands });
        if (!r.accepted.length) { removeBranch(tl, b.id); tl.active = back; return { ok: false, diagnostics: r.diagnostics }; }
      }
      dirty = true; notice = null;
      return { ok: true, branch: b.id, diagnostics: [] };
    },
    /** Относительная скорость пары в долях круговой: направление и движение центра масс сохраняются. */
    pairSpeed({ factor, inCopy, from, tick, name }) {
      need(); halt();
      if (!Number.isFinite(factor) || factor < 0 || factor > 100) return { ok: false, diagnostics: [diag('pair.factor', 'factor', 'Нужно число от 0 до 100.')] };
      const src0 = inCopy ? worldAt(tl, from ?? tl.active, tick ?? 0) : shown(), src = src0 && scene(src0), pair = src && watchedPair(src);
      if (!pair) return { ok: false, diagnostics: [diag('pair.none', '', 'В мире нет пары тел.')] };
      const a = bodyOf(src, pair[0]), b = bodyOf(src, pair[1]), { G, epsilon } = src.params, M = a.m + b.m;
      let dir = sub(b.v, a.v);
      if (norm(dir) < 1e-12) dir = sub(circularVelocity(a, b, G, epsilon), a.v);
      const rel = scale(dir, circularSpeed(G, M, norm(sub(b.x, a.x)), epsilon) * factor / norm(dir));
      const center = scale(add(scale(a.v, a.m), scale(b.v, b.m)), 1 / M);
      const commands = [{ kind: 'body.edit', payload: { id: a.id, set: { v: addScaled(center, rel, -b.m / M) } } }, { kind: 'body.edit', payload: { id: b.id, set: { v: addScaled(center, rel, a.m / M) } } }];
      const change = { what: 'relativeSpeed', label: 'скорость', value: factor };
      if (inCopy) return HANDLERS.fork({ from, tick: tick ?? 0, name: name ?? `Скорость × ${String(factor).replace('.', ',')}`, change, commands });
      return HANDLERS.command({ kind: 'batch', payload: { commands } });
    },
    /** Открыть область на экране; null — весь космос. */
    enter({ id = null }) { need(); if (id !== null && !shown().cosmos?.domains.some((d) => d.id === id)) return { ok: false }; domain = id; return { ok: true }; },
    /** Отмена: ветвь из состояния перед последней правкой (не заданием) активной ветви. */
    undo() {
      need(); halt(); closeView();
      const b = activeBranch(tl), entry = [...b.log].reverse().find((l) => !innerCommand(l.command).kind.startsWith('task.'));
      if (!entry) return { ok: false, diagnostics: [diag('undo.none', '', 'В этой ветви нечего возвращать.')] };
      const made = fork(tl, { tick: entry.tick, revision: entry.revision, name: `${b.name} — до правки` });
      dirty = true; notice = null;
      return { ok: !!made, branch: made?.id };
    },
    select({ branch }) { need(); if (!tl.branches.has(branch)) return { ok: false }; halt(); closeView(); notice = null; tl.active = branch; return { ok: true }; },
    rename({ branch, name }) { need(); const b = tl.branches.get(branch); if (!b || typeof name !== 'string' || !name.trim()) return { ok: false }; b.name = name.trim().slice(0, 80); dirty = true; return { ok: true }; },
    remove({ branch }) { need(); halt(); closeView(); const ok = removeBranch(tl, branch); if (ok) dirty = true; return { ok }; },
    seek({ tick }) {
      need(); halt();
      const b = activeBranch(tl);
      if (tick === null || tick >= b.head.tick) { closeView(); return { ok: true }; }
      const w = worldAt(tl, b.id, Math.max(0, Math.round(tick)));
      if (!w) return { ok: false };
      viewTick = w.tick; viewWorld = w;
      return { ok: true };
    },
series({ have = {} }) { need(); return { ok: true, series: Object.fromEntries([...tl.branches.values()].map((b) => [b.id, b.recorder.since(have[b.id])])) }; },
    compare({ a, b, metric, tolerance }) { need(); return { ok: true, result: firstDivergence(tl.branches.get(a).recorder.list(), tl.branches.get(b).recorder.list(), metric, tolerance) }; },
    bodiesOf({ branch, tick }) { need(); const b = tl.branches.get(branch), w = b && worldAt(tl, branch, Math.min(tick, b.head.tick)); return { ok: !!w, tick: w?.tick, bodies: w && scene(w).entities.map(({ id, name, kind, m, r, x }) => ({ id, name, kind, m, r, x })) }; },
/** Карточка события: предыстория и то же событие в соседних ветвях. */
    explain({ event }) {
      need();
      const b = activeBranch(tl), all = full(tl, b), e = all.find((x) => x.id === event);
      return e ? { ok: true, event: e, before: ancestry(all, event), pairs: counterparts(tl, b.id, e) } : { ok: false };
    },
    /** Ближайшее событие заданных видов: считать до него, но не дальше limit тактов. */
    until({ kinds, limit = 2400000 }) {
      need(); closeView(); notice = null;
      const want = new Set(kinds), n0 = activeBranch(tl).head.counters.event;
      goal = { want, left: limit, n0 }; running = true; last = now(); credit = 0; meter = { at: now(), ticks: 0, rate: 0 };
      return { ok: true };
    },
    /** Архив группы целиком — то, что она знает, и ничего сверх. */
    archive({ group }) { need(); const g = scene().society?.groups.find((x) => x.id === group); return g ? { ok: true, group: { id: g.id, name: g.name, archive: g.archive, hypotheses: g.hypotheses } } : { ok: false, diagnostics: [diag('group.missing', 'group', 'Этой группы в показанном мире нет.')] }; },
    // ---------- серия опытов ----------
    'batch.start'({ name, values, seeds, horizon, event, noise, metric, body }) { need(); const r = createSeries({ world: scene(), name, values, seeds, horizon, event, noise, metric, body }); if (r.series) batch = { id: ++batches, series: r.series, paused: false, stopped: false, ms: 0, known: -1, summary: [] }; return { ok: !!r.series, diagnostics: r.diagnostics }; },
    'batch.pause'({ on }) { if (!batch) return { ok: false }; batch.paused = !!on; return { ok: true }; },
    'batch.stop'() { if (!batch) return { ok: false }; batch.stopped = true; return { ok: true }; },
    'batch.rows'() { return batch ? { ok: true, rows: batch.series.rows.filter(Boolean) } : { ok: false }; },
    'batch.csv'() { return batch ? { ok: true, text: seriesCsv(batch.series.plan, batch.series.rows) } : { ok: false }; },
    hash() { need(); return { ok: true, hash: physicalHash(shown()), tick: shown().tick }; },
    export({ what, title, note }) { need(); const f = what === 'universe' ? worldFile(shown()) : experimentFile(tl, { title, note }); return { ok: true, text: JSON.stringify(f) }; },
    saved() { dirty = false; return { ok: true }; },
    /** Разбор файла без замены мира; замена — отдельной командой commit. */
    inspect({ text }) {
      staged = null;
      const other = labIn(text);
      if (other) { if (other.lab) staged = { lab: other.lab }; return { ok: !!other.lab, kind: 'lab', diagnostics: other.diagnostics }; }
      const f = readFile(text);
      if (!f.kind) return { ok: false, diagnostics: f.diagnostics, summary: f.summary };
      if (f.kind === 'universe') { staged = { timeline: createTimeline(f.world) }; return { ok: true, kind: f.kind, moved: f.moved, info: { bodies: f.world.entities.length, tick: f.world.tick, t: timeOf(f.world) }, diagnostics: [] }; }
      if (f.kind === 'experiment') {
        staged = { job: createRestore(f.data), progress: { done: 0, total: 1 } };
        // короткий опыт сверяется сразу; длинный — порциями, его видно через inspection и можно прервать
        const end = now() + FIRST_CHECK_MS;
        for (let n = 0; staged.job && n < FIRST_CHECK_STEPS && now() <= end; n++) check();
        return { ok: true, kind: f.kind, moved: f.moved, pending: !!staged.job, info: { title: String(f.data.title ?? ''), note: String(f.data.note ?? '') }, report: staged.report ?? null, diagnostics: [] };
      }
      const l = readLegacy(f.data), made = reconstruct(l.config);
      if (made.world) staged = { timeline: createTimeline(made.world, 'Реконструкция') };
      return { ok: !!made.world, kind: 'legacy', legacy: l.report, diagnostics: [...l.diagnostics, ...made.diagnostics] };
    },
    inspection() { return staged ? { ok: true, pending: !!staged.job, progress: staged.progress ?? null, report: staged.report ?? null } : { ok: false }; },
    /** Прервать сверку: непросчитанные ветви откроются со снимков. */
    stopInspection() { if (staged?.job) Object.assign(staged, staged.job.partial(), { job: null }); return { ok: !!staged, report: staged?.report ?? null }; },
    // ---------- конечные миры: наружу уходит только проекция ----------
    'lab.new'({ config }) { const r = createLab(config); if (r.lab) lab = r.lab; return { ok: !!r.lab, diagnostics: r.diagnostics, lab: r.lab ? projectLab(r.lab) : null }; },
    'lab.do'({ what, ...q }) {
      if (!lab || !Object.hasOwn(LAB, String(what))) return { ok: false, diagnostics: [diag('lab.none', '', 'Опыт ещё не начат.')] };
      const r = LAB[what](lab, q); lab = r.lab;
      return { ok: !r.diagnostics.length, diagnostics: r.diagnostics, lab: projectLab(lab) };
    },
    'lab.export'() { return lab ? { ok: true, full: lab.disclosed || lab.role === 'author', text: JSON.stringify(labFile(lab, new Date().toISOString())) } : { ok: false, diagnostics: [] }; },
    discard() { staged = null; return { ok: true }; },
    commit() {
      if (!staged) return { ok: false };
      if (staged.job) Object.assign(staged, staged.job.partial(), { job: null });
      if (staged.lab) { lab = staged.lab; staged = null; return { ok: true, lab: projectLab(lab) }; }
      const { timeline, report } = staged;
      staged = null; adopt(timeline);
      return { ok: true, report: report ?? null };
    },
  };

  return {
    pump, frame,
    handle(msg) {
      const h = Object.hasOwn(HANDLERS, msg.type) ? HANDLERS[msg.type] : null;
      let data;
      try { data = h ? h(msg) : { ok: false, diagnostics: [diag('host.message', 'type', `Неизвестный запрос «${msg.type}».`)] }; }
      catch (err) { halt(); data = { ok: false, diagnostics: [diag('host.failure', '', `Сбой расчёта: ${err.message}`, 'Сохраните опыт в файл и создайте ветвь из более раннего такта.')] }; }
      post({ type: 'reply', req: msg.req, gen, ...data });
      post(frame());
    },
  };
}
