// Живые предметы кабинета: фигуры на доске и лист в пишущей машинке.
import * as THREE from 'three';
import { lightRecord, shadeLight } from './lightattrs.js';
import { chessman, cellAt, cellUnder, CELL } from '../build/chessmen.js';
import { world, itemById } from '../rooms/actions.js';
import { folio } from './textures/books.js';
import { pageY } from '../rooms/library.js';
const TOP = 0.7212;
/** Запечённый свет ближайшей к точке p вершины обстановки: предмет без своего запекания берёт его за основу. */
function lightAt(engine, p, mats, zone = 'study') {
  let best = 9,
    L = null;
  for (const m of engine.scene.children) {
    if (
      !m.userData ||
      m.userData.zone !== zone ||
      m.userData.layer !== 'items' ||
      !mats.some(k => m.name.endsWith('|' + k))
    )
      continue;
    const a = m.geometry.attributes.position,
      N = m.geometry.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      if (N.getY(i) < 0.8) continue;
      const d = Math.hypot(a.getX(i) - p[0], a.getY(i) - p[1], a.getZ(i) - p[2]);
      if (d < best) {
        best = d;
        L = lightRecord(m.geometry, i);
      }
    }
  }
  return L || [120, 128, 60, 0, 60, 60, 60, 60, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
}
/** Разложить основу по вершинам: светлее к окну и кверху, темнее у подножия. toWindow — направление на окно в местных осях. */
function shade(g, L, toWindow, y1 = 0) {
  const N = g.attributes.normal,
    P = g.attributes.position;
  shadeLight(g, L, i =>
    Math.sqrt(
      (0.34 + 0.34 * (N.getY(i) * 0.5 + 0.5) + 0.62 * Math.max(0, N.getX(i) * toWindow[0] + N.getZ(i) * toWindow[1])) *
        (y1 ? 0.55 + 0.45 * Math.min(1, P.getY(i) / y1) : 1)
    )
  );
}
export const COLS = 34,
  LINE = 0.0088;
/** Разбить текст на строки листа по COLS знаков. */
export function wrapText(text, cols = COLS) {
  const out = [];
  for (const p of text.split('\n')) {
    let s = '';
    for (const w of p.split(/(?<= )/)) {
      if (s.length + w.trimEnd().length > cols && s) {
        out.push(s.trimEnd());
        s = '';
      }
      s += w;
      while (s.length > cols && s.trimEnd().length > cols) {
        out.push(s.slice(0, cols));
        s = s.slice(cols);
      }
    }
    out.push(s);
  }
  return out;
}

