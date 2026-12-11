// Режим «Грамматика»: теория с живыми примерами — что несёт каждый канал поля, что несёт
// расположение, как признаки складываются и что с чем не совмещается. Каждый пример можно
// открыть на холсте. Рисуется в текущем письме (цвет, гравюра, скоропись) — переключатель вверху.
import { processText } from '../core/index.js';
import { CAT_ORDER, TAGS } from '../core/parse.js';
import { TAG_GLOSS } from '../core/gloss.js';
import { swatch } from './swatch.js';
import { sheetCanvas } from './modes.js';
import { FIELD_PART, SENTENCE_PART, LADDER, LIMITS } from '../data/grammar.js';
import { rich, specRefs } from './intro.js';
import { SPEC_URL } from '../data/intro.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const CAT_NAME = { num: 'число', sep: 'отделённость', sim: 'сходство', def: 'определённость', person: 'лицо', row: 'абстрактность', spec: 'спецификация', ess: 'сущность', aspect: 'вид', phase: 'фаза', ext: 'протяжённость', mod: 'модальность', tense: 'время', evid: 'эвиденциальность', neg: 'отрицание', voice: 'залог', foc: 'фокус' };

function fieldCard(v, ctx) {
  const c = el('button', 'gcard');
  c.title = 'Открыть на холсте';
  c.append(swatch(v.field, 84));
  c.append(el('code', null, v.field));
  c.append(el('b', null, v.label));
  c.append(el('i', null, v.note));
  const P = processText(v.field);
  if (P.gloss) c.append(el('small', 'mono', P.gloss));
  c.onclick = () => ctx.toCanvas(v.field, true);
  return c;
}

function sentenceCard(v, ctx) {
  const c = el('div', 'scard');
  c.append(el('b', null, v.note));
  c.append(sheetCanvas(v.text, 300, 180, { maxK: 0.7 }));
  c.append(el('p', 'mono small', v.text));
  const P = processText(v.text);
  if (P.interlinear) c.append(el('p', 'tr small', P.interlinear));
  const b = el('button', null, 'на холст'); b.onclick = () => ctx.toCanvas(v.text, true);
  const row = el('div', 'btnrow'); row.append(b); c.append(row);
  return c;
}

// Подробнее: тонкости, с чем не путать — свёрнутым блоком, чтобы образчики оставались рядом с заголовком
function more(box, s) {
  if (!s.more || !s.more.length) return;
  const d = el('details', 'gmore');
  d.append(el('summary', null, 'Подробнее: тонкости и с чем не путать'));
  for (const p of s.more) { const e = el('p'); e.append(rich(p)); d.append(e); }
  box.append(d);
}

