// Режимы-документы: атлас правил, казусы, помощь.
import { h, clear } from './dom.js';
import { S, emit, loadText } from './state.js';
import { atlas, profile } from '../core/engine.js';
import { LOGIC_ORDER, logicInfo, SPECS, EXTRA } from '../core/logics.js';
import { userLogicsFrom } from '../core/analyze.js';
import { CASES } from '../data/cases.js';
import { show } from '../core/formula.js';
import { explain } from '../core/explain.js';
import { glyphEl } from './glyph.js';
import { logicName } from './right.js';

let atlasCache = null;
export function renderAtlas(root) {
  clear(root);
  const ids = LOGIC_ORDER.concat(S.userSpecs.map((u) => u.id));
  const userLogics = userLogicsFrom(S.userSpecs);
  const ck = JSON.stringify(S.userSpecs);
  if (!atlasCache || atlasCache.key !== ck) atlasCache = { key: ck, rows: atlas(ids, userLogics) };
  const rows = atlasCache.rows;
  const pop = h('div', { class: 'pop', hidden: true });
  const table = h('table', { class: 'atlas' },
    h('thead', null, h('tr', null, h('th', null, 'Схема'), ids.map((id) => h('th', { title: (logicInfo(id) || {}).name || id }, logicName(id))))),
    h('tbody', null, rows.map((row) => h('tr', { class: S.atlasFocus === row.rule.name ? 'focus-row' : null, id: 'rule-' + row.rule.id },
      h('td', { class: 'r' }, h('span', null, row.rule.name), h('span', { class: 'f' }, (row.prem.length ? row.prem.map((f) => show(f)).join(', ') : '') + ' ⊨ ' + show(row.concl))),
      ids.map((id) => {
        const r = row.cells[id];
        const cls = r.na ? 'na' : r.valid ? 'yes' : 'no';
        return h('td', { class: 'c ' + cls, title: r.na || '', onclick: () => {
          pop.hidden = false;
          clear(pop);
          pop.append(h('h3', null, row.rule.name + ' в ' + logicName(id)));
          for (const l of explain(id, row.prem, row.concl, r, { userLogics })) pop.append(h('p', null, l));
          if (row.rule.note) pop.append(h('p', { class: 'lede' }, row.rule.note));
          pop.scrollIntoView({ block: 'nearest' });
        } }, r.na ? '—' : r.valid ? '✓' : '✗');
      })))));
  root.append(
    h('h2', null, 'Атлас правил'),
    h('p', { class: 'lede' }, 'Классические схемы вывода в каждой логике. ✓ — выполняется, ✗ — нет (щелчок покажет контрпример), — — связка в логике не определена. Своя импликация «→» у каждой логики своя; «⊃» везде материальная: ¬A ∨ B.'),
    pop,
    h('div', { class: 'atlas-wrap' }, table),
    h('h2', { style: { marginTop: '22px' } }, 'Логики'),
    h('div', { class: 'cards' }, ids.map((id) => logicCard(id, userLogics))));
  if (S.atlasFocus) {
    const row = root.querySelector('tr.focus-row');
    if (row) setTimeout(() => row.scrollIntoView({ block: 'center' }), 30);
    S.atlasFocus = null;
  }
}

function logicCard(id, userLogics) {
  const L = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
  const p = profile(id, userLogics);
  const mark = (v, yes, no) => v === null ? h('span', null, '—') : h('span', { class: v ? 'yes' : 'no' }, v ? yes : no);
  return h('div', { class: 'card' },
    h('h3', null, L.name || id),
    L.glyph ? h('div', { class: 'prof' }, L.glyph.map((g, i) => h('span', null, glyphEl(g, 14), ' ', L.values[i], (L.designated || []).includes(i) ? ' *' : ''))) : null,
    h('p', null, L.note || ''),
    h('div', { class: 'prof' }, mark(p.paraconsistent, 'без взрыва', 'взрыв'), mark(p.lem, 'A ∨ ¬A', 'нет A ∨ ¬A'), mark(p.mp, 'MP для ⊃', 'нет MP для ⊃'), mark(p.omp, 'MP для →', 'нет MP для →'), mark(p.ds, 'дизъюнктивный силлогизм', 'нет дизъюнктивного силлогизма')),
    L.source ? h('p', { class: 'src' }, L.source) : null,
    L.designated ? h('p', { class: 'src' }, '* — обозначенные значения') : null);
}

