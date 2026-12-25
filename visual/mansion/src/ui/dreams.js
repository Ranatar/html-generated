// Сон: лечь на кровать, уснуть, увидеть сон — картину, которая медленно проступает, и строки по одной. Проснуться утром.
import { pickDream, EMPTY } from '../story/dreams.js';
import { season as seasonOf } from '../core/weather.js';
import { play as playMusic, RANK } from './music.js';
const seeded = s => () => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};
const PAL = {
  stairs: ['#140e0a', '#3b2a1c', '#c9a46a'],
  piano: ['#0b0a0e', '#2b2230', '#e8dcc2'],
  sky: ['#05070f', '#16213d', '#dfe6ff'],
  keys: ['#0d0b09', '#3a3129', '#e8e0cc'],
  road: ['#1a1612', '#5a5042', '#d6c7a6'],
  chess: ['#0c0c0c', '#3c3630', '#efe6d2'],
  window: ['#0b0d12', '#2a3140', '#bcc8d8'],
  snow: ['#0b0e14', '#2e3746', '#f2f5fa'],
  fog: ['#2c2f33', '#6e737a', '#c9ccd0'],
  sea: ['#0a1420', '#2a4a62', '#e9dcc0'],
  field: ['#1b1406', '#7a5a18', '#f2c84a'],
  corridor: ['#0c0b0a', '#36302a', '#cfc4b0'],
};
/** Картина сна: тёмная, мягкая, медленно дышит. t — секунды. */
function paint(x, W, H, scene, t, seed) {
  const [a, b, c] = PAL[scene] || PAL.fog,
    r = seeded(seed),
    g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const glow = (px, py, rad, col, al) => {
    const q = x.createRadialGradient(px, py, 0, px, py, rad);
    q.addColorStop(0, col);
    q.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = al;
    x.fillStyle = q;
    x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    x.globalAlpha = 1;
  };
  const drift = Math.sin(t * 0.13) * 12;
  x.strokeStyle = c;
  x.fillStyle = c;
  x.lineWidth = 2;
  if (scene === 'stairs') {
    for (let i = 0; i < 14; i++) {
      const y = H * 0.9 - i * H * 0.055,
        w = W * (0.7 - i * 0.04);
      x.globalAlpha = 0.12 + i * 0.02;
      x.fillRect(W / 2 - w / 2 + drift, y, w, 6);
    }
    glow(W / 2 + drift, H * 0.28, H * 0.2, c, 0.55);
  }
  if (scene === 'piano') {
    x.globalAlpha = 0.25;
    for (let i = 0; i < 36; i++) x.fillRect(W * 0.1 + i * W * 0.022, H * 0.62, W * 0.018, H * 0.2);
    x.globalAlpha = 0.6;
    x.fillStyle = a;
    for (let i = 0; i < 36; i++)
      if ([1, 3, 6, 8, 10].includes(i % 12))
        x.fillRect(W * 0.1 + i * W * 0.022 + W * 0.011, H * 0.62, W * 0.012, H * 0.12);
    x.fillStyle = c;
    for (let i = 0; i < 12; i++) {
      const k = (t * 0.5 + i * 0.7) % 6;
      glow(W * (0.2 + 0.05 * i), H * 0.55 - k * 30, 30, c, Math.max(0, 0.4 - k * 0.07));
    }
  }
  if (scene === 'sky' || scene === 'snow') {
    for (let i = 0; i < 260; i++) {
      const px = r() * W,
        py = r() * H,
        s = r() * 2 + 0.4;
      x.globalAlpha = 0.25 + 0.6 * r() * (0.6 + 0.4 * Math.sin(t * 2 + i));
      if (scene === 'snow') {
        x.beginPath();
        x.arc(px + Math.sin(t * 0.4 + i) * 10, (py + t * 18 * (0.5 + s)) % H, s * 1.6, 0, 7);
        x.fill();
      } else x.fillRect(px, py, s, s);
    }
    x.globalAlpha = 1;
    if (scene === 'sky') glow(W * 0.7, H * 0.22, 40, '#ffe9b0', 0.8);
  }
  if (scene === 'keys') {
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 10 - row; i++) {
        const px = W * 0.2 + i * W * 0.062 + row * W * 0.03,
          py = H * 0.45 + row * H * 0.1;
        x.globalAlpha = 0.3;
        x.beginPath();
        x.arc(px, py, W * 0.024, 0, 7);
        x.stroke();
        if ((i + row * 3 + Math.floor(t)) % 11 === 0) glow(px, py, 40, c, 0.6);
      }
  }
  if (scene === 'road') {
    x.globalAlpha = 0.35;
    x.beginPath();
    x.moveTo(W * 0.1, H);
    x.lineTo(W * 0.48, H * 0.55);
    x.lineTo(W * 0.52, H * 0.55);
    x.lineTo(W * 0.9, H);
    x.fill();
    x.globalAlpha = 0.25;
    x.beginPath();
    x.moveTo(0, H * 0.55);
    for (let i = 0; i <= 10; i++) x.lineTo((i * W) / 10, H * (0.5 - 0.08 * Math.abs(Math.sin(i * 1.7 + 0.3))));
    x.lineTo(W, H * 0.55);
    x.fill();
  }
  if (scene === 'chess') {
    const s = W * 0.07;
    for (let i = -8; i < 8; i++)
      for (let j = 0; j < 6; j++)
        if ((i + j) % 2 === 0) {
          const p = 1 + j * 0.25;
          x.globalAlpha = 0.08 + j * 0.03;
          x.fillRect(W / 2 + i * s * p + drift, H * 0.5 + j * j * 9 + j * 20, s * p, 10 + j * 7);
        }
    glow(W / 2, H * 0.45, 60, c, 0.5);
  }
  if (scene === 'window') {
    x.globalAlpha = 0.4;
    x.strokeRect(W * 0.38, H * 0.25, W * 0.24, H * 0.45);
    x.beginPath();
    x.moveTo(W / 2, H * 0.25);
    x.lineTo(W / 2, H * 0.7);
    x.moveTo(W * 0.38, H * 0.47);
    x.lineTo(W * 0.62, H * 0.47);
    x.stroke();
    x.globalAlpha = 0.25;
    x.strokeRect(W * 0.44, H * 0.36, W * 0.12, H * 0.22);
    glow(W / 2, H * 0.47, 90, c, 0.25);
  }
  if (scene === 'sea') {
    for (let i = 0; i < 22; i++) {
      const y = H * 0.55 + i * i * 0.9;
      x.globalAlpha = 0.06 + i * 0.01;
      x.beginPath();
      for (let k = 0; k <= 40; k++) x.lineTo((k * W) / 40, y + Math.sin(k * 0.6 + t * 0.7 + i) * (2 + i * 0.4));
      x.stroke();
    }
    glow(W * 0.5, H * 0.5, H * 0.3, c, 0.35);
  }
  if (scene === 'field') {
    for (let i = 0; i < 180; i++) {
      const px = r() * W,
        py = H * 0.6 + r() * H * 0.4,
        s = 3 + (py - H * 0.6) * 0.06;
      x.globalAlpha = 0.35;
      x.beginPath();
      x.arc(px + Math.sin(t + i) * 3, py, s, 0, 7);
      x.fill();
    }
    x.globalAlpha = 0.3;
    x.fillRect(0, H * 0.5 + drift * 0.3, W, 8);
  }
  if (scene === 'corridor') {
    x.globalAlpha = 0.25;
    for (let i = 1; i < 9; i++) {
      const k = i / 9,
        w = W * (1 - k * 0.85),
        h = H * (1 - k * 0.8);
      x.strokeRect(W / 2 - w / 2, H / 2 - h / 2, w, h);
    }
    glow(W / 2, H / 2, 50, c, 0.6);
  }
  if (scene === 'fog') {
    for (let i = 0; i < 14; i++) {
      x.globalAlpha = 0.08;
      x.beginPath();
      x.ellipse(
        W * (0.5 + 0.4 * Math.sin(i * 2.1 + t * 0.05)),
        H * (0.4 + 0.3 * Math.sin(i * 1.3)),
        W * 0.4,
        H * 0.12,
        0,
        0,
        7
      );
      x.fill();
    }
  }
  x.globalAlpha = 1;
  const v = x.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.85)');
  x.fillStyle = v;
  x.fillRect(0, 0, W, H);
}
export function mountDreams({ S, $, el, store, engine, games, rig, now, setHour, time, story, toast }) {
  const seen = new Set(
    (() => {
      try {
        return JSON.parse(store.get('dreams') || '[]');
      } catch {
        return [];
      }
    })()
  );
  let run = null;
  /** Уснуть: ночью — до утра, днём — на полтора часа. */
  function sleep(a) {
    if (run) return;
    games.enter('seat', { ...a, id: 'sit:bed', eye: a.eye, look: a.look }, { fov: 60 });
    const E = engine(),
      night = S.hour >= 19 || S.hour < 6,
      d = pickDream(seen, story.found, seasonOf(S.day));
    const box = $('dream'),
      cv = $('dream-canvas'),
      tx = $('dream-text');
    box.hidden = false;
    box.classList.remove('wake');
    const sc = Math.min(1, 640 / innerWidth);
    cv.width = Math.round(innerWidth * sc);
    cv.height = Math.round(innerHeight * sc);
    tx.replaceChildren();
    const lines = d ? d.lines : [EMPTY],
      dur = 3 + lines.length * 4.6 + 3,
      t0 = now(),
      seed = 1 + Math.floor(Math.random() * 1e6),
      x = cv.getContext('2d');
    let shown = 0;
    E.setLamp('bedroom', false);
    if (d) {
      seen.add(d.id);
      store.set('dreams', JSON.stringify([...seen]));
      if (d.keeper) story.addDream(d);
    }
    let last = -1;
    const frame = () => {
      if (!run) return;
      const t = (now() - t0) / 1000;
      if (t - last < 0.06) {
        run.raf = requestAnimationFrame(frame);
        return;
      }
      last = t;
      const fade = Math.min(1, t / 3, Math.max(0, (dur - t) / 2.5));
      if (d) {
        paint(x, cv.width, cv.height, d.scene, t, seed);
        cv.style.opacity = (0.15 + 0.85 * fade) * Math.min(1, t / 6);
      } else cv.style.opacity = 0;
      const k = Math.min(lines.length, Math.floor((t - 2.5) / 4.6) + 1);
      while (shown < k && t > 2.5) {
        tx.append(el('p', { textContent: lines[shown++] }));
      }
      if (t >= dur) return wake();
      run.raf = requestAnimationFrame(frame);
    };
    // сны о хранителях звучат: мотив в увеличении, с первой строкой; к пробуждению гаснет (docs/plan-music.md, Д4)
    const music = d && d.keeper ? playMusic('dream-' + d.id, { rank: RANK.dream, delay: 2.5 }) : null;
    run = { raf: requestAnimationFrame(frame), night, music };
    box.onclick = () => wake();
    box.focus({ preventScroll: true });
  }
  /** Проснуться: время уходит вперёд, часы встают — во сне они не шли. */
  function wake() {
    if (!run) return;
    cancelAnimationFrame(run.raf);
    const night = run.night;
    if (run.music) run.music.then(h => h && h.stop(1.6));
    run = null;
    const box = $('dream');
    box.classList.add('wake');
    setTimeout(() => {
      box.hidden = true;
    }, 900);
    if (time.mode !== 'stand') time.setMode('stand');
    let h = night ? 7.2 + Math.random() * 1.2 : S.hour + 1.5;
    if (night && S.hour >= 19) time.nextDay();
    if (h >= 24) h -= 24;
    setHour(h, true);
    toast(
      `Вы проснулись в ${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}. Во сне часы не шли: время теперь стоит, вернуть ход — в панели «Свет и время».`
    );
    rig.dirty = true;
  }
  return {
    sleep,
    wake,
    get on() {
      return !!run;
    },
  };
}
