// Случайный прогон через исполнитель: правки, ветви, отмена, просмотр прошлого, переход к такту, файл опыта — со всеми механиками сразу.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clone, dirty, host, mixedCosmos, rich, rng, SCHEMA } from './sweep-e-kit.mjs';
import { command, tools } from './sweep-e-commands.mjs';

const RUNS = Number(process.env.FUZZ ?? 3),
  FROM = Number(process.env.SEED ?? 1);
function play(config, seed, rounds, more = {}) {
  const t = tools(rng(seed * 104729)),
    s = host(),
    known = new Map();
  let doc = '';
  const say = (type, q) => {
    let r;
    try {
      r = s.ask(type, q);
    } catch (e) {
      assert.fail(
        `зерно ${seed}: ${type} ${JSON.stringify(q).slice(0, 200)} — исключение ${e.stack.split('\n').slice(0, 3).join(' ')}`
      );
    }
    assert.ok(
      !r.diagnostics?.some(d => d.code === 'host.failure'),
      `зерно ${seed}: ${type} ${JSON.stringify(q)?.slice(0, 200)} — ${r.diagnostics?.[0]?.message}`
    );
    return r;
  };
  const world = () => JSON.parse(say('export', { what: 'universe' }).text).world;
  /** Такт ветви однажды показал хеш — и обязан показывать его всегда, кроме такта, на котором её ещё правят. */
  const look = () => {
    const f = s.frame(),
      h = say('hash').hash;
    if (f.past) {
      const key = `${f.branch}@${f.tick}`;
      if (known.has(key)) assert.equal(h, known.get(key), `зерно ${seed}: прошлое ${key} изменилось`);
      known.set(key, h);
    }
    const d = dirty(clone({ b: f.balance, t: f.tick, m: f.bodies }));
    assert.equal(d, null, d);
    return h;
  };
  assert.ok(say('new', { config }).ok);
  say('stops', { on: false });
  for (let i = 0; i < rounds; i++) {
    const f = s.frame(),
      x = t.r();
    if (x < 0.4) {
      const c = command(t, world());
      const r = say('command', c);
      if (r.ok) {
        doc = c.kind;
        for (const k of [...known.keys()]) if (k.startsWith(`${s.frame().branch}@${s.frame().tick}`)) known.delete(k);
      }
    } else if (x < 0.65) say('step', { n: t.int(1, 12) });
    else if (x < 0.75) {
      const tick = t.int(0, f.headTick);
      say('seek', { tick: null });
      known.set(`${f.branch}@${f.headTick}`, say('hash').hash);
      say('seek', { tick });
      look();
      if (t.yes()) say('seek', { tick: null });
    } else if (x < 0.82) say('undo');
    else if (x < 0.9)
      say('fork', {
        tick: t.int(0, f.headTick),
        ...(t.yes(0.3) ? { commands: [{ kind: 'body.impulse', payload: { id: 'b0002', j: [1e-7, 0, 0] } }] } : {}),
      });
    else if (x < 0.94) say('select', { branch: t.one(f.branches).id });
    else if (more.scene && x < 0.97) say('enter', { id: t.one([null, 'n0001', 'd1', 'd1/n0001', 'd2/n0002']) });
    else {
      const text = say('export', { what: 'experiment' }).text,
        r = say('inspect', { text });
      assert.ok(r.ok, `зерно ${seed}, после ${doc}: опыт не читается ${JSON.stringify(r.diagnostics).slice(0, 300)}`);
      for (let k = 0; say('inspection').pending && k < 1e5; k++) s.tick();
      const rep = say('inspection').report;
      assert.ok(
        rep.every(b => b.match === true),
        `зерно ${seed}, после ${doc}: повтор файла разошёлся ${JSON.stringify(rep.filter(b => b.match !== true)).slice(0, 300)}`
      );
      const was = say('hash').hash,
        past = s.frame().past;
      say('commit');
      say('stops', { on: false });
      if (!past) assert.equal(say('hash').hash, was, 'после открытия опыта другой мир');
    }
    assert.ok(s.frame().type === 'frame');
  }
  return JSON.parse(say('export', { what: 'experiment' }).text);
}
for (const [name, config, rounds] of [
  ['мир с телами', () => rich(), 45],
  ['космос с областями', () => mixedCosmos(), 30],
])
  test(`§12.2 случайные ветви, отмены, переходы и файлы опыта вместе с механиками R1–R6: ${name}`, () => {
    const fails = [];
    for (let s = FROM; s < FROM + RUNS; s++)
      try {
        play(config(), s, rounds, { scene: true });
      } catch (e) {
        fails.push(e.message.split('\n')[0].slice(0, 600));
      }
    assert.deepEqual(fails, [], fails.join('\n'));
  });
