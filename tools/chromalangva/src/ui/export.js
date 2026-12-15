// Экспорт листа: PNG (без движения), SVG схемы (раскладка, роли, слова), WebM (несколько секунд движения).
import { layout } from '../core/layout.js';
import { drawSheet, fit, spriteCache } from '../render/canvas/sheet.js';
import { palette, sheetLch } from '../render/canvas/field.js';
import { lemma, ROLE_GLOSS } from '../core/gloss.js';

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function canvasFor(R, L, scale = 2, margin = 40) {
  const W = Math.ceil((L.bbox.x1 - L.bbox.x0 + 2 * margin) * scale), H = Math.ceil((L.bbox.y1 - L.bbox.y0 + 2 * margin) * scale);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  return { c, view: fit(L, W, H, margin * scale) };
}

export function exportPng(R, opt = {}) {
  const L = layout(R, opt.layout || {});
  const { c, view } = canvasFor(R, L);
  drawSheet(c.getContext('2d'), R, L, { still: true, view, theme: opt.theme, cache: spriteCache() });
  return new Promise((res) => c.toBlob((b) => { if (!opt.noDownload) download(b, 'chromalangva.png'); res(b); }, 'image/png'));
}

// SVG схемы: не картина, а её скелет — поля кругами в цвет тела, связки, рамки, швы, подписи ролей
export function schemaSvg(R, opt = {}) {
  const L = layout(R, opt.layout || {});
  const hex = palette(null);
  const eng = opt.theme === 'engraving';
  const ink = eng ? '#1a1410' : '#d8d6cc';
  const m = 30, x0 = L.bbox.x0 - m, y0 = L.bbox.y0 - m, W = L.bbox.x1 - L.bbox.x0 + 2 * m, H = L.bbox.y1 - L.bbox.y0 + 2 * m;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}" width="${Math.round(W)}" height="${Math.round(H)}" font-family="PT Sans, sans-serif">`];
  out.push(`<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="${eng ? '#f4efe2' : hex(sheetLch())}"/>`);
  for (const f of L.frames) out.push(`<rect x="${f.x0}" y="${f.y0}" width="${f.x1 - f.x0}" height="${f.y1 - f.y0}" rx="10" fill="none" stroke="${ink}" stroke-width="1.2"${f.register === 'eg' ? ' stroke-dasharray="6 5"' : ''}/>`);
  for (const s of L.seams) out.push(`<line x1="${s.x0}" y1="${s.y0}" x2="${s.x1}" y2="${s.y1}" stroke="${ink}" stroke-width="1.6"/>`);
  const byId = new Map(R.fields.map((f) => [f.id, f]));
  for (const l of L.links) {
    const a = byId.get(l.from);
    const col = eng ? ink : a && a.body ? hex(a.body) : ink;
    const dash = l.type === 'bridge' ? ' stroke-dasharray="2 6" stroke-linecap="round"' : l.role === 'alt' ? ' stroke-dasharray="8 6"' : '';
    out.push(`<line x1="${l.x1.toFixed(1)}" y1="${l.y1.toFixed(1)}" x2="${l.x2.toFixed(1)}" y2="${l.y2.toFixed(1)}" stroke="${col}" stroke-width="${l.type === 'spiral' ? 2 : 4}"${dash}/>`);
    // охват (2.7): кольцо вокруг собственности
    if (l.type === 'embrace' && L.fields[l.from]) { const q = L.fields[l.from]; out.push(`<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${(q.r * 0.95 + 9).toFixed(1)}" fill="none" stroke="${col}" stroke-width="3"/>`); }
    const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2;
    const label = (ROLE_GLOSS[l.role] || '') + (l.val ? ' · ' + l.val : '') + (l.relWord ? ' [' + lemma(l.relWord).replace(/\./g, ' ') + ']' : '');
    if (label) out.push(`<text x="${mx.toFixed(1)}" y="${(my - 6).toFixed(1)}" font-size="10" text-anchor="middle" fill="${ink}">${esc(label)}</text>`);
  }
  for (const f of R.fields) {
    const p = L.fields[f.id];
    const fill = eng ? '#fbf7ee' : f.body ? hex(f.body) : f.lch ? hex(f.lch) : 'none';
    const sw = f.core ? 2.4 : 1.2;
    if (p.hw > p.hh * 1.3) out.push(`<rect x="${(p.x - p.hw).toFixed(1)}" y="${(p.y - p.hh).toFixed(1)}" width="${(2 * p.hw).toFixed(1)}" height="${(2 * p.hh).toFixed(1)}" rx="${p.hh.toFixed(1)}" fill="${fill}" stroke="${ink}" stroke-width="${sw}"/>`);
    else out.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.r * 0.9).toFixed(1)}" fill="${fill}" stroke="${ink}" stroke-width="${sw}"${f.gap ? ' stroke-dasharray="4 4"' : ''}/>`);
    const name = f.word ? lemma(f.word).replace(/\./g, ' ') : f.numeral ? String(f.numeral.value) : f.carrier ? f.carrier.text : f.gap ? '?' : f.swatch ? '=' + f.swatch : '';
    out.push(`<text x="${p.x.toFixed(1)}" y="${(p.y + p.hh + 13).toFixed(1)}" font-size="11" text-anchor="middle" fill="${ink}">${esc(name)}</text>`);
  }
  for (const o of L.ops) out.push(`<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${o.illoc === 'ver' ? 'none' : hex([o.tone.L, 0, 0])}" stroke="${hex([o.tone.L, 0, 0])}" stroke-width="${o.illoc === 'ver' ? 5 : 1}"/>`);
  out.push('</svg>');
  const svg = out.join('\n');
  if (!opt.noDownload) download(new Blob([svg], { type: 'image/svg+xml' }), 'chromalangva-schema.svg');
  return svg;
}

// WebM: несколько секунд подвижных форм (прогрессив, вспышка, колебание, пульсация «или»)
export function exportWebm(R, opt = {}) {
  const L = layout(R, opt.layout || {});
  const { c, view } = canvasFor(R, L, 1.5);
  c.style.position = 'fixed'; c.style.left = '-99999px'; document.body.append(c);
  const ctx = c.getContext('2d');
  const cache = spriteCache();
  const seconds = opt.seconds || 4;
  const stream = c.captureStream(30);
  const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type) { c.remove(); return Promise.reject(new Error('запись видео в этом браузере недоступна')); }
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  return new Promise((res) => {
    const t0 = performance.now();
    rec.onstop = () => { c.remove(); const b = new Blob(chunks, { type: 'video/webm' }); if (!opt.noDownload) download(b, 'chromalangva.webm'); res(b); };
    rec.start(250);
    const frame = () => {
      const t = (performance.now() - t0) / 1000;
      drawSheet(ctx, R, L, { view, t, cache, theme: opt.theme === 'engraving' || opt.theme === 'ink' || opt.theme === 'pencil' ? 'night' : opt.theme });
      if (t < seconds) requestAnimationFrame(frame); else rec.stop();
    };
    frame();
  });
}
