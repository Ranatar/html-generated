// Досье: всё, что знает машина о теории, одним текстом.
//
//   название: Лжец
//   режим: теория | свидетели | отсеки
//   атом l: Это предложение ложно
//   утв: l <-> ~l -- комментарий             (аксиома теории)
//   скрыто: p -- комментарий                 (утверждение отложено, в расчёт не идёт)
//   вопрос: l
//   свидетель a: Анна
//   говорит a: p, ~q -- комментарий          (утверждения свидетеля a)
//   отсек s: Источник
//   в s: n, n -> d -- комментарий             (утверждения отсека s)
//   канал s > t: литералы | атомы | литералы h, g | формулы h; g | всё
//   выход: t
//   логики: CL LP FDE …
//   вступление: текст (может повторяться — строки склеиваются)
//
// Ключевые слова принимаются и по-английски (title, mode, atom, assert, hidden, ask, witness, says, chunk, in, channel, output, logics, intro).
import { parseFormula, parseList, show, FormulaError, atomsOfAll } from './formula.js';

const KW = {
  'название': 'title', title: 'title',
  'режим': 'mode', mode: 'mode',
  'атом': 'atom', atom: 'atom',
  'утв': 'assert', assert: 'assert',
  'скрыто': 'hidden', hidden: 'hidden',
  'вопрос': 'ask', ask: 'ask',
  'свидетель': 'witness', witness: 'witness',
  'говорит': 'says', says: 'says',
  'отсек': 'chunk', chunk: 'chunk',
  'в': 'in', in: 'in',
  'канал': 'channel', channel: 'channel',
  'выход': 'output', output: 'output',
  'логики': 'logics', logics: 'logics',
  'вступление': 'intro', intro: 'intro',
};
const MODES = { 'теория': 'theory', theory: 'theory', 'свидетели': 'witnesses', witnesses: 'witnesses', 'отсеки': 'chunks', chunks: 'chunks' };
const MODE_RU = { theory: 'теория', witnesses: 'свидетели', chunks: 'отсеки' };

export function emptyDossier() {
  return { title: '', mode: 'theory', intro: '', atoms: [], statements: [], queries: [], witnesses: [], chunks: [], channels: [], output: null, logics: null, errors: [] };
}

function splitComment(s) {
  const i = s.indexOf(' --');
  if (i < 0) return [s.trim(), ''];
  return [s.slice(0, i).trim(), s.slice(i + 3).trim()];
}

let sid = 0;
export const newId = () => 's' + (++sid).toString(36) + Math.floor(Math.random() * 1296).toString(36);

function parseFilter(s, line, errors) {
  const t = s.trim();
  if (/^(всё|все|all)$/i.test(t)) return { kind: 'all' };
  if (/^(литералы|literals)$/i.test(t)) return { kind: 'literals' };
  if (/^(атомы|atoms)$/i.test(t)) return { kind: 'positive' };
  let m = /^(литералы|literals)\s+(.+)$/i.exec(t);
  if (m) return { kind: 'atoms', atoms: m[2].split(/[\s,]+/).filter(Boolean) };
  m = /^(формулы|formulas)\s+(.+)$/i.exec(t);
  if (m) {
    try { return { kind: 'list', formulas: m[2].split(';').filter((x) => x.trim()).map((x) => parseFormula(x)) }; } catch (e) { errors.push({ line, msg: 'Фильтр канала: ' + e.message }); return { kind: 'list', formulas: [] }; }
  }
  errors.push({ line, msg: 'Фильтр канала не распознан: «' + t + '» (всё, литералы, атомы, литералы p, q, формулы A; B)' });
  return { kind: 'literals' };
}

