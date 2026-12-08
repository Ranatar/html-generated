// Эталонные картинки: примеры в четырёх стилях, попиксельное сравнение. Обновить эталоны: UPDATE=1 node --test test/golden.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as M from '../src/core/model.js';
import * as IO from '../src/core/io.js';
import { makeCamera } from '../src/core/camera.js';
import { render, DEFAULTS } from '../src/core/render.js';

const DIR = new URL('./golden/', import.meta.url), UPDATE = !!process.env.UPDATE;
const STYLES = {
  game: { cam: 'pixel', mode: 'lit', ramp: 'gen', outline: 'ramp', inner: true, rim: true, clean: true, ao: 40, steps: 4, floorShadow: true, rot: 45 },
  tones: { cam: 'pixel', mode: 'tones', outline: 'ramp', inner: true, rim: false, ao: 0, floorShadow: false, rot: 135 },
  normal: { cam: 'pixel', mode: 'normal', nmode: 'slope', outline: 'none', inner: false, floorShadow: false, rot: 270 },
  draft: { cam: 'free', mode: 'lit', ramp: 'off', outline: 'none', inner: false, rim: false, clean: false, ao: 0, steps: 0, floorShadow: false, ppu: 2, aa: true, rot: 30, pitch: 30 },
};
for (const ex of Object.keys(M.EXAMPLES)) for (const [st, over] of Object.entries(STYLES)) {
  test(`эталон: ${ex} / ${st}`, () => {
    const p = M.example(ex), fi = ex === 'walker' ? 2 : 0, v = M.buildVolume(p, fi), s = { ...DEFAULTS, ...over, h: 2, k: 1 };
    const o = render(v, makeCamera(M.dimsOf(p), s, s.rot), s, p.palette), file = new URL(`${ex}_${st}.png`, DIR);
    if (UPDATE || !fs.existsSync(file)) { fs.writeFileSync(file, IO.pngEncode(o.W, o.H, o.rgba, b => zlib.deflateSync(b, { level: 9 }))); return; }
    const g = IO.pngDecode(new Uint8Array(fs.readFileSync(file)), b => zlib.inflateSync(b));
    assert.equal(g.w + '×' + g.h, o.W + '×' + o.H, 'размер кадра');
    let diff = 0; for (let i = 0; i < g.data.length; i += 4) if (g.data[i] !== o.rgba[i] || g.data[i + 1] !== o.rgba[i + 1] || g.data[i + 2] !== o.rgba[i + 2] || g.data[i + 3] !== o.rgba[i + 3]) diff++;
    assert.equal(diff, 0, `отличаются ${diff} пикселей — проверьте глазами и обновите эталоны (UPDATE=1), если так и задумано`);
  });
}
