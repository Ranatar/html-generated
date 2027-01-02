// T02, T07 и правка прошлого через исполнителя: §5.1, §12.2
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHost } from '../src/runtime/host.js';
import { createWorld, physicalHash, progressHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { pairConfig } from '../src/scenarios/catalog.js';
import { experimentFile, worldFile } from '../src/io/files.js';
import { createTimeline, advance } from '../src/history/timeline.js';
import { body, clone, pairWorld, seal, PROFILE } from './spec-kit.mjs';

function rig() {
  const posts = [];
  let time = 0,
    req = 0;
  const host = createHost({ post: m => posts.push(m), now: () => time });
  return {
    host,
    tick: ms => {
      time += ms;
    },
    ask(type, extra = {}) {
      req += 1;
      posts.length = 0;
      host.handle({ type, req, ...extra });
      const reply = posts.find(p => p.type === 'reply' && p.req === req);
      assert.ok(reply, `нет ответа на ${type}`);
      return reply;
    },
  };
}
const TASK = {
  kind: 'task.start',
  payload: { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } },
};
const circle = pairConfig({
  masses: [1, 0.001],
  distance: 1,
  speedFactor: 1,
  G: 1,
  epsilon: 0,
  noiseSigma: 0,
  seed: 'orbit-0001',
});
const crowd = {
  profile: PROFILE,
  seed: 'толпа',
  params: { G: 1, epsilon: 0, noiseSigma: 0.05 },
  bodies: [
    body([-1, 0, 0], [0, -0.3, 0], 1, 0.05),
    body([1, 0, 0], [0, 0.3, 0], 1, 0.05),
    body([0, 4, 0], [-0.6, 0, 0.1], 0.1, 0.02),
    body([0, 0, 7], [0.5, 0, 0], 0, 0, { tracer: true }),
  ],
};
const events = text => JSON.parse(text).branches.map(b => [b.log, b.head.hash, b.head.tick, b.head.world]);

// --- T07 ---
function play(config, fps, speed, frames, task) {
  const r = rig();
  assert.ok(r.ask('new', { config }).ok);
  if (task) assert.ok(r.ask('command', TASK).ok);
  r.ask('stops', { on: false });
  assert.ok(r.ask('speed', { value: speed }).ok);
  let ticks = 0;
  if (fps) {
    r.ask('play', { on: true });
    for (let i = 0; i < 1e5 && ticks < 9000; i++) {
      r.tick(1000 / fps);
      r.host.pump();
      ticks = frames ? r.host.frame().headTick : ticks;
      if (!frames && i % 50 === 49) ticks = r.ask('hash').tick;
    }
    r.ask('play', { on: false });
    ticks = r.ask('hash').tick;
    assert.ok(ticks >= 9000 && ticks <= 10000, `дошли до ${ticks}`);
  }
  assert.ok(r.ask('step', { n: 10000 - ticks }).ok);
  const h = r.ask('hash'),
    f = r.host.frame();
  assert.equal(h.tick, 10000);
  return { hash: h.hash, tasks: f.tasks, count: f.eventCount, events: f.events, file: events(r.ask('export').text) };
}
for (const [name, config, task] of [
  ['круговая орбита с заданием', circle, true],
  ['шум и слияние', crowd, false],
]) {
  test(`T07 ${name}: 30, 60, 120 кадров/с, без рендера и чистый прогон дают одно и то же`, () => {
    const base = play(config, 0, 1, false, task);
    for (const [fps, speed, frames] of [[30, 1, true], [60, 1, true], [120, 1, true], [60, 1, false], [60, 7.3, true]])
      assert.deepEqual(
        play(config, fps, speed, frames, task),
        base,
        `${fps} кадров/с, скорость ${speed}, рендер ${frames}`
      );
    const log = base.file[0][0],
      start = createWorld(config).world,
      pure = run(
        apply(
          start,
          log.map(q => q.command)
        ).world,
        10000
      );
    assert.equal(physicalHash(pure.world), base.hash);
    assert.equal(progressHash(pure.world), progressHash(base.file[0][3]));
    if (task) assert.equal(pure.world.tasks[0].status, 'done');
    else
      assert.ok(
        pure.events.some(e => e.kind === 'body.merged'),
        'сценарий обязан содержать слияние'
      );
    assert.equal(base.count, pure.events.length + log.length);
  });
}

