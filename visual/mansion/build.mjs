// Данные страницы: data.js — то, что считается заранее и меняется только с запеканием, музыкой или снимками.
// Сама страница — index.html и исходные модули src/ как есть (без сборки скриптов); three.js — src/vendor/three.module.js
// через карту импортов. Запускать после запекания света (bake/), видимости (bake/pvs.json), новой музыки (src/music/)
// и новых снимков (src/stills/): npm run build.
import fs from 'node:fs';

const MUS = 'src/music',
  list = (d, ext) =>
    fs.existsSync(d)
      ? fs
          .readdirSync(d)
          .filter(f => f.endsWith(ext))
          .sort()
      : [],
  kb = files => files.reduce((a, f) => a + fs.statSync(f).size / 1024, 0);

const musicFiles = list(MUS, '.mp3'),
  sampleSets = list(MUS + '/samples', '.json').map(f => f.replace('.json', '')),
  music = {
    ...Object.fromEntries(musicFiles.map(f => [f.replace('.mp3', ''), `${MUS}/${f}`])),
    ...Object.fromEntries(sampleSets.map(k => ['samples-' + k, `${MUS}/samples/${k}.mp3`])),
  },
  samples = Object.fromEntries(
    sampleSets.map(k => [k, JSON.parse(fs.readFileSync(`${MUS}/samples/${k}.json`, 'utf8'))])
  );
const pvs = fs.existsSync('bake/pvs.json') ? JSON.parse(fs.readFileSync('bake/pvs.json', 'utf8')) : null,
  meta = JSON.parse(fs.readFileSync('bake/light.json', 'utf8')),
  parts = Object.keys(meta.chunks || {}).filter(k => fs.existsSync(`bake/light-${k}.bin`)),
  stills = list('src/stills', '.jpg');

const data = {
  pvs,
  light: { meta, url: Object.fromEntries(parts.map(k => [k, `bake/light-${k}.bin`])) },
  frost: 'src/textures/frost.png',
  music,
  samples,
  stills: Object.fromEntries(stills.map(f => [f.replace('.jpg', ''), 'src/stills/' + f])),
};
fs.writeFileSync(
  'data.js',
  '// Создано build.mjs — не править руками. Списки видимости, разметка запечённого света, музыка, снимки.\n' +
    'window.VILLA = ' +
    JSON.stringify(data) +
    ';\n'
);
const light = kb(parts.map(k => `bake/light-${k}.bin`)),
  mus = kb([...musicFiles.map(f => `${MUS}/${f}`), ...sampleSets.map(k => `${MUS}/samples/${k}.mp3`)]);
console.log(
  `data.js ${(fs.statSync('data.js').size / 1024).toFixed(0)} КБ; свет ${light.toFixed(0)} КБ (${parts.join(', ')}), ` +
    `музыка ${mus.toFixed(0)} КБ (${musicFiles.length} пьес, ${sampleSets.length} наборов нот), снимков ${stills.length}`
);
