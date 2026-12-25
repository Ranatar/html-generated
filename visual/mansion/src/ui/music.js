// Музыка дома (docs/plan-music.md): файлы из immollimma, декодируются при первом вызове, не при запуске.
// Никогда две музыки сразу: младшая не начинается, пока звучит равная или старшая; старшая гасит младших.
import { audio, musicBus, things, musicMuted } from './sound.js';

export const RANK = { note: 1, motif: 2, dream: 3, record: 4, finale: 5 };
const SRC = () => (window.VILLA && window.VILLA.music) || {},
  cache = new Map(),
  active = new Set(),
  blockers = [];

/** Есть ли такой файл в сборке. */
export const has = name => !!SRC()[name];
/** Декодированный буфер или null (нет файла, нет звука, не декодировался). */
export function decode(name) {
  const url = SRC()[name];
  if (!url) return Promise.resolve(null);
  if (!cache.has(name)) {
    const c = audio();
    if (!c) return Promise.resolve(null);
    cache.set(
      name,
      fetch(url)
        .then(r => r.arrayBuffer())
        .then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no)))
        .catch(() => null)
    );
  }
  return cache.get(name);
}
/** Условие, при котором мотивы и ноты молчат (посетитель стоит у вещи ночного знака). */
export const addBlocker = f => blockers.push(f);
const top = () => Math.max(0, ...[...active].map(a => a.rank));
/** Звучит ли сейчас что-то этого ранга или старше. */
export const busy = (rank = RANK.note) => top() >= rank;
function allowed(rank, bus) {
  if (bus === 'music' && musicMuted()) return false;
  if (rank <= RANK.motif && blockers.some(f => f())) return false;
  return top() < rank;
}
/** Занять очередь вручную (живые голоса: ноты дворца, шкатулка, седьмой голос). Старших не гасит. */
export function hold(rank, stop = () => {}) {
  if (!allowed(rank, 'thing')) return null;
  for (const a of [...active]) if (a.rank < rank) a.stop();
  const h = { rank, stop: () => (active.delete(h), stop()) };
  active.add(h);
  return { release: () => active.delete(h), stop: h.stop };
}
/**
 * Сыграть файл. bus: 'music' — шина музыки (гаснет «Без музыки»), 'thing' — вещь в комнате (через отзвук).
 * Возвращает управление { stop, gain, at, duration } или null, если не время.
 */
export async function play(name, o = {}) {
  const { rank = RANK.motif, gain = 1, delay = 0, bus = 'music', wet = 0, dest = null, loop = false, guard } = o;
  if (!has(name) || !allowed(rank, bus)) return null;
  const c = audio(),
    buf = await decode(name);
  if (!c || !buf || !allowed(rank, bus) || (guard && !guard())) return null;
  for (const a of [...active]) if (a.rank < rank) a.stop();
  const s = c.createBufferSource(),
    g = c.createGain(),
    at = c.currentTime + delay;
  s.buffer = buf;
  s.loop = loop;
  g.gain.value = gain;
  s.connect(g);
  if (dest) g.connect(dest);
  else if (bus === 'music') g.connect(musicBus());
  else {
    const t = things();
    g.connect(t.out);
    if (wet) {
      const w = c.createGain();
      w.gain.value = wet;
      g.connect(w);
      w.connect(t.wet);
    }
  }
  let done = false;
  const h = {
    rank,
    stop: (fade = 0.5) => {
      if (done) return;
      done = true;
      active.delete(h);
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + fade);
      try {
        s.stop(t + fade + 0.05);
      } catch {
        /* уже остановлен */
      }
    },
  };
  active.add(h);
  s.onended = () => {
    done = true;
    active.delete(h);
    if (o.onended) o.onended();
  };
  s.start(at);
  return { stop: h.stop, gain: g, at, duration: buf.duration, src: s };
}
/** Остановить всё (выход со страницы, «Без музыки»). */
export function stopAll(maxRank = RANK.finale) {
  for (const a of [...active]) if (a.rank <= maxRank) a.stop();
}
/** Сколько сейчас звучит — для проверок. */
export const playing = () => [...active].map(a => a.rank);
