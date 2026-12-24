// Сборка рисунка инея: восемь стёкол «папоротника» (tools/frost.c) в одну картинку — src/textures/frost.png.
// Атлас 4×2 по 512 пикселей: в R — плотность, в G — время нарастания; альфа не занята (холст домножает цвет на неё).
// Шейдер стекла (src/render/shaders.js) берёт вариант по номеру стекла и читает его в координатах этого стекла.
// Запуск: node tools/frost.mjs (нужны gcc и python3 с Pillow).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'frost-')),
  N = 512;
execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-o', tmp + '/frost', 'tools/frost.c', '-lm']);
// стволов снизу, густота веток, предел времени — у каждого варианта свои
const V = [
  [12, 1, 1.3], [14, 1.2, 1.25], [10, 0.9, 1.35], [16, 1.1, 1.2], [11, 1.3, 1.3], [13, 0.8, 1.4], [9, 1.15, 1.3],
  [15, 1, 1.25],
];
V.forEach(([per, bush, tl], i) =>
  execFileSync(tmp + '/frost', [N, per, 11 + i * 7, `${tmp}/${i}.bin`, bush, tl].map(String), { stdio: 'inherit' })
);
fs.mkdirSync('src/textures', { recursive: true });
execFileSync('python3', [
  '-c',
  `import numpy as np; from PIL import Image
N = ${N}; out = np.zeros((2 * N, 4 * N, 4), np.uint8); out[:, :, 3] = 255
for i in range(8):
    a = np.fromfile('${tmp}/%d.bin' % i, np.uint8).reshape(N, N, 2)[::-1]
    x = (i % 4) * N; y = (1 - i // 4) * N
    out[y:y + N, x:x + N, 0] = a[:, :, 0]; out[y:y + N, x:x + N, 1] = a[:, :, 1]
Image.fromarray(out, 'RGBA').save('src/textures/frost.png', optimize=False)`,
]);
fs.rmSync(tmp, { recursive: true });
console.log('src/textures/frost.png', (fs.statSync('src/textures/frost.png').size / 1024).toFixed(0), 'КБ');
