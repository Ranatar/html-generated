// Прогоны автоматических строителей для балансировки.
// node dev/bots.mjs [партий] [первое зерно] [строители через запятую]
import ark from '../test/load.mjs';

const n = +(process.argv[2] || 40);
const first = +(process.argv[3] || 1);
const kinds = (process.argv[4] || Object.keys(ark.Bots.KINDS).join()).split(',');
const share = v => Math.round((v / n) * 100) + ' %';
for (const kind of kinds) {
  const finals = {};
  let closed = 0;
  let alive = 0;
  let stops = 0;
  for (let i = 0; i < n; i++) {
    const r = ark.Bots.play(first + i, kind);
    finals[r.final] = (finals[r.final] || 0) + 1;
    closed += r.closed ? 1 : 0;
    alive += r.alive ? 1 : 0;
    stops += r.stops;
  }
  const ends = Object.entries(finals)
    .sort((a, b) => b[1] - a[1])
    .map(e => e.join(' '))
    .join(', ');
  console.log(
    `${kind}: закрыл ${share(closed)}, пережил воду ${share(alive)}, остановок ${Math.round(stops / n)}; ${ends}`
  );
}
