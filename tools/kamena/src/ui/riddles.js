// Загадки (план §8.3): три вида — «что сказано?», «какое изделие?», «соберите».
// Ответ проверяется чтением, а не сравнением с эталоном: верно любое изделие с тем же подстрочником.

import { LEXICON } from '../data/lexicon.js';
import { processText } from '../core/index.js';
import { renderPiece } from '../render/svg/piece.js';
import { esc } from './panels.js';

// Для загадок берутся только «спокойные» лексемы: твёрдые, со значением, без многоцветности —
// чтобы загадка была о смысле, а не о запретах.
const POOL = LEXICON.filter(e => !e.service && !e.colors && e.mohs[0] >= 7 && !e.pleo && e.code !== 'ALX').map(e => e.code);
const FRAMES = ['⟦GROUND: nacre; METAL: Au⟧', '⟦GROUND: gold; METAL: Au⟧', '⟦GROUND: black; METAL: Ag⟧', '⟦GROUND: none; METAL: Pt⟧', '⟦GROUND: mirror; METAL: Au⟧', '⟦GROUND: wood; METAL: Cu⟧'];

function rnd(n) { return Math.floor(Math.random() * n); }
function pick(a) { return a[rnd(a.length)]; }
function distinct(k) { const s = new Set(); while (s.size < k) s.add(pick(POOL)); return [...s]; }
const cut = (m) => (['CAR', 'ONX', 'AGT', 'CHA', 'CHR', 'RQZ'].includes(m) ? 'cab' : 'fac');
const st = (m, set, rank) => `${m}.${cut(m)}{${set}}` + (rank ? `[${rank}]` : '');

const TEMPLATES = [
  () => { const [c, a, b] = distinct(3); return `${st(c, 'bez', 1)} ⊙ {${st(a, 'pra', 2)}, ${st(b, 'pra', 2)}}`; },
  () => { const [a, b, c] = distinct(3); return `${st(a, 'bez')} ⇑ ${st(b, 'bez')} ⇑ ${st(c, 'bez')}`; },
  () => { const [a, b] = distinct(2); return `${st(a, 'bez', 1)} - ${st(b, 'wir', 2)}`; },
  () => { const [a, b, c] = distinct(3); return `◯[${st(a, 'bez')} · ${st(b, 'bez')} · ${st(c, 'bez')} · ${st(a, 'bez')}]`; },
  () => { const [a, m, b] = distinct(3); return `[${st(a, 'bez', 2)} ∣ ${st(m, 'bez', 1)} ∣ ${st(b, 'bez', 2)}]`; },
  () => { const [a, b] = distinct(2); return `${st(a, 'bez')} ~ ${st(b, 'bez')}`; },
  () => { const [a, b, c] = distinct(3); return `${st(a, 'bez')} ↝ ${st(b, 'bez')} ↝ ${st(c, 'bez')}`; },
];

export function makePiece() {
  for (let k = 0; k < 20; k++) {
    const text = pick(FRAMES) + ' ' + pick(TEMPLATES)();
    const r = processText(text);
    if (r.ast && !r.issues.some(i => i.level !== 'marked')) return { text, translation: r.translation, r };
  }
  return null;
}

// Набор из трёх изделий с разными подстрочниками.
function triple() {
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard++ < 60) {
    const p = makePiece();
    if (p && !out.some(o => o.translation === p.translation)) out.push(p);
  }
  return out;
}

export function newRiddle(kind) {
  const ps = triple();
  const answer = rnd(ps.length);
  return { kind: kind || pick(['what', 'which', 'build']), ps, answer, chosen: null };
}

function art(p, opts, prefix) {
  const svg = renderPiece(p.r.ast, { theme: opts.theme, light: opts.light, issues: p.r.issues, info: p.r.info, idPrefix: prefix, showGuides: false }).svg;
  return `<div class="art">${svg}</div>`;
}

export function riddlesHTML(rd, score, opts) {
  const head = `<h2>Загадки</h2><p class="lead">Ответ проверяется чтением: верно любое изделие, которое говорит то же самое. Счёт: <b>${score.ok}</b> из <b>${score.all}</b>.</p>
    <div class="seg" role="group" style="margin-bottom:12px"><button data-rkind="what" aria-pressed="${rd.kind === 'what'}">что сказано?</button><button data-rkind="which" aria-pressed="${rd.kind === 'which'}">какое изделие?</button><button data-rkind="build" aria-pressed="${rd.kind === 'build'}">соберите</button></div>`;
  const target = rd.ps[rd.answer];
  if (rd.kind === 'what') {
    return head + `<div class="riddle"><div class="card">${art(target, opts, 'rq')}<p>Что говорит это изделие?</p>
      <div class="ropts">${rd.ps.map((p, k) => `<button data-rans="${k}" class="${rd.chosen == null ? '' : k === rd.answer ? 'right' : k === rd.chosen ? 'wrong' : ''}">${esc(p.translation)}</button>`).join('')}</div>
      ${verdict(rd)}</div></div>`;
  }
  if (rd.kind === 'which') {
    return head + `<div class="riddle"><p class="tr big">«${esc(target.translation)}»</p><p>Какое изделие это говорит?</p>
      <div class="cards">${rd.ps.map((p, k) => `<div class="card ${rd.chosen == null ? '' : k === rd.answer ? 'right' : k === rd.chosen ? 'wrong' : ''}">${art(p, opts, 'rw' + k)}<div class="actions"><button data-rans="${k}">это</button></div></div>`).join('')}</div>
      ${verdict(rd)}</div>`;
  }
  return head + `<div class="riddle"><p>Соберите на верстаке изделие, которое скажет:</p><p class="tr big">«${esc(target.translation)}»</p>
    <p class="ref">Подойдёт любое изделие с таким подстрочником — не обязательно задуманное. Подсказка: в задуманном ${target.r.info.stones.length} камн${target.r.info.stones.length < 5 ? 'я' : 'ей'}.</p>
    <div class="actions"><button data-rbuild="1">собрать на верстаке</button><button data-rshow="1">показать задуманное</button></div>
    ${rd.shown ? `<div class="card" style="max-width:420px">${art(target, opts, 'rs')}<p class="ref mono">${esc(target.text)}</p></div>` : ''}</div>`;
}

function verdict(rd) {
  if (rd.chosen == null) return '';
  const ok = rd.chosen === rd.answer;
  return `<p class="verdict ${ok ? 'right' : 'wrong'}">${ok ? 'Верно.' : 'Неверно — верный ответ отмечен.'} <button data-rnext="1">следующая</button></p>`;
}

export function checkBuild(rd, translation) {
  return rd && rd.kind === 'build' && translation === rd.ps[rd.answer].translation;
}