// --- T02 ---
test('T02 пауза: 600 кадров и часы не меняют ни такт, ни хеш, ни историю', () => {
  const r = rig();
  r.ask('new', { config: crowd });
  r.ask('step', { n: 10 });
  const h = r.ask('hash').hash,
    f = JSON.stringify(r.host.frame()),
    x = events(r.ask('export').text);
  for (let i = 0; i < 600; i++) {
    r.tick(1000 / 60);
    r.host.pump();
    r.host.frame();
  }
  assert.equal(r.ask('hash').hash, h);
  assert.equal(JSON.stringify(r.host.frame()), f);
  assert.deepEqual(events(r.ask('export').text), x);
  r.ask('speed', { value: 50 });
  r.tick(1000);
  r.host.pump();
  assert.equal(r.ask('hash').hash, h);
});

test('§5.1 после долгого сна вкладки часы не догоняются, шаг мира прежний', () => {
  const r = rig();
  r.ask('new', { config: circle });
  r.ask('play', { on: true });
  r.tick(16);
  r.host.pump();
  r.tick(3600e3);
  r.host.pump();
  const f = r.host.frame();
  assert.ok(f.headTick < 2400, `${f.headTick} тактов за один вызов`);
  assert.deepEqual(f.step, { num: 1, den: 240 });
});

// --- правка прошлого ---
test('§12.2 правка в прошлом создаёт ветвь, родитель неизменен', () => {
  const r = rig();
  r.ask('new', { config: circle });
  r.ask('step', { n: 300 });
  const head = r.ask('hash').hash;
  r.ask('seek', { tick: 100 });
  assert.equal(r.host.frame().tick, 100);
  assert.equal(r.host.frame().past, true);
  const at100 = physicalHash(run(createWorld(circle).world, 100).world);
  const reply = r.ask('command', { kind: 'body.edit', payload: { id: 'b0002', set: { m: 0.5 } } });
  assert.ok(reply.ok);
  assert.ok(reply.branch);
  const f = r.host.frame();
  assert.equal(f.branch, reply.branch);
  assert.equal(f.tick, 100);
  assert.equal(f.branches.length, 2);
  const b = f.branches.find(q => q.id === reply.branch);
  assert.equal(b.parent, 'main');
  assert.equal(b.forkTick, 100);
  const file = JSON.parse(r.ask('export').text);
  assert.equal(file.branches.find(q => q.id === reply.branch).forkHash, at100);
  r.ask('step', { n: 50 });
  r.ask('select', { branch: 'main' });
  assert.equal(r.ask('hash').hash, head);
  assert.equal(r.host.frame().headTick, 300);
  assert.equal(r.host.frame().bodies[1].m, 0.001);
});

test('§4.2 негодная правка в прошлом: отказ, новой ветви нет', () => {
  const r = rig();
  r.ask('new', { config: circle });
  r.ask('step', { n: 300 });
  r.ask('seek', { tick: 100 });
  const reply = r.ask('command', { kind: 'body.edit', payload: { id: 'b0099', set: { m: 1 } } });
  assert.equal(reply.ok, false);
  const f = r.host.frame();
  assert.equal(f.branches.length, 1);
  assert.equal(f.branch, 'main');
});

