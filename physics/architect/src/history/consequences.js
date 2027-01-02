// Последствия вмешательства (§11.1): та же история, но без единой команды игрока, — и сравнение обитателей.
import { activeBranch, replaySteps } from './timeline.js';
import { population } from '../systems/life.js';
import { diag } from '../laws/params.js';

const MAX_TICKS = 200000;
const tally = w => ({
  people: w.society?.groups.reduce((s, g) => s + g.people, 0) ?? 0,
  groups: w.society?.groups.length ?? 0,
  records: w.society?.groups.reduce((s, g) => s + g.archive.length, 0) ?? 0,
  life: w.life?.list.reduce((s, h) => s + population(h), 0) ?? 0,
  bodies: w.entities.filter(b => b.m > 0).length,
});
/** @returns {{ok, acted, t, here, without, names: {lost, kept}}} */
export function consequences(tl) {
  const b = activeBranch(tl);
  let root = b;
  while (root.parent) root = tl.branches.get(root.parent);
  const w = b.head;
  if (w.cosmos || w.net)
    return {
      ok: false,
      diagnostics: [diag('consequences.none', '', 'Сравнение обитателей есть только у миров с телами.')],
    };
  if (w.tick - root.root.tick > MAX_TICKS)
    return {
      ok: false,
      diagnostics: [diag('consequences.long', '', 'История слишком длинная, чтобы пересчитать её целиком.')],
    };
  const job = replaySteps({ ...root.root, pending: [] }, [], w.tick);
  let r;
  do r = job.next();
  while (!r.done);
  const other = r.value.world,
    left = new Set(other.society?.groups.map(g => g.id));
  return {
    ok: true,
    t: (w.tick * w.step.num) / w.step.den,
    halted: !r.value.ok,
    here: tally(w),
    without: tally(other),
    saved: (w.society?.groups ?? []).filter(g => !left.has(g.id)).map(g => g.name),
    lost: (other.society?.groups ?? []).filter(g => !w.society?.groups.some(x => x.id === g.id)).map(g => g.name),
  };
}
