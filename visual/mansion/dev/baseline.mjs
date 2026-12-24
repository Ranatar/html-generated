// Этап 0: снимки и счётчики прежней сцены (archive/mansion-r1.html) — точка отсчёта для сравнения.
import { launch, serve } from './browser.mjs';
import fs from 'node:fs';
const { browser, version } = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await serve(page, { '/': '../../archive/mansion-r1.html' });
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1;
});
const t0 = Date.now();
await page.goto('http://villa.test/', { waitUntil: 'load' });
const out = { browser: version, viewport: [1280, 720], dpr: 1, startMs: Date.now() - t0, views: {} };
for (const name of ['exterior', 'foyer', 'living', 'dining', 'kitchen', 'bedroom', 'bath', 'garden']) {
  const r = await page.evaluate(n => {
    /* global VIEWS, camera, renderer, scene */
    const v = VIEWS[n],
      s = Math.sin(v.phi),
      c = v.center;
    camera.position.set(
      c[0] + v.dist * s * Math.cos(v.theta),
      c[1] + v.dist * Math.cos(v.phi),
      c[2] + v.dist * s * Math.sin(v.theta)
    );
    camera.lookAt(...c);
    const t = performance.now();
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/jpeg', 0.8);
    return {
      ms: Math.round(performance.now() - t),
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      url,
    };
  }, name);
  fs.writeFileSync(`docs/baseline/${name}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  delete r.url;
  out.views[name] = r;
}
fs.writeFileSync('docs/baseline/baseline.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
await browser.close();
