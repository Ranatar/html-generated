// Сборка: ../mansion.html — вся страница одним файлом (открывается с диска двойным щелчком);
//         site/ — та же страница файлами для GitHub Pages и чтения.
import { build } from 'esbuild';
import fs from 'node:fs';
const target = ['chrome109', 'firefox115', 'safari16.4'],
  opt = { bundle: true, format: 'iife', write: false, charset: 'utf8', target };
const three =
  '/* three.js r128 — MIT License, Copyright © 2010-2021 three.js authors (см. three-LICENSE) */\n' +
  (
    await build({
      ...opt,
      entryPoints: ['src/vendor/three-entry.js'],
      globalName: 'VillaThree',
      minify: true,
      legalComments: 'none',
    })
  ).outputFiles[0].text;
const chessWorker = (
  await build({ ...opt, entryPoints: ['src/core/chess-worker.js'], minify: true, legalComments: 'none' })
).outputFiles[0].text;
const js = (
  await build({
    ...opt,
    define: { CHESS_WORKER: JSON.stringify(chessWorker) },
    entryPoints: ['src/ui/main.js'],
    minify: process.argv.includes('--min'),
    legalComments: 'none',
    plugins: [
      {
        name: 'three',
        setup(b) {
          b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'g' }));
          b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({
            contents: 'module.exports = VillaThree;',
            loader: 'js',
          }));
        },
      },
    ],
  })
).outputFiles[0].text;
const font = w =>
  ['cyrillic', 'latin'].map(s => ({
    w,
    s,
    f: `node_modules/@fontsource/cormorant/files/cormorant-${s}-${w}-normal.woff2`,
    r: s === 'latin' ? 'U+0000-00FF,U+2000-206F,U+2190-21FF' : 'U+0400-045F,U+0490-0491,U+2116',
  }));
const HAND = [
  ['caveat', 'Caveat', 500],
  ['bad-script', 'Bad Script', 400],
  ['marck-script', 'Marck Script', 400],
  ['neucha', 'Neucha', 400],
].flatMap(([pkg, fam, w]) =>
  ['cyrillic', 'latin'].map(sub => ({
    fam,
    w,
    f: `node_modules/@fontsource/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2`,
    r: sub === 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0400-045F,U+0490-0491,U+2116',
    name: `${pkg}-${sub}.woff2`,
  }))
);
const hand = url =>
  HAND.map(
    h =>
      `@font-face{font-family:"${h.fam}";font-weight:${h.w};font-display:block;src:url(${url(h)}) format("woff2");unicode-range:${h.r}}`
  ).join('\n');
const face = (x, url) =>
  `@font-face{font-family:Cormorant;font-weight:${x.w};font-display:swap;src:url(${url}) format("woff2");unicode-range:${x.r}}`;
const css = fs.readFileSync('src/styles/base.css', 'utf8'),
  tpl = fs.readFileSync('src/index.html', 'utf8'),
  safe = s => s.replace(/<\/script/gi, '<\\/script'),
  b64 = f => fs.readFileSync(f).toString('base64');
// Музыка дома (docs/plan-music.md): src/music/*.mp3 — пьесы, src/music/samples/*.mp3 + *.json — наборы нот.
const MUS = 'src/music',
  musicFiles = fs.existsSync(MUS) ? fs.readdirSync(MUS).filter(f => f.endsWith('.mp3')) : [],
  sampleSets = fs.existsSync(MUS + '/samples')
    ? fs
        .readdirSync(MUS + '/samples')
        .filter(f => f.endsWith('.json'))
        .map(f => f.replace('.json', ''))
    : [],
  musicKey = f => f.replace('.mp3', ''),
  musicMap = url => ({
    ...Object.fromEntries(musicFiles.map(f => [musicKey(f), url(`${MUS}/${f}`, f)])),
    ...Object.fromEntries(sampleSets.map(k => ['samples-' + k, url(`${MUS}/samples/${k}.mp3`, `samples-${k}.mp3`)])),
  }),
  samples = Object.fromEntries(
    sampleSets.map(k => [k, JSON.parse(fs.readFileSync(`${MUS}/samples/${k}.json`, 'utf8'))])
  ),
  musicKB = [...musicFiles.map(f => `${MUS}/${f}`), ...sampleSets.map(k => `${MUS}/samples/${k}.mp3`)].reduce(
    (a, f) => a + fs.statSync(f).size / 1024,
    0
  );
