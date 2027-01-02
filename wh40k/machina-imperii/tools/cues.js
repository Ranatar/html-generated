const m = require('../machine.js'),
  fs = require('fs'),
  S = 120,
  FR = 0.05,
  cues = [];
// everything in the piece starts at frame 120 (bar 5 of the lap), 0.05 s per frame
const names = m.TILES.map(t => t.name);
const tab = m.STRIKES.map((h, i) => ({
  office: names[i],
  bar_places: h.map(([a, w]) => [w, ((2 * i + a) % 24) / 8 + 1]),
}));
console.log(tab.map(t => t.office + ' ' + t.bar_places.map(x => x.join('@')).join(' ')).join('\n'));
const hero = [];
for (let i = 0; i < 12; i++) {
  let f = m.HERO * 24 + i * 98 - S;
  f = ((f % 1176) + 1176) % 1176;
  const a = +(f * FR).toFixed(2);
  hero.push([i, a]);
}
hero.sort((a, b) => a[1] - b[1]);
if (hero[0][1] > 0) hero.unshift([hero[hero.length - 1][0], 0]);
hero.forEach(([i, a], k) => {
  const end = k + 1 < hero.length ? hero[k + 1][1] : 58.8;
  cues.push({ t: a, end, label: names[i], kind: 'section', mood: m.TILES[i].say, intensity: 0.5 });
  const base = m.HERO * 24 + i * 98 - S;
  for (const [h, w] of m.STRIKES[i]) {
    for (const o of [0, 1176]) {
      const t = (base + h + o) * FR;
      if (t >= -1e-9 && t < 58.8)
        cues.push({ t: +t.toFixed(2), label: names[i] + ':' + w, kind: 'hit', intensity: 0.6 });
    }
  }
});
for (let k = 0; k < 49; k += 7) {
  let f = (k * 24 + 6 * 98 + 36 - S + 1176 * 2) % 1176;
  cues.push({
    t: +(f * FR).toFixed(2),
    label: 'IGNIS',
    kind: 'hit',
    intensity: 0.9,
    note: 'сжигают каждый седьмой лист',
  });
}
cues.sort((a, b) => a.t - b.t);
fs.writeFileSync(
  process.argv[2],
  JSON.stringify({ version: 1, duration_s: 58.8, fps: 20, video: 'machina-imperii (цикл 58,8 с)', cues }, null, 1)
);
console.log(
  cues
    .filter(c => c.label == 'IGNIS')
    .map(c => c.t)
    .join(' ')
);
console.log(hero.map(([i, a]) => a + ' ' + names[i]).join(' | '));
