// Замеры страницы (§15.2): 10 с прогрева, затем три прогона по 60 с с одним зерном и записанным движением камеры.
// node dev/bench-page.mjs; итог — docs/bench-page.json, в docs/bench.md его переносит npm run bench. SECONDS=5 — быстрая проба.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { testSite } from './site.mjs';
import { clusterConfig, pairConfig } from '../src/scenarios/catalog.js';

const home = await testSite();
const RUN = Number(process.env.SECONDS ?? 60),
  WARM = Math.min(10, RUN),
  SCREEN = { width: 1366, height: 768 };
const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--enable-precise-memory-info'],
  }),
  SCENES = [
    ['2 тела, следы и график', pairConfig(), 1],
    ['128 тел, прямая сумма', clusterConfig({ n: 128 }), 2],
    ['2000 тел, дерево', clusterConfig({ n: 2000 }), 2],
  ],
  out = [];
const med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)],
  p95 = a => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
for (const [name, config, speed] of SCENES) {
  const p = await (await b.newContext({ viewport: SCREEN })).newPage();
  await p.goto(home);
  await p.click('[data-scenario=orbit]');
  await p.waitForFunction(() => architect.app.frame && !architect.app.frame.empty);
  const r = await p.evaluate(
    async ({ config, speed, RUN, WARM }) => {
      const wait = ms => new Promise(ok => setTimeout(ok, ms));
      await architect.ask('new', { config });
      await wait(300);
      await architect.ask('stops', { on: false });
      await architect.ask('speed', { value: speed });
      await architect.ask('play', { on: true });
      await wait(WARM * 1000);
      const runs = [];
      for (let k = 0; k < 3; k++) {
        const frames = [],
          replies = [],
          from = performance.now(),
          tick = architect.app.frame.tick;
        let last = from,
          on = true,
          cost = 0,
          n = 0;
        // движение камеры записано: один и тот же поворот в каждом прогоне
        const spin = t => {
          if (!on) return;
          frames.push(t - last);
          last = t;
          const c = architect.app.camera,
            q = (t - from) / 1000;
          c.state.theta = -Math.PI / 2 + q * 0.2;
          c.state.phi = 0.72 + 0.3 * Math.sin(q * 0.5);
          c.rotate(0, 0);
          cost += architect.app.quality.cost ?? 0;
          n++;
          requestAnimationFrame(spin);
        };
        requestAnimationFrame(t => {
          last = t;
          requestAnimationFrame(spin);
        });
        while (performance.now() - from < RUN * 1000) {
          const s = performance.now();
          await architect.ask('speed', { value: speed });
          replies.push(performance.now() - s);
          await wait(500);
        }
        on = false;
        await architect.ask('hash');
        await wait(100);
        runs.push({
          frames,
          replies,
          ticks: (architect.app.frame.tick - tick) / ((performance.now() - from) / 1000),
          cost: cost / Math.max(1, n),
          memory: performance.memory?.usedJSHeapSize ?? null,
          level: architect.app.quality.level,
        });
      }
      return runs;
    },
    { config, speed, RUN, WARM }
  );
  const f = r.flatMap(x => x.frames),
    a = r.flatMap(x => x.replies),
    row = {
      scene: name,
      fps: 1000 / med(f),
      p95Frame: p95(f),
      medianReply: med(a),
      p95Reply: p95(a),
      ticks: med(r.map(x => x.ticks)),
      draw: med(r.map(x => x.cost)),
      memory: Math.max(...r.map(x => x.memory ?? 0)),
      quality: r.map(x => x.level),
    };
  out.push(row);
  console.log(JSON.stringify(row));
  await p.close();
}
fs.writeFileSync(
  'docs/bench-page.json',
  JSON.stringify(
    {
      browser: 'Chromium ' + b.version(),
      cpu: os.cpus()[0]?.model ?? '?',
      cores: os.cpus().length,
      screen: SCREEN,
      seconds: RUN,
      warm: WARM,
      runs: 3,
      scenes: out,
    },
    null,
    1
  ) + '\n'
);
await b.close();
