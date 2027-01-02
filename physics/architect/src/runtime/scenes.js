// Какой мир на экране: сам, его область или вложенный мир — по пути вида «d1/n0001». Команды внутрь области идут как
// обычные; внутрь вложенного мира — только через его порты.
import { diag } from '../laws/params.js';
import { timeOf } from '../core/world.js';
import { checkRule, ruleOf } from '../systems/declared.js';
import { cellsOf, opsOf } from '../systems/nested.js';
import { state } from '../systems/exotic.js';
import { lightSources } from '../systems/climate.js';

/** Команды самого космоса; остальные, пока открыта область, идут внутрь неё. */
const OUTER = /^(domain|channel|grid|brane|quantum)\./;
const step = (w, id) =>
  w?.cosmos?.domains.find(d => d.id === id)?.world ?? w?.nested?.sims.find(q => q.id === id)?.world ?? null;

export function createScenes() {
  const at = (w, path) => (path ? path.split('/').reduce(step, w) : w);
  return {
    at,
    /** Куда на самом деле адресована команда с экрана. @returns {{kind, payload} | {ds}} */
    route(root, path, kind, payload) {
      if (!path || !at(root, path) || OUTER.test(kind) || (kind.startsWith('task.') && !root.cosmos))
        return { kind, payload };
      const parts = path.split('/'),
        last = parts.pop(),
        host = parts.length ? at(root, parts.join('/')) : root;
      let cmd = { kind, payload };
      if (host?.nested?.sims.some(q => q.id === last)) {
        if (parts.length && parts.some(p => /^n/.test(p)))
          return {
            ds: [
              diag(
                'nest.closed',
                'kind',
                'До мира внутри мира отсюда не дотянуться: им распоряжается его собственный хост.'
              ),
            ],
          };
        if (kind !== 'body.impulse')
          return {
            ds: [
              diag(
                'nest.closed',
                'kind',
                'Вложенный мир правят только через его порты.',
                'Отсюда можно дать телу импульс, а сообщение шлют из мира хоста.'
              ),
            ],
          };
        cmd = { kind: 'nest.push', payload: { id: last, body: payload?.id, j: payload?.j } };
      } else parts.push(last);
      return parts.length ? { kind: 'domain.command', payload: { domain: parts[0], command: cmd } } : cmd;
    },
    /** Части кадра, появившиеся в R6. */
    parts(w, root, path) {
      const t = timeOf(w),
        rule = def => (checkRule(def).length ? null : ruleOf(def)),
        p = w.params,
        lights = w.exotic && p.climate !== undefined ? lightSources(w.entities, p) : [],
        bodies = new Map(w.entities.map(b => [b.id, b]));
      const chain = path
        ? path.split('/').map((id, i, all) => ({
            path: all.slice(0, i + 1).join('/'),
            name: namesAt(at(root, all.slice(0, i).join('/') || null), id),
          }))
        : [];
      return {
        where: chain,
        outer: w.outer ? { level: w.outer.level, suspects: w.outer.suspects.length } : null,
        nested: w.nested
          ? {
              quota: p.nestQuota,
              copies: w.nested.copies.map(({ world, ...c }) => c),
              sims: w.nested.sims.map(({ world, ...q }) => ({
                ...q,
                hostName: w.society?.groups.find(g => g.id === q.host)?.name ?? q.hostName,
                left: Math.max(
                  0,
                  p.nestQuota - w.nested.sims.reduce((s, x) => (x.root === q.root ? s + x.given : s), 0)
                ),
                ...(world
                  ? {
                      t: timeOf(world),
                      ops: opsOf(world),
                      cells: cellsOf(world),
                      h: world.step.num / world.step.den,
                      bodies: world.entities
                        .map(b => ({ id: b.id, name: b.name, x: b.x, r: b.r, kind: b.kind }))
                        .slice(0, 32),
                      groups:
                        world.society?.groups.map(g => ({
                          name: g.name,
                          people: g.people,
                          radio: g.tech.includes('radio'),
                        })) ?? [],
                      suspects: world.outer.suspects.length,
                      halted: world.halted?.message ?? null,
                    }
                  : {}),
              })),
            }
          : null,
        exotic: w.exotic
          ? w.exotic.list.map(f => {
              const ok = f.nodes.every(id => bodies.has(id)),
                s = ok ? state(f, bodies, lights, p) : null;
              return {
                ...f,
                places: f.nodes.map(id => bodies.get(id)?.x).filter(Boolean),
                age: t - f.born,
                income: s?.income ?? 0,
                spend: p.exoticUpkeep * f.nodes.length,
              };
            })
          : null,
        laws: (w.laws ?? []).map(l => {
          const r = rule(l.def);
          return {
            id: l.id,
            title: l.def.title,
            note: l.def.note ?? '',
            version: l.def.version,
            hash: l.hash,
            since: l.since,
            params: l.def.params ?? {},
            reads: r?.reads ?? [],
            writes: r ? r.writes.map(x => x.to) : [],
            nodes: r?.nodes ?? null,
            cost: r ? r.cost(w.entities.length) : null,
            known: !!r,
          };
        }),
        gauges: (w.gauges ?? []).map(g => {
          const r = rule(g.def);
          return {
            id: g.id,
            title: g.def.title,
            note: g.def.note ?? '',
            version: g.def.version,
            body: g.body,
            over: g.def.over,
            unit: r?.unit ?? '',
            every: g.def.every,
            error: g.def.error,
            delay: g.def.delay,
            reads: r?.reads ?? [],
            count: g.count,
            waiting: g.queue.length,
            lost: g.lost,
            log: g.log.slice(-200),
          };
        }),
      };
    },
  };
}
const namesAt = (w, id) =>
  w?.cosmos?.domains.find(d => d.id === id)?.name ?? w?.nested?.sims.find(q => q.id === id)?.name ?? id;
