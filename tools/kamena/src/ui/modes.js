// Режимы-документы: Словарь (матрица «корень × мелодия» и индекс), Образцы, Апофатика.

import { LEXICON, FIELDS, FAMILIES, hardnessClass } from '../data/lexicon.js';
import { MELODIES, CUTS } from '../data/grammar.js';
import { SAMPLES, IDIOMS, APOPHATIC } from '../data/texts.js';
import { processText, LEVELS } from '../core/index.js';
import { renderPiece } from '../render/svg/piece.js';
import { esc, miniStone } from './panels.js';

const MEL_ORDER = ['red', 'orn', 'yel', 'grn', 'blu', 'vio', 'pnk', 'wht', 'smk', 'blk', 'brn', 'irid'];

export function dictHTML(opts) {
  // строки — семьи; клетка — лексема семьи с данной мелодией (у многоцветных видов — по каждому цвету)
  const fams = [...new Set(LEXICON.map(e => e.family))];
  const cellsOf = (fam, mel) => LEXICON.filter(e => e.family === fam && ((e.melody === mel && !e.colors) || (e.colors && e.colors.includes(mel))));
  const rows = fams.map(fam => {
    const tds = MEL_ORDER.map(mel => {
      const list = cellsOf(fam, mel);
      if (!list.length) return '<td class="lac" title="лакуна: такого слова нет — нет такого минерала"></td>';
      return `<td>${list.map(e => `<span class="cell" data-mat="${e.code}" data-color="${e.colors ? mel : ''}" title="${esc(e.name)}: ${esc(e.gloss.replace(/-/g, ' '))}">${miniStone(e.code, opts, 30, e.colors ? { color: mel } : {})}<b>${esc(e.name)}${e.colors ? ' <small>[' + mel + ']</small>' : ''}</b><i>${esc(e.gloss.replace(/-/g, ' '))}</i></span>`).join('')}</td>`;
    }).join('');
    return `<tr><th class="fam">${esc(FAMILIES[fam])}</th>${tds}</tr>`;
  }).join('');
  const special = LEXICON.filter(e => !e.colors && !e.melody);
  const head = `<tr><th class="fam"></th>${MEL_ORDER.map(m => `<th title="${esc(MELODIES[m].meaning)}">${esc(MELODIES[m].name)}<br><i>${MELODIES[m].melody}</i></th>`).join('')}</tr>`;
  const idx = LEXICON.map(e => `<tr data-mat="${e.code}"><td><code>${e.code}</code></td><td>${esc(e.name)}</td><td>${esc(e.gloss.replace(/-/g, ' '))}</td><td>${esc(FIELDS[e.field])}</td><td>${e.mohs[0] === e.mohs[1] ? e.mohs[0] : e.mohs.join('–')}</td><td>${({ none: '—', poor: 'несоверш.', distinct: 'ясная', perfect: 'совершенная' })[e.cleavage]}</td><td>${({ transparent: 'прозрачный', translucent: 'просвечивает', opaque: 'непрозрачный' })[e.optic]}</td><td>${e.cuts.map(c => CUTS[c].name).join(', ')}</td></tr>`).join('');
  return `<h2>Словарь: корень × мелодия</h2>
  <p class="lead">Строки — минеральные семьи (консонантные корни), столбцы — мелодии (огласовки). Заполненная клетка — лексема; заштрихованная — лакуна языка: такого слова нет, потому что нет такого минерала. Щелчок по камню кладёт его на верстак.</p>
  <div style="overflow:auto"><table class="matrix">${head}${rows}</table></div>
  ${special.length ? `<p class="lead" style="margin-top:12px">Вне матрицы — лексемы, цвет которых зависит от света или выбирается поворотом: ${special.map(e => `<a href="#" data-mat="${e.code}">${esc(e.name)}</a>`).join(', ')}.</p>` : ''}
  <h2 style="margin-top:20px">По смысловым полям</h2>
  <p class="lead">Лексикон §3: одно поле собирает камни разных корней — так видно, чем «закон» сапфира отличается от «дали» аквамарина.</p>
  <div class="fields">${Object.keys(FIELDS).filter(f => LEXICON.some(e => e.field === f)).map(f => `<div class="field"><h4>${esc(FIELDS[f])}</h4>${LEXICON.filter(e => e.field === f).map(e => `<a href="#" class="fchip" data-mat="${e.code}">${miniStone(e.code, opts, 22)}<span><b>${esc(e.name)}</b> — ${esc(e.gloss.replace(/-/g, ' '))}</span></a>`).join('')}</div>`).join('')}</div>
  <h2 style="margin-top:20px">Индекс корней и физика</h2>
  <table class="idx"><tr><th>код</th><th>вид</th><th>значение</th><th>поле</th><th>Моос</th><th>спайность</th><th>оптика</th><th>допустимые огранки</th></tr>${idx}</table>`;
}