export function parseDossier(text) {
  const d = emptyDossier();
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, li) => {
    const line = li + 1;
    const s = raw.trim();
    if (!s || s.startsWith('#') || /^антиномикон|^antinomicon/i.test(s)) return;
    const m = /^([A-Za-zА-Яа-яЁё]+)\s*([^:]*?)\s*:\s?(.*)$/.exec(s);
    if (!m) { d.errors.push({ line, msg: 'Строка не распознана: ждали «ключ: значение»' }); return; }
    const kw = KW[m[1].toLowerCase()];
    const arg = m[2].trim(), rest = m[3];
    if (!kw) { d.errors.push({ line, msg: 'Неизвестное слово «' + m[1] + '»' }); return; }
    const formulaList = (str, extra) => {
      const [body, comment] = splitComment(str);
      let fs = [];
      try { fs = parseList(body); } catch (e) {
        if (e instanceof FormulaError) d.errors.push({ line, msg: e.message, pos: e.pos }); else throw e;
        return;
      }
      for (const f of fs) d.statements.push({ id: newId(), formula: f, src: show(f), text: comment, ...extra });
    };
    switch (kw) {
      case 'title': d.title = rest.trim(); break;
      case 'intro': d.intro += (d.intro ? '\n' : '') + rest.trim(); break;
      case 'mode': {
        const md = MODES[rest.trim().toLowerCase()];
        if (!md) d.errors.push({ line, msg: 'Режим: теория, свидетели или отсеки' }); else d.mode = md;
        break;
      }
      case 'atom':
        if (!/^[a-z][a-z0-9_]*$/.test(arg)) { d.errors.push({ line, msg: 'Имя атома — строчные латинские буквы и цифры' }); break; }
        d.atoms = d.atoms.filter((a) => a.n !== arg);
        d.atoms.push({ n: arg, text: rest.trim() });
        break;
      case 'assert': formulaList(rest, { role: 'axiom' }); break;
      case 'hidden': formulaList(rest, { role: 'hidden' }); break;
      case 'ask': {
        const [body, comment] = splitComment(rest);
        try { const f = parseFormula(body); d.queries.push({ id: newId(), formula: f, src: show(f), text: comment }); } catch (e) {
          if (e instanceof FormulaError) d.errors.push({ line, msg: e.message, pos: e.pos }); else throw e;
        }
        break;
      }
      case 'witness':
        if (!arg) { d.errors.push({ line, msg: 'У свидетеля нужен короткий знак: «свидетель a: Анна»' }); break; }
        d.witnesses.push({ id: arg, name: rest.trim() || arg });
        break;
      case 'says':
        if (!d.witnesses.some((w) => w.id === arg)) d.witnesses.push({ id: arg, name: arg });
        formulaList(rest, { role: 'axiom', witness: arg });
        break;
      case 'chunk':
        if (!arg) { d.errors.push({ line, msg: 'У отсека нужен короткий знак: «отсек s: Источник»' }); break; }
        d.chunks.push({ id: arg, name: rest.trim() || arg });
        break;
      case 'in':
        if (!d.chunks.some((c) => c.id === arg)) d.chunks.push({ id: arg, name: arg });
        formulaList(rest, { role: 'axiom', chunk: arg });
        break;
      case 'channel': {
        const mm = /^(\S+)\s*(?:>|→|->)\s*(\S+)$/.exec(arg);
        if (!mm) { d.errors.push({ line, msg: 'Канал пишется так: «канал s > t: литералы»' }); break; }
        d.channels.push({ from: mm[1], to: mm[2], filter: parseFilter(rest, line, d.errors) });
        break;
      }
      case 'output': d.output = rest.trim(); break;
      case 'logics': d.logics = rest.trim().split(/[\s,]+/).filter(Boolean); break;
    }
  });
  if (d.mode === 'chunks' && !d.output && d.chunks.length) d.output = d.chunks[d.chunks.length - 1].id;
  return d;
}

function filterText(f) {
  switch (f.kind) {
    case 'all': return 'всё';
    case 'literals': return 'литералы';
    case 'positive': return 'атомы';
    case 'atoms': return 'литералы ' + f.atoms.join(', ');
    case 'list': return 'формулы ' + f.formulas.map((x) => show(x)).join('; ');
  }
  return 'литералы';
}

export function serializeDossier(d) {
  const out = [];
  if (d.title) out.push('название: ' + d.title);
  out.push('режим: ' + MODE_RU[d.mode]);
  if (d.intro) for (const l of d.intro.split('\n')) out.push('вступление: ' + l);
  for (const a of d.atoms) out.push('атом ' + a.n + ': ' + a.text);
  const cm = (s) => s.text ? ' -- ' + s.text : '';
  for (const w of d.witnesses) out.push('свидетель ' + w.id + ': ' + w.name);
  for (const c of d.chunks) out.push('отсек ' + c.id + ': ' + c.name);
  for (const s of d.statements) {
    if (!s.formula) continue;
    if (s.witness) out.push('говорит ' + s.witness + ': ' + show(s.formula) + cm(s));
    else if (s.chunk) out.push('в ' + s.chunk + ': ' + show(s.formula) + cm(s));
    else out.push((s.role === 'hidden' ? 'скрыто: ' : 'утв: ') + show(s.formula) + cm(s));
  }
  for (const ch of d.channels) out.push('канал ' + ch.from + ' > ' + ch.to + ': ' + filterText(ch.filter));
  if (d.output && d.mode === 'chunks') out.push('выход: ' + d.output);
  for (const q of d.queries) if (q.formula) out.push('вопрос: ' + show(q.formula) + cm(q));
  if (d.logics) out.push('логики: ' + d.logics.join(' '));
  return out.join('\n') + '\n';
}

// Атомы досье: объявленные + встреченные в формулах (последние — без текста)
export function dossierAtoms(d) {
  const used = atomsOfAll(d.statements.filter((s) => s.formula).map((s) => s.formula).concat(d.queries.filter((q) => q.formula).map((q) => q.formula)));
  const named = new Map(d.atoms.map((a) => [a.n, a.text]));
  const all = [...new Set(d.atoms.map((a) => a.n).concat(used))];
  return all.map((n) => ({ n, text: named.get(n) || '', used: used.includes(n) }));
}

export function premisesOf(d) {
  return d.statements.filter((s) => s.role === 'axiom' && s.formula && !s.chunk).map((s) => s.formula);
}
