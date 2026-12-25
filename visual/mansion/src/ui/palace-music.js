// Живая часть музыки дома (docs/plan-music.md, Д5): ноты дворца памяти и шкатулка в подвале.
// Играется в браузере записанными нотами (src/ui/sampler.js): заранее этого не записать — это ноты посетителя.
import { hold, RANK } from './music.js';
import { note, hasSet } from './sampler.js';
import { musicMuted, audio } from './sound.js';
const audioNow = () => (audio() ? audio().currentTime : 0);
import BOX from '../story/cellar-box.json';
import GRID from '../story/finale-grid.json';

/** Лад дворца — по комнате первого места: чья комната, того хранителя лад; у ничьих — до мажор. */
const ROOM = {
  dining: 'aureli',
  foyer: 'aureli',
  portico: 'aureli',
  living: 'irena',
  gallery: 'irena',
  attic: 'hartley',
  library: 'hartley',
  garden: 'hartley',
  study: 'nina',
  landing: 'nina',
  kitchen: 'javier',
  side: 'javier',
  court: 'javier',
  bedroom: 'lin',
  dressing: 'lin',
  bath: 'lin',
};
export const MODES = {
  aureli: { root: 62, steps: [0, 2, 4, 5, 7, 9, 10] }, // ре миксолидийский
  irena: { root: 60, steps: [0, 2, 4, 5, 7, 9, 11] }, // до мажор
  hartley: { root: 67, steps: [0, 2, 3, 5, 7, 9, 10] }, // соль дорийский
  nina: { root: 69, steps: [0, 2, 3, 5, 7, 8, 10] }, // ля минор натуральный
  javier: { root: 65, steps: [0, 2, 4, 6, 7, 9, 11] }, // фа лидийский
  lin: { root: 69, steps: [0, 3, 5, 7, 10] }, // пентатоника от ля
  house: { root: 60, steps: [0, 2, 4, 5, 7, 9, 11] },
};
// линия дворца: ступень по порядку места — волной, а не лестницей (вверх на две, назад на одну)
const WAVE = [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 4, 5, 3, 4, 2, 3, 1];
export function modeOf(p) {
  const z = p.items[0] && p.items[0].locus && p.items[0].locus.zone;
  return MODES[ROOM[z] || 'house'];
}
/** Высота места i в линии дворца. */
export function pitchOf(p, i) {
  const md = modeOf(p),
    d = WAVE[i % WAVE.length] + 7 * Math.floor(i / WAVE.length / 2),
    n = md.steps.length,
    o = Math.floor(d / n);
  let m = md.root + 12 * o + md.steps[((d % n) + n) % n];
  while (m > 84) m -= 12;
  return m;
}
const can = () => hasSet('upright') && !musicMuted();
/** Верно вспомненное место — одна нота пианино. */
export function placeNote(p, i) {
  if (!can()) return;
  const h = hold(RANK.note);
  if (!h) return;
  note('upright', pitchOf(p, i), 0.5, { dur: 1.6, gain: 1.1, wet: 0.7 });
  setTimeout(() => h.release(), 1800);
}
/** Дворец вспомнен целиком — его линия: места по порядку, ♩ = 72, бас по первому звуку каждых четырёх мест. */
export function palaceLine(p) {
  if (!can()) return false;
  const q = 60 / 72,
    n = p.items.length,
    h = hold(RANK.note);
  if (!h) return false;
  const voices = [];
  for (let i = 0; i < n; i++) {
    const m = pitchOf(p, i);
    voices.push(note('upright', m, 0.46 + 0.06 * (i % 4 === 0), { when: 0.4 + i * q, dur: q * 1.6, wet: 0.7 }));
    if (i % 4 === 0) {
      const b = m - 24 >= 36 ? m - 24 : m - 12;
      voices.push(note('upright', b, 0.4, { when: 0.4 + i * q, dur: q * 3.8, wet: 0.6 }));
    }
  }
  setTimeout(() => h.release(), (0.4 + n * q + 1.5) * 1000);
  return { stop: () => (voices.forEach(v => v && v.stop()), h.release()) };
}
/**
 * Шкатулка у стула в подвале: столько тактов, сколько рядов у пола (до восьми), по кругу, пока не кончится завод
 * (90 с); последние 20 с — замедляется, как настоящая. Возвращает { stop } или null.
 */
export function cellarBox(rows, { seconds = 90, onend } = {}) {
  const bars = Math.max(0, Math.min(BOX.bars, rows));
  if (!bars || !hasSet('celesta') || musicMuted()) return null;
  const h = hold(RANK.record);
  if (!h) return null;
  const e8 = 60 / BOX.bpm / 2,
    barLen = 6 * e8,
    loop = bars * barLen,
    voices = [];
  let t = 0.3,
    stopped = false;
  const play = BOX.notes.filter(x => x.bar < bars);
  // время в «секундах завода» → настоящее: к концу пружина слабеет
  const slow = s => (s < seconds - 20 ? s : seconds - 20 + (s - seconds + 20) * (1 + ((s - seconds + 20) / 20) * 0.9));
  for (let k = 0; t < seconds; k++) {
    for (const x of play) {
      const s = t + x.bar * barLen + x.e * e8;
      if (s >= seconds) break;
      voices.push(note('celesta', x.m, x.v, { when: slow(s), dur: x.d * e8 * 1.5, gain: 0.9, wet: 0.5 }));
    }
    t += loop + (bars < BOX.bars ? barLen : 0); // неполная шкатулка: после последнего такта — пустой такт
  }
  const end = setTimeout(
    () => {
      stopped = true;
      h.release();
      if (onend) onend();
    },
    slow(seconds) * 1000 + 800
  );
  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(end);
      voices.forEach(v => v && v.stop(0.3));
      h.release();
    },
  };
}

/**
 * Седьмой голос «Прелюдии хранителей» (Д6): ноты первого дворца посетителя на тактах 24–31 прелюдии, пианино,
 * в среднем регистре (до–до), притянутые к звукам аккорда своего такта. at — время начала записи в контексте звука,
 * dest — узел, куда идёт запись (громкость по расстоянию). Без дворца — пауза: «паузу я всегда считала частью музыки».
 */
export function seventhVoice(p, at, dest) {
  if (!p || !p.items || !p.items.length || !hasSet('upright')) return [];
  const bars = GRID.visitor,
    span = bars.length * GRID.bar,
    n = Math.min(p.items.length, bars.length * 2),
    step = span / n,
    out = [];
  let prev = 66;
  for (let j = 0; j < n; j++) {
    const t = bars[0].t + j * step,
      bar = bars[Math.min(bars.length - 1, Math.floor((t - bars[0].t) / GRID.bar))],
      raw = pitchOf(p, j),
      cand = [];
    for (let m = GRID.lo; m <= GRID.hi; m++) if (bar.pcs.includes(m % 12)) cand.push(m);
    // ближе к высоте места, но и к прежней ноте — линия, а не скачки
    const m = cand.reduce((a, b) =>
      Math.abs(b - raw) * 0.6 + Math.abs(b - prev) * 0.4 < Math.abs(a - raw) * 0.6 + Math.abs(a - prev) * 0.4 ? b : a
    );
    prev = m;
    out.push(note('upright', m, 0.48, { when: Math.max(0, at - audioNow() + t), dur: step * 0.9, gain: 1.2, dest }));
  }
  return out;
}