export function renderGrammar(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page grammar');
  box.append(el('h2', null, 'Грамматика'));
  { const p = el('p', 'dim small'); p.append('Начало — во вкладке «О языке»; полный текст — '); const a = el('a', null, 'спецификация'); a.href = SPEC_URL; a.target = '_blank'; a.rel = 'noopener'; p.append(a, '. Номера параграфов у заголовков ведут в неё.'); box.append(p); }
  box.append(el('p', null, 'Каждая грамматическая категория пишется своим каналом поля, и ни один канал не повторяется (§2.11). Поэтому признаки складываются без конфликта: число не мешает времени, лицо — модальности. Синтаксис пишется расположением: стороной от ядра, связкой, рамкой, швом. Ниже — каждый канал со всеми значениями рядом, затем синтаксис парами, где смысл меняется от одной перемены, затем совмещение и запреты. Любой пример открывается на холсте щелчком; письмо (цвет, гравюра, скоропись) и вид (лист, лента) переключаются вверху.'));

  // оглавление
  const toc = el('nav', 'gtoc');
  const add = (id, t) => { const a = el('a', null, t); a.href = '#g-' + id; a.onclick = (e) => { e.preventDefault(); host.querySelector('#g-' + id).scrollIntoView({ behavior: 'smooth' }); }; toc.append(a); };
  add('summary', 'Сводка каналов');
  FIELD_PART.forEach((s) => add(s.id, s.title));
  SENTENCE_PART.forEach((s) => add(s.id, s.title));
  add('ladder', 'Совмещение'); add('order', 'Порядок в записи'); add('limits', 'Что не совмещается'); add('reading', 'Как читать');
  box.append(toc);

  // сводка
  const h = el('h3', null, 'Сводка каналов поля'); h.id = 'g-summary'; box.append(h);
  const t = el('table', 'gsum');
  t.innerHTML = '<tr><th>Категория</th><th>Канал</th><th>У каких полей</th><th>§</th></tr>';
  for (const s of FIELD_PART) { const r = el('tr'); for (const x of [s.title, s.channel, s.where, s.spec]) r.append(el('td', null, x)); t.append(r); }
  box.append(t);

  box.append(el('h2', null, 'Поле: что несёт одно слово'));
  for (const s of FIELD_PART) {
    const hh = el('h3', null, s.title + ' '); hh.id = 'g-' + s.id; { const sp = el('span', 'dim small'); sp.append(specRefs(s.spec)); hh.append(sp); } box.append(hh);
    box.append(el('p', 'dim small', 'Канал: ' + s.channel + '. ' + s.where[0].toUpperCase() + s.where.slice(1) + '.'));
    { const e = el('p'); e.append(rich(s.text)); box.append(e); }
    more(box, s);
    const g = el('div', 'ggrid');
    for (const v of s.values) g.append(fieldCard(v, ctx));
    box.append(g);
  }

  box.append(el('h2', null, 'Высказывание: что несёт расположение'));
  for (const s of SENTENCE_PART) {
    const hh = el('h3', null, s.title + ' '); hh.id = 'g-' + s.id; { const sp = el('span', 'dim small'); sp.append(specRefs(s.spec)); hh.append(sp); } box.append(hh);
    { const e = el('p'); e.append(rich(s.text)); box.append(e); }
    more(box, s);
    const g = el('div', 'samples');
    for (const v of s.pairs) g.append(sentenceCard(v, ctx));
    box.append(g);
  }

  box.append(el('h2', null, 'Как совмещать'));
  const hl = el('h3', null, 'Признак за признаком'); hl.id = 'g-ladder'; box.append(hl);
  box.append(el('p', null, 'Одно поле, к которому признаки добавляются по одному. Каждый занимает свой канал, остальные каналы не меняются: размер, фактура, светлота, насыщенность, способ явления, силуэт. Смысл складывается так же — из независимых частей.'));
  const lad = el('div', 'ggrid ladder');
  LADDER.forEach((v, i) => { if (i) lad.append(el('span', 'arrow', '→')); lad.append(fieldCard({ field: v.field, label: v.add, note: v.note }, ctx)); });
  box.append(lad);

  const ho = el('h3', null, 'Порядок в записи'); ho.id = 'g-order'; box.append(ho);
  box.append(el('p', null, 'В записи признаки идут через точку после слова. Порядок не значит ничего, но запись приводится к одному: так одинаковые поля пишутся одинаково, а глосс читается в том же порядке.'));
  const ol = el('table', 'gsum');
  ol.innerHTML = '<tr><th>№</th><th>Категория</th><th>Теги</th><th>Глосс</th></tr>';
  CAT_ORDER.forEach((c, i) => { const r = el('tr'); for (const x of [String(i + 1), CAT_NAME[c] || c, TAGS[c].join(' '), TAGS[c].map((g) => TAG_GLOSS[g] || '—').join(' ')]) r.append(el('td', null, x)); ol.append(r); });
  box.append(ol);

  const hx = el('h3', null, 'Что не совмещается'); hx.id = 'g-limits'; box.append(hx);
  box.append(el('p', null, 'Каналы независимы, но не каждый канал есть у каждого поля. Проверка языка ловит такие записи и говорит почему; ниже — её собственные замечания.'));
  const lim = el('div', 'samples');
  for (const v of LIMITS) {
    const c = el('div', 'scard');
    c.append(el('p', 'mono small', v.text));
    const P = processText(v.text);
    for (const p of P.errors.concat(P.problems.map((x) => x.text || x))) c.append(el('p', 'bad small', '✗ ' + p));
    c.append(el('p', null, v.why));
    lim.append(c);
  }
  box.append(lim);

  const hr = el('h3', null, 'Как читать'); hr.id = 'g-reading'; box.append(hr);
  const steps = [
    'Лист: есть ли камертон, какой диалект и регистр.',
    'Ядро — поле, в которое сходятся связки; над ним операторы: форма — речевой акт, светлота — достоверность.',
    'Роли — по сторонам от ядра; дальше — по связкам, рамкам и швам.',
    'У каждого поля: тон — категория; силуэт и слои — какое именно слово.',
    'Светлота — абстрактность; насыщенность — модальность (по камертону).',
    'Кромка — вид и фаза; фактура — число; размер — определённость; распределение — лицо.',
    'Способ явления — откуда знание; полоса ядра — время.',
    'Связки и отношения на них; союзы на швах; метка чувства у конца строки.',
    'Глосс, затем перевод. Пошаговое чтение любого листа — в паспорте холста.',
  ];
  const o = el('ol'); for (const s of steps) o.append(el('li', null, s)); box.append(o);
  host.append(box);
}
