// Инспектор выбранного поля: каналы — сегментными переключателями; у каждого варианта
// маленький образчик и два имени — зрительное и грамматическое («кромка: туманная · имперфектив»).
// Ползунков нет: ступени дискретны.
import { parse, serialize } from '../core/index.js';
import { field as fieldText } from '../core/serialize.js';
import { TAGS, GRADES, ILLOC_SIGIL } from '../core/parse.js';
import { find, allowedCats, bodyRoot, depEntry, walk as walkAll } from '../core/edit.js';
import { ALL, lookup } from '../core/lexicon.js';
import { lemma } from '../core/gloss.js';
import { ACHRO } from '../data/phonology.js';
import { oklchToHex } from '../core/color.js';
import { swatch } from './swatch.js';

export const CAT_NAME = { row: 'строка', mod: 'модальность', def: 'определённость', num: 'число', sep: 'отделённость', sim: 'сходство', person: 'лицо', spec: 'полнота', aspect: 'вид', phase: 'фаза', ext: 'протяжённость', evid: 'явление', tense: 'время', neg: 'отрицание', voice: 'залог', ess: 'сущность', foc: 'фокус', meas: 'мера', aff: 'принадлежность', ctx: 'контекст', val: 'валентность' };
export const TAG_NAME = {
  m1: ['1 клетка', 'ничтожно'], m2: ['2', 'едва'], m3: ['3', 'мало'], m4: ['4', 'чуть меньше'], m5: ['5', 'средне'], m6: ['6', 'чуть больше'], m7: ['7', 'много'], m8: ['8', 'очень много'], m9: ['9', 'предельно'],
  abs: ['светлое', 'отвлечённое'], neu: ['среднее', 'обычное'], con: ['тёмное', 'вещественное'],
  re: ['сочное', 'реалис'], pot: ['чуть тусклее', 'потенциалис'], opt: ['вполсилы', 'оптатив'], dub: ['блёклое', 'дубитатив'], irr: ['почти серое', 'ирреалис'],
  def: ['большое', 'определённое'], ind: ['среднее', 'неопределённое'], gen: ['малое', 'обобщённое'], tr: ['крохотное', 'след'],
  sg: ['цельное', 'единственное'], du: ['две доли', 'двойственное'], pc: ['несколько долей', 'паукал'], pl: ['мозаика', 'множественное'],
  apart: ['зазоры', 'раздельные'], joint: ['касаются', 'соединённые'], fused: ['зерно', 'слитые'],
  same: ['одинаковые', 'сходные'], diff: ['разные', 'несходные'], fuzzy: ['неправильные', 'расплывчатые'],
  p1: ['к середине', '1-е лицо'], p2: ['к читающему', '2-е лицо'], p3: ['ровно', '3-е лицо'], incl: ['середина и край', 'мы с тобой'], excl: ['сгустки', 'мы без тебя'],
  bsc: ['тело в силуэте', 'полное'], cte: ['пятно', 'суть'], csv: ['очертание', 'облик'],
  pf: ['резкая', 'перфектив'], ipf: ['туманная', 'имперфектив'], hab: ['эхо колец', 'хабитуалис'], prog: ['нарастает', 'прогрессив'],
  punc: ['вспышка', 'мгновенно'], iter: ['пунктир', 'повторно'], intm: ['неровный пунктир', 'с перерывами'], freq: ['частая точка', 'то и дело'], fluc: ['волнистая', 'колеблясь'],
  whole: ['целиком', 'целиком'], part: ['срез с двух сторон', 'часть'], onset: ['срез справа', 'начало'], coda: ['срез слева', 'конец'], waxing: ['проступает', 'нарастание'], waning: ['тает', 'убывание'],
  dir: ['матовое', 'прямая'], rep: ['просвет', 'со слов'], inf: ['перелив', 'вывод'], prsm: ['вуаль', 'предположение'],
  pst: ['холодная полоса', 'прошедшее'], now: ['полоса прототипа', 'настоящее'], fut: ['тёплая полоса', 'будущее'], 'pst+': ['широкая холодная', 'давнее прошедшее'], 'fut+': ['широкая тёплая', 'далёкое будущее'],
  neg: ['чёрный ореол', 'не'], pass: ['обращённый сбег', 'пассив'], rcp: ['двусторонняя связка', 'взаимность'],
  csl: ['без меток', 'естественное'], aso: ['штрихи в одну сторону', 'общая цель'], coa: ['точки через ячейку', 'взаимодополнение'], var: ['штрихи вразнобой', 'без общего'],
  exs: ['без знака', 'вещь'], fnc: ['две верхние скобки', 'функция'], sym: ['четыре скобки', 'символ'], gst: ['пунктирное кольцо', 'целое'],
  prl: ['две параллельные связки', 'параллельно'], cpl: ['двуцветная пара', 'вдополнение'], imi: ['пунктирное эхо', 'подражая'], rsp: ['связка с шевроном', 'в ответ'],
  nrm: ['как есть', 'нормальное'], rpv: ['переворот / выемка', 'представляемое'], foc: ['внахлёст', 'в фокусе'],
};
const DEFAULT = { aff: 'csl', ctx: 'exs', ess: 'nrm', row: null, mod: 're', def: 'ind', num: 'sg', sep: 'apart', sim: 'same', person: 'p3', spec: 'bsc', ext: 'whole', evid: 'dir' };
const ROLE = [['ag', 'запад · агенс'], ['pt', 'восток · пациенс'], ['mod', 'север · модификатор'], ['circ', 'юг · обстоятельство'], ['rel', 'юго-восток · определительное'], ['caus', 'восток · каузатив'], ['pos', 'запад · владелец (охват)']];
const DERIV = [['abstr', 'отвлечь (белый ореол)'], ['concr', 'воплотить (кайма)'], ['agent', 'деятель'], ['instr', 'орудие'], ['place', 'место'], ['dim', 'умалить'], ['aug', 'усилить'], ['ant', 'противоположное'], ['out', 'встречная основа: от себя'], ['in', 'встречная основа: к себе'], ['fml', 'обозначение: формальная версия (=)'], ['cpt', 'версия: достигнутая цель (◎)']];
const ILLOC = [['asr', '● утверждение'], ['ver', '○ вопрос'], ['dir', '✶ повеление'], ['dec', '▭ объявление'], ['adm', '◆ предостережение']];
const REG = [[null, 'простая'], ['say', 'прямая речь'], ['think', 'мысль'], ['aside', 'вставка'], ['eg', 'пример']];

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function renderInspector(host, ctx) {
  const { text, sel, act } = ctx;
  host.innerHTML = '';
  let tree;
  try { tree = parse(text); } catch (e) { host.append(el('p', 'empty', 'Запись не разобрана — поправьте её в паспорте.')); return; }

  if (sel && sel.seam != null) return seamPanel(host, tree, sel.seam, act);
  const e = typeof sel === 'string' ? find(tree, sel) : null;
  if (!e) {
    host.append(el('h2', null, 'Инспектор'));
    host.append(el('p', 'empty', 'Выберите поле на листе. Слово из лотка — щелчок или перетаскивание: на поле — заменить, рядом — по сторонам: запад — агенс, восток — пациенс, север — модификатор, юг — обстоятельство.'));
    const r = el('div', 'row'); r.append(el('span', null, 'лист'));
    const o = el('div', 'opts');
    const tune = el('button', tree.frame && tree.frame.tune ? 'on' : '', 'камертон');
    tune.title = 'Настроенный лист: эталоны восьми корней по краю — модальность читается не только регистрово';
    tune.onclick = () => act.frame({ tune: !(tree.frame && tree.frame.tune) });
    o.append(tune); r.append(o); host.append(r);
    return;
  }
  const n = e.node;
  // заголовок
  const head = el('div', 'insp-title');
  const self = { ...n, deps: [] };
  head.append(swatch(fieldText(self), 44));
  const w = n.lex.kind === 'word' ? lookup(n.lex.id) : n.lex.kind === 'pron' ? lookup('man') : null;
  const tt = el('div');
  tt.append(el('b', null, w ? lemma(w).replace(/\./g, ' ') : fieldText(self)));
  tt.append(el('small', null, (e.core ? 'ядро' : 'зависимый') + (w ? ' · ' + w.f : '') + (n.lex.kind === 'pron' ? ' · местоимение ' + n.lex.id : '')));
  head.append(tt);
  host.append(head);

  // словообразование
  if (n.lex.kind === 'word') {
    const r = el('div', 'row'); r.append(el('span', null, 'правила'));
    const o = el('div', 'opts');
    for (const [d, t] of DERIV) { const b = el('button', n.deriv.includes(d) ? 'on' : '', d); b.title = t; b.onclick = () => act.deriv(e.addr, d); o.append(b); }
    r.append(o); host.append(r);
  }

  // каналы
  const cats = allowedCats(e);
  for (const c of cats) {
    const r = el('div', 'row cat'); r.append(el('span', null, CAT_NAME[c]));
    const o = el('div', 'opts sw');
    const vals = c === 'neg' ? [null, 'neg'] : c === 'foc' ? [null, 'foc'] : c === 'meas' || c === 'voice' || c === 'val' || c === 'tense' || c === 'aspect' || c === 'phase' || c === 'row' ? [null, ...TAGS[c]] : TAGS[c];
    const cur = n.gram[c] ?? null;
    for (const v of vals) {
      const on = cur === v || (cur == null && v === DEFAULT[c]);
      const b = el('button', 'opt' + (on ? ' on' : ''));
      const g = { ...n.gram };
      if (v == null) delete g[c]; else g[c] = v;
      try { b.append(swatch(fieldText({ ...n, gram: g, implied: {}, deps: [] }), 26)); } catch (err) { /* без образчика */ }
      const nm = v == null ? (c === 'row' ? ['по слову', 'словарная'] : ['—', 'не выражено']) : TAG_NAME[v] || [v, v];
      const cap = el('small'); cap.innerHTML = `${nm[0]}<br><i>${nm[1]}</i>`;
      b.append(cap);
      b.title = `${CAT_NAME[c]}: ${nm[0]} · ${nm[1]}`;
      b.onclick = () => act.gram(e.addr, c, v === DEFAULT[c] && c !== 'row' ? null : v);
      o.append(b);
    }
    r.append(o); host.append(r);
  }

  // связка к голове
  const d = depEntry(tree, e.addr);
  if (d) {
    host.append(el('h3', null, 'Связка'));
    const ownerCore = !!find(tree, d.ownerAddr)?.core;
    const isClause = d.dep.item.type === 'clause';
    const r1 = el('div', 'row'); r1.append(el('span', null, 'роль'));
    const o1 = el('div', 'opts');
    for (const [role, t] of ROLE) {
      if (role === 'rel' && ownerCore) continue;
      if (role === 'caus' && !isClause) continue;
      const b = el('button', d.dep.role === role ? 'on' : '', t.split(' · ')[1]); b.title = t;
      b.onclick = () => act.dep(e.addr, { role });
      o1.append(b);
    }
    r1.append(o1); host.append(r1);
    const r2 = el('div', 'row'); r2.append(el('span', null, 'отношение'));
    const s2 = el('select');
    const o0 = el('option', null, '— без отношения'); o0.value = ''; s2.append(o0);
    for (const x of ALL.filter((y) => y.body.root === 'orn')) { const o = el('option', null, lemma(x).replace(/\./g, ' ') + ' · ' + x.id); o.value = x.id; if (d.dep.rel === x.id) o.selected = true; s2.append(o); }
    s2.onchange = () => act.dep(e.addr, { rel: s2.value || null });
    r2.append(s2); host.append(r2);
    const r3 = el('div', 'row'); r3.append(el('span', null, 'вид связки'));
    const o3 = el('div', 'opts');
    if (isClause) {
      for (const [reg, t] of REG) { const b = el('button', (d.dep.register || null) === reg ? 'on' : '', t); b.onclick = () => act.dep(e.addr, { register: reg }); o3.append(b); }
      const ub = el('button', '', 'развернуть'); ub.title = 'Снять рамку вложения'; ub.onclick = () => act.unwrap(e.addr); o3.append(ub);
    } else {
      for (const [lk, t] of [['stretch', 'растяжка'], ['bridge', 'мостик (ассоциация)']]) { const b = el('button', d.dep.link === lk ? 'on' : '', t); b.onclick = () => act.dep(e.addr, { link: lk }); o3.append(b); }
      const wb = el('button', '', 'во вложение'); wb.title = 'Сделать придаточным: рамка и спиральная связка'; wb.onclick = () => act.wrap(e.addr); o3.append(wb);
    }
    r3.append(o3); host.append(r3);
    // касание (2.4): этот участник — тот же, что уже стоит в строке
    const same = walkLine(tree, e).filter((x) => x.addr !== e.addr && !x.addr.startsWith(e.addr.replace(/@$/, '') + '/') && !e.addr.startsWith(x.addr.replace(/@$/, '') + '/') && ['word', 'pron', 'carrier', 'number', 'formula', 'fuse'].includes(x.node.lex.kind));
    if (same.length && !isClause) {
      const r4 = el('div', 'row'); r4.append(el('span', null, 'касание'));
      const s4 = el('select');
      const z = el('option', null, '— свой участник'); z.value = ''; s4.append(z);
      for (const x of same) { const o = el('option', null, 'тот же, что ' + nameOf(x.node) + ' (' + x.addr + ')'); o.value = x.addr; s4.append(o); }
      s4.onchange = () => { if (s4.value) act.contact(e.addr, s4.value); };
      r4.append(s4); host.append(r4);
    }
  }

  // высказывание: операторы, возглас, шов
  if (e.core && e.clause) {
    host.append(el('h3', null, 'Высказывание'));
    const ops = e.clause.ops;
    const curIl = ops[0] ? ops[0].illoc : 'asr';
    const curGr = ops.length ? ops[ops.length - 1].grade : null;
    const curSan = (ops.find((o) => o.sanction) || {}).sanction || null;
    const r1 = el('div', 'row'); r1.append(el('span', null, 'речевой акт'));
    const o1 = el('div', 'opts');
    for (const [il, t] of ILLOC) { const b = el('button', curIl === il ? 'on' : '', t); b.onclick = () => act.ops(e.addr, [{ illoc: il === 'asr' ? null : il, grade: curGr, sanction: curSan }]); o1.append(b); }
    r1.append(o1); host.append(r1);
    const r2 = el('div', 'row'); r2.append(el('span', null, 'достоверность'));
    const o2 = el('div', 'opts grades');
    const none = el('button', curGr == null ? 'on' : '', '—'); none.onclick = () => act.ops(e.addr, [{ illoc: curIl === 'asr' ? null : curIl, grade: null, sanction: curSan }]); o2.append(none);
    for (const gcode of GRADES) {
      const a = ACHRO.find((x) => x.code === gcode);
      const b = el('button', curGr === gcode ? 'on' : '');
      const dot = el('i', 'gdot'); dot.style.background = oklchToHex([a.L, 0, 0]); b.append(dot, document.createTextNode(gcode));
      b.title = `${a.name}: ${a.sense}`;
      b.onclick = () => act.ops(e.addr, [{ illoc: curIl === 'asr' ? null : curIl, grade: gcode, sanction: curSan }]);
      o2.append(b);
    }
    r2.append(o2); host.append(r2);
    // санкция (2.6): какого рода истинность — обводка оператора
    const rs = el('div', 'row'); rs.append(el('span', null, 'санкция'));
    const ss = el('select');
    for (const [k, t] of [['', '— утверждение'], ['epi', 'общепринятое'], ['alg', 'мнение'], ['ipu', 'презумпция'], ['rfu', 'опровержение (по общепринятому)'], ['reb', 'опровержение (по факту)'], ['thr', 'проверяемая гипотеза'], ['exv', 'умозрение'], ['axm', 'аксиома']]) { const o = el('option', null, t); o.value = k; if ((curSan || '') === k) o.selected = true; ss.append(o); }
    ss.onchange = () => act.ops(e.addr, [{ illoc: curIl === 'asr' ? null : curIl, grade: curGr, sanction: ss.value || null }]);
    rs.append(ss); host.append(rs);
    if (!e.embedded) {
      const ln = tree.lines[e.line];
      const r3 = el('div', 'row'); r3.append(el('span', null, 'возглас'));
      const s3 = el('select');
      const z = el('option', null, '— нет'); z.value = ''; s3.append(z);
      for (const x of ALL.filter((y) => y.body.root === 'mag')) { const o = el('option', null, lemma(x).replace(/\./g, ' ')); o.value = x.id; if (ln.expr === x.id) o.selected = true; s3.append(o); }
      s3.onchange = () => act.expr(e.line, s3.value || null);
      r3.append(s3); host.append(r3);
    }
  }

  const btns = el('div', 'btnrow');
  const mk = (t, f, title) => { const b = el('button', null, t); b.onclick = f; if (title) b.title = title; btns.append(b); };
  mk('✕ удалить', () => act.remove(e.addr), 'Удалить поле со всеми его зависимыми (Delete)');
  if (e.core && !e.embedded) {
    mk('| сочинить', () => act.coordinate(e.line), 'Второе ядро в той же строке, через вертикальный шов');
    mk('＋ строка', () => act.newline(), 'Новое высказывание ниже, через шов');
  }
  host.append(btns);
  host.append(el('p', 'hint', 'Поменять слово: щёлкните другое в лотке. Перенос поля через границу сектора меняет его роль.'));
  void serialize; void ILLOC_SIGIL; void bodyRoot;
}

const nameOf = (n) => (n.lex.kind === 'word' ? lemma(lookup(n.lex.id)).replace(/\./g, ' ') : n.lex.kind === 'pron' ? n.lex.id : n.lex.text || n.lex.f || n.lex.kind);
const walkLine = (tree, e) => walkAll(tree).filter((x) => x.line === e.line);

function seamPanel(host, tree, i, act) {
  host.append(el('h2', null, 'Шов между строками'));
  host.append(el('p', 'empty', 'Союз садится на шов: отношение между высказываниями.'));
  const r = el('div', 'row'); r.append(el('span', null, 'союз'));
  const s = el('select');
  const z = el('option', null, '— простая последовательность'); z.value = ''; s.append(z);
  for (const x of ALL.filter((y) => y.body.root === 'orn')) { const o = el('option', null, lemma(x).replace(/\./g, ' ') + ' · ' + x.id); o.value = x.id; if (tree.seams[i] === x.id) o.selected = true; s.append(o); }
  s.onchange = () => act.seam(i, s.value || null);
  r.append(s); host.append(r);
}
