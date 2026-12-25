// Просмотр отдельных предметов без запекания: node dev/piece.mjs комната:тип[:поле=значение…] … [папка]
// Предмет собирается построителем своей комнаты (src/rooms/*.js) и показывается с простым светом в цветах материалов.
// Пример: node dev/piece.mjs living:sofa study:sofa:tuft=1 library:wing:type=wing token:boat /tmp/p
// (token:… — вещь дворца памяти)
import { build } from 'esbuild';
import fs from 'node:fs';
import { launch } from './browser.mjs';
const args = process.argv.slice(2),
  out = args.length && !args[args.length - 1].includes(':') ? args.pop() : '/tmp/piece';
fs.mkdirSync(out, { recursive: true });
const entry = `
import * as THREE from 'three';
import { Mesher } from './src/build/mesher.js';
import { MATERIALS } from './src/core/materials.js';
import { ROOMS } from './src/rooms/index.js';
import { tokenMesh } from './src/build/tokens.js';
window.piece = (room, type, opts, yaw, pitch) => {
  let batches, tris = 0;
  if (room === 'token') { batches = tokenMesh(type); }
  else {
    const r = ROOMS.find(q => q.zone === room || q.id === room) || ROOMS.find(q => q.build && q.build[type]);
    const M = new Mesher(); M.tess = 0.06;
    const it = Object.assign({ type, w: 1, d: 1, h: 1 }, (r.items || []).find(i => i.type === type) || {}, opts);
    M.in('x', 'y', () => r.build[type](M, it));
    batches = M.finish().batches;
  }
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a241f);
  const g = new THREE.Group(); scene.add(g);
  for (const b of batches) {
    tris += b.idx.length / 3;
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
    q.setIndex(new THREE.BufferAttribute(b.idx, 1));
    const m = MATERIALS[b.mat] || {};
    g.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: new THREE.Color(m.color ?? 0xff00ff).convertSRGBToLinear(), roughness: m.rough ?? 0.8, metalness: m.metal || 0, side: m.double && room !== 'token' ? THREE.DoubleSide : m.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!m.opacity, opacity: m.opacity || 1 })));
  }
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2;
  { const f = new THREE.DirectionalLight(0xe8e4dc, 0.5); f.position.set(0, 3, 0.5); scene.add(f); const b = new THREE.DirectionalLight(0x6a5848, 0.3); b.position.set(0, -2, 0); scene.add(b); }
  for (const [col, k, x, y, z] of [[0xfff0dc, 1.6, -1.3, 2.1, 2.2], [0xc9d6ff, 0.45, 2.2, 0.4, 1.2], [0xfff6ea, 0.8, 0.6, 1.6, -2.6]]) { const l = new THREE.DirectionalLight(col, k); l.position.set(x, y, z); scene.add(l); }
  const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.01, 100), d = R / Math.tan(16 * Math.PI / 180) * 1.1;
  cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * d, c.y + Math.sin(pitch) * d, c.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(c);
  const R3 = new THREE.WebGLRenderer({ antialias: true }); R3.setSize(innerWidth, innerHeight); R3.outputEncoding = THREE.sRGBEncoding; document.body.appendChild(R3.domElement);
  R3.render(scene, cam);
  return tris;
};`;
fs.writeFileSync('/tmp/piece-entry.js', entry.replace(/\.\/src\//g, process.cwd() + '/src/'));
const js = (
  await build({
    entryPoints: ['/tmp/piece-entry.js'],
    bundle: true,
    write: false,
    format: 'iife',
    logLevel: 'error',
    alias: { three: process.cwd() + '/src/vendor/three.module.js' },
  })
).outputFiles[0].text;
const { browser } = await launch(),
  page = await (await browser.newContext({ viewport: { width: 640, height: 480 } })).newPage();
page.on('pageerror', e => console.log('ошибка:', e.message));
for (const a of args) {
  const [room, type, ...kv] = a.split(':'),
    opts = Object.fromEntries(kv.map(s => s.split('=')).map(([k, v]) => [k, isNaN(+v) ? v : +v]));
  for (const [k, yaw, pitch] of [
    ['a', 0.5, 0.25],
    ['b', -0.9, 0.45],
  ]) {
    await page.setContent('<body style="margin:0"></body>');
    await page.addScriptTag({ content: js });
    const tris = await page.evaluate(
      ([room, type, opts, yaw, pitch]) => window.piece(room, type, opts, yaw, pitch),
      [room, type, opts, yaw, pitch]
    );
    await page.screenshot({ path: `${out}/${a.replace(/[:=]/g, '_')}-${k}.jpg`, type: 'jpeg', quality: 85 });
    if (k === 'a') console.log(a, tris, 'треуг.');
  }
}
await browser.close();
