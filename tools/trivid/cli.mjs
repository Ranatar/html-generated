#!/usr/bin/env node
// Пакетный режим: чертежи PNG ((W+D)×(D+H) или 2N×2N) и проекты JSON → листы спрайтов с картой нормалей, JSON и ресурсом Godot.
// node cli.mjs вход/ [ещё файлы] --out выход/ --dirs 8 --cam pixel --mode lit --k 1 --scale 1 --pad 0 --layout dirRows --godot res://sprites/ --dx --notrim
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as M from './src/core/model.js';
import * as IO from './src/core/io.js';
import { makeCamera } from './src/core/camera.js';
import { render, DEFAULTS } from './src/core/render.js';

const argv = process.argv.slice(2), opt = { out: 'out', dirs: 8, dir0: 0, cam: 'pixel', mode: 'lit', k: 1, hm: 2, ppu: 2, scale: 1, pad: 0, layout: 'dirRows', godot: '' }, inputs = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-h' || a === '--help') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 3).join('\n')); process.exit(0); }
  if (a === '--dx') opt.flipg = true;
  else if (a === '--notrim') opt.notrim = true;
  else if (a.startsWith('--')) { const k = a.slice(2), v = argv[++i]; opt[k] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v; }
  else inputs.push(a);
}
const files = inputs.flatMap(p => fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter(f => /\.(png|json)$/i.test(f)).map(f => path.join(p, f)) : [p]);
if (!files.length) { console.error('Нет входных файлов. Пример: node cli.mjs чертежи/ --out листы/'); process.exit(1); }
fs.mkdirSync(opt.out, { recursive: true });
const s = { ...DEFAULTS, ...Object.fromEntries(Object.entries(opt).filter(([k]) => k in DEFAULTS)), h: opt.k * opt.hm };
const deflate = b => zlib.deflateSync(b, { level: 9 }), inflate = b => zlib.inflateSync(b);

function loadInput(f) {
  if (/\.json$/i.test(f)) return IO.parseProject(JSON.parse(fs.readFileSync(f, 'utf8'))).project;
  const img = IO.pngDecode(new Uint8Array(fs.readFileSync(f)), inflate);
  const pal = IO.paletteFromRGBA(img, 64).filter(h => h !== '#ff00ff'), r = IO.layoutFromRGBA(img, pal.length ? pal : M.DEFAULT_PALETTE);
  const p = M.newProject(r.dims.W, r.dims.H, r.dims.D); if (pal.length) p.palette = pal;
  p.frames[0].data[p.parts[0].id].col = r.col; return p;
}

let ok = 0;
for (const f of files) {
  try {
    const p = loadInput(f), g = M.dimsOf(p), F = p.frames.length, sc = opt.scale | 0 || 1, pad = opt.pad | 0;
    const angles = Array.from({ length: opt.dirs }, (_, i) => { let a = (opt.dir0 + i * 360 / opt.dirs) % 360; if (s.cam === 'pixel') a = Math.round(a / 45) * 45 % 360; return a; });
    const modes = s.mode === 'normal' ? ['normal'] : [s.mode, 'normal'], name = IO.latinName(path.basename(f).replace(/\.(png|json)$/i, ''));
    const vols = p.frames.map((_, fi) => M.buildVolume(p, fi)), cells = {};
    let w = 0, h = 0, piv = [0, 0], bb = [1e9, 1e9, -1, -1];
    for (const m of modes) {
      cells[m] = [];
      const sm = { ...s, mode: m, ...(m === 'normal' ? { outline: 'none', floorShadow: false } : {}) };
      for (let d = 0; d < angles.length; d++) for (let fi = 0; fi < F; fi++) {
        const cam = makeCamera(g, sm, angles[d]), o = render(vols[fi], cam, sm, p.palette);
        cells[m].push({ d, fi, o }); w = o.W; h = o.H; if (!d && !fi) piv = cam.project([g.W / 2, vols[0].minY, g.D / 2]).map(Math.round);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (o.rgba[(y * w + x) * 4 + 3]) { if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (x > bb[2]) bb[2] = x; if (y > bb[3]) bb[3] = y; }
      }
    }
    if (opt.notrim || bb[2] < 0) bb = [0, 0, w - 1, h - 1]; else bb = [Math.max(0, bb[0] - 1), Math.max(0, bb[1] - 1), Math.min(w - 1, bb[2] + 1), Math.min(h - 1, bb[3] + 1)];
    const cw = (bb[2] - bb[0] + 1) * sc, ch = (bb[3] - bb[1] + 1) * sc, sz = IO.sheetSize(opt.layout, angles.length, F, cw, ch, pad), out = {};
    for (const m of modes) {
      const px = new Uint8ClampedArray(sz.w * sz.h * 4);
      for (const { d, fi, o } of cells[m]) {
        const c = IO.sheetCell(opt.layout, d, fi, cw, ch, pad);
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          const si = ((bb[1] + (y / sc | 0)) * w + bb[0] + (x / sc | 0)) * 4, di = ((c.y + y) * sz.w + c.x + x) * 4;
          px[di] = o.rgba[si]; px[di + 1] = o.rgba[si + 1]; px[di + 2] = o.rgba[si + 2]; px[di + 3] = o.rgba[si + 3];
        }
      }
      const file = `${name}${m === 'normal' && modes.length > 1 ? '_n' : ''}.png`; out[m] = file;
      fs.writeFileSync(path.join(opt.out, file), IO.pngEncode(sz.w, sz.h, px, deflate));
    }
    const nfile = out.normal, mfile = out[modes[0]];
    fs.writeFileSync(path.join(opt.out, name + '.json'), IO.sheetJSON({ image: mfile, w: cw, h: ch, dirs: angles.length, frames: F, fps: p.fps, pivot: [(piv[0] - bb[0]) * sc, (piv[1] - bb[1]) * sc], angles, layout: opt.layout, pad }));
    if (opt.godot) { let dir = String(opt.godot); if (!dir.endsWith('/')) dir += '/'; fs.writeFileSync(path.join(opt.out, name + '.tres'), IO.godotSpriteFrames({ texPath: dir + mfile, normalPath: nfile !== mfile ? dir + nfile : null, w: cw, h: ch, dirs: angles.length, frames: F, fps: p.fps, angles, layout: opt.layout, pad })); }
    ok++; console.log('✓', f, '→', path.join(opt.out, mfile), `${angles.length}×${F} кадров, клетка ${cw}×${ch}`);
  } catch (e) { console.error('✗', f, e.message); process.exitCode = 1; }
}
console.log(`Готово: ${ok} из ${files.length}`);