const pvs = fs.existsSync('bake/pvs.json') ? JSON.parse(fs.readFileSync('bake/pvs.json', 'utf8')) : null,
  meta = JSON.parse(fs.readFileSync('bake/light.json', 'utf8')),
  stills = fs.existsSync('src/stills') ? fs.readdirSync('src/stills').filter(f => f.endsWith('.jpg')) : [],
  id = f => f.replace('.jpg', '');
const parts = Object.keys(meta.chunks || {}).filter(k => fs.existsSync(`bake/light-${k}.bin`)),
  lightKB = parts.reduce((a, k) => a + fs.statSync(`bake/light-${k}.bin`).size, 0) / 1024;
const put = (s, a, b) => {
  if (!s.includes(a)) throw new Error('Нет метки ' + a);
  return s.replace(a, () => b);
};
const data = o => 'window.VILLA = ' + JSON.stringify(o) + ';';
let one = put(
  tpl,
  '<style>/*CSS*/</style>',
  `<style>\n${font(600)
    .map(x => face(x, 'data:font/woff2;base64,' + b64(x.f)))
    .join('\n')}\n${hand(h => 'data:font/woff2;base64,' + b64(h.f))}\n${css}</style>`
);
one = put(
  one,
  '<script>/*DATA*/</script>',
  `<script>\n${data({ pvs, light: { meta, data: Object.fromEntries(parts.map(k => [k, b64(`bake/light-${k}.bin`)])) }, frost: 'data:image/png;base64,' + b64('src/textures/frost.png'), music: musicMap(f => 'data:audio/mpeg;base64,' + b64(f)), samples, stills: Object.fromEntries(stills.map(f => [id(f), 'data:image/jpeg;base64,' + b64('src/stills/' + f)])) })}\n</script>`
);
one = put(one, '<script>/*APP*/</script>', `<script>\n${safe(three)}\n</script>\n<script>\n${safe(js)}\n</script>`);
fs.writeFileSync('../mansion.html', one);
fs.rmSync('site', { recursive: true, force: true });
fs.mkdirSync('site/stills', { recursive: true });
let site = put(tpl, '<style>/*CSS*/</style>', '<link rel="stylesheet" href="app.css">');
site = put(
  site,
  '<script>/*DATA*/</script>',
  `<script>${data({ pvs, light: { meta, url: Object.fromEntries(parts.map(k => [k, `light-${k}.bin`])) }, frost: 'frost.png', music: musicMap((f, n) => 'music/' + n), samples, stills: Object.fromEntries(stills.map(f => [id(f), 'stills/' + f])) })}</script>`
);
site = put(site, '<script>/*APP*/</script>', '<script src="three.js"></script>\n<script src="app.js"></script>');
fs.writeFileSync('site/index.html', site);
fs.writeFileSync('site/app.js', js);
fs.writeFileSync('site/three.js', three);
for (const x of font(600)) fs.copyFileSync(x.f, `site/cormorant-${x.s}-600.woff2`);
fs.writeFileSync(
  'site/app.css',
  font(600)
    .map(x => face(x, `cormorant-${x.s}-600.woff2`))
    .join('\n') +
    '\n' +
    hand(h => h.name) +
    '\n' +
    css
);
for (const h of HAND) fs.copyFileSync(h.f, 'site/' + h.name);
for (const k of ['caveat', 'bad-script', 'marck-script', 'neucha'])
  fs.copyFileSync(`node_modules/@fontsource/${k}/LICENSE`, `site/${k}-LICENSE`);
for (const k of parts) fs.copyFileSync(`bake/light-${k}.bin`, `site/light-${k}.bin`);
fs.copyFileSync('src/textures/frost.png', 'site/frost.png');
if (musicFiles.length || sampleSets.length) fs.mkdirSync('site/music', { recursive: true });
for (const f of musicFiles) fs.copyFileSync(`${MUS}/${f}`, 'site/music/' + f);
for (const k of sampleSets) fs.copyFileSync(`${MUS}/samples/${k}.mp3`, `site/music/samples-${k}.mp3`);
fs.copyFileSync('src/vendor/three-LICENSE', 'site/three-LICENSE');
fs.copyFileSync('node_modules/@fontsource/cormorant/LICENSE', 'site/cormorant-LICENSE');
for (const f of stills) fs.copyFileSync('src/stills/' + f, 'site/stills/' + f);
console.log(
  `../mansion.html ${(one.length / 1048576).toFixed(2)} МБ (three.js ${(three.length / 1024).toFixed(0)} КБ, код ${(js.length / 1024).toFixed(0)} КБ, свет ${lightKB.toFixed(0)} КБ: ${parts.join(', ')}; музыка ${musicKB.toFixed(0)} КБ, ${musicFiles.length} пьес и ${sampleSets.length} наборов)`
);
