// Развёртки, сечения, фокусы, сетчатка, адрес.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { enumerateNets, foldError, foldSign, newDoors, netWorld } from '../src/core/nets.js';
import { hyperbox, glome, solidPolytope, bodyVolume4, spherocylinder } from '../src/core/tetmesh.js';
import { sliceBodies, sliceVolume } from '../src/core/slice.js';
import { TRICKS, kauffmanF, isUnknotPoly } from '../src/core/tricks.js';
import { computeRetina, sceneTesseract, camAlongW, villaVisibility } from '../src/core/retina.js';
import { house4, nearBodies } from '../src/core/house4.js';
import { collide4 } from '../src/core/body4.js';
import { encodeState, decodeState } from '../src/ui/state.js';

const E0 = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];

test('развёртки: 11 у куба, 261 у тессеракта, без перекрытий; сложенные совпадают с политопом', () => {
  const cube = enumerateNets('cube');
  assert.equal(cube.trees, 384); assert.equal(cube.nets.length, 11); assert.equal(cube.overlaps, 0);
  const tess = enumerateNets('tesseract');
  assert.equal(tess.trees, 82944); assert.equal(tess.nets.length, 261); assert.equal(tess.overlaps, 0);
  const s = foldSign(tess.Wd);
  for (const n of tess.nets) assert.ok(foldError(tess.Wd, n.tree, s) < 1e-9);
  for (const n of cube.nets) assert.ok(foldError(cube.Wd, n.tree, foldSign(cube.Wd)) < 1e-9);
  // новые двери — все смежные пары вне дерева
  assert.equal(newDoors(tess.Wd, tess.nets[0].tree).length, 24 - 7);
  // сохранённая таблица совпадает с перечислением
  const saved = JSON.parse(fs.readFileSync(new URL('../src/data/nets.json', import.meta.url), 'utf8'));
  assert.equal(saved.tesseract.nets.length, 261); assert.equal(saved.cube.nets.length, 11);
  assert.equal(saved.tesseract.nets.filter((n) => n.cross).length, 1);
  for (const n of saved.tesseract.nets) assert.ok(foldError(netWorld('tesseract'), n.tree, s) < 1e-9);
});

test('срезы: гиперкуб — куб объёма 8; глом — шар √(R²−w²); интеграл срезов = 4D-объём тела', () => {
  const box = hyperbox([-1, -1, -1, -1], [1, 1, 1, 1]);
  for (const w of [-0.9, 0, 0.37]) assert.ok(Math.abs(sliceVolume(sliceBodies([box], [0, 0, 0, w], E0)) - 8) < 1e-9);
  const g = glome([0, 0, 0, 0], 1, null, [12, 24, 24]);
  for (const w of [0, 0.4, 0.8]) {
    const sl = sliceBodies([g], [0, 0, 0, w], E0);
    let m = 0; for (let i = 0; i < sl.count; i++) m = Math.max(m, Math.hypot(sl.pos[i * 3], sl.pos[i * 3 + 1], sl.pos[i * 3 + 2]));
    assert.ok(Math.abs(m - Math.sqrt(1 - w * w)) < 0.01, 'радиус среза ' + m);
  }
  for (const body of [box, g, solidPolytope('24-cell', [0, 0, 0, 0], 1), spherocylinder([0, 0, 0, 0], 0.8, 0.5)]) {
    const V4 = bodyVolume4(body);
    let I = 0; const n = 400;
    let lo = Infinity, hi = -Infinity;
    for (let i = 3; i < body.tets.length; i += 4) { lo = Math.min(lo, body.tets[i]); hi = Math.max(hi, body.tets[i]); }
    for (let i = 0; i < n; i++) { const w = lo + (i + 0.5) * (hi - lo) / n; I += sliceVolume(sliceBodies([body], [0, 0, 0, w], E0)) * (hi - lo) / n; }
    assert.ok(Math.abs(I - V4) / V4 < 1e-3, 'интеграл ' + I + ' против ' + V4);
  }
  // поворот гиперплоскости на 90° (вперёд ↔ ана) открывает проём там, где была стена
  const H = house4();
  const P = [2, 1.6, 2, 0.6];
  const blocked = (dir) => {
    for (let s = 0.05; s < 2.5; s += 0.01) {
      const q = P.map((x, k) => x + dir[k] * s);
      if (H.colliders.some((c) => q[1] >= c.lo[1] && q[1] <= c.hi[1] && [0, 2, 3].every((k) => q[k] >= c.lo[k] && q[k] <= c.hi[k]))) return true;
    }
    return false;
  };
  const fwd = [0, 0, -1, 0], ana = [0, 0, 0, 1];
  const rot = (a) => fwd.map((x, k) => Math.cos(a) * x + Math.sin(a) * ana[k]);
  assert.equal(blocked(rot(0)), true, 'впереди стена');
  assert.equal(blocked(rot(-Math.PI / 2)), false, 'после поворота на 90° впереди проём');
});

