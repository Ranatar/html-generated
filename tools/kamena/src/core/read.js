// Чтение высказывания по алгоритму §10.5: восемь шагов, поморфемный глосс, прагматика.

import { LEX, FAMILIES } from '../data/lexicon.js';
import { CUTS, SETTINGS, METALS, GROUNDS, ITEMS, WEAR, JOINS, MELODIES, GEOMETRIES, DIALECTS, LUSTER_REGISTER, CASES, MARSHAL, groundOf } from '../data/grammar.js';
import { analyze } from './analyze.js';
import { matchIdiom } from './idiom.js';

// Лексическое значение камня с учётом оси плеохроизма, света (александрит) и цвета.
export function lexeme(st, opts = {}) {
  const e = LEX[st.mat];
  if (!e) return { gloss: st.mat, tr: [st.mat, st.mat, st.mat, st.mat, st.mat, st.mat], color: '#888' };
  if (st.orient && st.orient.axis && e.pleo && e.pleo[st.orient.axis]) {
    const p = e.pleo[st.orient.axis];
    return { gloss: p.gloss, tr: p.tr, color: p.color || e.render.base, axis: st.orient.axis };
  }
  if (e.alex) {
    const a = (opts.light === 'lamp' || opts.light === 'candle') ? e.alex.lamp : e.alex.day;
    return { gloss: a.gloss, tr: a.tr, color: a.color };
  }
  if (st.mat === 'SPL' && st.color === 'blk' && e.trBlk) return { gloss: 'плотное-«нет»', tr: e.trBlk, color: '#151518' };
  return { gloss: e.gloss, tr: e.tr, color: e.render.base };
}

export function melodyOf(st) {
  const e = LEX[st.mat];
  if (!e) return null;
  return st.color || e.melody;
}

const PAST = new Set(['PER', 'AMB', 'ALM', 'PYR', 'AGT', 'JET']);
const FUTURE = new Set(['EME', 'TSA', 'DEM', 'CHR', 'PDT', 'MOR']);
const POSSIBLE = new Set(['MOO', 'OPA', 'LAB']);

export function read(u, opts = {}) {
  const info = opts.info || analyze(u);
  const f = u.frame;
  const G = groundOf(f), M = METALS[f.metal];
  const steps = [];
  const stones = info.stones.filter(r => r.ctx.role !== 'cadence');

  // 1. Рамка
  steps.push({ n: 1, title: 'Рамка', ids: [],
    text: `Подложка — ${G.name}: ${G.world}. Металл — ${M.name}: наклонение ${M.mood}, залог ${M.voice}.` +
      (f.item ? ` Изделие — ${ITEMS[f.item].name}: ${ITEMS[f.item].illoc}.` : '') +
      (f.wear ? ` Носится ${WEAR[f.wear].name}: ${WEAR[f.wear].meaning}.` : '') +
      (f.case ? ` Хранится: ${CASES[f.case].name} — ${CASES[f.case].meaning}.` : '') +
      (f.motto ? ` На обороте гравирован девиз «${f.motto}» — словесная речь рядом с каменной.` : '') });

  // 2. Якорь
  const hasStack = info.constructions.some(c => c.kind === 'stack');
  let anchorText;
  if (u.anchor === '↥') anchorText = 'Ушко задаёт верх' + (hasStack ? ': вертикаль читается снизу вверх, от имманентного к трансцендентному.' : '.');
  else if (u.anchor === '⟐') anchorText = 'Замок задаёт начало строки: читать от замка.';
  else anchorText = 'Якоря нет: высказывание вневременно́е, читается в копулятивном модусе.';
  steps.push({ n: 2, title: 'Якорь', ids: [], text: anchorText });

  // 3. Вершина
  const vNames = info.vertex.map(s => nameOf(s));
  steps.push({ n: 3, title: 'Вершина', ids: info.vertex.map(s => s.id),
    text: info.hypotactic && info.vertex.length
      ? `Вершина — ${vNames.join(', ')}: синтаксический корень, управляет остальными.`
      : `Вершины нет: все камни равны — паратаксис${vNames.length ? ' (' + vNames.join(', ') + ')' : ''}.` });

  // 4. Геометрия
  const kinds = info.constructions.map(c => c.kind);
  const geoText = kinds.length
    ? [...new Set(kinds)].map(k => MARSHAL[k] ? `уровень текста: ${MARSHAL[k].name} — ${MARSHAL[k].meaning}` : `${GEOMETRIES[k].name} — ${GEOMETRIES[k].construction}`).join('; ') + '.' +
      (info.constructions.some(c => c.kind === 'axial' && c.node.counter) ? ' Ось с переменой цветов: хиазм — каждый край читается в огласовке другого.' : '')
    : 'Одиночный камень: высказывание из одного слова.';
  steps.push({ n: 4, title: 'Геометрия', ids: [], text: cap(geoText) });

  // 5. Соединения
  steps.push({ n: 5, title: 'Соединения', ids: info.joins.flatMap(j => [j.left.id, j.right.id]),
    text: info.joins.length
      ? info.joins.map(j => `${JOINS[j.op.join].name} (${j.op.join === '=med' ? '=·' + j.op.via + '·' : j.op.join}) — ${JOINS[j.op.join].meaning}`).join('; ') + '.'
      : 'Соединений нет: камни соседствуют без скрепы.' });

  // 6. Оправы и ориентации
  const setTexts = stones.map(r => {
    const s = r.stone, S = SETTINGS[s.setting];
    let t = `${nameOf(s)} — ${S.name}: ${S.meaning}`;
    if (s.orient.flip === '↓') t += '; перевёрнут — ирония или вопрос';
    if (s.orient.tremble) t += '; дрожит — модус возможного';
    if (s.orient.axis) t += `; повёрнут по оси ${s.orient.axis}`;
    return t;
  });
  steps.push({ n: 6, title: 'Оправы и ориентации', ids: stones.map(r => r.stone.id), text: setTexts.join('. ') + '.' });

  // 7. Огранки и цвета
  const cutTexts = stones.map(r => {
    const s = r.stone, C = CUTS[s.cut], mel = melodyOf(s);
    return `${nameOf(s)} — ${C.name}: ${C.pos}` + (C.aspect !== '—' ? `, ${C.aspect}` : '') + (mel ? `; мелодия ${MELODIES[mel].melody} (${MELODIES[mel].meaning})` : '');
  });
  steps.push({ n: 7, title: 'Огранки и цвета', ids: stones.map(r => r.stone.id), text: cutTexts.join('. ') + '.' });

  // 8. Глосс
  const gloss = stones.map(r => glossStone(r, info, opts, u));
  const dir = u.anchor === '↥' && hasStack ? 'читать снизу вверх' : u.anchor ? 'читать от якоря' : 'вне времени';
  const frameGloss = `GROUND=${f.ground}${f.groundColor ? '[' + f.groundColor + ']' : ''} → ${G.gloss} ; METAL=${f.metal} → ${M.gloss} ; ${dir}`;
  steps.push({ n: 8, title: 'Глосс', ids: [], text: gloss.map(g => g.gloss).join('  ') });

  // прагматика
  const prag = pragmatics(u, info, opts);
  const cadRec = info.stones.find(r => r.ctx.role === 'cadence');
  let idiom = matchIdiom(u);
  let cadence = null;
  if (!idiom && cadRec) {
    const of = cadRec.ctx.of;
    const stripped = Object.assign({}, of); delete stripped.cadence;
    const base = matchIdiom({ frame: u.frame, body: stripped });
    if (base) { idiom = base; cadence = { stone: cadRec.stone, owner: cadenceOwner(cadRec.stone) }; }
  }

  return { steps, gloss, frameGloss, pragmatics: prag, idiom, cadence, info };
}

