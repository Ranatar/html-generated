// Панели верстака: рамка, инспектор камня, строка конструкции, дерево, паспорт.
// Каждая функция перерисовывает свою панель целиком из состояния — так проще держать их в согласии.

import { LEX, LEXICON, FIELDS, FAMILIES, hardnessClass } from '../data/lexicon.js';
import { CUTS, SETTINGS, METALS, GROUNDS, ITEMS, WEAR, JOINS, MELODIES, ORIENTS, GLOSS_ABBR, GEOMETRIES, CASES, MARSHAL, ENAMELS } from '../data/grammar.js';
import { serialize, LEVELS } from '../core/index.js';
import { find, ancestors } from '../core/edit.js';
import { stoneSVG } from '../render/svg/stone.js';
import { nameOf } from '../core/read.js';

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let mini = 0;
export function miniStone(mat, opts = {}, size = 20, extra = {}) {
  const e = LEX[mat];
  const st = Object.assign({ id: 'm' + mat + (++mini), mat, color: e && e.colors ? e.colors[0] : null, cut: e ? e.defaultCut : 'cab', orient: { flip: '↑', axis: null, tremble: false }, setting: 'bez' }, extra);
  const r = stoneSVG(st, size / 2, size / 2, size * 0.42, { theme: opts.theme, light: opts.light, uid: () => 'mi' + (++mini) });
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><defs>${r.defs}</defs>${r.svg}</svg>`;
}

const HC = { bearing: '9–10', full: '7–8', limited: '5–7', peripheral: '<5' };

// ── лоток ──
export function trayHTML(group, query, opts) {
  const q = (query || '').trim().toLowerCase().replace(/ё/g, 'е');
  const match = (e) => !q || [e.code, e.name, e.gloss, FIELDS[e.field], FAMILIES[e.family]].join(' ').toLowerCase().replace(/ё/g, 'е').includes(q);
  const groups = {};
  for (const e of LEXICON) {
    if (!match(e)) continue;
    const k = group === 'family' ? FAMILIES[e.family] : FIELDS[e.field];
    (groups[k] = groups[k] || []).push(e);
  }
  const keys = Object.keys(groups);
  if (!keys.length) return '<p class="empty">Ничего не нашлось.</p>';
  return keys.map(k => `<div class="tray-group"><h4>${esc(k)}</h4><div class="chips">` +
    groups[k].map(e => `<span class="chip h-${hardnessClass(e)}" draggable="true" data-mat="${e.code}" title="${esc(e.name)} — ${esc(e.gloss.replace(/-/g, ' '))}; твёрдость ${e.mohs.join('–')}${e.organic ? '; органика' : ''}; огранки: ${esc(e.cuts.map(c => CUTS[c].name).join(', '))}">${miniStone(e.code, opts)}${esc(e.name)}<span class="hc">${HC[hardnessClass(e)]}</span></span>`).join('') +
    '</div></div>').join('');
}

// ── рамка ──
export function frameBarHTML(u) {
  const f = u.frame;
  const sel = (name, val, entries, empty) => `<select data-frame="${name}">${empty ? `<option value="">${empty}</option>` : ''}${entries.map(([k, v]) => `<option value="${k}"${k === val ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  return [
    `<label>подложка ${sel('ground', f.ground, Object.entries(GROUNDS).map(([k, g]) => [k, g.name]))}</label>` +
      (f.ground === 'enamel' ? ` <label>цвет эмали ${sel('groundColor', f.groundColor || 'blu', Object.entries(ENAMELS).map(([k, e]) => [k, `${e.fem} — ${e.world.split(':')[0]}`]))}</label>` : ''),
    `<label>металл ${sel('metal', f.metal, Object.entries(METALS).map(([k, m]) => [k, `${m.name} — ${m.mood}`]))}</label>`,
    `<label>изделие ${sel('item', f.item || '', Object.entries(ITEMS).map(([k, i]) => [k, i.name]), '—')}</label>`,
    `<label>носить ${sel('wear', f.wear || '', Object.entries(WEAR).map(([k, w]) => [k, w.name]), '—')}</label>`,
    `<label>якорь ${sel('anchor', u.anchor || '', [['↥', 'ушко ↥'], ['⟐', 'замок ⟐']], 'нет')}</label>`,
    `<label>конец ${sel('terminator', u.terminator || '', [['⟐', 'замок ⟐'], ['!', 'капля !']], 'нет')}</label>`,
    `<label>футляр ${sel('case', f.case || '', Object.entries(CASES).map(([k, c]) => [k, c.name]), '—')}</label>`,
    `<label>девиз <input data-frame="motto" type="text" value="${esc(f.motto || '')}" placeholder="гравировка на обороте" style="width:170px"></label>`,
  ].join('');
}

// ── инспектор ──
export function inspectorHTML(u, id, opts, issues) {
  if (!u) return '';
  const h = id ? find(u, id) : null;
  if (!h || (h.node.type !== 'stone' && h.node.type !== 'pave')) {
    return `<h2>Камень</h2><p class="empty">Выберите камень на верстаке, чтобы задать огранку, ориентацию, оправу и ранг. Нового — возьмите из лотка.</p>`;
  }
  const st = h.node.type === 'pave' ? h.node.stone : h.node;
  const e = LEX[st.mat];
  if (!e) return `<p class="empty">Неизвестный вид ${esc(st.mat)}</p>`;
  const myIssues = (issues || []).filter(i => i.ids.includes(st.id));
  const btn = (attr, val, label, on, dis, title) => `<button data-${attr}="${esc(val)}"${on ? ' class="on"' : ''}${dis ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}>${label}</button>`;
  const cutBtns = Object.keys(CUTS).map(c => btn('cut', c, CUTS[c].name, st.cut === c, !e.cuts.includes(c), e.cuts.includes(c) ? `${CUTS[c].pos}; ${CUTS[c].aspect}` : `${e.name} так не режут (§4.5)`)).join('');
  const guest = h.key === 'inlays', cadence = h.key === 'cadence';
  const GUEST_SETTINGS = ['flu', 'bez', 'pra'];
  const setBtns = Object.keys(SETTINGS).map(s => btn('setting', s, SETTINGS[s].name, st.setting === s, guest && !GUEST_SETTINGS.includes(s), guest && !GUEST_SETTINGS.includes(s) ? 'в гнезде камня — только заподлицо, глухая или крапановая оправа (§5.8)' : SETTINGS[s].meaning)).join('');
  const role = guest ? `<div class="mean">Вставка в гнезде: ${esc((LEX[h.parent.mat] || {}).name || h.parent.mat)} — носитель (§5.8)</div>` : cadence ? '<div class="mean">Каденционный знак (§9.6)</div>' : '';
  const pleo = e.pleo ? ['a', 'b', 'c'].filter(a => e.pleo[a]).map(a => btn('axis', a, '↺' + a, st.orient.axis === a, false, e.pleo[a].gloss.replace(/-/g, ' '))).join('') + btn('axis', '', 'нет', !st.orient.axis) : '';
  const colors = e.colors ? e.colors.map(c => btn('color', c, `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${colorDot(c)}"></i> ${MELODIES[c].name}`, st.color === c, false, MELODIES[c].melody + ': ' + MELODIES[c].meaning)).join('') : '';
  const rankOpts = ['', 1, 2, 3, 4, 5].map(r => `<option value="${r}"${(st.rank == null ? '' : st.rank) === r ? ' selected' : ''}>${r === '' ? 'по соседям' : r}</option>`).join('');
  const parentKinds = ancestors(u, h.node.id).map(a => a.type);
  return `
  <div class="insp-title">${miniStone(st.mat, opts, 40, { cut: st.cut, color: st.color, orient: st.orient })}<div><b>${esc(e.name)}</b> <code>${e.code}</code><small>${esc(FIELDS[e.field])} · «${esc(e.gloss.replace(/-/g, ' '))}» · ${esc(FAMILIES[e.family])}</small>
  <small>Моос ${e.mohs[0] === e.mohs[1] ? e.mohs[0] : e.mohs.join('–')}${e.cleavage === 'perfect' ? ' · совершенная спайность' : ''} · ${({ transparent: 'прозрачный', translucent: 'просвечивает', opaque: 'непрозрачный' })[e.optic]}${e.organic ? ' · органика' : ''}</small></div></div>
  ${role}
  <div class="row"><span>вид</span><select data-mat>${LEXICON.map(x => `<option value="${x.code}"${x.code === st.mat ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
  ${e.colors ? `<div class="row"><span>цвет</span><div class="opts">${colors}</div></div>` : ''}
  <div class="row"><span>огранка</span><div class="opts">${cutBtns}</div></div>
  <div class="mean">${esc(CUTS[st.cut].pos)}${CUTS[st.cut].aspect !== '—' ? ', ' + esc(CUTS[st.cut].aspect) : ''}</div>
  <div class="row"><span>ориентация</span><div class="opts">${btn('flip', '↑', '↑ площадкой', st.orient.flip === '↑', false, 'утверждение')}${btn('flip', '↓', '↓ калеттой', st.orient.flip === '↓', false, 'ирония или вопрос')}${btn('tremble', st.orient.tremble ? '0' : '1', '≈ дрожит', st.orient.tremble, false, 'модус возможного; снимает нагрузку')}</div></div>
  ${e.pleo ? `<div class="row"><span>ось</span><div class="opts">${pleo}</div></div>` : ''}
  <div class="row"><span>оправа</span><div class="opts">${setBtns}</div></div>
  <div class="mean">${esc(SETTINGS[st.setting].meaning)}</div>
  <div class="row"><span>ранг</span><select data-rank>${rankOpts}</select></div>
  ${myIssues.length ? `<ul class="issues">${myIssues.map(i => `<li class="lv-${i.level}"><span class="lv lv-${i.level}">${LEVELS[i.level]}</span>${esc(i.msg)}</li>`).join('')}</ul>` : ''}
  <div class="btnrow">
    ${cadence ? '' : '<button data-act="left" title="Переставить влево (←)">←</button><button data-act="right" title="Переставить вправо (→)">→</button><button data-act="dup">дублировать</button>'}<button data-act="remove" title="Delete">убрать</button>
  </div>
  ${guest || cadence ? '' : `<div class="btnrow">
    <button data-wrap="group">в группу</button><button data-wrap="ring">в кольцо</button><button data-wrap="ringOpen">в открытое кольцо</button>
    <button data-wrap="rosette">центр розетки</button><button data-wrap="axial">медиатор оси</button>${h.node.type === 'stone' ? '<button data-wrap="pave">паве</button>' : ''}
    <button data-act="cadence" title="Малый знак, делающий идиому своей (§9.6)">+ каденция</button>
    ${h.node.type === 'stone' ? '<button data-act="inlay" title="Высверлить в камне гнездо и вставить в него камень (§5.8); затем смените вид вставки в лотке">+ гнездо ⊚</button>' : ''}
  </div>`}`;
}

function colorDot(c) { return ({ red: '#b3202f', orn: '#e2701e', yel: '#e8b21e', grn: '#23865a', blu: '#2f5aa8', vio: '#8e3a8a', wht: '#e9eef2', blk: '#1b1b20', pnk: '#e7a9b6', brn: '#8a5a3a', smk: '#8a7a6a', irid: 'linear-gradient(90deg,#4ad6a0,#5aa0ff,#ff6a8a)' })[c]; }

// ── строка конструкции: объемлющие конструкции выбранного узла ──
export function structBarHTML(u, id) {
  const chain = id ? ancestors(u, id) : [];
  const nodes = chain.length ? chain : [u.body];
  const parts = [];
  for (const n of nodes) {
    if (n.type === 'seq') {
      parts.push(`<label>${n.group ? 'группа' : 'последовательность'} <select data-geo="${n.id}">${['line', 'stack', 'spiral'].map(g => `<option value="${g}"${n.geo === g ? ' selected' : ''}>${GEOMETRIES[g].name} ${GEOMETRIES[g].op}</option>`).join('')}</select></label>`);
      if (n.group) {
        parts.push(`<label>оправа группы <select data-gset="${n.id}"><option value="">—</option>${Object.keys(SETTINGS).map(s => `<option value="${s}"${n.setting === s ? ' selected' : ''}>${SETTINGS[s].name}</option>`).join('')}</select></label>`);
        parts.push(`<label>ранг группы <select data-grank="${n.id}">${['', 1, 2, 3, 4].map(r => `<option value="${r}"${(n.rank == null ? '' : n.rank) === r ? ' selected' : ''}>${r === '' ? '—' : r}</option>`).join('')}</select></label>`);
      }
    } else if (n.type === 'ring') {
      parts.push(`<label>кольцо <select data-ringopen="${n.id}"><option value="0"${!n.open ? ' selected' : ''}>замкнутое ◯</option><option value="1"${n.open ? ' selected' : ''}>открытое ◡</option></select></label>`);
      if (n.open) parts.push(`<button class="mini" data-addgap="${n.id}">+ лакуна</button>`);
    } else if (n.type === 'pave') {
      parts.push(`<label>паве: камней <input type="number" min="2" max="60" value="${n.n}" data-pave="${n.id}" style="width:64px"></label>`);
    } else if (n.type === 'rosette') {
      parts.push(`<span>розетка</span><button class="mini" data-addray="${n.id}">+ луч</button>`);
    } else if (n.type === 'axial') {
      parts.push(`<label><input type="checkbox" data-counter="${n.id}"${n.counter ? ' checked' : ''}> ось с переменой цветов ⇄</label>`);
    } else if (n.type === 'marshal') {
      parts.push(`<span>текст: ${esc(MARSHAL[n.mode].name)}</span>`);
    }
    if (!chain.length) break;
  }
  parts.push(`<button class="mini" data-act="add" title="Добавить горный хрусталь после выбранного камня — затем смените вид в лотке">+ камень</button>`);
  // уровень текста (§5.7): сочетание высказываний
  parts.push(`<span class="sep">текст:</span>` + Object.entries(MARSHAL).map(([k, m]) => `<button class="mini${u.body.type === 'marshal' && u.body.mode === k ? ' on' : ''}" data-marshal="${k}" title="${esc(m.meaning)}">${m.sign} ${esc(m.name)}</button>`).join('') +
    (u.body.type === 'marshal' ? '<button class="mini" data-marshal="">одно высказывание</button>' : ''));
  return parts.join('');
}

// ── дерево ──
export function treeHTML(u, sel) {
  const lab = (n) => {
    switch (n.type) {
      case 'stone': return `<span class="tnode${n.id === sel ? ' sel' : ''}" data-id="${n.id}">${esc(nameOf(n))} <code>${esc(serStone(n))}</code></span>`;
      case 'gap': return `<span class="tnode" data-id="${n.id}">лакуна __</span>`;
      case 'pave': return `<span class="tnode${n.stone.id === sel ? ' sel' : ''}" data-id="${n.stone.id}">паве ×${n.n}: ${esc(nameOf(n.stone))}</span>`;
      default: return '';
    }
  };
  const walk = (n) => {
    const cad = n.cadence ? `<li>+ каденция: ${lab(n.cadence)}</li>` : '';
    switch (n.type) {
      case 'stone': return `<li>${lab(n)}${n.inlays && n.inlays.length ? `<ul>${n.inlays.map(g => `<li>⊚ ${lab(g)}</li>`).join('')}</ul>` : ''}</li>${cad}`;
      case 'gap': case 'pave': return `<li>${lab(n)}</li>${cad}`;
      case 'seq': return `<li>${n.group ? 'группа' : ''} ${GEOMETRIES[n.geo].name}${n.setting ? ' {' + n.setting + '}' : ''}${n.rank != null ? ' [' + n.rank + ']' : ''}<ul>${n.items.map((it, k) => (k ? `<li class="op">${opLabel(n.ops[k - 1], n.geo)}</li>` : '') + walk(it)).join('')}</ul></li>${cad}`;
      case 'ring': return `<li>${n.open ? 'открытое кольцо ◡' : 'кольцо ◯'}<ul>${n.seq.items.map((it, k) => (k ? `<li class="op">${opLabel(n.seq.ops[k - 1], 'line')}</li>` : '') + walk(it)).join('')}</ul></li>${cad}`;
      case 'rosette': return `<li>розетка ⊙<ul><li>центр<ul>${walk(n.center)}</ul></li><li>лучи<ul>${n.rays.map(walk).join('')}</ul></li></ul></li>${cad}`;
      case 'marshal': return `<li>${esc(MARSHAL[n.mode].name)} ${MARSHAL[n.mode].sign}<ul>${n.parts.map((p, k) => `<li>часть ${k + 1}<ul>${walk(p)}</ul></li>`).join('')}</ul></li>`;
      case 'axial': return `<li>ось ∣${n.counter ? ' ⇄' : ''}<ul><li>A<ul>${walk(n.a)}</ul></li><li>M<ul>${walk(n.m)}</ul></li><li>B<ul>${walk(n.b)}</ul></li></ul></li>${cad}`;
    }
    return '';
  };
  return `<ul>${walk(u.body)}</ul>`;
}
function serStone(n) { let s = n.mat + (n.color ? `[${n.color}]` : '') + '.' + n.cut; if (n.orient.flip === '↓') s += '↓'; if (n.orient.axis) s += '↺' + n.orient.axis; if (n.orient.tremble) s += '≈'; return s + `{${n.setting}}` + (n.rank != null ? `[${n.rank}]` : ''); }
function opLabel(op, geo) { if (op.kind === 'geo') return ({ line: '·', stack: '⇑', spiral: '↝' })[geo]; return op.join === '=med' ? `=·${op.via}·` : op.join + ' ' + JOINS[op.join].name; }

// ── паспорт ──
export function glossHTML(reading) {
  const g = reading.gloss;
  const abbrd = (s) => esc(s).replace(/([А-ЯЁA-Z0-9+−-]{1,7})/g, (m) => GLOSS_ABBR[m] ? `<abbr title="${esc(GLOSS_ABBR[m])}">${m}</abbr>` : m);
  return `<div class="gcols">${g.map(x => `<div class="gcol" data-id="${x.id}"><span class="gn">${esc(x.notation)}</span><span class="gg">${abbrd(x.gloss)}</span><span class="gw">${esc(x.word)}</span></div>`).join('')}</div>` +
    `<div class="fg">${esc(reading.frameGloss)}</div>`;
}

export function pragHTML(p) {
  const row = (k, v) => `<dt>${k}</dt><dd>${esc(v)}</dd>`;
  return (p.text ? row('текст', p.text) : '') + row('иллокуция', p.illocution.join(', ')) + row('хранение', p.keeping) + (p.motto ? row('девиз', '«' + p.motto + '» — на обороте, для владельца') : '') + row('мир', p.world) + row('наклонение', p.mood) + row('залог', p.voice) +
    row('время', p.time) + row('лицо', p.persons.length ? p.persons.join(', ') : 'нет — монолог без адресата') + row('регистр', p.register) + row('строй', p.dialect);
}

export function issuesHTML(issues) {
  if (!issues.length) return '<li class="ok">Изделие собирается и читается без замечаний.</li>';
  return issues.map((i, k) => `<li class="lv-${i.level}" data-issue="${k}"><span class="lv lv-${i.level}">${LEVELS[i.level]}</span>${esc(i.msg)}${i.ref ? ` <small>${esc(i.ref)}</small>` : ''}</li>`).join('');
}

export function stepsHTML(steps, cur) {
  return steps.map((s, k) => `<li data-step="${k}"${k === cur ? ' class="cur"' : ''}><b>${esc(s.title)}.</b> ${esc(s.text)}</li>`).join('');
}

export function abbrHTML() {
  return Object.entries(GLOSS_ABBR).sort((a, b) => a[0].localeCompare(b[0], 'ru')).map(([k, v]) => `<div><code>${esc(k)}</code> — ${esc(v)}</div>`).join('');
}

export { serialize };