export class Games {
  constructor(engine) {
    this.E = engine;
    this.anim = [];
    const it = itemById('study-chess'),
      g = (this.board = new THREE.Group());
    g.position.set(...world('study-chess', [0, 0, 0]));
    g.rotation.y = it.ry || 0;
    engine.scene.add(g);
    const L = lightAt(engine, world('study-chess', [0, TOP, 0]), ['oak', 'ebony']);
    this.geo = {};
    for (let t = 1; t <= 6; t++) {
      const b = chessman(t),
        q = new THREE.BufferGeometry(),
        n = b.pos.length / 3;
      q.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
      q.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
      q.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
      void n;
      q.setIndex(new THREE.BufferAttribute(b.idx, 1));
      shade(q, L, [0.95, 0.3], 0.03);
      this.geo[t] = q;
      const w = (this.geo[-t] = q.clone());
      shade(w, L, [-0.95, -0.3], 0.03);
    }
    this.men = new Map();
    this.marks = [];
    const tone = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
    this.tone = {
      sel: tone(0xe08a4a, 0.85),
      to: tone(0x7fb06a, 0.75),
      last: tone(0xc9a24a, 0.5),
      check: tone(0xc8452f, 0.8),
    };
    this.cell = new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96);
    this.cell.rotateX(-Math.PI / 2);
    // лист: полоса над валиком, текст — холст
    const c = (this.canvas = document.createElement('canvas'));
    c.width = 640;
    c.height = 880;
    this.tex = new THREE.CanvasTexture(c);
    this.tex.encoding = THREE.sRGBEncoding;
    this.tex.anisotropy = 4;
    const p = (this.sheet = new THREE.Group()),
      base = itemById('study-typist');
    p.position.set(...world('study-typist', [0, 0, 0]));
    p.rotation.y = base.ry;
    engine.scene.add(p);
    this.buildLeaf();
    this.paper = null;
    this.lit = lightAt(engine, world('study-typist', [0, 0.72, 0.1]), ['oak', 'paper']);
    this.type('');
  }
  put(b) {
    for (const m of this.men.values()) this.board.remove(m);
    this.men.clear();
    this.anim = [];
    for (let i = 0; i < 64; i++) if (b[i]) this.add(i, b[i]);
    this.E.renderer.shadowMap.needsUpdate = true;
  }
  add(i, v) {
    const m = new THREE.Mesh(this.geo[v], this.E.material(v > 0 ? 'chessLight' : 'chessDark', 'study', false)),
      [x, z] = cellAt(i);
    m.position.set(x, TOP, z);
    m.rotation.y = v > 0 ? 0 : Math.PI;
    m.castShadow = m.receiveShadow = true;
    m.scale.setScalar(1.12);
    this.board.add(m);
    this.men.set(i, m);
  }
  /** Показать ход: фигура переносится по дуге, взятая исчезает. next — доска после хода. */
  move(m, next) {
    const go = (from, to) => {
      const q = this.men.get(from),
        old = this.men.get(to);
      if (!q) return;
      if (old) this.board.remove(old);
      this.men.delete(from);
      this.men.set(to, q);
      const [x1, z1] = cellAt(to);
      this.anim.push({
        m: q,
        t: 0,
        a: [q.position.x, q.position.z],
        b: [x1, z1],
        done: () => {
          for (let i = 0; i < 64; i++) {
            const have = this.men.get(i);
            if (!next[i] && have && !this.anim.some(k => k.m === have)) {
              this.board.remove(have);
              this.men.delete(i);
            }
          }
          if (m.promo) {
            this.board.remove(q);
            this.men.delete(to);
            this.add(to, next[to]);
          }
        },
      });
    };
    go(m.from, m.to);
    if (Math.abs(next[m.to]) === 6 && Math.abs(m.to - m.from) === 2)
      m.to > m.from ? go(m.to + 1, m.to - 1) : go(m.to - 2, m.to + 1);
  }
  paint({ sel = -1, to = [], last = [], check = -1 } = {}) {
    for (const m of this.marks) this.board.remove(m);
    this.marks = [];
    const add = (i, t) => {
      const m = new THREE.Mesh(this.cell, this.tone[t]),
        [x, z] = cellAt(i);
      m.position.set(x, TOP + 0.0006, z);
      m.renderOrder = 1;
      this.board.add(m);
      this.marks.push(m);
    };
    last.forEach(i => add(i, 'last'));
    if (check >= 0) add(check, 'check');
    if (sel >= 0) add(sel, 'sel');
    to.forEach(i => add(i, 'to'));
  }
  /** Клетка под точкой экрана: сперва сами фигуры, затем доска. */
  pick(x, y) {
    const r = this.E.ray(x, y),
      g = this.board,
      c = Math.cos(-g.rotation.y),
      s = Math.sin(-g.rotation.y),
      loc = p => [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]],
      o = loc([r.o[0] - g.position.x, r.o[1] - g.position.y, r.o[2] - g.position.z]),
      d = loc(r.d);
    let best = -1,
      bt = 9;
    for (const [i, m] of this.men) {
      const p = [m.position.x, TOP + 0.03, m.position.z],
        q = p.map((v, k) => v - o[k]),
        t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
      if (t < bt && Math.hypot(q[0] - d[0] * t, (q[1] - d[1] * t) * 0.6, q[2] - d[2] * t) < 0.018) {
        bt = t;
        best = i;
      }
    }
    const t = (TOP - o[1]) / d[1];
    if (best < 0 && t > 0 && t < 3) best = cellUnder(o[0] + d[0] * t, o[2] + d[2] * t);
    return best;
  }
  /** Напечатанный текст: лист выезжает из-за валика строка за строкой. */
  type(text) {
    // ниже текста посетителя — строка Нины (this.reply): через пустую строку, чуть бледнее, литера «Т» выше остальных
    const R = this.reply ? wrapText(this.reply) : [],
      L0 = wrapText(text),
      L = R.length ? [...L0, '', ...R] : L0,
      own = L0.length,
      c = this.canvas,
      x = c.getContext('2d'),
      px = c.width / 0.21,
      top = 0.02,
      now = top + L.length * LINE,
      H = 880 / px,
      scroll = Math.max(0, now + 0.02 - H);
    x.fillStyle = '#d9cfb6';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#120e0b';
    x.font = `bold ${LINE * px * 0.95}px "Courier New", Courier, monospace`;
    x.textBaseline = 'alphabetic';
    L.forEach((s, i) => {
      const nina = i > own;
      x.fillStyle = nina ? '#2c2a3a' : '#120e0b';
      [...s].forEach((ch, k) => {
        const j = Math.sin(i * 91 + k * 37) * 0.7 - (nina && ch === 'Т' ? LINE * px * 0.12 : 0);
        x.globalAlpha = nina ? 0.72 + 0.1 * Math.sin(k * 5) : 0.9 + 0.1 * Math.sin(i * 13 + k * 7);
        x.fillText(ch, 0.014 * px + k * 0.0054 * px, (top + (i + 0.8) * LINE - scroll) * px + j);
      });
    });
    x.globalAlpha = 1;
    x.fillStyle = '#120e0b';
    this.tex.needsUpdate = true;
    const shown = Math.min(0.24, now + 0.004),
      n = 10,
      pos = [],
      uv = [],
      idx = [],
      end = now - scroll;
    for (let i = 0; i <= n; i++) {
      const h = (shown * i) / n,
        y = 0.875 + h,
        z = -0.1 - 0.9 * h * h;
      for (const s of [0, 1]) {
        pos.push((s - 0.5) * 0.21, y, z);
        uv.push(s, 1 - Math.max(0, end - h) / H);
      }
      if (i < n) {
        const q = i * 2;
        idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    shade(g, this.lit, [0, 0.55]);
    if (this.paper) {
      this.paper.geometry.dispose();
      this.paper.geometry = g;
      return;
    }
    const m = this.E.material('paper', 'study', false, null, 'sheet');
    m.map = this.tex;
    m.color.set(0xffffff);
    m.side = THREE.DoubleSide;
    m.needsUpdate = true;
    this.paper = new THREE.Mesh(g, m);
    this.paper.frustumCulled = false;
    this.sheet.add(this.paper);
  }
  /** Перелистываемый лист фолианта: в системе книги на пюпитре, ось — корешок. */
  buildLeaf() {
    const it = itemById('library-lectern'),
      a = new THREE.Group(),
      b = new THREE.Group(),
      c = new THREE.Group();
    a.position.set(...world('library-lectern', [0, 1.02, 0]));
    a.rotation.y = it.ry || 0;
    b.rotation.x = 0.42;
    c.position.set(0, 0.026, -0.01);
    a.add(b);
    b.add(c);
    this.E.scene.add(a);
    const nu = 12,
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nu + 1) * 2 * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((nu + 1) * 2 * 3).fill(0.5), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((nu + 1) * 2 * 2), 2));
    const idx = [];
    for (let i = 0; i < nu; i++) {
      const q = i * 2;
      idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
    }
    g.setIndex(idx);
    shade(g, lightAt(this.E, world('library-lectern', [0, 1.06, 0]), ['folio', 'paper'], 'library'), [0, 1]);
    const m = this.E.material('paper', 'library', false, null, 'leaf');
    m.side = THREE.DoubleSide;
    this.leaf = new THREE.Mesh(g, m);
    this.leaf.visible = false;
    this.leaf.frustumCulled = false;
    c.add(this.leaf);
    this.flip = null;
    this.spread = 0;
  }
  /** Перевернуть: dir = 1 — вперёд, −1 — назад; текст сменится, когда лист встанет вертикально. */
  turn(dir, spread) {
    if (this.flip) this.setSpread(this.flip.to);
    this.flip = { t: 0, dir, to: spread, swapped: false };
    this.leaf.visible = true;
  }
  setSpread(n) {
    const t = this.E.textures('folio').map;
    folio(t.image, n);
    t.needsUpdate = true;
    this.spread = n;
  }
  stepLeaf(dt) {
    const f = this.flip;
    if (!f) return false;
    f.t = Math.min(1, f.t + dt / 0.7);
    const k = f.t * f.t * (3 - 2 * f.t),
      w = 0.26,
      d = 0.36,
      P = this.leaf.geometry.attributes.position,
      nu = 12;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        ang = Math.PI * (f.dir > 0 ? k : 1 - k) - 0.55 * Math.sin(Math.PI * k) * u * f.dir,
        rho = u * w;
      for (const s of [0, 1]) {
        const j = i * 2 + s;
        P.setXYZ(
          j,
          Math.cos(ang) * rho,
          pageY(0) + 0.002 + Math.sin(ang) * rho + (1 - Math.sin(Math.PI * k)) * pageY(u),
          d / 2 - s * d
        );
      }
    }
    P.needsUpdate = true;
    this.leaf.geometry.computeVertexNormals();
    if (!f.swapped && f.t >= 0.5) {
      f.swapped = true;
      this.setSpread(f.to);
    }
    if (f.t >= 1) {
      this.flip = null;
      this.leaf.visible = false;
    }
    return true;
  }
  step(dt) {
    const leaf = this.stepLeaf(dt);
    if (!this.anim.length) return leaf;
    for (const a of [...this.anim]) {
      a.t = Math.min(1, a.t + dt / 0.42);
      const k = a.t * a.t * (3 - 2 * a.t);
      a.m.position.set(
        a.a[0] + (a.b[0] - a.a[0]) * k,
        TOP + 0.07 * Math.sin(Math.PI * k),
        a.a[1] + (a.b[1] - a.a[1]) * k
      );
      if (a.t >= 1) {
        a.m.position.y = TOP;
        this.anim.splice(this.anim.indexOf(a), 1);
        a.done();
        this.E.renderer.shadowMap.needsUpdate = true;
      }
    }
    return true;
  }
}
