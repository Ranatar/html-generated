// Объяснения вердиктов по-русски.
import { logicInfo, MATRIX } from './logics.js';
import { show, key, hasStatus } from './formula.js';
import { evalM } from './matrix.js';
import { RULES } from '../data/rules.js';

// Какое классическое правило здесь не сработало: опознаётся по виду посылок и вывода и по контрпримеру.
export function brokenRule(logicId, premises, conclusion, r, userLogics = {}) {
  if (!conclusion || !r || r.valid !== false) return null;
  const pk = new Set(premises.map(key));
  const has = (f) => pk.has(key(f));
  const m = MATRIX[logicId === 'LPm' ? 'LP' : logicId] || userLogics[logicId];
  const val = r.counter && m && !premises.concat([conclusion]).some(hasStatus) ? r.counter : null;
  const des = (f) => { try { return val ? m.isD[evalM(m, f, val)] : null; } catch (e) { return null; } };
  const gl = (f) => { try { return val ? m.glyph[evalM(m, f, val)] : null; } catch (e) { return null; } };
  const notOf = (f) => ({ t: 'not', a: f });
  // взрыв: среди посылок есть A и ¬A или A ∧ ¬A
  for (const p of premises) {
    if (p.t === 'not' && has(p.a)) return 'explosion';
    if (p.t === 'and' && ((p.b.t === 'not' && key(p.b.a) === key(p.a)) || (p.a.t === 'not' && key(p.a.a) === key(p.b)))) return 'explosion1';
  }
  for (const p of premises) {
    // modus ponens: A, A ⊃ B ⊭ B
    if (p.t === 'imp' && has(p.a) && key(p.b) === key(conclusion)) return 'mp';
    if (p.t === 'oimp' && has(p.a) && key(p.b) === key(conclusion)) return 'omp';
    // modus tollens: A ⊃ B, ¬B ⊭ ¬A
    if (p.t === 'imp' && has(notOf(p.b)) && key(conclusion) === key(notOf(p.a))) return 'mt';
    // дизъюнктивный силлогизм: A ∨ B, ¬A ⊭ B
    if (p.t === 'or' && ((has(notOf(p.a)) && key(p.b) === key(conclusion)) || (has(notOf(p.b)) && key(p.a) === key(conclusion)))) return 'ds';
    if (p.t === 'or' && p.a.t === 'not' && has(p.a.a) && key(p.b) === key(conclusion)) return 'ds';
  }
  // исключённое третье: ⊭ A ∨ ¬A
  if (conclusion.t === 'or' && conclusion.b.t === 'not' && key(conclusion.b.a) === key(conclusion.a)) return 'lem';
  if (conclusion.t === 'not' && conclusion.a.t === 'and' && conclusion.a.b.t === 'not' && key(conclusion.a.b.a) === key(conclusion.a.a)) return 'lnc';
  // соединение: A, B ⊭ A ∧ B
  if (conclusion.t === 'and' && has(conclusion.a) && has(conclusion.b)) return 'adj';
  // добавление: A ⊭ A ∨ B (пустота заразна)
  if (conclusion.t === 'or' && (has(conclusion.a) || has(conclusion.b)) && (gl(conclusion.a) === 'e' || gl(conclusion.b) === 'e')) return 'add';
  // транзитивность
  if (conclusion.t === 'imp' && premises.some((p) => p.t === 'imp' && key(p.a) === key(conclusion.a)) && premises.some((p) => p.t === 'imp' && key(p.b) === key(conclusion.b))) return 'trans';
  void des;
  return null;
}
export function ruleName(id) { const r = RULES.find((x) => x.id === id); return r ? r.name : id; }

export const GLYPH_WORD = {
  t: 'истинно', f: 'ложно', b: 'и истинно, и ложно', n: 'ни истинно, ни ложно', e: 'пусто',
};
export const GLYPH_NAME = { t: 'только истина', f: 'только ложь', b: 'пресыщение', n: 'лакуна', e: 'пустота' };

export function glyphOf(logicId, v, userLogics = {}) {
  const L = logicInfo(logicId) || userLogics[logicId];
  return L && L.glyph ? L.glyph[v] : '?';
}
export function valueLabel(logicId, v, userLogics = {}) {
  const L = logicInfo(logicId) || userLogics[logicId];
  return L && L.values ? L.values[v] : String(v);
}

function counterText(logicId, counter, userLogics) {
  return Object.keys(counter).filter((a) => !a.startsWith('__')).sort()
    .map((a) => a + ' = ' + glyphOf(logicId, counter[a], userLogics)).join(', ');
}

