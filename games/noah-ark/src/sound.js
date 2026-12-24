/* ===== 16. Звук: всё синтезируется здесь, файлов нет ===== */

const Sound = (() => {
  const st = { ctx: null, on: false, level: { work: 0.7, water: 0.7 }, nodes: {}, next: 0, creak: 0, sign: 0 };
  const start = () => {
    if (st.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      st.ctx = new AC();
    } catch (e) {
      return false;
    }
    const c = st.ctx,
      gain = (v, to) => {
        const g = c.createGain();
        g.gain.value = v;
        g.connect(to);
        return g;
      };
    const limit = c.createDynamicsCompressor();
    limit.connect(c.destination);
    st.master = gain(0, limit);
    st.workBoost = gain(2.6, st.master);
    st.work = gain(st.level.work, st.workBoost);
    st.water = gain(st.level.water, st.master);
    const len = c.sampleRate * 2,
      buf = c.createBuffer(1, len, c.sampleRate),
      d = buf.getChannelData(0),
      rnd = Rng.make(77);
    for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
    st.noise = buf;
    const loop = (type, freq, q) => {
      const s = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = gain(0, st.water);
      s.buffer = buf;
      s.loop = true;
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      s.connect(f);
      f.connect(g);
      s.start(0, rnd());
      return { f, g };
    };
    st.nodes = {
      rain: loop('highpass', 2600, 0.3),
      roof: loop('bandpass', 420, 0.6),
      sea: loop('lowpass', 240, 0.4),
      wind: loop('bandpass', 520, 2.2),
    };
    return true;
  };
  const enable = on => {
    st.on = on && start();
    if (!st.ctx) return st.on;
    if (st.on) st.ctx.resume();
    st.master.gain.setTargetAtTime(st.on ? 0.8 : 0, st.ctx.currentTime, 0.12);
    return st.on;
  };
  const level = (k, v) => {
    st.level[k] = v;
    if (st.ctx) st[k].gain.setTargetAtTime(v, st.ctx.currentTime, 0.05);
  };
  const ready = () => st.on && st.ctx && st.ctx.state === 'running';

  /* короткий удар: щелчок шума и гулкий тон */
  const hit = (when, tone, loud, dur, pan, bus = st.work, bright = 1800) => {
    const c = st.ctx,
      t = c.currentTime + when,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      o = c.createOscillator(),
      h = c.createGain(),
      p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    if (p.pan) p.pan.value = pan;
    p.connect(bus);
    s.buffer = st.noise;
    f.type = 'bandpass';
    f.frequency.value = bright;
    f.Q.value = 1.4;
    g.gain.setValueAtTime(loud * 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur * 0.35);
    s.connect(f);
    f.connect(g);
    g.connect(p);
    s.start(t, Math.random());
    s.stop(t + dur);
    o.type = 'sine';
    o.frequency.setValueAtTime(tone * 1.25, t);
    o.frequency.exponentialRampToValueAtTime(tone, t + 0.03);
    h.gain.setValueAtTime(loud, t);
    h.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    o.connect(h);
    h.connect(p);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const saw = (when, loud, pan) => {
    const c = st.ctx,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(),
      t = c.currentTime + when;
    if (p.pan) p.pan.value = pan;
    p.connect(st.work);
    s.buffer = st.noise;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = 3.5;
    f.frequency.setValueAtTime(900, t);
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 4; i++) {
      const a = t + i * 0.34;
      f.frequency.linearRampToValueAtTime(i % 2 ? 850 : 1350, a + 0.3);
      g.gain.linearRampToValueAtTime(loud, a + 0.12);
      g.gain.linearRampToValueAtTime(loud * 0.1, a + 0.33);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + 1.45);
    s.connect(f);
    f.connect(g);
    g.connect(p);
    s.start(t, Math.random());
    s.stop(t + 1.5);
  };
  /* скрип: высоту и силу даёт смещение поясов */
  const groan = ratio => {
    const c = st.ctx,
      t = c.currentTime,
      force = Units.clamp(ratio, 0.08, 4),
      dur = 0.35 + 0.35 * Math.min(2, force),
      o = c.createOscillator(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      w = c.createOscillator(),
      wg = c.createGain();
    o.type = 'sawtooth';
    const base = 150 - 28 * Math.min(3, force) + Math.random() * 20;
    o.frequency.setValueAtTime(base * 1.15, t);
    o.frequency.linearRampToValueAtTime(base * (force > 1 ? 0.62 : 0.9), t + dur);
    w.type = 'square';
    w.frequency.value = 17 + 9 * Math.random();
    wg.gain.value = base * 0.09;
    w.connect(wg);
    wg.connect(o.frequency);
    f.type = 'bandpass';
    f.frequency.value = 480 + 260 * Math.min(2, force);
    f.Q.value = 5;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05 + 0.13 * Math.min(1.6, force), t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    o.connect(f);
    f.connect(g);
    g.connect(st.water);
    o.start(t);
    w.start(t);
    o.stop(t + dur);
    w.stop(t + dur);
    if (force > 1.6) hit(0.05 * Math.random(), 90, 0.35, 0.25, Math.random() - 0.5, st.water, 900);
  };
  const knock = (n = 3, gap = 0.26, loud = 0.5, from = 0) => {
    if (ready()) for (let i = 0; i < n; i++) hit(from + i * gap, 135 + 6 * (i % 2), loud, 0.32, -0.15, st.work, 700);
  };
  const thud = () => {
    if (ready()) {
      hit(0, 42, 1, 1.6, 0, st.work, 240);
      hit(0.03, 63, 0.6, 1.1, 0, st.work, 320);
    }
  };
  const crack = () => {
    if (ready()) {
      for (let i = 0; i < 7; i++)
        hit(i * 0.045 + Math.random() * 0.03, 70 + 60 * Math.random(), 0.8, 0.4, Math.random() - 0.5, st.water, 1200);
      hit(0.4, 38, 1, 2, 0, st.water, 200);
    }
  };
  /* восемь нот Иувала, вверх и обратно */
  const flute = (slow = 1) => {
    if (!ready()) return;
    const c = st.ctx,
      notes = [0, 2, 3, 7, 5, 3, 2, 0],
      t0 = c.currentTime + 0.25;
    notes.forEach((n, i) => {
      const t = t0 + i * 0.42 * slow,
        dur = (i === 7 ? 0.95 : 0.4) * slow,
        o = c.createOscillator(),
        g = c.createGain(),
        v = c.createOscillator(),
        vg = c.createGain();
      o.type = 'triangle';
      o.frequency.value = 392 * 2 ** (n / 12);
      v.frequency.value = 5;
      vg.gain.value = 3.2;
      v.connect(vg);
      vg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.06);
      g.gain.setValueAtTime(0.05, t + dur * 0.7);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(st.work);
      o.start(t);
      v.start(t);
      o.stop(t + dur);
      v.stop(t + dur);
    });
  };
  const set = (name, v, slow = 0.4) => st.nodes[name].g.gain.setTargetAtTime(v, st.ctx.currentTime, slow);
  const quiet = () => {
    if (st.ctx) for (const k of Object.keys(st.nodes)) set(k, 0);
  };

  /* площадка: столько ударов, сколько рук */
  const yard = (g, moving, dt) => {
    if (!ready()) return;
    const s = Yard.season(g),
      storm = s.moon >= 9 && Math.floor(g.day / 3) % 4 === 0;
    set('rain', storm ? 0.05 : 0);
    set('roof', 0);
    set('sea', 0);
    set('wind', s.moon >= 9 ? 0.05 : 0.02);
    const resting = g.day % 7 === 0 && g.rest,
      men = g.crews.reduce((n, c) => n + (c.place === 'yard' ? c.names.length : 0), 0);
    if (!moving || resting || !Yard.vacancies(g).length) return;
    st.next -= dt;
    if (st.next > 0) return;
    const beat = g.marks.flute ? 0.42 : 0;
    st.next =
      beat && men > 10
        ? (beat / 2) * (1 + Math.floor(Math.random() * 2))
        : (0.12 + Math.random() * 0.9) / Math.max(0.4, men / 22);
    const pan = Math.random() * 1.6 - 0.8,
      far = 0.4 + 0.6 * Math.random(),
      hull = g.done.shell;
    if (Math.random() < 0.13) saw(0, 0.05 * far, pan);
    else {
      const tone = 210 + 240 * Math.random() - 90 * hull;
      hit(0, tone, 0.17 * far, 0.09 + 0.16 * hull, pan);
      if (Math.random() < 0.3) hit(0.17, tone * 1.02, 0.12 * far, 0.1, pan);
    }
  };
  /* вода: волна, дождь, корпус */
  const water = (s, o, dt) => {
    if (!ready()) return;
    const h = s.h,
      hs = s.spec ? s.spec.H || o.hs || 0 : 0,
      height = o.hs === undefined ? hs : o.hs;
    set('rain', o.rain ? 0.05 + 0.02 * height : 0);
    set('roof', o.rain ? 0.1 : 0);
    set('sea', o.ground ? 0 : 0.05 + 0.055 * Math.min(6, height) * (1 + 0.5 * Math.sin(s.t * 0.7)), 0.7);
    set('wind', o.ground ? 0.02 : Math.max(0, height - 2) * 0.03);
    if (o.ground || o.still) return;
    st.creak -= dt;
    const q = Math.floor(s.V.length / 4),
      sign = Math.sign(s.V[q]);
    let slip = 0;
    if (s.V[q]) {
      const one = Seams.worst(h, s.V);
      slip = one.slip / h.tol;
    }
    if (s.event && !s.sounded) {
      s.sounded = true;
      if (s.event === 'broken') crack();
    }
    if (sign !== st.sign && st.creak <= 0 && st.peak > 0.06) {
      groan(st.peak);
      st.creak = 0.35;
      st.peak = 0;
      st.sign = sign;
    } else st.peak = Math.max((st.peak || 0) * (1 - dt * 0.3), slip);
  };
  document.addEventListener('visibilitychange', () => {
    if (st.ctx) {
      if (document.hidden) st.ctx.suspend();
      else if (st.on) st.ctx.resume();
    }
  });
  return { st, enable, level, yard, water, quiet, knock, thud, flute };
})();
