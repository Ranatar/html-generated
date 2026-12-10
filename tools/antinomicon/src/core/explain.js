// Объяснения вердиктов по-русски.
import { logicInfo } from './logics.js';
import { show } from './formula.js';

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
    }
    return lines;
  }
  if (r.valid) {
    if (opts.trivial) lines.push('Посылки не имеют ни одной модели в ' + name + ': теория тривиальна, из неё следует всё.');
    else if (!conclusion) lines.push('Модели есть.');
    else lines.push('Следует в ' + name + ': нет оценки, где все посылки обозначены, а вывод — нет.');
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