test('§12.2 шаг при просмотре прошлого не переписывает голову', () => {
  const r = rig();
  r.ask('new', { config: crowd });
  r.ask('step', { n: 200 });
  const want = events(r.ask('export').text)[0];
  r.ask('seek', { tick: 50 });
  r.ask('step', { n: 1 });
  const now = events(r.ask('export').text)[0];
  if (now[2] === 200) assert.deepEqual(now, want);
  else assert.equal(now[2], 201);
});

test('§4.2 враждебные сообщения: ответ приходит, мир цел', () => {
  const r = rig();
  r.ask('new', { config: circle });
  r.ask('step', { n: 5 });
  const h = r.ask('hash').hash;
  for (const [t, e] of [
    ['нет', {}],
    ['__proto__', {}],
    ['constructor', {}],
    ['command', {}],
    ['command', { kind: null }],
    ['new', {}],
    ['new', { config: null }],
    ['new', { config: { ...circle, bodies: [null] } }],
    ['select', { branch: '__proto__' }],
    ['remove', { branch: 'main' }],
    ['fork', { tick: 1e9 }],
    ['fork', { tick: 'x' }],
    ['compare', {}],
    ['bodiesOf', {}],
    ['inspect', {}],
    ['inspect', { text: 5 }],
    ['inspect', { text: '{' }],
    ['commit', {}],
    ['step', { n: -5 }],
    ['step', { n: NaN }],
    ['step', { n: 'x' }],
    ['speed', { value: NaN }],
    ['speed', { value: -1 }],
    ['rename', { branch: 'нет', name: 'x' }],
  ]) {
    r.ask(t, e);
    const now = r.ask('hash');
    if (t === 'step') assert.ok(now.tick - 5 <= 24 && Number.isInteger(now.tick), `step ${e.n}: такт ${now.tick}`);
    else if (t !== 'fork') {
      const f = r.host.frame();
      assert.equal(f.gen, 1, `${t} ${JSON.stringify(e)} сменил мир`);
      if (f.headTick === 5) assert.equal(now.hash, h, `${t} ${JSON.stringify(e)}`);
    }
  }
  const f = r.host.frame();
  assert.ok(Number.isFinite(f.speed) && f.speed >= 0, `скорость ${f.speed}`);
});

test('§16.2 чтение файла не трогает мир до подтверждения; отказ оставляет мир', () => {
  const r = rig();
  r.ask('new', { config: circle });
  r.ask('step', { n: 7 });
  const h = r.ask('hash').hash;
  const other = worldFile(run(pairWorld(0.5), 3).world);
  assert.ok(r.ask('inspect', { text: JSON.stringify(other) }).ok);
  assert.equal(r.ask('hash').hash, h);
  assert.equal(r.ask('inspect', { text: '{"a"' }).ok, false);
  assert.equal(r.ask('hash').hash, h);
  r.ask('commit');
  assert.equal(r.ask('hash').hash, h, 'после неудачного чтения подтверждать нечего');
  r.ask('inspect', { text: JSON.stringify(other) });
  assert.ok(r.ask('commit').ok);
  assert.equal(r.ask('hash').tick, 3);
});

test('§16.2 маленький файл опыта с огромным числом тактов не вешает исполнителя', () => {
  const tl = createTimeline(pairWorld());
  advance(tl, 10);
  const f = clone(experimentFile(tl, { title: 't' }));
  f.branches[0].head.tick = 1e12;
  f.branches[0].head.world.tick = 1e12;
  f.branches[0].head.hash = physicalHash(f.branches[0].head.world);
  const code = `import { createHost } from ${JSON.stringify(new URL('../src/runtime/host.js', import.meta.url).href)};
    let text = ''; for await (const c of process.stdin) text += c;
    const h = createHost({ post: () => {}, now: () => performance.now() }); h.handle({ type: 'inspect', req: 1, text }); console.log('ответ');`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    input: JSON.stringify(seal(f)),
    timeout: 5000,
    encoding: 'utf8',
  });
  assert.match(r.stdout ?? '', /ответ/, `нет ответа за 5 с (${r.error?.code ?? r.stderr})`);
});
