// Наборы записанных нот (рояль, пианино, трубчатые колокола, челеста) из immollimma — docs/plan-music.md, Д2.
// Набор — один файл: ноты подряд, каждая в своём окне `slot` секунд; таблица {m, v} в window.VILLA.samples.
// Начало ноты ищется по первому громкому отсчёту в окне — так не важно, сколько тишины добавил кодек.
import { audio, things } from './sound.js';
import { decode } from './music.js';

const SETS = () => (window.VILLA && window.VILLA.samples) || {},
  ready = new Map();
/** Есть ли набор в сборке. */
export const hasSet = name => !!SETS()[name];
/** Разрезать набор на ноты (один раз). */
export function loadSet(name) {
  if (!ready.has(name)) {
    const meta = SETS()[name];
    ready.set(
      name,
      !meta ? Promise.resolve(null) : decode('samples-' + name).then(buf => (buf ? cut(buf, meta) : null))
    );
  }
  return ready.get(name);
}
function cut(buf, meta) {
  const c = audio(),
    sr = buf.sampleRate,
    slot = Math.round(meta.slot * sr),
    ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i)),
    notes = [];
  meta.notes.forEach((n, k) => {
    let a = k * slot;
    const lim = Math.min(ch[0].length, (a + sr * 0.25) | 0);
    let peak = 0;
    for (let i = a; i < Math.min(ch[0].length, a + slot); i++) peak = Math.max(peak, Math.abs(ch[0][i]));
    const thr = peak * 0.04;
    for (let i = Math.max(0, a - ((sr * 0.05) | 0)); i < lim; i++)
      if (Math.abs(ch[0][i]) > thr) {
        a = Math.max(0, i - ((sr * 0.003) | 0));
        break;
      }
    const len = Math.max(1, Math.min(slot - (a - k * slot) - 1, ch[0].length - a)),
      b = c.createBuffer(ch.length, len, sr);
    ch.forEach((d, i) => b.copyToChannel(d.subarray(a, a + len), i));
    notes.push({ m: n.m, v: n.v || 0.7, b });
  });
  return notes;
}
/** Ближайшая записанная нота (по высоте, затем по силе). */
function pick(notes, midi, vel) {
  let best = null,
    sc = 1e9;
  for (const n of notes) {
    const s = Math.abs(n.m - midi) * 10 + Math.abs(n.v - vel) * 4;
    if (s < sc) ((sc = s), (best = n));
  }
  return best;
}
/**
 * Сыграть ноту набора. Возвращает { stop } сразу (звук может начаться позже, если набор ещё режется).
 * o: { when (сек. от сейчас), gain, dest (узел вместо шины вещей), wet, dur (сек. до затухания), rate }
 */
export function note(set, midi, vel = 0.7, o = {}) {
  const c = audio();
  if (!c || !hasSet(set)) return null;
  let s = null,
    g = null,
    cancelled = false;
  const t0 = c.currentTime + (o.when || 0);
  loadSet(set).then(notes => {
    if (!notes || cancelled) return;
    const n = pick(notes, midi, vel),
      t = Math.max(c.currentTime, t0),
      dest = o.dest || things().out;
    s = c.createBufferSource();
    g = c.createGain();
    s.buffer = n.b;
    s.playbackRate.value = 2 ** ((midi - n.m) / 12) * (o.rate || 1);
    g.gain.value = (o.gain ?? 1) * (0.55 + 0.45 * vel);
    s.connect(g);
    g.connect(dest);
    if (!o.dest && o.wet !== 0) {
      const w = c.createGain();
      w.gain.value = o.wet ?? 0.6;
      g.connect(w);
      w.connect(things().wet);
    }
    s.start(t);
    if (o.dur) {
      g.gain.setValueAtTime(g.gain.value, t + o.dur);
      g.gain.exponentialRampToValueAtTime(0.0008, t + o.dur + 0.35);
      s.stop(t + o.dur + 0.4);
    }
  });
  return {
    stop: (soft = 0.25) => {
      cancelled = true;
      if (!s) return;
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + soft);
      try {
        s.stop(t + soft + 0.05);
      } catch {
        /* уже */
      }
    },
  };
}
