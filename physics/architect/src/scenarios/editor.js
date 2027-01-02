// Сценарий из редактора (§11.4, 14.1): описание мира, разрешения, цель, подсказки и три пробных прохождения.
// В файле только данные: условия и команды. Прежде чем попасть в каталог, сценарий проходит все три пробы.
import { hashOf } from '../core/canon.js';
import { beginWorld } from './begin.js';
import { apply } from '../core/commands.js';
import { step } from '../core/step.js';
import { checkRules } from '../roles/roles.js';
import { diag, ENGINE_VERSION } from '../laws/params.js';
import { METRICS } from '../history/recorder.js';
import { checkGoal } from './tasks/custom.js';

export const SCENARIO_SCHEMA = '1.0',
  SCENARIO_FORMAT = 'architect.scenario';
export const TRIAL_KINDS = { success: 'верный успех', near: 'близкий неуспех', bypass: 'попытка обхода' };
const MAX_TICKS = 500000,
  text = (x, n) => typeof x === 'string' && x.length <= n;
const FIELDS = ['title', 'text', 'config', 'rules', 'goal', 'trials', 'view'];

/** Проверка описания без прогона проб: [{code, path, message}]. */
export function checkScenario(s) {
  const ds = [],
    bad = (k, m, fix) => ds.push(diag('scenario.' + k.split(/[.[]/)[0], k, m, fix));
  if (!s || typeof s !== 'object' || Array.isArray(s)) return [diag('scenario.shape', '', 'Это не описание сценария.')];
  const odd = Object.keys(s).filter(k => !FIELDS.includes(k));
  odd.forEach(k => bad(k, `Поля «${k}» у сценария нет.`, `Есть: ${FIELDS.join(', ')}.`));
  if (!text(s.title, 120) || !s.title.trim()) bad('title', 'Название — строка до 120 знаков.');
  if (!text(s.text, 2000)) bad('text', 'Описание — строка до 2000 знаков.');
  if (s.rules) ds.push(...checkRules(s.rules));
  const made =
    s.config && typeof s.config === 'object'
      ? beginWorld({ ...s.config, ...(s.rules ? { rules: s.rules } : {}) })
      : { world: null, diagnostics: [diag('scenario.config', '', 'Нет начальных условий.')] };
  if (!made.world) ds.push(...made.diagnostics.map(d => ({ ...d, path: `config.${d.path}` })));
  else ds.push(...checkGoal(s.goal, made.world));
  if (!s.trials || typeof s.trials !== 'object') bad('trials', 'Нужны три пробы: успех, близкий неуспех и обход.');
  else
    for (const [k, label] of Object.entries(TRIAL_KINDS)) {
      const q = s.trials[k];
      if (!q) {
        bad(`trials.${k}`, `Нет пробы «${label}».`, 'Сыграйте её в ветви и запишите оттуда.');
        continue;
      }
      if (!Number.isInteger(q.ticks) || q.ticks < 1 || q.ticks > MAX_TICKS)
        bad(`trials.${k}.ticks`, `Длина пробы — от одного до ${MAX_TICKS} тактов.`);
      if (
        !Array.isArray(q.steps) ||
        q.steps.length > 500 ||
        !q.steps.every(
          x => x && Number.isInteger(x.tick) && x.tick >= 0 && typeof x.kind === 'string' && !x.kind.startsWith('task.')
        )
      )
        bad(`trials.${k}.steps`, 'Шаги пробы — список команд с тактами, без команд заданий.');
    }
  ds.push(...checkView(s.view));
  return ds;
}
export const DIAGRAM_KEYS = ['hr', 'rotation', 'pulses', 'shares', 'masses'];
const TABS = ['chart', 'diagram', 'table', 'log'];
/** С чего начать показ: чужой файл может назвать график, которого нет. */
function checkView(v) {
  if (v === undefined || v === null) return [];
  const bad = (k, m) => [diag('scenario.view', `view.${k}`, m)];
  if (typeof v !== 'object' || Array.isArray(v)) return bad('', 'Вид — набор полей.');
  const good = {
    speed: x => Number.isFinite(x) && x > 0 && x <= 1e6,
    radius: x => Number.isFinite(x) && x > 0 && x <= 1e12,
    metric: x => typeof x === 'string' && Object.hasOwn(METRICS, x),
    tab: x => TABS.includes(x),
    diagram: x => DIAGRAM_KEYS.includes(x),
    select: x => typeof x === 'string' && x.length <= 40,
    follow: x => typeof x === 'boolean',
  };
  const k = Object.keys(v).find(
    x => !Object.hasOwn(good, x) || (v[x] !== undefined && v[x] !== null && !good[x](v[x]))
  );
  return k === undefined ? [] : bad(k, `Поле «${k}» вида неизвестно или задано неверно.`);
}
/** Прогнать одну пробу. refused — сколько её команд отклонено: обход может упереться в запрет, и это нормально. */
export function runTrial(s, kind, stop = () => false) {
  const made = beginWorld({ ...s.config, ...(s.rules ? { rules: s.rules } : {}) }),
    q = s.trials[kind];
  if (!made.world) return { kind, status: 'error', reason: made.diagnostics[0]?.message };
  let w = made.world,
    n = 0,
    refused = 0;
  const give = (k, payload) => {
      const r = apply(w, [{ id: 'p' + ++n, tick: w.tick, seq: w.applied.length + n, kind: k, payload }]);
      if (!r.accepted.length) refused++;
      w = r.world;
      return r;
    },
    first = give('task.start', { kind: 'scenario.goal', args: goalArgs(s.goal) });
  if (!first.accepted.length) return { kind, status: 'error', reason: first.diagnostics[0]?.message };
  const steps = [...q.steps].sort((a, b) => a.tick - b.tick);
  let i = 0;
  for (; w.tick < q.ticks;) {
    while (i < steps.length && steps[i].tick <= w.tick) {
      give(steps[i].kind, steps[i].payload);
      i++;
    }
    if (w.tasks[0].status !== 'active') break;
    const r = step(w);
    w = r.world;
    if (!r.ok) return { kind, status: 'halted', reason: w.halted.message, tick: w.tick, refused };
    if (stop()) return { kind, status: 'stopped', tick: w.tick, refused };
  }
  return { kind, status: w.tasks[0].status, reason: w.tasks[0].reason, tick: w.tick, refused };
}
export const goalArgs = g =>
  JSON.parse(
    JSON.stringify({
      label: g.label,
      combine: g.combine ?? 'all',
      done: g.done,
      fail: g.fail ?? [],
      hints: g.hints ?? [],
      ...(g.deadline ? { deadline: g.deadline } : {}),
    })
  );
/** Допуск к каталогу: успех засчитан, неуспех и обход — нет. */
export function verify(s) {
  const ds = checkScenario(s);
  if (ds.length) return { ok: false, diagnostics: ds, trials: [] };
  const trials = Object.keys(TRIAL_KINDS).map(k => ({ ...runTrial(s, k), want: k === 'success' ? 'done' : 'не done' }));
  const bad = trials.filter(t => (t.kind === 'success') !== (t.status === 'done') || t.status === 'error');
  return {
    ok: !bad.length,
    trials,
    diagnostics: bad.map(t =>
      diag(
        'scenario.trial',
        `trials.${t.kind}`,
        t.kind === 'success'
          ? `Проба «${TRIAL_KINDS.success}» не дала успеха: ${String(t.reason ?? t.status).replace(/\.$/, '')}.`
          : t.status === 'error'
            ? `Проба не запускается: ${t.reason}`
            : `Проба «${TRIAL_KINDS[t.kind]}» засчитана как успех: условия слишком слабы.`
      )
    ),
  };
}
/** Проба из сыгранной ветви: её команды и длина. */
export const trialOf = (log, ticks) => ({
  ticks: Math.max(1, ticks),
  steps: log
    .filter(l => !l.command.kind.startsWith('task.'))
    .map(l => ({ tick: l.tick, kind: l.command.kind, payload: l.command.payload })),
});

const seal = b => ({ ...b, contentHash: hashOf(b) });
export const scenarioFile = (s, now = new Date().toISOString()) => ({
  ...seal(
    JSON.parse(
      JSON.stringify({
        format: SCENARIO_FORMAT,
        schemaVersion: SCENARIO_SCHEMA,
        engineVersion: ENGINE_VERSION,
        scenario: s,
      })
    )
  ),
  createdAt: now,
});
/** Обезличенная задача: без проб и без третьей подсказки, где лежит готовое решение. */
export const puzzleFile = (s, now) => {
  const { trials, ...open } = s;
  return scenarioFile({ ...open, goal: { ...open.goal, hints: (open.goal.hints ?? []).slice(0, 2) } }, now);
};
export function readScenario(d) {
  const no = (code, m) => ({ scenario: null, diagnostics: [diag(code, '', m)] });
  if (d?.format !== SCENARIO_FORMAT) return no('file.format', 'Это не файл сценария.');
  if (d.schemaVersion !== SCENARIO_SCHEMA)
    return no('file.version', `Версия файла ${d.schemaVersion}; эта сборка читает ${SCENARIO_SCHEMA}.`);
  const { contentHash, createdAt, ...body } = d;
  let same = false;
  try {
    same = hashOf(body) === contentHash;
  } catch {
    /* недопустимые числа */
  }
  if (!same) return no('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.');
  const ds = checkScenario(d.scenario).filter(x => !(x.path === 'trials' && !d.scenario.trials));
  return ds.length
    ? { scenario: null, diagnostics: ds }
    : { scenario: d.scenario, puzzle: !d.scenario.trials, diagnostics: [] };
}
/** Пустая заготовка на основе описания мира. */
export const draft = config => ({
  title: 'Новый сценарий',
  text: '',
  config,
  rules: { allow: null, max: null },
  goal: { label: 'Новая цель', combine: 'all', done: [], fail: [], deadline: null, hints: ['', '', ''] },
  trials: {},
  view: {},
});