export function renderCases(root) {
  clear(root);
  root.append(
    h('h2', null, 'Казусы'),
    h('p', { class: 'lede' }, 'Готовые досье: откуда в теории противоречие, каким способом его вводить и чему учит разбор. Открытый казус можно править — это обычное досье.'),
    h('div', { class: 'cards' }, CASES.map((c) => h('div', { class: 'card' },
      h('span', { class: 'tag' }, c.tag),
      h('h3', null, c.title),
      h('p', null, c.lesson),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', onclick: () => { loadText(c.text); S.tab = 'dossier'; emit('tab'); } }, 'открыть в досье'))))));
}

export function helpBody() {
  const box = h('div');
  box.append(
    h('p', null, 'Классическая логика взрывается: из A и ¬A следует что угодно. Антиномикон показывает, как рассуждать дальше, когда противоречие уже есть, — и сравнивает это рассуждение в одиннадцати логиках сразу.'),
    h('h3', null, 'Значения'),
    h('div', { class: 'legend' }, ['t', 'f', 'b', 'n', 'e'].map((g) => h('span', null, glyphEl(g, 16), { t: 't — только истинно', f: 'f — только ложно', b: 'b — и истинно, и ложно (пресыщение)', n: 'n — ни истинно, ни ложно (лакуна)', e: 'e — пусто: ни один из четырёх (катушкоти)' }[g]))),
    h('p', null, 'В LP и RM3 третье значение — пресыщение (b), в K3 и Ł3 — лакуна (n), хотя таблицы у LP и K3 одни и те же. Различие — только в том, какие значения обозначены, то есть годятся в посылки и выводы.'),
    h('h3', null, 'Три способа ввода'),
    h('p', null, 'Теория — противоречие утверждает сама теория (Лжец, движение). Свидетели — разные источники говорят разное: компьютер Белнапа отвечает на вопрос «да», «нет», «да и нет» или «не знаю» и называет, кого не слушать, чтобы противоречие ушло; дискуссия Яськовского принимает то, чего держится хотя бы один. Отсеки — теория собрана из непротиворечивых частей, между которыми по каналам переходит только разрешённое (Браун и Прист).'),
    h('h3', null, 'Связки'),
    h('p', null, '¬ (~) не; ∧ (&) и; ∨ (|) или; ⊃ (->) материальная импликация ¬A ∨ B; ≡ (<->) материальная эквиваленция; → (=>) своя импликация логики (в RM3, Ł3, LFI1, C1 и D2 она своя, в остальных совпадает с ⊃); ↔ (<=>) своя эквиваленция; ∘ (@) «непротиворечиво» — только в LFI1 и C1; ⊤ и ⊥ — истина и ложь. В FDE и FDEφ есть предикаты статуса катушкоти: Tr⟨A⟩ «A истинно», T⟨A⟩ «только истинно», F⟨A⟩ «только ложно», B⟨A⟩ «и то и другое», N⟨A⟩ «ни то ни другое», E⟨A⟩ «пусто» (в ASCII — T<A> и т. п., буква вплотную к скобке). Атомы — строчные латинские буквы и цифры.'),
    h('h3', null, 'Что на поле'),
    h('p', null, 'Решётка значений — по горизонтали истинность, по вертикали информация (сколько сказано); атомы стоят у своих значений в выбранной модели или контрпримере. Небо следствий — формулы конечного языка-кандидата: горит то, что следует. Дерево таблиц — таблицы Приста для FDE, K3 и LP. Отсеки — граф отсеков и каналов.'),
    h('h3', null, 'Логики'),
    h('p', null, LOGIC_ORDER.map((id) => { const L = SPECS[id] || EXTRA[id]; return (L.short || id) + ' — ' + L.name; }).join('; ') + '. Подробности — во вкладке «Атлас правил».'),
    h('h3', null, 'Сохранение'),
    h('p', null, 'Досье целиком хранится в адресе страницы: ссылка на него и есть сохранение. Текст досье можно скопировать из левой колонки. Отменить правку — Ctrl+Z.'),
    h('p', { class: 'lede' }, 'Полная спецификация и эссе о диалетеизме — essays/antinomicon.md в репозитории Synthesises-of-concepts.'));
  return box;
}
