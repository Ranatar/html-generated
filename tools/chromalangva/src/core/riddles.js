// Загадки (план §6.8), без DOM. Все проверяются чтением, а не сравнением записи:
// «что сказано?» — четыре подстрочника на выбор; «нарисуйте» — верно любое изделие с тем же подстрочником;
// «найдите оговорку» — одно поле нарисовано с неверным каналом; «различите» — две близкие ступени.
import { parse, serialize } from './index.js';
import { processText } from './index.js';
import { walk, allowedCats, bodyRoot, find } from './edit.js';
import { TAGS } from './parse.js';
import { ALL, lookup } from './lexicon.js';
import { interlinear } from './gloss.js';
import { SAMPLES } from '../data/texts.js';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const read = (text) => interlinear(parse(text), lookup);
const readable = (text) => { const p = processText(text); return !p.errors.length && !p.problems.length; };

// Короткие образцы — для загадок (до семи полей, одна строка)
export const RIDDLE_SAMPLES = SAMPLES.filter((s) => !s.text.includes('\n') && processText(s.text).realized.fields.length <= 7);

// Одна правка одного поля: признак, слово той же категории или роль; возвращает текст и адрес
const CHANNELS = ['aspect', 'tense', 'mod', 'def', 'num', 'row', 'person', 'phase', 'evid'];
export function mutate(text, r) {
  for (let tries = 0; tries < 60; tries++) {
    const t = parse(text);
    const es = walk(t).filter((e) => ['word', 'pron'].includes(e.node.lex.kind));
    if (!es.length) return null;
    const e = pick(r, es);
    const kind = r();
    if (kind < 0.62) {
      const cats = allowedCats(e).filter((c) => CHANNELS.includes(c));
      if (!cats.length) continue;
      const c = pick(r, cats);
      const cur = e.node.gram[c] || null;
      const vals = TAGS[c].filter((v) => v !== cur && !(c === 'mod' && v === 're' && !cur) && !(c === 'def' && v === 'ind' && !cur) && !(c === 'num' && v === 'sg' && !cur) && !(c === 'person' && v === 'p3' && !cur) && !(c === 'evid' && v === 'dir' && !cur));
      if (!vals.length) continue;
      if (e.node.lex.kind === 'pron') { e.node.lex = { kind: 'word', id: e.node.lex.lex }; delete e.node.implied; }
      e.node.gram[c] = pick(r, vals);
      if (c === 'num') { delete e.node.gram.sep; delete e.node.gram.sim; }
    } else if (kind < 0.9) {
      if (e.node.lex.kind !== 'word') continue;
      const root = bodyRoot(e.node);
      const same = ALL.filter((w) => w.body.root === root && !w.derived && w.id !== e.node.lex.id);
      if (!same.length) continue;
      e.node.lex = { kind: 'word', id: pick(r, same).id };
    } else {
      if (!e.dep || !['ag', 'pt', 'mod', 'circ'].includes(e.dep.role)) continue;
      e.dep.role = pick(r, ['ag', 'pt', 'mod', 'circ'].filter((x) => x !== e.dep.role));
    }
    const out = serialize(t);
    if (out !== text && readable(out) && read(out) !== read(text)) return { text: out, addr: e.addr };
  }
  return null;
}

// «Что сказано?» — лист и четыре подстрочника
export function whatSaid(seed) {
  const r = rng(seed);
  const s = pick(r, RIDDLE_SAMPLES);
  const right = read(s.text);
  const opts = new Set([right]);
  for (let k = 0; k < 40 && opts.size < 4; k++) { const m = mutate(s.text, r); if (m) opts.add(read(m.text)); }
  const options = shuffle(r, [...opts]);
  return { kind: 'what', text: s.text, title: s.title, options, answer: options.indexOf(right) };
}

// «Нарисуйте» — подстрочник; верно любое изделие, которое читается так же
export function draw(seed) {
  const r = rng(seed);
  const s = pick(r, RIDDLE_SAMPLES);
  return { kind: 'draw', target: read(s.text), title: s.title, example: s.text };
}
export const solvesDraw = (riddle, text) => { try { return read(text) === riddle.target; } catch (e) { return false; } };

// «Найдите оговорку» — перевод верного листа и лист с одним неверным полем
export function slip(seed) {
  const r = rng(seed);
  for (let k = 0; k < 30; k++) {
    const s = pick(r, RIDDLE_SAMPLES);
    const m = mutate(s.text, r);
    if (!m) continue;
    // оговорка — в признаке или слове, не в роли: поле должно остаться на месте
    const a = find(parse(s.text), m.addr), b = find(parse(m.text), m.addr);
    if (!a || !b || (a.dep && b.dep && a.dep.role !== b.dep.role)) continue;
    return { kind: 'slip', said: read(s.text), right: s.text, text: m.text, addr: m.addr, title: s.title };
  }
  return null;
}

// «Различите» — две близкие ступени: модальность, время, строка
export function distinguish(seed) {
  const r = rng(seed);
  const kinds = [
    () => { const w = pick(r, ['fly', 'run', 'see', 'sing']); const [a, b] = pick(r, [['pot', 'opt'], ['re', 'pot'], ['opt', 'dub']]); return { a: `${w}.${a}`, b: `${w}.${b}`, ask: `Где ${b === 'opt' ? 'оптатив' : b === 'pot' ? 'потенциалис' : 'дубитатив'}?`, answer: 1, note: 'модальность — доля предела хромы: читается в сравнении' }; },
    () => { const [a, b] = pick(r, [['pst', 'now'], ['now', 'fut'], ['pst', 'fut']]); const nm = { pst: 'прошедшее', now: 'настоящее', fut: 'будущее' }; return { a: `go.${a}`, b: `go.${b}`, ask: `Где ${nm[b]}?`, answer: 1, note: 'время — тон фиолетовой полосы: к синему — прошедшее, к пурпурному — будущее' }; },
    () => { const w = pick(r, ['thing', 'quality', 'place', 'message']); const [a, b] = pick(r, [['abs', 'neu'], ['neu', 'con']]); return { a: `${w}.${a}`, b: `${w}.${b}`, ask: b === 'con' ? 'Где вещественное?' : 'Где обычное (не отвлечённое)?', answer: 1, note: 'абстрактность — светлота тела' }; },
  ];
  const x = pick(r, kinds)();
  if (r() < 0.5) return { kind: 'dist', a: x.b, b: x.a, ask: x.ask, answer: 0, note: x.note };
  return { kind: 'dist', ...x };
}