test('дом из гиперкомнат: стены держат, проём пропускает', () => {
  const H = house4();
  // упор в наружную стену x = 4
  const p = collide4([3.85, 1.6, 2, 2], H.colliders);
  assert.ok(p[0] < 4 - 0.1 - 0.29, 'упор: ' + p[0]);
  // в проёме между комнатами x>0 и x<0 (стена x = 0, проём у z = 2, w = 2) — проход свободен
  const q = collide4([0, 1.6, 2, 2], H.colliders);
  assert.ok(Math.abs(q[0]) < 1e-9 && Math.abs(q[2] - 2) < 1e-9);
});

test('фокусы: все проверки', () => {
  for (const T of TRICKS) {
    if (!T.check) continue;
    const r = T.key === 'pass'
      ? T.check((t) => { const s = sliceBodies(T.bodies(t), [0, 0, 0, 0], E0); let m = 0; for (let i = 0; i < s.count; i++) m = Math.max(m, Math.hypot(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2])); return m; })
      : T.check();
    assert.ok(r.ok, T.key + ': ' + r.text);
  }
  // многочлен Кауфмана: трилистник ≠ 1, его зеркало — с обратными степенями
  const tre = Array.from({ length: 200 }, (_, i) => { const s = (i / 200) * 2 * Math.PI; return [Math.sin(s) + 2 * Math.sin(2 * s), Math.cos(s) - 2 * Math.cos(2 * s), -Math.sin(3 * s), 0]; });
  const f = kauffmanF(tre), fm = kauffmanF(tre.map((p) => [p[0], p[1], -p[2], 0]));
  assert.ok(!isUnknotPoly(f));
  for (const [e, c] of f) assert.equal(fm.get(-e), c);
});

test('сетчатка: тессеракт строго вдоль w — один куб; все комнаты и вещи дома видны', () => {
  const N = 24;
  const r = computeRetina(sceneTesseract(), camAlongW(4, 0.9), N);
  const colors = new Set();
  let hits = 0, bbox = [N, N, N, -1, -1, -1];
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = i + N * (j + N * k);
    if (r.id[o] < 0) continue;
    hits++; colors.add(r.rgba.slice(o * 4, o * 4 + 3).join());
    bbox = [Math.min(bbox[0], i), Math.min(bbox[1], j), Math.min(bbox[2], k), Math.max(bbox[3], i), Math.max(bbox[4], j), Math.max(bbox[5], k)];
  }
  assert.equal(colors.size, 1, 'видна одна ячейка');
  const side = bbox[3] - bbox[0] + 1;
  assert.equal(bbox[4] - bbox[1] + 1, side); assert.equal(bbox[5] - bbox[2] + 1, side);
  assert.equal(hits, side ** 3, 'сплошной куб');
  const v = villaVisibility(32);
  assert.ok(v.ok, v.visible + ' из ' + v.total);
});

test('адрес: состояние → адрес → состояние на 500 случайных опытах', () => {
  let seed = 3;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const modes = ['about', 'nets', 'outside', 'inside', 'slice', 'tricks', 'eye'];
  for (let i = 0; i < 500; i++) {
    const st = { a: Math.round((rnd() * 20 - 10) * 1e5) / 1e5, b: rnd() > 0.5, c: ['E', 'W', 'N', 'S'][Math.floor(rnd() * 4)], m: Math.floor(rnd() * 100), lo: rnd() > 0.5 ? 1 : 0, h: [1, 2, 3].map(() => Math.round(rnd() * 100) / 100).join('_') };
    const mode = modes[Math.floor(rnd() * modes.length)];
    const d = decodeState(encodeState(mode, st));
    assert.equal(d.mode, mode);
    assert.equal(d.st.a, st.a); assert.equal(d.st.b, st.b ? 1 : 0); assert.equal(d.st.c, st.c); assert.equal(d.st.m, st.m); assert.equal(d.st.h, st.h);
  }
});

test('срез замкнут и нормали наружу: каждое ребро сетки среза глома — у двух треугольников', () => {
  const g = glome([0, 0, 0, 0], 1, null, [10, 18, 18]);
  for (const w of [0, 0.5]) {
    const sl = sliceBodies([g], [0, 0, 0, w], E0);
    const key = (i) => [0, 1, 2].map((k) => Math.round(sl.pos[i * 3 + k] * 1e6)).join(',');
    const edges = new Map();
    let outward = 0, counted = 0;
    for (let t = 0; t < sl.count; t += 3) {
      const ks = [key(t), key(t + 1), key(t + 2)];
      if (ks[0] === ks[1] || ks[1] === ks[2] || ks[0] === ks[2]) continue; // вырожденные (срез по вершине)
      counted++;
      for (let e = 0; e < 3; e++) { const a = ks[e], b = ks[(e + 1) % 3], k = a < b ? a + '|' + b : b + '|' + a; edges.set(k, (edges.get(k) || 0) + 1); }
      const c = [0, 1, 2].map((k) => (sl.pos[t * 3 + k] + sl.pos[t * 3 + 3 + k] + sl.pos[t * 3 + 6 + k]) / 3);
      if (c[0] * sl.nrm[t * 3] + c[1] * sl.nrm[t * 3 + 1] + c[2] * sl.nrm[t * 3 + 2] > 0) outward++;
    }
    const bad = [...edges.values()].filter((n) => n !== 2).length;
    assert.equal(bad, 0, 'рёбер не у двух треугольников: ' + bad);
    assert.ok(outward / counted > 0.999, 'нормали наружу: ' + outward + ' из ' + counted);
  }
});
