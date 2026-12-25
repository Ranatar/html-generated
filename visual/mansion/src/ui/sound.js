// Звук без единого файла: рояль сложением обертонов, вода и дверь — из шума. Включается первым действием посетителя.
let ctx = null,
  out = null,
  wet = null,
  noise = null,
  master = null,
  music = null,
  musicLevel = 0.8,
  musicOn = true,
  volume = 1;
const notes = new Map(),
  water = new Map();
function start() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  ctx = new A();
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  music = ctx.createGain(); // музыка дома — мимо компрессора, своя громкость (docs/plan-music.md)
  music.gain.value = musicOn ? musicLevel : 0;
  music.connect(master);
  out = ctx.createDynamicsCompressor();
  out.threshold.value = -16;
  out.connect(master);
  const sr = ctx.sampleRate,
    n = (sr * 1.6) | 0,
    ir = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2;
  } // отзвук комнаты
  const cv = ctx.createConvolver();
  cv.buffer = ir;
  wet = ctx.createGain();
  wet.gain.value = 0.16;
  wet.connect(cv);
  cv.connect(out);
  noise = ctx.createBuffer(1, sr * 2, sr);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
/** Тон рояля: обертоны с лёгкой негармоничностью, верхние гаснут быстрее; удар молоточка — короткий шум. */
export function pianoSamples(midi, sr) {
  const f0 = 440 * 2 ** ((midi - 69) / 12),
    T = Math.min(7, 1.6 + 5.2 * 2 ** (-(midi - 45) / 18)),
    n = (sr * T) | 0,
    out = new Float32Array(n),
    B = 0.00035 * 2 ** ((midi - 60) / 14);
  let peak = 0;
  for (let k = 1; k <= 14; k++) {
    const f = f0 * k * Math.sqrt(1 + B * k * k);
    if (f > sr * 0.42 || f > 11000) break;
    const a = Math.abs(Math.sin(Math.PI * k * 0.121)) / k ** (0.95 + (midi - 60) * 0.008),
      t1 = (T * 0.42) / (1 + 0.32 * (k - 1)),
      t2 = t1 * 0.22;
    for (const det of [0.9996, 1.0005]) {
      const w = (2 * Math.PI * f * det) / sr;
      const c = 2 * Math.cos(w),
        e1 = Math.exp(-1 / (t1 * sr)),
        e2 = Math.exp(-1 / (t2 * sr));
      let s0 = 0,
        s1 = Math.sin(w),
        A1 = a * 0.55,
        A2 = a * 0.45;
      for (let i = 0; i < n; i++) {
        out[i] += s0 * (A1 + A2);
        A1 *= e1;
        A2 *= e2;
        const s = c * s1 - s0;
        s0 = s1;
        s1 = s;
      }
    }
  }
  let lp = 0;
  for (let i = 0; i < sr * 0.03; i++) {
    lp += 0.25 * (((Math.sin(i * 12.9898) * 43758.5453) % 1) - lp);
    out[i] += lp * 0.12 * (1 - i / (sr * 0.03));
  }
  const at = sr * 0.0025;
  for (let i = 0; i < at; i++) out[i] *= i / at;
  const tail = sr * 0.12;
  for (let i = 0; i < tail; i++) out[n - 1 - i] *= i / tail;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0; i < n; i++) out[i] *= 0.8 / peak;
  return out;
}
let pianoVoice = null;
/** Записанный рояль (наборы immollimma, src/ui/sampler.js); без набора — синтез ниже. */
export const setPianoVoice = f => (pianoVoice = f);
export function noteOn(midi, vel = 0.8) {
  const c = start();
  if (!c) return null;
  const rec = pianoVoice && pianoVoice(midi, vel);
  if (rec) return rec;
  if (!notes.has(midi)) {
    const s = pianoSamples(midi, c.sampleRate),
      b = c.createBuffer(1, s.length, c.sampleRate);
    b.copyToChannel(s, 0);
    notes.set(midi, b);
  }
  const s = c.createBufferSource(),
    g = c.createGain();
  s.buffer = notes.get(midi);
  g.gain.value = 0.5 * vel;
  s.connect(g);
  g.connect(out);
  g.connect(wet);
  s.start();
  return {
    stop: (soft = 0.22) => {
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + soft);
      s.stop(t + soft + 0.05);
    },
  };
}
export function waterOn(id, big = false) {
  const c = start();
  if (!c || water.has(id)) return;
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = noise;
  s.loop = true;
  s.loopStart = Math.random();
  f.type = 'bandpass';
  f.frequency.value = big ? 2600 : 1500;
  f.Q.value = 0.5;
  g.gain.value = 0;
  g.gain.linearRampToValueAtTime(big ? 0.12 : 0.07, c.currentTime + 0.4);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start();
  water.set(id, { s, g, big });
}
export function waterOff(id) {
  const w = water.get(id);
  if (!w) return;
  water.delete(id);
  w.g.gain.cancelScheduledValues(ctx.currentTime);
  w.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  w.s.stop(ctx.currentTime + 0.8);
}
/** Громкость воды по расстоянию до посетителя. */
export function waterDistance(id, d) {
  const w = water.get(id);
  if (w && ctx) w.g.gain.setTargetAtTime((w.big ? 0.12 : 0.07) / (1 + (d / 2.2) ** 2), ctx.currentTime, 0.2);
}
export function thud(k = 1) {
  const c = start();
  if (!c) return;
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain(),
    t = c.currentTime;
  s.buffer = noise;
  f.type = 'lowpass';
  f.frequency.value = 260 * k;
  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  g.connect(wet);
  s.start(t, Math.random());
  s.stop(t + 0.2);
}
export const quiet = () => {
  for (const id of [...water.keys()]) waterOff(id);
};
/** Удар колокола или гонга: несколько негармоничных частичных тонов. */
export function bell(f = 420, vel = 0.3, at = 0) {
  const c = start();
  if (!c) return;
  const t = c.currentTime + at;
  for (const [k, a, d] of [
    [0.5, 0.5, 3.2], [1, 1, 2.6], [1.19, 0.5, 1.9], [1.5, 0.35, 1.4], [2, 0.5, 1.1], [2.74, 0.25, 0.6],
    [3.76, 0.15, 0.35],
  ]) {
    const o = c.createOscillator(),
      g = c.createGain();
    o.frequency.value = f * k;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * a * 0.3, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0004, t + d);
    o.connect(g);
    g.connect(out);
    g.connect(wet);
    o.start(t);
    o.stop(t + d + 0.05);
  }
}
/** Короткий щелчок: клавиша машинки, фигура о доску, шпингалет. */
export function click(k = 1, vel = 0.3) {
  const c = start();
  if (!c) return;
  const t = c.currentTime,
    s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = noise;
  f.type = 'bandpass';
  f.frequency.value = 1900 * k;
  f.Q.value = 1.3;
  g.gain.setValueAtTime(vel, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  g.connect(wet);
  s.start(t, Math.random());
  s.stop(t + 0.06);
}
// ── за открытым окном: ветер и птицы днём, сверчки вечером
let air = null;
export function outdoors(level, night) {
  if (!ctx && level <= 0) return;
  const c = start();
  if (!c) return;
  if (!air) {
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = noise;
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 420;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start();
    air = { g, level: 0, next: 0 };
  }
  if (Math.abs(level - air.level) > 0.01) {
    air.level = level;
    air.g.gain.setTargetAtTime(0.09 * level, c.currentTime, 0.5);
  }
  if (level <= 0.02 || c.currentTime < air.next) return;
  const t = c.currentTime + 0.03,
    pan = c.createStereoPanner ? c.createStereoPanner() : null,
    bus = c.createGain();
  bus.gain.value = level;
  if (pan) {
    pan.pan.value = Math.random() * 1.6 - 0.8;
    bus.connect(pan);
    pan.connect(out);
  } else bus.connect(out);
  const tone = (at, f0, f1, d, a) => {
    const o = c.createOscillator(),
      g = c.createGain();
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(f1, at + d);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(a, at + d * 0.25);
    g.gain.linearRampToValueAtTime(0, at + d);
    o.connect(g);
    g.connect(bus);
    o.start(at);
    o.stop(at + d + 0.02);
  };
  if (night) {
    for (let i = 0; i < 7; i++) tone(t + i * 0.062, 4300, 4250, 0.035, 0.03);
    air.next = c.currentTime + 0.7 + Math.random() * 0.7;
  } else {
    const n = 2 + Math.floor(Math.random() * 5),
      f = 2300 + Math.random() * 1900;
    for (let i = 0; i < n; i++)
      tone(
        t + i * (0.1 + 0.05 * Math.random()),
        f * (0.9 + 0.3 * Math.random()),
        f * (0.8 + 0.5 * Math.random()),
        0.07 + 0.05 * Math.random(),
        0.05
      );
    air.next = c.currentTime + 0.8 + Math.random() * 3.4;
  }
}
// ── граммофон: прелюдия до мажор из «Хорошо темперированного клавира» И. С. Баха (1722), по пять нот на такт
export const PRELUDE =
  '60 64 67 72 76|60 62 69 74 77|59 62 67 74 77|60 64 67 72 76|60 64 69 76 81|60 62 66 69 74|59 62 67 74 79|59 60 64 67 72|57 60 64 67 72|50 57 62 66 72|55 59 62 67 71|55 58 64 67 73|53 57 62 69 74|53 56 62 65 71|52 55 60 67 72|52 53 57 60 65|50 53 57 60 65|43 50 55 59 65|48 52 55 60 64|48 55 58 60 64|41 53 57 60 64|42 48 57 60 64|44 53 59 60 62|43 53 55 59 62|43 52 55 60 64|43 50 55 60 65|43 50 55 59 65|43 51 57 60 66|43 52 55 60 67|43 50 55 60 65|43 50 55 59 65|36 48 55 58 64'
    .split('|')
    .map(s => s.split(' ').map(Number));
let disc = null;
/** Граммофон. buf — записанная пластинка (src/music/record-*.mp3); без неё — синтез прелюдии ниже. */
export function gramophone(on, buf = null) {
  if (!on) {
    if (disc) {
      clearInterval(disc.timer);
      clearTimeout(disc.timer);
      if (disc.src)
        try {
          disc.src.stop(ctx.currentTime + 0.3);
        } catch {
          /* уже */
        }
      disc.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      disc.hiss.stop(ctx.currentTime + 1);
      disc = null;
    }
    return;
  }
  const c = start();
  if (!c || disc) return;
  const g = c.createGain(),
    hp = c.createBiquadFilter(),
    lp = c.createBiquadFilter(),
    hiss = c.createBufferSource(),
    hg = c.createGain();
  hp.type = 'highpass';
  hp.frequency.value = 320;
  lp.type = 'lowpass';
  lp.frequency.value = 2700;
  g.gain.value = 0.9;
  hp.connect(lp);
  lp.connect(g);
  g.connect(out);
  g.connect(wet);
  hiss.buffer = noise;
  hiss.loop = true;
  hg.gain.value = 0.012;
  hiss.connect(hg);
  hg.connect(hp);
  hiss.start();
  if (buf) {
    // рупор и игла: полоса уже в записи, здесь только комната; пластинка кончается — пауза — снова сначала
    hp.frequency.value = 90;
    lp.frequency.value = 7500;
    hg.gain.value = 0.006;
    g.gain.value = 1.15;
    disc = { g, hiss, timer: 0, src: null };
    const me = disc,
      spin = at => {
        if (disc !== me) return;
        const s = c.createBufferSource();
        s.buffer = buf;
        s.connect(hp);
        s.start(at);
        me.src = s;
        s.onended = () => {
          if (disc === me) me.timer = setTimeout(() => spin(c.currentTime + 0.1), 2600);
        };
      };
    spin(c.currentTime + 0.9);
    return;
  }
  const seq = PRELUDE.flatMap(b => [0, 1, 2, 3, 4, 2, 3, 4, 0, 1, 2, 3, 4, 2, 3, 4].map(i => [b[i], i])),
    dt = 0.215,
    end = [[36, 0], [48, 0], [55, 0], [64, 0], [72, 0]];
  disc = { g, hiss, i: 0, t: c.currentTime + 0.9 };
  const me = disc,
    note = (m, t, v, d) => {
      if (!notes.has(m)) {
        const s = pianoSamples(m, c.sampleRate),
          b = c.createBuffer(1, s.length, c.sampleRate);
        b.copyToChannel(s, 0);
        notes.set(m, b);
      }
      const s = c.createBufferSource(),
        q = c.createGain();
      s.buffer = notes.get(m);
      s.playbackRate.value = 1 + 0.0025 * Math.sin(t * 3.5);
      q.gain.setValueAtTime(v, t);
      q.gain.setValueAtTime(v, t + d);
      q.gain.exponentialRampToValueAtTime(0.0008, t + d + 0.5);
      s.connect(q);
      q.connect(hp);
      s.start(t);
      s.stop(t + d + 0.6);
    };
  me.timer = setInterval(() => {
    while (me.t < c.currentTime + 0.35) {
      if (me.i >= seq.length) {
        if (me.i === seq.length) for (const [m] of end) note(m, me.t, 0.32, 3.5);
        me.i++;
        me.t += 0.5;
        if (me.i > seq.length + 10) {
          me.i = 0;
        }
        continue;
      }
      const [m, k] = seq[me.i++];
      note(m, me.t, k ? 0.26 : 0.36, k < 2 ? dt * 7 : dt * 2.2);
      me.t += dt * (1 + 0.02 * Math.sin(me.i / 9));
    }
  }, 90);
}
export const discDistance = d => {
  if (disc) disc.g.gain.setTargetAtTime(1.5 / (1 + (d / 3) ** 2), ctx.currentTime, 0.2);
};

/** Контекст звука (создаётся первым действием посетителя). */
export const audio = () => start();
/** Шина музыки: мотивы, сны, финал. Пластинки и рояль — звук вещей, они идут через things(). */
export const musicBus = () => (start() ? music : null);
/** Шина вещей в комнате: сухой выход и посыл в отзвук. */
export const things = () => (start() ? { out, wet } : null);
/** Громкость музыки 0…1 и выключатель «Без музыки». */
export function setMusic(level, on) {
  musicLevel = level;
  musicOn = on;
  if (music) music.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, 0.08);
}
export const musicMuted = () => !musicOn || musicLevel === 0 || volume === 0;
/** Общая громкость 0…1; 0 — без звука. */
export function setVolume(v) {
  volume = v;
  if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
}
// ── звуковой фон: дождь по крыше и по листве, ветер, гром, часы, треск огня, скрип половиц, снег под ногами
let amb = null;
function loop(c, type, freq, q = 0.7) {
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = noise;
  s.loop = true;
  s.loopStart = Math.random();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.value = 0;
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start();
  return { f, g };
}
/** Уровни слоёв 0…1: hiss — дождь снаружи, roof — по крыше над головой, wind — ветер, его порывы, tick — часы, fire — огонь. */
export function ambience(L) {
  if (!ctx && !Object.values(L).some(v => v > 0)) return;
  const c = start();
  if (!c) return;
  if (!amb)
    amb = {
      hiss: loop(c, 'bandpass', 4200, 0.45),
      roof: loop(c, 'lowpass', 520, 0.9),
      wind: loop(c, 'lowpass', 380, 1.2),
      next: 0,
      gust: 0,
      crack: 0,
      tickAt: 0,
    };
  const t = c.currentTime,
    set = (n, v) => amb[n].g.gain.setTargetAtTime(v, t, 0.6);
  set('hiss', 0.11 * L.hiss);
  set('roof', 0.2 * L.roof);
  amb.gust += (Math.random() - 0.5) * 0.3;
  amb.gust *= 0.96;
  set('wind', 0.12 * L.wind * (0.7 + 0.5 * Math.max(-0.6, Math.min(0.6, amb.gust))));
  amb.wind.f.frequency.setTargetAtTime(280 + 420 * L.wind + 160 * amb.gust, t, 0.8);
  if (L.tick > 0.02 && t > amb.tickAt) {
    amb.tickAt = Math.floor(t) + 1;
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      at = amb.tickAt;
    s.buffer = noise;
    f.type = 'bandpass';
    f.frequency.value = Math.floor(at) % 2 ? 2600 : 2200;
    f.Q.value = 6;
    g.gain.setValueAtTime(0.18 * L.tick, at);
    g.gain.exponentialRampToValueAtTime(0.0005, at + 0.03);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(at, Math.random());
    s.stop(at + 0.05);
  }
  if (L.fire > 0.02 && t > amb.crack) {
    amb.crack = t + 0.08 + Math.random() * 0.7;
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = noise;
    f.type = 'highpass';
    f.frequency.value = 900 + Math.random() * 2500;
    g.gain.setValueAtTime(0.25 * L.fire * Math.random(), t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.02 + Math.random() * 0.05);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    g.connect(wet);
    s.start(t, Math.random());
    s.stop(t + 0.1);
  }
}
/** Гром: низкий раскат через delay секунд после вспышки. */
export function thunder(delay = 2, k = 1) {
  const c = start();
  if (!c) return;
  const t = c.currentTime + delay,
    d = 3 + Math.random() * 3,
    s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(220, t);
  f.frequency.exponentialRampToValueAtTime(70, t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.5 * k, t + 0.15);
  for (let i = 1; i < 6; i++)
    g.gain.linearRampToValueAtTime(0.5 * k * (0.3 + 0.7 * Math.random()) * (1 - i / 6), t + (d * i) / 6);
  g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(f);
  f.connect(g);
  g.connect(out);
  g.connect(wet);
  s.start(t, Math.random());
  s.stop(t + d + 0.1);
}
/** Шаг: по снегу — хруст, по старым доскам — изредка скрип. */
export function step(kind) {
  const c = start();
  if (!c) return;
  const t = c.currentTime;
  if (kind === 'snow') {
    for (let i = 0; i < 6; i++) {
      const s = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain(),
        at = t + i * 0.018 + Math.random() * 0.01;
      s.buffer = noise;
      f.type = 'bandpass';
      f.frequency.value = 1400 + Math.random() * 1800;
      f.Q.value = 2;
      g.gain.setValueAtTime(0.07, at);
      g.gain.exponentialRampToValueAtTime(0.0005, at + 0.03);
      s.connect(f);
      f.connect(g);
      g.connect(out);
      s.start(at, Math.random());
      s.stop(at + 0.05);
    }
  }
  if (kind === 'creak') {
    const o = c.createOscillator(),
      g = c.createGain(),
      f0 = 180 + Math.random() * 160;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * (0.8 + Math.random() * 0.5), t + 0.35);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.02, t + 0.06);
    g.gain.linearRampToValueAtTime(0, t + 0.38);
    o.connect(bp);
    bp.connect(g);
    g.connect(out);
    g.connect(wet);
    o.start(t);
    o.stop(t + 0.4);
  }
}
/** Капля в мойку: короткий тон с падающей высотой и щелчок по фаянсу. */
export function drip(k = 1) {
  const c = start();
  if (!c) return;
  const t = c.currentTime,
    o = c.createOscillator(),
    g = c.createGain(),
    f0 = 1250 + Math.random() * 500;
  o.type = 'sine';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f0 * 2.1, t + 0.05);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09 * k, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  o.connect(g);
  g.connect(out);
  g.connect(wet);
  o.start(t);
  o.stop(t + 0.13);
  click(2.2, 0.05 * k);
}
/** Свисток чайника: два близких тона с дрожью, нарастает и держится, пока не снимут с огня. */
let kettleNode = null;
export function whistle(on, k = 1) {
  const c = start();
  if (!c) return;
  const t = c.currentTime;
  if (!on) {
    if (kettleNode) {
      const n = kettleNode;
      kettleNode = null;
      n.g.gain.cancelScheduledValues(t);
      n.g.gain.setTargetAtTime(0, t, 0.25);
      setTimeout(() => n.os.forEach(o => o.stop()), 1600);
    }
    return;
  }
  if (kettleNode) {
    kettleNode.g.gain.setTargetAtTime(0.05 * k, t, 0.3);
    return;
  }
  const g = c.createGain(),
    lfo = c.createOscillator(),
    lg = c.createGain(),
    os = [2010, 2034].map(f => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      lg.connect(o.frequency);
      o.connect(g);
      o.start(t);
      return o;
    }),
    s = c.createBufferSource(),
    bf = c.createBiquadFilter();
  lfo.frequency.value = 6.5;
  lg.gain.value = 22;
  lfo.connect(lg);
  lfo.start(t);
  s.buffer = noise;
  s.loop = true;
  bf.type = 'bandpass';
  bf.frequency.value = 2400;
  bf.Q.value = 4;
  s.connect(bf);
  bf.connect(g);
  s.start(t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.05 * k, t + 3.5);
  g.connect(out);
  g.connect(wet);
  kettleNode = { g, os: [...os, lfo, s] };
}