function cadenceOwner(st) {
  const m = { RUB: 'моя', CAR: 'моим словом', SAP: 'по закону, ничья лично', PER: 'памятная', ALX: 'здешняя, сейчас', AQU: 'издалека', JET: 'траурная' };
  return m[st.mat] || ('«' + (LEX[st.mat] ? LEX[st.mat].gloss : st.mat) + '»');
}

export function glossStone(rec, info, opts, u) {
  const s = rec.stone, L = lexeme(s, opts);
  const parts = [L.gloss];
  let mel = s.color ? MELODIES[s.color].melody : null;
  // хиазм: корень края оси читается в огласовке противоположного края (§5.6)
  let chiasm = false;
  if (rec.ctx.axial && rec.ctx.axial.counter) {
    const other = rec.ctx.side === 'a' ? rec.ctx.axial.b : rec.ctx.axial.a;
    const os = other && other.type === 'stone' ? other : null;
    const om = os && (os.color || (LEX[os.mat] && LEX[os.mat].melody));
    if (om) { mel = MELODIES[om].melody; chiasm = true; }
  }
  if (mel) parts[0] += '.' + mel;
  parts.push(CUTS[s.cut].gloss);
  parts.push(SETTINGS[s.setting].gloss);
  if (s.orient.flip === '↓') parts.push('ИРОН');
  if (s.orient.tremble) parts.push('ПОТ');
  if (s.orient.axis) parts.push('↺' + s.orient.axis);
  if (chiasm) parts.push('ХИАЗМ');
  if (rec.ctx.role === 'inlay') parts.push('ВНУТР');
  // повтор вида: цикл, анафора, итератив
  const idx = info.stones.indexOf(rec);
  const earlier = info.stones.slice(0, idx).find(r => r.stone.mat === s.mat && r.ctx.role !== 'cadence');
  if (earlier && rec.ctx.role !== 'cadence') {
    const rNow = info.effRank.get(s.id) || s.rank || 1, rThen = info.effRank.get(earlier.stone.id) || earlier.stone.rank || 1;
    if (rec.ctx.inRing && !rec.ctx.inRing.open && rNow === rThen) parts.push('ЦИКЛ');
    else if (rNow > rThen) parts.push('АНАФ');
    else parts.push('ИТЕР');
  }
  let g = parts.filter(Boolean).join('-');
  const medJ = info.joins.find(j => j.op.join === '=med' && containsStone(j.left, s.id));
  if (medJ) g += '=ИНС';
  if (rec.ctx.role === 'cadence') g = '+' + g;
  return { id: s.id, notation: s.mat + '.' + s.cut, gloss: g, word: L.tr[0], color: L.color };
}