function card(item, opts, extra) {
  const r = processText(item.text, { light: opts.light });
  if (!r.ast) return `<div class="card"><h3>${esc(item.title)}</h3><p>Ошибка разбора: ${esc(r.errors[0].msg)}</p></div>`;
  const p = renderPiece(r.ast, { theme: opts.theme, light: opts.light, issues: r.issues, info: r.info, idPrefix: 'c' + item.id + '_' });
  return `<div class="card" data-id="${item.id}">
    <div class="art">${p.svg}</div>
    <h3>${esc(item.title)}</h3>${item.ref ? `<span class="ref">${esc(item.ref)}</span>` : ''}
    ${extra(r)}
    <div class="actions"><button data-load="${item.id}">на верстак</button></div>
  </div>`;
}

export function samplesHTML(opts, idiomMode) {
  const samples = SAMPLES.map(s => card(s, opts, (r) => `
    ${s.translation ? `<p class="tr">«${esc(s.translation)}»</p>` : ''}
    ${s.note ? `<p class="ref">${esc(s.note)}</p>` : ''}
    <p class="ref">Подстрочник: ${esc(r.translation)}</p>`)).join('');
  const idioms = IDIOMS.map(i => card(i, opts, (r) => `
    <p class="tr">${idiomMode[i.id] === 'literal' ? 'Пословно: ' + esc(r.translation) : esc(i.meaning)}</p>
    <div class="seg small" role="group"><button data-idiom="${i.id}" data-way="idiom" aria-pressed="${idiomMode[i.id] !== 'literal'}">идиоматически</button><button data-idiom="${i.id}" data-way="literal" aria-pressed="${idiomMode[i.id] === 'literal'}">пословно</button></div>`)).join('');
  return `<h2>Образцовые тексты</h2><p class="lead">Пять текстов спецификации (§11), герб Mírë Nolmeo и четыре образца версии 1.2 (хиазм, союз, родословная, притязание) — по грамматике Camena 1.4; в гербе центр — опал с гнёздами (§5.8), поле — синяя эмаль (§7.2).</p><div class="cards">${samples}</div>
  <h2 style="margin-top:22px">Идиомы</h2><p class="lead">Застывшие композиции (§9.5): их значение не складывается из значений камней. Малый каденционный знак делает идиому «своей», не разрушая её (§9.6).</p><div class="cards">${idioms}</div>`;
}

export function apoHTML(opts, opened) {
  const cards = APOPHATIC.map(a => {
    const r = processText(a.start, { light: opts.light });
    const p = renderPiece(r.ast, { theme: opts.theme, light: opts.light, issues: r.issues, info: r.info, idPrefix: 'a' + a.id + '_' });
    const bad = r.issues.filter(i => i.level !== 'marked');
    const verdict = bad.length ? bad.map(i => `<span class="lv lv-${i.level}">${LEVELS[i.level]}</span>${esc(i.msg)}`).join('<br>') : 'Изделие собирается — но посмотрите, что оно на самом деле говорит.';
    let fixPart = '';
    if (opened[a.id] && a.fix) {
      const rf = processText(a.fix, { light: opts.light });
      const pf = renderPiece(rf.ast, { theme: opts.theme, light: opts.light, issues: rf.issues, info: rf.info, idPrefix: 'af' + a.id + '_' });
      fixPart = `<p class="ref">${esc(a.hint)}</p><div class="art">${pf.svg}</div><p class="ref">Подстрочник: ${esc(rf.translation)}</p><p class="lesson">${esc(a.lesson)}</p>`;
    }
    return `<div class="card" data-id="${a.id}">
      <div class="art">${p.svg}</div>
      <h3>${esc(a.title)}</h3><span class="ref">Прил. ${esc(a.ref)}</span>
      <p>${esc(a.aim)}</p>
      <p class="verdict">${verdict}</p>
      <p class="ref">Подстрочник: ${esc(r.translation)}</p>
      ${fixPart}
      <div class="actions"><button data-load="${a.id}">попробовать на верстаке</button>${opened[a.id] ? '' : `<button data-open="${a.id}">что говорит материя</button>`}</div>
    </div>`;
  }).join('');
  return `<h2>Апофатика</h2><p class="lead">То, что Камена структурно сказать не может, — её выразительный предел (Прил. D). Здесь можно попробовать сказать невозможное и увидеть, в каком месте материя отказывается.</p><div class="cards">${cards}</div>`;
}
