#!/usr/bin/env node
// Пакетный режим: чертежи PNG (2N×2N) и проекты JSON → листы спрайтов с JSON-описанием.
// node cli.mjs вход/ [ещё файлы] --out выход/ --dirs 8 --cam pixel --mode lit --k 1 --ao 50 --outline selout --dx
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as M from './src/core/model.js';
import * as IO from './src/core/io.js';
import { makeCamera } from './src/core/camera.js';
import { render, DEFAULTS } from './src/core/render.js';

const argv = process.argv.slice(2), opt = { out: 'out', dirs: 8, dir0: 0, cam: 'pixel', mode: 'lit', k: 1, hm: 2, ppu: 2, scale: 1 }, inputs = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-h' || a === '--help') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 4).join('\n')); process.exit(0); }
  if (a === '--dx') opt.flipg = true;
  else if (a.startsWith('--')) { const k = a.slice(2), v = argv[++i]; opt[k] = isNaN(+v) ? v : +v; }
  else inputs.push(a);
}
const files = inputs.flatMap(p => fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter(f => /\.(png|json)$/i.test(f)).map(f => path.join(p, f)) : [p]);
if (!files.length) { console.error('Нет входных файлов. Пример: node cli.mjs чертежи/ --out листы/'); process.exit(1); }
fs.mkdirSync(opt.out, { recursive: true });
const s = { ...DEFAULTS, ...Object.fromEntries(Object.entries(opt).filter(([k]) => k in DEFAULTS)), h: opt.k * opt.hm };
const deflate = b => zlib.deflateSync(b, { level: 9 }), inflate = b => zlib.inflateSync(b);
let ok = 0;
for (const f of files) {
  try {
    let p;
    if (/\.json$/i.test(f)) p = IO.parseProject(JSON.parse(fs.readFileSync(f, 'utf8'))).project;
    else {
      const img = IO.pngDecode(new Uint8Array(fs.readFileSync(f)), inflate);
      p = M.newProject(img.w / 2);
      const pal = IO.paletteFromRGBA(img, 64).filter(h => h !== '#ff00ff');
      if (pal.length) p.palette = pal;
      const r = IO.layoutFromRGBA(img, p.palette); p.frames[0].data[p.parts[0].id].col = r.col;
    }
    const angles = Array.from({ length: opt.dirs }, (_, i) => { let a = (opt.dir0 + i * 360 / opt.dirs) % 360; if (s.cam === 'pixel') a = Math.round(a / 45) * 45 % 360; return a; });
    const modes = s.mode === 'normal' ? ['normal'] : [s.mode, 'normal'], name = path.basename(f).replace(/\.(png|json)$/i, '');
    let w = 0, h = 0, piv = [0, 0];
    for (const m of modes) {
      const cells = [];
      for (let d = 0; d < angles.length; d++) for (let fi = 0; fi < p.frames.length; fi++) {
        const v = M.buildVolume(p, fi), cam = makeCamera(v.N, { ...s, mode: m }, angles[d]), o = render(v, cam, { ...s, mode: m }, p.palette);
        cells.push({ d, fi, o }); w = o.W; h = o.H; if (!d && !fi) piv = cam.project([v.N / 2, v.minY, v.N / 2]).map(Math.round);
      }
      const sc = opt.scale | 0 || 1, SW = w * p.frames.length * sc, SH = h * angles.length * sc, px = new Uint8ClampedArray(SW * SH * 4);
      for (const { d, fi, o } of cells) for (let y = 0; y < h * sc; y++) for (let x = 0; x < w * sc; x++) {
        const si = ((y / sc | 0) * w + (x / sc | 0)) * 4, di = ((d * h * sc + y) * SW + fi * w * sc + x) * 4;
        px[di] = o.rgba[si]; px[di + 1] = o.rgba[si + 1]; px[di + 2] = o.rgba[si + 2]; px[di + 3] = o.rgba[si + 3];
      }
      fs.writeFileSync(path.join(opt.out, `${name}${m === 'normal' && modes.length > 1 ? '_normal' : ''}.png`), IO.pngEncode(SW, SH, px, deflate));
      if (m === modes[0]) fs.writeFileSync(path.join(opt.out, name + '.json'), IO.sheetJSON({ image: name + '.png', w: w * sc, h: h * sc, dirs: angles.length, frames: p.frames.length, fps: p.fps, pivot: [piv[0] * sc, piv[1] * sc], angles }));
    }
    ok++; console.log('✓', f, '→', path.join(opt.out, name + '.png'), `${angles.length}×${p.frames.length} кадров`);
  } catch (e) { console.error('✗', f, e.message); process.exitCode = 1; }
}
console.log(`Готово: ${ok} из ${files.length}`);
