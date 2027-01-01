// Исполнитель: держит историю, продвигает её порциями и отвечает интерфейсу. Один и тот же код работает
// в рабочем потоке и в основном. Реальное время влияет только на то, сколько тактов сделать, но не на сами такты.
import { createWorld, timeOf, bodyOf } from '../core/world.js';
import { physicalHash } from '../core/world.js';
import { createTimeline, activeBranch, advance, issue, fork, worldAt, removeBranch } from '../history/timeline.js';
import { drift, watchedPair } from '../history/recorder.js';
import { firstDivergence, describeChange } from '../history/compare.js';
import { elements, circularSpeed, circularVelocity } from '../systems/orbit.js';
import { addScaled, add, sub, scale, norm } from '../core/vec.js';
import { TASKS } from '../scenarios/tasks.js';
import { worldFile, experimentFile, readFile, restoreExperiment } from '../io/files.js';
import { readLegacy, reconstruct } from '../io/legacy1.js';
import { diag } from '../laws/params.js';

const BUDGET_MS = 10, BACKLOG_S = 0.25, FRAME_EVENTS = 200;
const STOP_KINDS = new Set(['task.done', 'task.failed', 'body.merged']);

export function createHost({ post, now }) {
  let tl = null, gen = 0, dirty = false, staged = null;
  let running = false, speed = 1, credit = 0, last = null, stopOnEvents = true;
  let viewTick = null, viewWorld = null, notice = null;
  let meter = { at: 0, ticks: 0, rate: 0 };

  const head = () => activeBranch(tl).head;
  const shown = () => viewWorld ?? head();
  const perSecond = () => { const s = head().step; return speed * s.den / s.num; };

  function adopt(next) { tl = next; gen++; running = false; credit = 0; viewTick = viewWorld = notice = null; dirty = false; meter = { at: now(), ticks: 0, rate: 0 }; }
  function halt(reason) { running = false; credit = 0; if (reason) notice = reason; }

  function after(r) {
    if (r.done || r.events.length) dirty = true;
    if (!r.ok) halt({ level: 'error', ...r.diagnostics[0] });
    const e = stopOnEvents && r.events.find((x) => STOP_KINDS.has(x.kind));
    if (e) halt({ level: 'event', event: e });
  }

  function pump() {
    const t = now();
    if (!tl || !running) { last = t; return false; }
    const dt = Math.max(0, t - (last ?? t)) / 1000;
    last = t;
    credit = Math.min(credit + dt * perSecond(), Math.max(1, BACKLOG_S * perSecond()));
    let n = Math.floor(credit);
    if (n > 0) {
      // порциями, чтобы остановиться ровно на событии и не превысить время кадра
      const begin = now();
      const stop = (done) => done % 32 === 0 && done > 0 && now() - begin > BUDGET_MS;
      while (n > 0 && running) {
        const mark = activeBranch(tl).head.counters.event;
        const r = advance(tl, n, (done) => stop(done) || head().counters.event !== mark);
        n -= r.done; credit -= r.done; meter.ticks += r.done;
        after(r);
        if (r.done === 0 || now() - begin > BUDGET_MS) break;
      }
    }
    if (t - meter.at >= 500) { meter = { at: t, ticks: 0, rate: meter.ticks / ((t - meter.at) / 1000) * head().step.num / head().step.den }; }
    return true;
  }

  function frame() {
    if (!tl) return { type: 'frame', gen, empty: true };
    const b = activeBranch(tl), w = shown(), pair = watchedPair(w), d = drift(w);
    const el = pair && elements(bodyOf(w, pair[0]), bodyOf(w, pair[1]), w.params.G);
    return {
      type: 'frame', gen, running, speed, rate: meter.rate, dirty, notice, stopOnEvents,
      branch: b.id, tick: w.tick, t: timeOf(w), revision: w.revision, headTick: b.head.tick, headTime: timeOf(b.head), past: viewTick !== null,
      halted: w.halted, scenario: w.party.scenario, role: w.party.role, seed: w.seed, step: w.step, params: w.params,
      bodies: w.entities.map(({ id, name, kind, m, r, x, v, tracer, parents }) => ({ id, name, kind, m, r, x, v, tracer, parents })),
      pair, orbit: el && { distance: el.distance, speed: el.speed, e: Number.isFinite(el.e) ? el.e : null, bound: el.bound, energy: el.energy, circular: circularSpeed(w.params.G, bodyOf(w, pair[0]).m + bodyOf(w, pair[1]).m, el.distance, w.params.epsilon), eVec: el.eVec, normal: el.normal, periapsis: el.periapsis, apoapsis: el.apoapsis, period: el.period },
      balance: { energy: d.energyError, momentum: d.momentumError, angular: d.angularError, center: d.center, heat: d.heat, external: w.ledger.external.energy },
      tasks: w.tasks.map((t) => ({ attempt: t.attempt, kind: t.kind, label: TASKS[t.kind].label, goal: TASKS[t.kind].goal, status: t.status, reason: t.reason, args: t.args, fraction: TASKS[t.kind].fraction(t), turns: Math.abs(t.progress.angle) / (2 * Math.PI), note: t.progress.note, e: t.progress.e })),
      branches: [...tl.branches.values()].map((x) => ({ id: x.id, name: x.name, parent: x.parent, forkTick: x.forkTick, tick: x.head.tick, t: timeOf(x.head), changes: describeChange(x), change: x.change, done: x.head.tasks.some((k) => k.status === 'done') })),
      eventCount: b.head.counters.event, events: b.events.slice(-FRAME_EVENTS),
    };
  }

  const command = (kind, payload) => {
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
    play({ on }) { need(); if (on) { closeView(); notice = null; last = now(); } running = !!on; credit = 0; meter = { at: now(), ticks: 0, rate: 0 }; return { ok: true }; },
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
      const src = inCopy ? worldAt(tl, from ?? tl.active, tick ?? 0) : shown(), pair = src && watchedPair(src);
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
    /** Отмена: ветвь из состояния перед последней правкой (не заданием) активной ветви. */
    undo() {
      need(); halt(); closeView();
      const b = activeBranch(tl), entry = [...b.log].reverse().find((l) => !l.command.kind.startsWith('task.'));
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
    bodiesOf({ branch, tick }) { need(); const b = tl.branches.get(branch), w = b && worldAt(tl, branch, Math.min(tick, b.head.tick)); return { ok: !!w, tick: w?.tick, bodies: w?.entities.map(({ id, name, kind, m, r, x }) => ({ id, name, kind, m, r, x })) }; },
    hash() { need(); return { ok: true, hash: physicalHash(shown()), tick: shown().tick }; },
    export({ what, title, note }) { need(); const f = what === 'universe' ? worldFile(shown()) : experimentFile(tl, { title, note }); return { ok: true, text: JSON.stringify(f) }; },
    saved() { dirty = false; return { ok: true }; },
    /** Разбор файла без замены мира; замена — отдельной командой commit. */
    inspect({ text }) {
      staged = null;
      const f = readFile(text);
      if (!f.kind) return { ok: false, diagnostics: f.diagnostics, summary: f.summary };
      if (f.kind === 'universe') { staged = { tl: () => createTimeline(f.world) }; return { ok: true, kind: f.kind, info: { bodies: f.world.entities.length, tick: f.world.tick, t: timeOf(f.world) }, diagnostics: [] }; }
      if (f.kind === 'experiment') {
        const r = restoreExperiment(f.data);
        staged = { tl: () => r.timeline };
        return { ok: true, kind: f.kind, info: { title: String(f.data.title ?? ''), note: String(f.data.note ?? '') }, report: r.report, diagnostics: [] };
      }
      const l = readLegacy(f.data), made = reconstruct(l.config);
      if (made.world) staged = { tl: () => createTimeline(made.world, 'Реконструкция') };
      return { ok: !!made.world, kind: 'legacy', legacy: l.report, diagnostics: [...l.diagnostics, ...made.diagnostics] };
    },
    commit() { if (!staged) return { ok: false }; adopt(staged.tl()); staged = null; return { ok: true }; },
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
