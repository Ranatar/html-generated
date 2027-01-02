// Исполнитель: держит историю, продвигает её порциями и отвечает интерфейсу. Один и тот же код работает
// в рабочем потоке и в основном. Реальное время влияет только на то, сколько тактов сделать, но не на сами такты.
import { translateWorld } from '../laws/translate.js';
import { timeOf, bodyOf, physicalHash } from '../core/world.js';
import { apply } from '../core/commands.js';
import {
  createTimeline,
  activeBranch,
  advance,
  issue,
  fork,
  worldAt,
  removeBranch,
  MAX_BRANCHES,
} from '../history/timeline.js';
import { drift, watchedPair } from '../history/recorder.js';
import { firstDivergence, describeChange, nameEdits, innerCommand, shiftTo } from '../history/compare.js';
import { NOISE } from '../history/reseed.js';
import { measures } from '../core/cosmos.js';
import { createSeries, estimate, startRun, summarize } from '../history/series.js';
import { paired } from '../history/stats.js';
import { readSeries, seriesFile, SERIES_FORMAT } from '../io/series-file.js';
import { consequences } from '../history/consequences.js';
import { detect } from '../roles/detect.js';
import { leftOf, quote, sealed } from '../roles/roles.js';
import {
  closedTo,
  innerArchive,
  OPEN_REQUESTS,
  partyProtocol,
  plainRefusal,
  projectFrame,
  studyFit,
  translate,
  visible,
} from '../roles/project.js';
import { checkModel, fit } from '../roles/study.js';
import { perturbation } from '../systems/strings.js';
import { spectrum } from '../systems/structure.js';
import { netFrame } from '../paradigms/frame.js';
import { PARADIGMS } from '../paradigms/index.js';
import { beginWorld, firstTick, startOf } from '../scenarios/begin.js';
import { runTrial, TRIAL_KINDS, trialOf, verify } from '../scenarios/editor.js';
import { seriesCsv } from '../io/tables.js';
import { createLab, ACTIONS as LAB, projectLab, labFile, isLabFile, readLab } from '../observation/lab.js';
import { ancestry, counterparts, full } from '../history/causes.js';
import { sees } from '../observation/pulsar.js';
import { elements, circularSpeed, circularVelocity } from '../systems/orbit.js';
import { addScaled, add, sub, scale, norm } from '../core/vec.js';
import { TASKS } from '../scenarios/tasks.js';
import { worldFile, experimentFile, readFile, createRestore, MAX_BYTES } from '../io/files.js';
import { readLegacy, reconstruct } from '../io/legacy1.js';
import { diag, PROFILES } from '../laws/params.js';
import { createTheses } from './theses.js';
import { createScenes } from './scenes.js';
import { checkRule, EXTENSION_FORMAT, ruleOf } from '../systems/declared.js';
import { unitText } from '../laws/expr.js';

const FIRST_CHECK_MS = 300,
  FIRST_CHECK_STEPS = 3000; // порция сверки — 64 такта
const BUDGET_MS = 10,
  BACKLOG_S = 0.25,
  FRAME_EVENTS = 400;
const STOP_KINDS = new Set([
  'task.done',
  'task.failed',
  'body.merged',
  'star.giant',
  'star.supernova',
  'star.collapsed',
  'star.whitedwarf',
  'star.born',
  'quasar.quenched',
  'galaxy.encounter',
  'galaxy.merged',
  'galaxy.flyby',
  'signal.received',
  'space.exit',
  'channel.delivered',
  'channel.lost',
  'domain.halted',
  'task.open',
  'life.origin',
  'life.extinct',
  'life.arrived',
  'group.arose',
  'group.vanished',
  'society.ended',
  'front.hit',
  'mind.merged',
  'mind.parted',
  'brane.touched',
  'quantum.jump',
  'gate.entered',
  'gate.left',
  'gate.returned',
  'gate.lost',
  'common.settled',
  'common.conflict',
  'common.lost',
  'chain.renewed',
  'packet.delivered',
  'packet.dropped',
  'holo.blurred',
  'agent.arrived',
  'agent.stuck',
]);

/** Файл опыта над конечными мирами — другой формат; null — это не он. */
function labIn(text) {
  if (text.length > 4e6) return null;
  let d;
  try {
    d = JSON.parse(text);
  } catch {
    return null;
  }
  return isLabFile(d) ? readLab(d) : null;
}

/** Расширение из файла; null — это не оно. */
function extensionIn(text) {
  if (text.length > 1e6) return null;
  let d;
  try {
    d = JSON.parse(text);
  } catch {
    return null;
  }
  if (d?.format !== EXTENSION_FORMAT) return null;
  const ds = checkRule(d, '');
  if (ds.length) return { ds };
  const q = ruleOf(d);
  return {
    def: d,
    reads: q.reads,
    nodes: q.nodes,
    hash: q.hash,
    unit: q.law ? null : q.unit,
    writes: q.law ? q.writes.map(w => [w.to, unitText(w.e.d)]) : [],
  };
}
/** Запросы, которым нужен действующий закон: без модуля мир можно только смотреть. */
const MOVING = new Set([
  'play',
  'step',
  'command',
  'fork',
  'pairSpeed',
  'until',
  'undo',
  'reform',
  'batch.start',
  'batch.estimate',
  'scenario.capture',
  'consequences',
  'disclose',
  'thesis.record',
  'thesis.take',
  'study.fit',
  'keep',
]);
/** Файл серии; null — это не он. */
const mentions = (text, format) =>
  new RegExp(`"format"\\s*:\\s*"${format.replace(/\./g, '\\.')}"`).test(text.slice(0, 4096) + text.slice(-4096));
function seriesIn(text) {
  if (!mentions(text, SERIES_FORMAT)) return null;
  try {
    return readSeries(JSON.parse(text));
  } catch {
    return { series: null, diagnostics: [diag('file.json', '', 'Файл повреждён: это не JSON.')] };
  }
}
const open = w =>
  ['researcher', 'inner'].includes(w.party.role) ? { ...w, party: { ...w.party, disclosed: true } } : w;