export function explain(logicId, premises, conclusion, r, opts = {}) {
  const L = logicInfo(logicId) || (opts.userLogics || {})[logicId];
  const name = L ? (L.short || L.id) : logicId;
  const lines = [];
  if (!r) return [];
  if (r.na) return [name + ': ' + r.na + '.'];
  if (logicId === 'D2') {
    if (r.valid) {
      lines.push('В ' + name + ' принимается: в любой дискуссии, где каждая посылка держится хотя бы одним участником, кто-то держится и вывода.');
    } else {
      const ws = r.worlds.map((w, i) => 'участник ' + (i + 1) + ': ' + Object.keys(w).sort().map((a) => (w[a] ? '' : '¬') + a).join(' '));
      lines.push('В ' + name + ' не принимается. Дискуссия-контрпример — ' + ws.join('; ') + '.');
      lines.push('Каждая посылка держится кем-то, но вывода не держится никто.');
      if (opts.clValid) {
        const rule = brokenRule(logicId, premises, conclusion, r, opts.userLogics);
        lines.push(rule ? 'В классике это следует. Здесь не работает правило «' + ruleName(rule) + '» — см. атлас правил.' : 'В классике это следует: расходятся участники, а не логика внутри каждого.');
      }
    }
    return lines;
  }
  if (r.valid) {
    if (opts.trivial) lines.push('Посылки не имеют ни одной модели в ' + name + ': теория тривиальна, из неё следует всё.');
    else if (!conclusion) lines.push('Модели есть.');
    else lines.push('Следует в ' + name + ': нет оценки, где все посылки обозначены, а вывод — нет.');
    if (r.via === 'tableau') lines.push('Перебор оценок здесь слишком велик — ответ дали таблицы Приста: все ветви закрыты.');
    if (logicId === 'LPm' && r.quarantine && r.quarantine.length) lines.push(quarantineText(r.quarantine));
    return lines;
  }
  const c = r.counter || {};
  lines.push('Не следует в ' + name + '. Контрпример: ' + (counterText(logicId, c, opts.userLogics) || 'любая оценка') + '.');
  const gl = Object.keys(c).filter((a) => !a.startsWith('__')).map((a) => [a, glyphOf(logicId, c[a], opts.userLogics)]);
  const gluts = gl.filter(([, g]) => g === 'b').map(([a]) => a);
  const gaps = gl.filter(([, g]) => g === 'n').map(([a]) => a);
  const empt = gl.filter(([, g]) => g === 'e').map(([a]) => a);
  if (gluts.length) lines.push('Контрпример держится на пресыщении: ' + gluts.join(', ') + (gluts.length > 1 ? ' — и истинны, и ложны.' : ' — и истинно, и ложно.')
    + (logicId === 'C1' ? ' (В C1 это значит: истинны и само утверждение, и его отрицание.)' : ''));
  if (gaps.length) lines.push('…и на лакуне: ' + gaps.join(', ') + ' — ни истинно, ни ложно.');
  if (empt.length) lines.push('…и на пустоте: ' + empt.join(', ') + ' — значение e заражает всё, во что входит.');
  if (conclusion) lines.push('Посылки здесь обозначены, а вывод «' + show(conclusion) + '» — нет.');
  if (logicId === 'LPm' && r.quarantine) lines.push(quarantineText(r.quarantine));
  if (opts.clValid && logicId !== 'CL') {
    const rule = brokenRule(logicId, premises, conclusion, r, opts.userLogics);
    lines.push(rule ? 'В классике это следует. Здесь не работает правило «' + ruleName(rule) + '» — см. атлас правил.' : 'В классике это следует; расхождение держится на значениях контрпримера.');
  }
  if (r.via === 'tableau') lines.push('Перебор оценок здесь слишком велик — ответ дали таблицы Приста.');
  return lines;
}

export function quarantineText(q) {
  if (!q.length) return '';
  const sets = q.map((s) => s.length ? '{' + s.join(', ') + '}' : '∅');
  if (sets.length === 1 && sets[0] === '∅') return 'Минимальные модели классические: противоречия нет.';
  return 'Карантин (минимальные наборы пресыщенных атомов): ' + sets.join(' или ') + '.';
}

export function divergence(verdicts) {
  // Где расходится с классикой
  const cl = verdicts.CL;
  if (!cl || cl.na) return [];
  const out = [];
  for (const id in verdicts) {
    if (id === 'CL') continue;
    const v = verdicts[id];
    if (v.na || v.valid === undefined) continue;
    if (v.valid !== cl.valid) out.push(id);
  }
  return out;
}
