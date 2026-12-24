// Снимки для режима без WebGL: src/stills/<точка>.jpg, 640 × 360. После них — npm run build.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const v = [
  'court',
  'portico',
  'foyer',
  'living',
  'library',
  'landing',
  'study',
  'bedroom',
  'dressing',
  'attic',
  'balcony-garden',
  'bath',
  'dining',
  'kitchen',
  'gallery',
  'terrace',
  'garden',
  'side',
];
execFileSync(
  'node',
  ['dev/shots.mjs', '/tmp/villa-stills', v.join(), 'day', '1280x720', 'high', 'date=2026-09-19&sky=clear'],
  { stdio: 'inherit' }
);
fs.mkdirSync('src/stills', { recursive: true });
execFileSync('python3', [
  '-c',
  `from PIL import Image\nfor n in ${JSON.stringify(v)}: Image.open('/tmp/villa-stills/'+n+'.jpg').resize((640,360),Image.LANCZOS).save('src/stills/'+n+'.jpg',quality=72,optimize=True)`,
]);