export function createHost({ post, now }) {
  let tl = null,
    gen = 0,
    dirty = false,
    staged = null;
  let frozen = null; // чего не хватает этой сборке, чтобы продолжить мир
  let domain = null,
    lab = null; // какая область открыта на экране; опыт над конечными мирами
  let running = false,
    speed = 1,
    credit = 0,
    last = null,
    stopOnEvents = true;
  let viewTick = null,
    viewWorld = null,
    notice = null,
    goal = null;
  let job = null; // опыт чужой серии: этот исполнитель — один из её потоков
  let batch = null,
    batches = 0; // серия опытов: считается в свободное время и мира на экране не касается
  let meter = { at: 0, ticks: 0, rate: 0 };

  const head = () => activeBranch(tl).head;
  const shown = () => viewWorld ?? head();
  /** Мир, который сейчас на экране: космос или открытая область. */
  const scene = (w = shown()) => scenes.at(w, domain) ?? w,
    scenes = createScenes();
  const perSecond = () => {
    const s = head().step;
    return (speed * s.den) / s.num;
  };

  function adopt(next) {
    tl = next;
    gen++;
    running = false;
    credit = 0;
    viewTick = viewWorld = notice = domain = frozen = null;
    theses.leave();
    dirty = false;
    meter = { at: now(), ticks: 0, rate: 0 };
  }
  function halt(reason) {
    running = false;
    credit = 0;
    goal = null;
    if (reason) notice = reason;
  }

  function after(r) {
    if (r.done || r.events.length) dirty = true;
    if (!r.ok) halt({ level: 'error', ...r.diagnostics[0] });
    const closed = sealed(head()); // остановка сама по себе — сведения: скрытое событие её не вызывает
    const e =
      stopOnEvents &&
      r.events.find(
        x =>
          (!closed || visible(head(), x)) && (STOP_KINDS.has(x.kind) || (x.kind === 'structure.halo' && x.facts.first))
      );
    if (e) halt({ level: 'event', event: e });
  }

  function pump() {
    const t = now();
    if (staged?.job) {
      const end = t + BUDGET_MS * 3;
      while (staged.job && now() < end) check();
    }
    if (batch && !batch.series.finished && batch.series.plan.seconds && spentMs() > batch.series.plan.seconds * 1000)
      batch.series.close('Вышло время, отведённое серии.');
    const busy = batch && !batch.threads && !batch.paused && !batch.stopped && !batch.series.finished;
    if (busy) {
      const start = now(),
        end = start + (running ? BUDGET_MS / 2 : BUDGET_MS * 1.5);
      let k = 0;
      batch.series.work(() => ++k % 16 === 0 && now() > end);
      batch.ms += now() - start;
    }
    // строки потоков сами кадра не вызывают: показываем ход несколько раз в секунду
    const news = !!batch?.fresh && t - (batch.told ?? 0) > 150;
    if (news) {
      batch.fresh = false;
      batch.told = t;
    }
    if (!tl || !running) {
      last = t;
      return !!busy || news;
    }
    const dt = Math.max(0, t - (last ?? t)) / 1000;
    last = t;
    if (goal)
      credit = Math.min(goal.left, 1e5); // к событию — с полной скоростью устройства
    else credit = Math.min(credit + dt * perSecond(), Math.max(1, BACKLOG_S * perSecond()));
    let n = Math.floor(credit);
    if (n > 0) {
      // порциями, чтобы остановиться ровно на событии и не превысить время кадра
      const begin = now();
      const stop = done => done > 0 && now() - begin > BUDGET_MS;
      while (n > 0 && running) {
        const mark = activeBranch(tl).head.counters.event;
        const r = advance(tl, n, done => stop(done) || head().counters.event !== mark);
        n -= r.done;
        credit -= r.done;
        meter.ticks += r.done;
        if (goal) {
          goal.left -= r.done;
          const e = r.events.find(x => goal.want.has(x.kind));
          dirty = true;
          if (!r.ok) after(r);
          else if (e) halt({ level: 'event', event: e });
          else if (goal.left <= 0)
            halt({ level: 'limit', message: 'Событие не наступило до конца отведённого времени.' });
        } else after(r);
        if (r.done === 0 || now() - begin > BUDGET_MS) break;
      }
    }
    if (t - meter.at >= 500) {
      meter = { at: t, ticks: 0, rate: ((meter.ticks / ((t - meter.at) / 1000)) * head().step.num) / head().step.den };
    }
    return true;
  }

  /** Порция сверки файла. */
  function check() {
    const s = staged.job.steps.next();
    if (!s.done) {
      staged.progress = s.value;
      return;
    }
    Object.assign(staged, staged.job.partial(), { job: null });
  }

  /** Кадр: целиком либо проекцией, если роль видит не всё. */
  function frame() {
    const f = whole();
    if (f.empty || !sealed(shown())) return f;
    const p = projectFrame(
      f,
      shown(),
      full(tl, activeBranch(tl)).filter(e => e.tick <= shown().tick)
    );
    return p.study
      ? {
          ...p,
          study: {
            ...p.study,
            left: Math.max(0, shown().study.probes - used('study.probe')),
            spent: used('study.test'),
          },
        }
      : p;
  }
  function whole(at = null) {
    if (!tl) return { type: 'frame', gen, empty: true };
    const root = at ? at.world : shown(),
      w = scene(root),
      b = at ? at.branch : activeBranch(tl),
      pair = watchedPair(w),
      d = drift(w);
    const listed = w.entities.filter(x => !x.tracer),
      dust = w.entities.length - listed.length;
    const points = new Float32Array(dust * 3),
      speeds = new Float32Array(dust * 3);
    let k = 0;
    for (const x of w.entities)
      if (x.tracer)
        for (let i = 0; i < 3; i++) {
          points[k] = x.x[i];
          speeds[k++] = x.v[i];
        }
    const el = pair && elements(bodyOf(w, pair[0]), bodyOf(w, pair[1]), w.params.G);
    return {
      type: 'frame',
      gen,
      running,
      speed,
      seeking: !!goal,
      rate: meter.rate,
      dirty,
      notice,
      stopOnEvents,
      branch: b.id,
      tick: root.tick,
      t: timeOf(root),
      revision: root.revision,
      domain: w === root ? null : domain,
      local: { tick: w.tick, t: timeOf(w), step: w.step },
      cosmos: root.cosmos ? space(root) : null,
      headTick: b.head.tick,
      rootTick: [...tl.branches.values()][0].root.tick,
      headTime: timeOf(b.head),
      past: viewTick !== null,
      halted: root.halted ?? w.halted,
      profile: w.profile,
      units: PROFILES[w.profile].units,
      scenario: root.party.scenario,
      role: root.party.role,
      party: { ...root.party, left: root.party.role === 'demiurge' ? leftOf(root) : null },
      study: root.study ? studyOpen(root) : null,
      trace: w.society && w.params.orbitSurvey === 'on' ? detect(w.society) : null,
      net: w.net ? netFrame(w) : null,
      structures: w.structures
        ? {
            ...w.structures,
            transit: w.structures.transit.map(q => ({ ...q, body: { id: q.body.id, name: q.body.name, m: q.body.m } })),
          }
        : null,
      seed: w.seed,
      step: root.step,
      params: w.params,
      bodies: listed.length ? w.entities.filter(x => !x.tracer || dust <= 64) : w.entities.slice(0, 64),
      dust: dust > 64 || !listed.length ? points : null,
      dustSpeed: dust > 64 || !listed.length ? speeds : null,
      dustCount: dust,
      total: w.entities.length,
      encounters: w.encounters,
      instruments: w.instruments,
      signals: w.signals.map(q => ({ id: q.id, kind: q.kind, x: q.x, t: q.t })),
      pulses: w.entities
        .filter(x => x.pulsar)
        .map(x => ({
          id: x.id,
          seenBy: w.entities
            .filter(o => o !== x && !o.tracer)
            .filter(o => {
              const z = sees(x, o.x);
              return z.near || z.far;
            })
            .map(o => o.id),
        })),
      pair,
      orbit: el && {
        distance: el.distance,
        speed: el.speed,
        e: Number.isFinite(el.e) ? el.e : null,
        bound: el.bound,
        energy: el.energy,
        circular: circularSpeed(w.params.G, bodyOf(w, pair[0]).m + bodyOf(w, pair[1]).m, el.distance, w.params.epsilon),
        eVec: el.eVec,
        normal: el.normal,
        periapsis: el.periapsis,
        apoapsis: el.apoapsis,
        period: el.period,
      },
      life: w.life ? w.life.list.map(q => ({ ...q, past: q.past.slice(-200) })) : null,
      minds: w.minds ?? null,
      society: w.society ? people(w.society) : null,
      watch: w.watch ?? null,
      batch: batch && batchFrame(),
      balance: {
        energy: d.energyError,
        momentum: d.momentumError,
        angular: d.angularError,
        center: d.center,
        drift: d.mass > 0 ? scale(d.momentum, 1 / d.mass) : [0, 0, 0],
        heat: d.heat,
        mass: d.mass,
        external: w.ledger.external.energy,
        exchange: w.ledger.exchange,
      },
      tasks: w.tasks.map(t => ({
        attempt: t.attempt,
        kind: t.kind,
        ...(TASKS[t.kind].describe?.(t) ?? {
          label: TASKS[t.kind].label,
          goal: TASKS[t.kind].goal,
          hints: TASKS[t.kind].hints,
        }),
        status: t.status,
        reason: t.reason,
        args: t.args,
        fraction: TASKS[t.kind].fraction(t),
        text: TASKS[t.kind].status(t),
        prepared: t.status === 'active' && w.tick === t.startTick,
      })),
      branches: [...tl.branches.values()].map(x => ({
        id: x.id,
        name: x.name,
        parent: x.parent,
        forkTick: x.forkTick,
        tick: x.head.tick,
        t: timeOf(x.head),
        changes: describeChange(x),
        edits: nameEdits(x),
        change: x.change,
        done: [x.head, ...(x.head.cosmos?.domains.map(d => d.world) ?? [])].some(q =>
          q.tasks.some(k => k.status === 'done')
        ),
      })),
      eventCount: b.events.length + b.droppedEvents,
      events: (w === root
        ? full(tl, b)
        : full(tl, b).filter(e => e.id.startsWith(domain.replaceAll('/', ':') + ':'))
      ).slice(-FRAME_EVENTS),
      ...scenes.parts(w, root, domain),
      frozen,
      thesis: theses.brief(),
    };
  }

  /** Общества для экрана: архивы — числом, целиком они приходят по запросу. */
  const people = s => ({
    groups: s.groups.map(({ archive, seen, sent, ...g }) => ({ ...g, records: archive.length })),
    links: s.links,
    ended: s.ended,
    counters: s.counters,
    messages: s.messages.slice(0, 200).map(({ records, ...m }) => ({ ...m, size: records.length })),
    probes: s.probes.map(({ cargo, ...q }) => ({ ...q, cargo: cargo.kind, people: cargo.people ?? 0 })),
  });
  function batchFrame() {
    const s = batch.series;
    if (batch.known !== s.done) {
      batch.known = s.done;
      batch.summary = summarize(s.plan, s.rows);
    }
    return {
      id: batch.id,
      threads: batch.threads,
      closed: s.closed,
      estimate: batch.estimate,
      plan: s.plan,
      done: s.done,
      finished: s.finished,
      paused: batch.paused,
      stopped: batch.stopped,
      summary: batch.summary,
      eta:
        s.spent > 200 && !s.finished
          ? (s.left * (batch.threads ? now() - batch.from : batch.ms)) / Math.max(1, s.spent - batch.base) / 1000
          : null,
    };
  }
  /** Космос для сцены и панелей: сетка — в одинарной точности, миры областей — только сводкой. */
  function space(w) {
    const c = w.cosmos,
      g = c.grid;
    return {
      ...measures(w),
      branes: c.branes ?? null,
      quantum: c.quantum
        ? { ...c.quantum, copies: c.quantum.states.map((_, i) => c.quantum.copies.filter(x => x === i).length) }
        : null,
      phase: c.phase,
      made: c.made,
      lost: c.lost,
      volume: c.volume,
      markers: c.markers,
      channels: c.channels,
      parcels: c.parcels.slice(0, 200).map(x => {
        const t = timeOf(w);
        return {
          ...x,
          done:
            x.due !== null
              ? x.due > x.sent
                ? Math.min(1, (t - x.sent) / (x.due - x.sent))
                : 1
              : x.way > 0
                ? 1 - x.left / x.way
                : 1,
        };
      }),
      domains: c.domains.map(d => ({
        id: d.id,
        name: d.name,
        x: d.x,
        per: d.per,
        profile: d.world.profile,
        halted: d.world.halted?.message ?? null,
        units: PROFILES[d.world.profile].units,
        t: timeOf(d.world),
        tick: d.world.tick,
        bodies: d.world.entities.length,
        mass: d.world.entities.reduce((s, x) => s + x.m, 0),
        list: d.world.entities
          .filter(x => x.m > 0)
          .slice(0, 60)
          .map(x => ({ id: x.id, name: x.name, m: x.m })),
      })),
      grid: g && {
        n: g.n,
        size: g.size,
        gas: Float32Array.from(g.gas),
        temp: Float32Array.from(g.temp),
        metal: Float32Array.from(g.metal),
        halos: g.halos.slice(0, 400).map(q => ({
          id: q.id,
          cell: q.cell,
          gas: q.gas,
          metal: q.metal,
          born: q.born,
          stars: q.stars,
          past: q.past,
        })),
      },
    };
  }

  const command = (kind0, payload1) => {
    const go = scenes.route(head(), domain, kind0, translate(head(), kind0, payload1));
    if (go.ds) return { world: head(), events: [], accepted: [], diagnostics: go.ds };
    const { kind: k1, payload: p1 } = go;
    const w = head(),
      n = w.applied.length + w.pending.length + 1;
    return issue(tl, {
      id: 'c' + String(n).padStart(5, '0'),
      tick: w.tick,
      seq: n,
      actorId: 'player',
      kind: k1,
      payload: p1,
    });
  };
  /** Раскрытый мир исследователя: модель, проверки и то, что было скрыто. */
  const studyOpen = w => ({
    hidden: w.study.hidden,
    noise: w.study.noise,
    model: w.study.model,
    tries: w.study.tries,
    tests: w.study.tests,
    probes: w.study.launched,
    left: Math.max(0, w.study.probes - used('study.probe')),
  });
  /** Пробы и проверки исследователя считаются на всю партию, а не на ветвь: копия новых попыток не даёт. */
  const inside_ = c => (c?.kind === 'batch' && Array.isArray(c.payload?.commands) ? c.payload.commands : [c]),
    count = (log, what) => log.reduce((n, l) => n + inside_(l.command).filter(c => what.test(c?.kind)).length, 0);
  const used = kind =>
    [...tl.branches.values()].reduce((n, b) => n + count(b.log, new RegExp(`^${kind.replace('.', '\\.')}$`)), 0);
  function limited(kind, payload) {
    const s = head().study;
    if (!s) return null;
    const list = inside_({ kind, payload });
    for (const [k, max, code, message] of [
      ['study.probe', s.probes, 'study.probes', 'Пробы закончились: они считаются на всю партию, вместе с копиями.'],
      [
        'study.test',
        s.tries,
        'study.tries',
        'Отложенные опыты закончились: они считаются на всю партию, вместе с копиями.',
      ],
    ]) {
      const want = list.filter(c => c?.kind === k).length;
      if (want && used(k) + want > max) return diag(code, 'kind', message);
    }
    return null;
  }
  /** Сколько времени устройства ушло на серию: у потоков — по часам между запуском и паузой. */
  const spentMs = () => batch.ms + (batch.threads && !batch.paused && !batch.stopped ? now() - batch.from : 0);
  const setBatch = (series, threads) => {
    batch = {
      id: ++batches,
      series,
      threads,
      from: now(),
      base: series.spent,
      estimate: estimate({ ...series.source, threads }),
      paused: false,
      stopped: false,
      ms: 0,
      known: -1,
      summary: [],
    };
  };
  const READONLY = 'только просмотр';
  const missing = () =>
      frozen[0] === READONLY
        ? diag(
            'world.readonly',
            '',
            'Мир открыт только для просмотра.',
            'Чтобы менять его, откройте файл снова и создайте реконструкцию.'
          )
        : diag(
            'module.missing',
            '',
            `Для этого мира в сборке нет нужного: ${frozen.join(', ')}.`,
            'Его можно смотреть, но не продолжать: похожий закон подставлен не будет.'
          ),
    theses = createTheses();
  const need = () => {
    if (!tl) throw new Error('Мир ещё не создан.');
  };
  const closeView = () => {
    viewTick = viewWorld = null;
  };

  const HANDLERS = {
    new({ config, task }) {
      const r = beginWorld(config);
      if (!r.world) return { ok: false, diagnostics: r.diagnostics };
      adopt(createTimeline(r.world));
      if (task) {
        const c = command('task.start', task);
        if (c.diagnostics.length) return { ok: true, diagnostics: c.diagnostics };
        dirty = false;
      }
      return { ok: true, diagnostics: r.diagnostics };
    },
    /** Таблица перевода мира в другой профиль и описание нового мира; сам мир не меняется. */
    translate({ to }) {
      need();
      const w = scene(),
        r = translateWorld(w, to),
        made = r.config && beginWorld(r.config);
      return {
        ok: !!made?.world,
        config: made?.world ? r.config : null,
        table: r.table,
        lost: r.lost,
        notes: r.notes,
        diagnostics: [...r.ds, ...(made?.diagnostics ?? [])],
      };
    },
    validate: ({ config }) => ({ ok: true, diagnostics: beginWorld(config).diagnostics }),
    play({ on }) {
      need();
      if (on) {
        closeView();
        notice = null;
        last = now();
      }
      running = !!on;
      goal = null;
      credit = 0;
      meter = { at: now(), ticks: 0, rate: 0 };
      return { ok: true };
    },
    speed({ value }) {
      if (Number.isFinite(value) && value > 0) speed = Math.min(value, 1000);
      return { ok: true };
    },
    stops({ on }) {
      stopOnEvents = !!on;
      return { ok: true };
    },
    step({ n = 1 }) {
      need();
      halt();
      closeView();
      notice = null;
      after(advance(tl, Math.min(Math.max(1, n | 0), 1000000)));
      return { ok: true };
    },
    /** Правка. Если открыт просмотр прошлого, она создаёт ветвь из этого места. */
    command({ kind, payload }) {
      need();
      const limit = limited(kind, payload);
      if (limit) return { ok: false, diagnostics: [limit] };
      let branched = null;
      // архитектор правит только начало: правка после старта — это другая ветвь, с нуля
      const late =
        viewTick === null &&
        head().party.role === 'architect' &&
        head().tick > firstTick(head()) &&
        !kind.startsWith('task.');
      if (late) {
        const root = [...tl.branches.values()][0],
          r = HANDLERS.fork({
            from: root.id,
            tick: root.root.tick,
            name: `Другое начало ${tl.counter + 1}`,
            commands: [{ kind, payload }],
          });
        return { ...r, restarted: r.ok };
      }
      const back = tl.active,
        past = [viewTick, viewWorld];
      if (viewTick !== null) {
        branched = fork(tl, { tick: viewTick });
        if (!branched)
          return {
            ok: false,
            diagnostics: [diag('branch.limit', '', `Ветвей в опыте не больше ${MAX_BRANCHES}.`, 'Удалите ненужные.')],
          };
        closeView();
      }
      const r = command(kind, payload);
      if (r.diagnostics.length && branched) {
        removeBranch(tl, branched.id);
        tl.active = back;
        branched = null;
        [viewTick, viewWorld] = past;
      }
      if (r.accepted.length) {
        dirty = true;
        notice = null;
        if (head().study && !head().party.disclosed && used('study.test') >= head().study.tries) HANDLERS.disclose();
      }
      return { ok: r.accepted.length > 0, diagnostics: r.diagnostics, branch: branched?.id ?? null };
    },
    fork({ from, tick, name, change, commands, noise }) {
      need();
      halt();
      closeView();
      if (noise !== undefined && !Object.hasOwn(NOISE, String(noise)))
        return { ok: false, diagnostics: [diag('branch.noise', 'noise', 'Шум ветви: common или own.')] };
      if (tl.branches.size >= MAX_BRANCHES)
        return {
          ok: false,
          diagnostics: [
            diag(
              'branch.limit',
              '',
              `Ветвей в опыте не больше ${MAX_BRANCHES}.`,
              'Удалите ненужные или сохраните опыт и начните новый.'
            ),
          ],
        };
      const back = tl.active,
        b = fork(tl, { from, tick, name, change, noise });
      if (!b) return { ok: false, diagnostics: [diag('branch.point', 'tick', 'Этого такта нет в истории.')] };
      if (commands?.length) {
        const r = command('batch', { commands });
        if (!r.accepted.length) {
          removeBranch(tl, b.id);
          tl.active = back;
          return { ok: false, diagnostics: r.diagnostics };
        }
      }
      dirty = true;
      notice = null;
      return { ok: true, branch: b.id, diagnostics: [] };
    },
    /** Относительная скорость пары в долях круговой: направление и движение центра масс сохраняются. */
    pairSpeed({ factor, inCopy, from, tick, name }) {
      need();
      halt();
      if (!Number.isFinite(factor) || factor < 0 || factor > 100)
        return { ok: false, diagnostics: [diag('pair.factor', 'factor', 'Нужно число от 0 до 100.')] };
      const src0 = inCopy ? worldAt(tl, from ?? tl.active, tick ?? [...tl.branches.values()][0].root.tick) : shown(),
        src = src0 && scene(src0),
        pair = src && watchedPair(src);
      if (!pair) return { ok: false, diagnostics: [diag('pair.none', '', 'В мире нет пары тел.')] };
      const a = bodyOf(src, pair[0]),
        b = bodyOf(src, pair[1]),
        { G, epsilon } = src.params,
        M = a.m + b.m;
      if (!(G > 0))
        return {
          ok: false,
          diagnostics: [
            diag(
              'pair.free',
              'G',
              'Без тяготения круговой скорости нет: тела летят по прямой.',
              'Задайте G больше нуля.'
            ),
          ],
        };
      let dir = sub(b.v, a.v);
      if (norm(dir) < 1e-12) dir = sub(circularVelocity(a, b, G, epsilon), a.v);
      const rel = scale(dir, (circularSpeed(G, M, norm(sub(b.x, a.x)), epsilon) * factor) / norm(dir));
      const center = scale(add(scale(a.v, a.m), scale(b.v, b.m)), 1 / M);
      const commands = [
        { kind: 'body.edit', payload: { id: a.id, set: { v: addScaled(center, rel, -b.m / M) } } },
        { kind: 'body.edit', payload: { id: b.id, set: { v: addScaled(center, rel, a.m / M) } } },
      ];
      const change = { what: 'relativeSpeed', label: 'скорость', value: factor };
      if (inCopy)
        return HANDLERS.fork({
          from,
          tick: tick ?? [...tl.branches.values()][0].root.tick,
          name: name ?? `Скорость × ${String(factor).replace('.', ',')}`,
          change,
          commands,
        });
      return HANDLERS.command({ kind: 'batch', payload: { commands } });
    },
    /** Сколько будет стоить вмешательство и кого оно затронет — до того, как его сделать. */
    quote({ kind, payload }) {
      need();
      const root = shown(),
        w = scene(root),
        own = { kind, payload: translate(root, kind, payload) },
        cmd = scenes.route(root, domain, own.kind, own.payload);
      if (cmd.ds)
        return { ok: true, quote: { cost: 0, left: null, ok: false, reason: cmd.ds[0].message, touched: [] } };
      // примерка: команда исполняется на неизменяемом мире и выбрасывается, поэтому ответ всегда совпадает с настоящим
      const limit = limited(kind, payload),
        try_ = apply({ ...root, pending: [] }, [
          { id: 'примерка', tick: root.tick, seq: root.applied.length + root.pending.length + 1, ...cmd },
        ]),
        bad = limit ?? (try_.accepted.length ? null : try_.diagnostics[0]),
        list = own.kind === 'batch' ? (own.payload?.commands ?? []) : [own];
      const all = (Array.isArray(list) ? list : [])
        .map(c => {
          const d =
              c?.kind === 'domain.command' ? root.cosmos?.domains.find(x => x.id === c.payload?.domain)?.world : null,
            at = d ?? w;
          return d && !c.payload.command
            ? null
            : quote(at, d ? c.payload.command : (c ?? {}), at === root ? null : root);
        })
        .filter(Boolean);
      return {
        ok: true,
        quote: {
          cost: bad
            ? all.reduce((s, q) => s + (q.cost ?? 0), 0)
            : (try_.world.party.spent ?? 0) - (root.party.spent ?? 0),
          left: root.party.role === 'demiurge' ? leftOf(root) : null,
          ok: !bad,
          reason: bad ? (sealed(root) ? plainRefusal(bad).message : bad.message) : null,
          touched: sealed(root) ? [] : all.flatMap(q => q.touched),
        },
      };
    },
    /** Чем кончилось бы без вмешательств: та же история без команд игрока. */
    consequences() {
      need();
      halt();
      return consequences(tl);
    },
    /** Раскрыть мир. Это записывается в партию, и обратно не закрыть. */
    disclose() {
      need();
      for (const b of tl.branches.values()) {
        b.head = open(b.head);
        b.root = open(b.root);
        b.marks = b.marks.map(open);
      }
      closeView();
      dirty = true;
      return { ok: true };
    },
    'study.fit'({ model, search }) {
      need();
      const w = shown();
      if (!w.study) return { ok: false };
      const bad = checkModel(model);
      if (bad) return { ok: false, diagnostics: bad.ds };
      const best = search ? fit(w.study, model) : model;
      return { ok: true, model: best, fit: studyFit(w, best) };
    },
    'party.export'() {
      need();
      return { ok: true, text: JSON.stringify(partyProtocol(shown(), full(tl, activeBranch(tl)))) };
    },
    /** Поле струн рядом с полем тел. */
    perturbation({ center, half, n }) {
      need();
      return { ok: true, map: perturbation(scene(), { center, half, n: Math.min(64, n ?? 32) }) };
    },
    spectrum({ tick }) {
      need();
      const w = tick === undefined ? shown() : worldAt(tl, tl.active, tick);
      return w?.cosmos?.grid ? { ok: true, spectrum: spectrum(w.cosmos.grid), tick: w.tick } : { ok: false };
    },
    /** Смена парадигмы: новая ветвь из показанного места и отчёт о том, что перенеслось. */
    reform({ paradigm, name }) {
      need();
      if (!shown().net) return { ok: false, diagnostics: [diag('net.none', '', 'Это не событийный мир.')] };
      const r = HANDLERS.fork({
        tick: viewTick ?? undefined,
        name: name ?? PARADIGMS[paradigm]?.label ?? 'Другая парадигма',
        change: null,
        commands: null,
      });
      if (!r.ok) return r;
      const c = issue(tl, {
        id: 'reform-' + r.branch,
        tick: head().tick,
        seq: head().applied.length + head().pending.length + 1,
        kind: 'net.reform',
        payload: { paradigm },
      });
      if (!c.accepted.length) {
        const b = tl.branches.get(r.branch);
        tl.active = b.parent;
        removeBranch(tl, r.branch);
        return { ok: false, diagnostics: c.diagnostics };
      }
      return { ok: true, branch: r.branch, report: c.events.find(e => e.kind === 'net.reformed').facts };
    },
    // ---------- редактор сценариев ----------
    'scenario.capture'() {
      need();
      const b = activeBranch(tl);
      if (head().study || (b.parent && worldAt(tl, b.id, [...tl.branches.values()][0].root.tick) === null))
        return { ok: false, diagnostics: [diag('scenario.capture', '', 'Из этой ветви пробу не записать.')] };
      let log = [],
        id = b.id,
        until = Infinity,
        rev = Infinity;
      while (id) {
        const q = tl.branches.get(id);
        log = [...q.log.filter(l => l.tick < until || (l.tick === until && l.revision < rev)), ...log];
        until = q.forkTick;
        rev = q.forkRevision;
        id = q.parent;
      }
      return { ok: true, trial: trialOf(log, b.head.tick) };
    },
    /** Начало сценария из открытого мира: его исходное состояние, откуда бы он ни взялся. */
    'scenario.base'() {
      need();
      const w = [...tl.branches.values()][0].root;
      return sealed(head()) || head().study
        ? { ok: false, diagnostics: [diag('scenario.base', '', 'У закрытых ролей задание задаёт сама роль.')] }
        : { ok: true, config: startOf(w) };
    },
    'scenario.verify'({ scenario }) {
      const r = verify(scenario);
      return {
        ok: r.ok,
        diagnostics: r.diagnostics,
        trials: r.trials.map(t => ({ ...t, label: TRIAL_KINDS[t.kind] })),
      };
    },
    'scenario.trial'({ scenario, kind }) {
      return { ok: true, trial: runTrial(scenario, kind) };
    },
    /** Открыть область на экране; null — весь космос. */
    enter({ id = null }) {
      need();
      if (id !== null && (typeof id !== 'string' || !scenes.at(shown(), id)))
        return { ok: false, diagnostics: [diag('scene.missing', 'id', 'Такого мира внутри нет.')] };
      domain = id;
      return { ok: true };
    },
    /** Отмена: ветвь из состояния перед последней правкой (не заданием) активной ветви. */
    undo() {
      need();
      halt();
      closeView();
      const b = activeBranch(tl),
        entry = [...b.log].reverse().find(l => !innerCommand(l.command).kind.startsWith('task.'));
      if (!entry) return { ok: false, diagnostics: [diag('undo.none', '', 'В этой ветви нечего возвращать.')] };
      const made = fork(tl, { tick: entry.tick, revision: entry.revision, name: `${b.name} — до правки` });
      dirty = true;
      notice = null;
      return { ok: !!made, branch: made?.id };
    },
    select({ branch }) {
      need();
      if (!tl.branches.has(branch)) return { ok: false };
      halt();
      closeView();
      notice = null;
      tl.active = branch;
      return { ok: true };
    },
    rename({ branch, name }) {
      need();
      const b = tl.branches.get(branch);
      if (!b || typeof name !== 'string' || !name.trim()) return { ok: false };
      b.name = name.trim().slice(0, 80);
      dirty = true;
      return { ok: true };
    },
    remove({ branch }) {
      need();
      const b = tl.branches.get(branch);
      if (b && head().study && !head().party.disclosed && count(b.log, /^study\.(test|probe)$/))
        return {
          ok: false,
          diagnostics: [
            diag(
              'study.branch',
              'branch',
              'В этой ветви израсходованы пробы или проверки: до раскрытия её не удалить.'
            ),
          ],
        };
      halt();
      closeView();
      const ok = removeBranch(tl, branch);
      if (ok) dirty = true;
      return { ok };
    },
    seek({ tick }) {
      need();
      halt();
      const b = activeBranch(tl);
      if (tick === null || tick >= b.head.tick) {
        closeView();
        return { ok: true };
      }
      const w = worldAt(tl, b.id, Math.max(0, Math.round(tick)));
      if (!w) return { ok: false };
      viewTick = w.tick;
      viewWorld = w;
      return { ok: true };
    },
    /** Сохранённая точка партии без раскрытия: для автосохранения этой же страницы, не для показа. */
    keep() {
      need();
      return { ok: true, text: JSON.stringify(experimentFile(tl, { title: 'Автосохранение', thesis: theses.get() })) };
    },
    series({ have = {} }) {
      need();
      if (sealed(shown())) return { ok: true, series: {} };
      return {
        ok: true,
        series: Object.fromEntries([...tl.branches.values()].map(b => [b.id, b.recorder.since(have[b.id])])),
      };
    },
    /** align — вид события: ветви совмещаются по его первому наступлению, а не по времени мира. */
    compare({ a, b, metric, tolerance, body = null, align = null }) {
      need();
      const A = tl.branches.get(a),
        B = tl.branches.get(b);
      if (!A || !B) return { ok: false, diagnostics: [diag('branch.missing', 'branch', 'Такой ветви нет.')] };
      const shift = align ? shiftTo(full(tl, A), full(tl, B), align) : 0;
      if (shift === null)
        return {
          ok: false,
          diagnostics: [
            diag('compare.align', 'align', 'Это событие было не в обеих ветвях: совместить их по нему нельзя.'),
          ],
        };
      return {
        ok: true,
        shift,
        result: firstDivergence(A.recorder.list(), B.recorder.list(), metric, tolerance, body, shift),
      };
    },
    /** Хроника целиком или с номера from: в кадре только последние события. */
    events({ from = 0, limit = 1e5 } = {}) {
      need();
      if (sealed(shown())) return { ok: false };
      const all = full(tl, activeBranch(tl));
      return {
        ok: true,
        total: all.length,
        dropped: activeBranch(tl).droppedEvents,
        events: all.slice(from, from + limit),
      };
    },
    /** Другая ветвь в тот же момент — для второй сцены. Открытая ветвь и перемотка не меняются. */
    peek({ branch, tick }) {
      need();
      const b = tl.branches.get(branch),
        k = b && Math.min(Math.max(0, tick | 0), b.head.tick),
        w = b && (k === b.head.tick ? b.head : worldAt(tl, branch, k));
      if (!w) return { ok: false };
      const { events, branches, batch: _, thesis, ...f } = whole({ world: w, branch: b });
      return { ok: true, frame: f };
    },
    bodiesOf({ branch, tick }) {
      need();
      const b = tl.branches.get(branch),
        w = b && worldAt(tl, branch, Math.min(tick, b.head.tick));
      return {
        ok: !!w,
        tick: w?.tick,
        bodies: w && scene(w).entities.map(({ id, name, kind, m, r, x }) => ({ id, name, kind, m, r, x })),
      };
    },
    /** Карточка события: предыстория и то же событие в соседних ветвях. */
    explain({ event }) {
      need();
      const b = activeBranch(tl),
        all = full(tl, b),
        e = all.find(x => x.id === event);
      return e ? { ok: true, event: e, before: ancestry(all, event), pairs: counterparts(tl, b.id, e) } : { ok: false };
    },
    /** Ближайшее событие заданных видов: считать до него, но не дальше limit тактов. */
    until({ kinds, limit = 2400000 }) {
      need();
      closeView();
      notice = null;
      const want = new Set(kinds),
        n0 = activeBranch(tl).head.counters.event;
      goal = { want, left: limit, n0 };
      running = true;
      last = now();
      credit = 0;
      meter = { at: now(), ticks: 0, rate: 0 };
      return { ok: true };
    },
    /** Архив группы целиком — то, что она знает, и ничего сверх. */
    archive({ group }) {
      need();
      if (sealed(shown())) {
        const g = group === 'self' ? innerArchive(shown()) : null;
        return g ? { ok: true, group: g } : { ok: false, diagnostics: [closedTo()] };
      }
      const g = scene().society?.groups.find(x => x.id === group);
      return g
        ? { ok: true, group: { id: g.id, name: g.name, archive: g.archive, hypotheses: g.hypotheses } }
        : { ok: false, diagnostics: [diag('group.missing', 'group', 'Этой группы в показанном мире нет.')] };
    },
    // ---------- серия опытов ----------
    /** threads: 0 — считать здесь; больше — опыты раздаются потокам страницы через batch.take и batch.put. */
    'batch.start'({ threads = 0, type, req, ...q }) {
      need();
      const r = createSeries(
        Object.fromEntries(Object.entries({ world: scene(), ...q, threads }).filter(([, v]) => v !== undefined))
      );
      if (r.series) setBatch(r.series, threads);
      return { ok: !!r.series, diagnostics: r.diagnostics };
    },
    'batch.pause'({ on }) {
      if (!batch) return { ok: false };
      if (batch.threads && !!on !== batch.paused) {
        if (on) batch.ms = spentMs();
        else {
          batch.from = now();
          batch.base = batch.series.spent;
        }
      }
      batch.paused = !!on;
      return { ok: true };
    },
    'batch.estimate'({ type, req, ...q }) {
      need();
      try {
        return { ok: true, estimate: estimate({ world: scene(), ...q }) };
      } catch {
        return { ok: false };
      }
    },
    /** Сменить число потоков посреди серии: взятые опыты возвращаются в очередь. */
    'batch.threads'({ threads }) {
      if (!batch) return { ok: false };
      batch.ms = spentMs();
      batch.series.release();
      batch.threads = threads;
      batch.from = now();
      batch.base = batch.series.spent;
      batch.stopped = false;
      return { ok: true };
    },
    /** Поток просит работу. Исходный мир отдаётся один раз — по просьбе plan. */
    'batch.take'({ plan, id }) {
      if (!batch || (id !== undefined && id !== batch.id) || batch.paused || batch.stopped)
        return { ok: false, wait: !!batch?.paused, id: batch?.id };
      const j = batch.series.take();
      return {
        ok: !!j,
        job: j,
        id: batch.id,
        done: batch.series.finished,
        ...(plan ? { plan: batch.series.source } : {}),
      };
    },
    'batch.put'({ id, index, row, spent }) {
      if (batch) batch.fresh = true;
      return { ok: !!batch && id === batch.id && batch.series.put(index, row, spent) };
    },
    'batch.plan'() {
      return batch ? { ok: true, id: batch.id, plan: batch.series.source } : { ok: false };
    },
    'batch.paired'({ a, b, what }) {
      return batch ? { ok: true, paired: paired(batch.series.plan, batch.series.rows, a, b, what) } : { ok: false };
    },
    'batch.file'() {
      return batch ? { ok: true, text: JSON.stringify(seriesFile(batch.series)) } : { ok: false };
    },
    // ---------- этот исполнитель как поток чужой серии ----------
    'job.load'({ plan }) {
      job = plan;
      return { ok: true };
    },
    'job.run'({ job: j }) {
      const r = startRun(job, j);
      r.work();
      return { ok: true, row: r.row, spent: r.spent };
    },
    'batch.stop'() {
      if (!batch) return { ok: false };
      batch.stopped = true;
      return { ok: true };
    },
    'batch.rows'() {
      return batch ? { ok: true, rows: batch.series.rows.filter(Boolean) } : { ok: false };
    },
    'batch.csv'() {
      return batch ? { ok: true, text: seriesCsv(batch.series.plan, batch.series.rows) } : { ok: false };
    },
    hash() {
      need();
      return { ok: true, hash: physicalHash(shown()), tick: shown().tick };
    },
    /** only: 'branch' — показанная ветвь с предками: так большой опыт сохраняют частями. */
    export({ what, title, note, view = null, only }) {
      need();
      if (frozen && what !== 'universe') return { ok: false, diagnostics: [missing()] };
      const f =
          what === 'universe'
            ? worldFile(shown())
            : experimentFile(tl, {
                title,
                note,
                view,
                only: only === 'branch' ? tl.active : null,
                thesis: theses.get(),
              }),
        text = JSON.stringify(f),
        size = text.length;
      return {
        ok: true,
        text,
        size,
        diagnostics:
          size > MAX_BYTES
            ? [
                diag(
                  'file.large',
                  '',
                  `Файл ${Math.round(size / 1048576)} МиБ, а открыть можно не больше ${MAX_BYTES / 1048576}.`,
                  'Сохраните нужную ветвь отдельно или снимок мира.',
                  'warning'
                ),
              ]
            : [],
      };
    },
    saved() {
      dirty = false;
      return { ok: true };
    },
    /** Разбор файла без замены мира; замена — отдельной командой commit. */
    /** stages — чем считать стадии звёзд прототипа, которых здесь нет: {название: 'main' | 'giant'}. */
    inspect({ text, stages = {} }) {
      staged = null;
      const set = seriesIn(text);
      if (set) {
        if (set.series) staged = { series: set.series };
        return {
          ok: !!set.series,
          kind: 'series',
          diagnostics: set.diagnostics,
          info: set.series ? { runs: set.series.rows.length, done: set.series.done } : null,
        };
      }
      const other = labIn(text);
      if (other) {
        if (other.lab) staged = { lab: other.lab };
        return { ok: !!other.lab, kind: 'lab', diagnostics: other.diagnostics };
      }
      const ext = extensionIn(text);
      if (ext) return { ok: !ext.ds, kind: 'extension', diagnostics: ext.ds ?? [], info: ext.ds ? null : ext };
      const doc = theses.inspect(text);
      if (doc) {
        if (doc.dossier) staged = { dossier: doc.dossier };
        return { ok: !!doc.dossier, kind: 'thesis', diagnostics: doc.diagnostics, info: doc.info ?? null };
      }
      const f = readFile(text);
      if (f.kind === 'snapshot') {
        staged = { timeline: createTimeline(f.world), frozen: f.missing };
        return {
          ok: true,
          kind: f.kind,
          missing: f.missing,
          info: { bodies: f.world.entities.length, tick: f.world.tick, t: timeOf(f.world) },
          diagnostics: f.diagnostics,
        };
      }
      if (!f.kind) return { ok: false, diagnostics: f.diagnostics, summary: f.summary };
      if (f.kind === 'universe') {
        staged = { timeline: createTimeline(f.world) };
        return {
          ok: true,
          kind: f.kind,
          moved: f.moved,
          info: { bodies: f.world.entities.length, tick: f.world.tick, t: timeOf(f.world) },
          diagnostics: f.diagnostics,
        };
      }
      if (f.kind === 'experiment') {
        staged = { job: createRestore(f.data), progress: { done: 0, total: 1 }, thesis: f.data.thesis ?? null };
        // короткий опыт сверяется сразу; длинный — порциями, его видно через inspection и можно прервать
        const end = now() + FIRST_CHECK_MS;
        for (let n = 0; staged.job && n < FIRST_CHECK_STEPS && now() <= end; n++) check();
        return {
          ok: true,
          kind: f.kind,
          moved: f.moved,
          pending: !!staged.job,
          info: { title: String(f.data.title ?? ''), note: String(f.data.note ?? '') },
          view: f.data.view ?? null,
          report: staged.report ?? null,
          diagnostics: f.diagnostics,
        };
      }
      const l = readLegacy(f.data, { stages }),
        made = reconstruct(l.config);
      if (made.world) staged = { timeline: createTimeline(made.world, 'Реконструкция') };
      return {
        ok: !!made.world,
        kind: 'legacy',
        legacy: l.report,
        diagnostics: [...l.diagnostics, ...made.diagnostics],
      };
    },
    inspection() {
      return staged
        ? { ok: true, pending: !!staged.job, progress: staged.progress ?? null, report: staged.report ?? null }
        : { ok: false };
    },
    /** Прервать сверку: непросчитанные ветви откроются со снимков. */
    stopInspection() {
      if (staged?.job) Object.assign(staged, staged.job.partial(), { job: null });
      return { ok: !!staged, report: staged?.report ?? null };
    },
    // ---------- досье тезисов (§15.4) ----------
    'thesis.get': () => ({ ok: !!theses.get(), dossier: theses.get(), now: theses.link() }),
    'thesis.new': ({ source }) => theses.start(source),
    'thesis.edit': ({ kind, q }) => theses.edit(kind, q ?? {}),
    'thesis.drop': () => theses.set(null),
    'thesis.run': ({ thesis, form }) => theses.run(thesis, form),
    'thesis.compare': ({ q }) => theses.compare(q ?? {}),
    'thesis.file': () => theses.file(),
    'thesis.report': () => theses.report(),
    'thesis.attach': ({ text }) => theses.attach(text),
    /** Открыть мир формализации: его история начнётся с правила из досье. */
    'thesis.open'({ thesis, form }) {
      const r = theses.world(thesis, form);
      if (!r.world) return { ok: false, diagnostics: r.diagnostics };
      adopt(createTimeline(r.world));
      theses.follow(thesis, form);
      return { ok: true, title: r.form.title, at: r.form.expected?.at ?? null };
    },
    /** Записать сыгранное: мир в объявленный момент активной ветви. */
    'thesis.record'({ note }) {
      need();
      const q = theses.link(),
        b = activeBranch(tl);
      if (!q)
        return {
          ok: false,
          diagnostics: [
            diag('thesis.world', '', 'Сейчас открыт мир не из досье.', 'Откройте формализацию и запишите опыт оттуда.'),
          ],
        };
      const root = [...tl.branches.values()][0].root,
        log = HANDLERS['scenario.capture']().trial?.steps ?? [],
        goal = theses.world(q.thesis, q.form).form?.expected,
        tick = goal ? Math.round((goal.at * root.step.den) / root.step.num) : null,
        at = tick !== null && tick <= b.head.tick ? worldAt(tl, b.id, tick) : null;
      return theses.record({
        ...q,
        root,
        head: b.head,
        at,
        edits: log.filter(l => tick === null || l.tick <= tick).length,
        note,
      });
    },
    // ---------- конечные миры: наружу уходит только проекция ----------
    'lab.new'({ config }) {
      const r = createLab(config);
      if (r.lab) lab = r.lab;
      return { ok: !!r.lab, diagnostics: r.diagnostics, lab: r.lab ? projectLab(r.lab) : null };
    },
    'lab.do'({ what, ...q }) {
      if (!lab || !Object.hasOwn(LAB, String(what)))
        return { ok: false, diagnostics: [diag('lab.none', '', 'Опыт ещё не начат.')] };
      const r = LAB[what](lab, q);
      lab = r.lab;
      return { ok: !r.diagnostics.length, diagnostics: r.diagnostics, lab: projectLab(lab) };
    },
    'lab.export'() {
      return lab
        ? {
            ok: true,
            full: lab.disclosed || lab.role === 'author',
            text: JSON.stringify(labFile(lab, new Date().toISOString())),
          }
        : { ok: false, diagnostics: [] };
    },
    discard() {
      staged = null;
      return { ok: true };
    },
    /** readonly — открыть только для просмотра: мир можно смотреть и выгрузить, но не менять и не продолжать. */
    commit({ readonly = false } = {}) {
      if (!staged) return { ok: false };
      if (staged.job) Object.assign(staged, staged.job.partial(), { job: null });
      if (staged.series) {
        setBatch(staged.series, 0);
        batch.paused = true;
        staged = null;
        return { ok: true, series: true };
      }
      if (staged.lab) {
        lab = staged.lab;
        staged = null;
        return { ok: true, lab: projectLab(lab) };
      }
      if (staged.dossier) {
        theses.set(staged.dossier);
        staged = null;
        return { ok: true, thesis: true };
      }
      const { timeline, report, frozen: lack, thesis } = staged;
      staged = null;
      adopt(timeline);
      frozen = lack ?? (readonly ? [READONLY] : null);
      if (thesis) theses.set(thesis);
      return { ok: true, report: report ?? null };
    },
  };

  return {
    pump,
    frame,
    handle(msg) {
      const h = Object.hasOwn(HANDLERS, msg.type) ? HANDLERS[msg.type] : null,
        closed =
          tl &&
          sealed(shown()) &&
          !OPEN_REQUESTS.has(msg.type) &&
          !/^(batch\.(rows|csv|stop|pause|take|put|plan|file|paired|threads)|job\.)/.test(msg.type);
      let data;
      if (h && closed) {
        post({ type: 'reply', req: msg.req, gen, ok: false, diagnostics: [closedTo()] });
        return;
      }
      if (h && frozen && MOVING.has(msg.type) && !(msg.type === 'play' && !msg.on)) {
        post({ type: 'reply', req: msg.req, gen, ok: false, diagnostics: [missing()] });
        return;
      }
      try {
        data = h
          ? h(msg)
          : { ok: false, diagnostics: [diag('host.message', 'type', `Неизвестный запрос «${msg.type}».`)] };
      } catch (err) {
        halt();
        data = {
          ok: false,
          diagnostics: [
            diag(
              'host.failure',
              '',
              `Сбой расчёта: ${err.message}`,
              'Сохраните опыт в файл и создайте ветвь из более раннего такта.'
            ),
          ],
        };
      }
      if (tl && sealed(shown()) && data.diagnostics?.length && ['command', 'fork', 'undo'].includes(msg.type))
        data = { ...data, diagnostics: data.diagnostics.map(plainRefusal) };
      post({ type: 'reply', req: msg.req, gen, ...data });
      if (!/^(job|batch\.(take|put))/.test(msg.type)) post(frame());
    },
  };
}
