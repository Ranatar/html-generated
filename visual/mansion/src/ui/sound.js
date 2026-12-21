// Звук без единого файла: рояль сложением обертонов, вода и дверь — из шума. Включается первым действием посетителя.
let ctx = null, out = null, wet = null, noise = null; const notes = new Map(), water = new Map();
function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.connect(ctx.destination);
  const sr = ctx.sampleRate, n = sr * 1.6 | 0, ir = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }   // отзвук комнаты
  const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.16; wet.connect(cv); cv.connect(out);
  noise = ctx.createBuffer(1, sr * 2, sr); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return ctx;
}
/** Тон рояля: обертоны с лёгкой негармоничностью, верхние гаснут быстрее; удар молоточка — короткий шум. */
export function pianoSamples(midi, sr) {
  const f0 = 440 * 2 ** ((midi - 69) / 12), T = Math.min(7, 1.6 + 5.2 * 2 ** (-(midi - 45) / 18)), n = sr * T | 0, out = new Float32Array(n), B = 0.00035 * 2 ** ((midi - 60) / 14); let peak = 0;
  for (let k = 1; k <= 14; k++) { const f = f0 * k * Math.sqrt(1 + B * k * k); if (f > sr * 0.42 || f > 11000) break; const a = Math.abs(Math.sin(Math.PI * k * 0.121)) / k ** (0.95 + (midi - 60) * 0.008) , t1 = T * 0.42 / (1 + 0.32 * (k - 1)), t2 = t1 * 0.22; for (const det of [0.9996, 1.0005]) { const w = 2 * Math.PI * f * det / sr; const c = 2 * Math.cos(w), e1 = Math.exp(-1 / (t1 * sr)), e2 = Math.exp(-1 / (t2 * sr)); let s0 = 0, s1 = Math.sin(w), A1 = a * 0.55, A2 = a * 0.45; for (let i = 0; i < n; i++) { out[i] += s0 * (A1 + A2); A1 *= e1; A2 *= e2; const s = c * s1 - s0; s0 = s1; s1 = s; } } }
  let lp = 0; for (let i = 0; i < sr * 0.03; i++) { lp += 0.25 * ((Math.sin(i * 12.9898) * 43758.5453 % 1) - lp); out[i] += lp * 0.12 * (1 - i / (sr * 0.03)); }
  const at = sr * 0.0025; for (let i = 0; i < at; i++) out[i] *= i / at; const tail = sr * 0.12; for (let i = 0; i < tail; i++) out[n - 1 - i] *= i / tail; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i])); for (let i = 0; i < n; i++) out[i] *= 0.8 / peak; return out;
}
export function noteOn(midi, vel = 0.8) {
  const c = start(); if (!c) return null; if (!notes.has(midi)) { const s = pianoSamples(midi, c.sampleRate), b = c.createBuffer(1, s.length, c.sampleRate); b.copyToChannel(s, 0); notes.set(midi, b); }
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = notes.get(midi); g.gain.value = 0.5 * vel; s.connect(g); g.connect(out); g.connect(wet); s.start(); return { stop: (soft = 0.22) => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0008, t + soft); s.stop(t + soft + 0.05); } };
}
export function waterOn(id, big = false) { const c = start(); if (!c || water.has(id)) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); f.type = 'bandpass'; f.frequency.value = big ? 2600 : 1500; f.Q.value = 0.5; g.gain.value = 0; g.gain.linearRampToValueAtTime(big ? 0.12 : 0.07, c.currentTime + 0.4); s.connect(f); f.connect(g); g.connect(out); s.start(); water.set(id, { s, g, big }); }
export function waterOff(id) { const w = water.get(id); if (!w) return; water.delete(id); w.g.gain.cancelScheduledValues(ctx.currentTime); w.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); w.s.stop(ctx.currentTime + 0.8); }
/** Громкость воды по расстоянию до посетителя. */
export function waterDistance(id, d) { const w = water.get(id); if (w && ctx) w.g.gain.setTargetAtTime((w.big ? 0.12 : 0.07) / (1 + (d / 2.2) ** 2), ctx.currentTime, 0.2); }
export function thud(k = 1) { const c = start(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = noise; f.type = 'lowpass'; f.frequency.value = 260 * k; g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); s.connect(f); f.connect(g); g.connect(out); g.connect(wet); s.start(t, Math.random()); s.stop(t + 0.2); }
export const quiet = () => { for (const id of [...water.keys()]) waterOff(id); };
