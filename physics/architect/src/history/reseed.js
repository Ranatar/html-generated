// Другое зерно для того же мира: повторы серии (§12.3) и ветвь со своим шумом (§12.2).
import { regrow } from '../systems/structure.js';

/** До первого такта заново бросается и начальная неоднородность газа: иначе все повторы были бы одним миром. */
export const reseed = (w, seed) => ({
  ...w,
  seed,
  ...(w.cosmos
    ? {
        cosmos: {
          ...w.cosmos,
          ...(w.tick === 0 && w.cosmos.grid ? { grid: regrow(w.cosmos.grid, seed) ?? w.cosmos.grid } : {}),
          domains: w.cosmos.domains.map(d => ({ ...d, world: reseed(d.world, `${seed}:${d.id}`) })),
        },
      }
    : {}),
  ...(w.nested
    ? {
        nested: {
          ...w.nested,
          sims: w.nested.sims.map(q => (q.world ? { ...q, world: reseed(q.world, `${seed}/${q.root}`) } : q)),
          copies: w.nested.copies.map(c => ({ ...c, world: reseed(c.world, `${seed}/${c.root}`) })),
        },
      }
    : {}),
});
/** Политика случайности ветви: тот же шум, что у родителя, или свой. */
export const NOISE = { common: 'тот же шум, что у родителя', own: 'свой шум' };
/** Мир, с которого ветвь начинается. */
export const branchWorld = (w, id, noise) => {
  const b = { ...w, branchId: id };
  return noise === 'own' ? reseed(b, `${w.seed}/${id}`) : b;
};
