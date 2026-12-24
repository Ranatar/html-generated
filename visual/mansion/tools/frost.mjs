// Сборка рисунка инея: два варианта роста кристаллов (tools/frost.c) в одну картинку RGBA — src/textures/frost.png.
// R, G — плотность и время нарастания первого варианта, B, A — второго. Запуск: node tools/frost.mjs (нужны gcc и python3 с Pillow).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'frost-')),
  N = 1024;
execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-o', tmp + '/frost', 'tools/frost.c', '-lm', '-lpthread']);
const run = (out, seeds, del, k, seed) =>
  execFileSync(tmp + '/frost', [N, 4200, seeds, del, 6, k, seed, out, os.cpus().length].map(String), {
    stdio: 'inherit',
  });
run(tmp + '/a.bin', 150, 0.04, 1.8, 7);
run(tmp + '/b.bin', 110, 0.025, 2.3, 99);
fs.mkdirSync('src/textures', { recursive: true });
execFileSync('python3', [
  '-c',
  `import numpy as np; from PIL import Image
a = np.fromfile('${tmp}/a.bin', np.uint8).reshape(${N}, ${N}, 2); b = np.fromfile('${tmp}/b.bin', np.uint8).reshape(${N}, ${N}, 2)
Image.fromarray(np.dstack([a[:, :, 0], a[:, :, 1], b[:, :, 0], b[:, :, 1]]), 'RGBA').save('src/textures/frost.png', optimize=False)`,
]);
fs.rmSync(tmp, { recursive: true });
console.log('src/textures/frost.png', (fs.statSync('src/textures/frost.png').size / 1024).toFixed(0), 'КБ');
