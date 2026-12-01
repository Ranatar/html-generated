// Эталон для проверки Lua-ядра: чертёж стула и число закрашенных пикселей в двух камерах.
import fs from 'node:fs';
import * as M from '../src/core/model.js'; import * as IO from '../src/core/io.js';
import { freeCamera, pixelCamera } from '../src/core/camera.js'; import { render, DEFAULTS } from '../src/core/render.js';
const p = M.example(process.argv[2] || 'chair'); p.parts = [{ ...p.parts[0], kind: 'views' }]; const d = p.frames[0].data[p.parts[0].id], img = IO.layoutRGBA({ W: 32, H: 32, D: 32 }, d, p.palette);
const v = M.buildVolume(p), s = { ...DEFAULTS, cam: 'free', mode: 'normal', outline: 'none', inner: false, floorShadow: false, ao: 0, clean: false, rim: false, cleanup: false };
const cnt = o => o.hitI.reduce((a, x) => a + (x >= 0), 0);
const a = render(v, freeCamera(32, 45, 30, 2), s, p.palette), b = render(v, pixelCamera(32, 1, 1, 2), s, p.palette), c = render(v, pixelCamera(32, 2, 2, 4), s, p.palette);
const sum = o => { let t = 0; for (let i = 0; i < o.rgba.length; i += 4) if (o.rgba[i + 3]) t += o.rgba[i] + 2 * o.rgba[i + 1] + 3 * o.rgba[i + 2]; return t; };
fs.writeFileSync(process.argv[3], JSON.stringify({ w: img.w, px: Array.from(img.data), count: v.count, free: cnt(a), pix: cnt(b), pix2: cnt(c), sumFree: sum(a), sumPix: sum(b), W: [a.W, b.W, b.H] }));