function containsStone(n, id) {
  if (!n) return false;
  if (n.type === 'stone') return n.id === id;
  if (n.type === 'seq') return n.items.some(x => containsStone(x, id));
  if (n.type === 'ring') return containsStone(n.seq, id);
  if (n.type === 'rosette') return containsStone(n.center, id) || n.rays.some(x => containsStone(x, id));
  if (n.type === 'axial') return [n.a, n.m, n.b].some(x => containsStone(x, id));
  if (n.type === 'pave') return n.stone.id === id;
  return false;
}

export function pragmatics(u, info, opts = {}) {
  const f = u.frame, stones = info.stones.filter(r => r.ctx.role !== 'cadence').map(r => r.stone);
  const G = groundOf(f), M = METALS[f.metal];
  // лицо
  const persons = new Set();
  if (f.ground === 'mirror') persons.add(2);
  for (const s of stones) {
    const mel = melodyOf(s);
    if (mel === 'red') persons.add(1);
    if (mel === 'blu') persons.add(3);
    if (s.mat === 'ALX') persons.add('индексикал');
  }
  // время
  let time;
  if (f.ground === 'gold') time = 'снято: гномический аорист, вне времени';
  else {
    const t = [];
    if (stones.some(s => PAST.has(s.mat) || s.cut === 'ros' || melodyOf(s) === 'brn')) t.push('прошедшее');
    if (stones.some(s => FUTURE.has(s.mat) || melodyOf(s) === 'grn')) t.push('будущее');
    if (stones.some(s => POSSIBLE.has(s.mat)) || f.ground === 'none') t.push('возможное');
    if (stones.some(s => ['DIA', 'CRY', 'WSA', 'GOS'].includes(s.mat))) t.push('настоящее вневременно́е');
    time = t.length ? t.join(', ') : 'немаркированное';
  }
  // наклонение
  let mood = M.mood;
  if (stones.some(s => s.setting === 'ten')) mood += '; спорная, парадоксальная модальность';
  if (f.ground === 'none') mood += '; потенциалис';
  // иллокуция
  const ill = [];
  if (f.item) ill.push(ITEMS[f.item].illoc);
  if (stones.some(s => s.setting === 'ten' && s.orient.flip === '↓')) ill.push('полярный вопрос');
  else if (stones.some(s => s.orient.flip === '↓')) ill.push('ирония');
  if (info.constructions.some(c => c.kind === 'ringOpen' && c.node.seq.items.some(x => x.type === 'gap'))) ill.push('содержательный вопрос');
  if (u.terminator === '!' || stones.some(s => LEX[s.mat] && LEX[s.mat].dispersion >= 0.039)) ill.push('восклицание');
  if (stones.some(s => LEX[s.mat] && LEX[s.mat].luster === 'metallic') && stones.some(s => melodyOf(s) === 'red') && stones.some(s => s.setting === 'pra')) ill.push('императив');
  if (!ill.length) ill.push('утверждение');
  // регистр — по преобладающему блеску
  const cnt = {};
  for (const s of stones) { const l = LEX[s.mat] && LEX[s.mat].luster; if (l) cnt[l] = (cnt[l] || 0) + 1; }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  const register = top ? LUSTER_REGISTER[top[0]] : '—';
  // диалект
  const dcnt = {};
  for (const s of stones) { const d = LEX[s.mat] && LEX[s.mat].dialect; if (d) dcnt[d] = (dcnt[d] || 0) + 1; }
  const dtop = Object.entries(dcnt).sort((a, b) => b[1] - a[1])[0];
  return {
    keeping: f.case ? CASES[f.case].meaning : (f.wear ? 'носится ' + WEAR[f.wear].name : 'носится'),
    motto: f.motto || null,
    text: u.body.type === 'marshal' ? MARSHAL[u.body.mode].name + ': ' + MARSHAL[u.body.mode].meaning : null,
    persons: [...persons].map(p => typeof p === 'number' ? p + '-е лицо' : p),
    time, mood, voice: M.voice, illocution: ill, register,
    dialect: dtop ? DIALECTS[dtop[0]].name + ' (' + DIALECTS[dtop[0]].note + ')' : '—',
    world: G.world,
  };
}

export function nameOf(st) {
  const e = LEX[st.mat];
  if (!e) return st.mat;
  let n = e.name.toLowerCase();
  if (st.color && e.colors) n += ' ' + MELODIES[st.color].name.replace(/ый$/, 'ый');
  return n;
}

export function familyName(st) { const e = LEX[st.mat]; return e ? FAMILIES[e.family] : ''; }
function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
