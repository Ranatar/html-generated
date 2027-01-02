// Начало мира: либо описание (createWorld), либо готовое состояние — мир из файла или переведённый в другой профиль.
// Готовое состояние проходит ту же проверку, что и снимок из файла, и дальше это обычное начало: его можно сыграть,
// ветвить, записать в сценарий и в правило тезиса.
import { createWorld } from '../core/world.js';
import { checkWorld } from '../io/files.js';
import { checkRules, DEMIURGE_BUDGET } from '../roles/roles.js';
import { diag } from '../laws/params.js';

const FIELDS = ['start', 'rules'];
/** @returns {{world: object|null, diagnostics: object[]}} */
export function beginWorld(config) {
  if (config?.start === undefined) return createWorld(config);
  const no = (path, m) => ({ world: null, diagnostics: [diag('config.start', path, m)] });
  const odd = Object.keys(config).find(k => !FIELDS.includes(k));
  if (odd) return no(odd, `Поле «${odd}» рядом с готовым состоянием не бывает: оно уже внутри.`);
  const ds = checkWorld(config.start, 'start');
  if (ds.length) return { world: null, diagnostics: ds };
  if (config.rules !== undefined) {
    const bad = checkRules(config.rules);
    if (bad.length) return { world: null, diagnostics: bad };
  }
  const w = config.start,
    { rules, acts, spent, start, ...party } = w.party,
    now = config.rules ?? rules;
  if (['researcher', 'inner'].includes(party.role))
    return no('start.party', 'Мир закрытой роли началом не служит: он выдал бы скрытое.');
  return {
    world: {
      ...w,
      branchId: 'main',
      applied: [],
      party: {
        ...party,
        ...(party.role === 'demiurge' ? { budget: party.budget ?? DEMIURGE_BUDGET, spent: 0 } : {}),
        ...(now ? { rules: now, acts: 0 } : {}),
        ...(w.tick > 0 ? { start: w.tick } : {}),
      },
    },
    diagnostics: [],
  };
}
/** Описание начала по миру: без заданий и отложенных правок, чтобы сценарий ставил свои. */
export const startOf = w => {
  const { rules, acts, ...party } = w.party;
  return { start: JSON.parse(JSON.stringify({ ...w, tasks: [], pending: [], applied: [], party })) };
};
/** Такт, с которого мир начался: до него «старта» ещё не было. */
export const firstTick = w => w.party.start ?? 0;
