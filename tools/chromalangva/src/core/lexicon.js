// Вычисление словаря: формулы, правила словообразования (§4), сращения, проверка (§8.1).
import { WORDS, DERIVED, SILHOUETTES } from '../data/lexicon.js';
import { ROOT_IDS } from '../data/phonology.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const LAYER_KINDS = ['acc', 'spk', 'bnd', 'halo', 'rim'];

export function parseBase(t) {
  const m = /^([a-z]{3})(?:\^([123]))?$/.exec(t);
  if (!m || !ROOT_IDS.includes(m[1])) throw new Error('основа: ' + t);
  return { root: m[1], step: +(m[2] || 1) };
}

// Формула слова: «основа.силуэт +вид:значение …» (§6.1)
export function parseFormula(f) {
  const [head, ...rest] = f.trim().split(/\s+/);
  const [b, sil] = head.split('.');
  if (!SILHOUETTES[sil]) throw new Error('силуэт: ' + f);
  const body = parseBase(b);
  const layers = rest.map((r) => {
    const m = /^\+([a-z]+):(.+)$/.exec(r);
    if (!m || !LAYER_KINDS.includes(m[1])) throw new Error('слой: ' + r);
    const [, kind, v] = m;
    if (kind === 'bnd') { const [a, c] = v.split('>'); return { kind, from: parseBase(a), to: parseBase(c) }; }
    if (kind === 'halo') return { kind, tone: v };
    if (kind === 'rim') return { kind, type: v };
    if (kind === 'spk' && v === 'blk') return { kind, tone: 'blk' };
    return { kind, ...parseBase(v) };
  });
  return { body, sil, layers, fused: [] };
}

// Правила словообразования 2.1 (§4.1)
export const RULES = {
  ABSTR(w) { const o = clone(w); o.row = 'abs'; o.layers.push({ kind: 'halo', tone: 'wht' }); return o; },
  CONCR(w) {
    const o = clone(w); delete o.dir;
    o.layers = [{ kind: 'acc', ...w.body }, ...o.layers.filter((l) => l.kind !== 'acc' || l.root !== 'blu')].slice(0, 2);
    o.body = { root: 'blu', step: 1 }; o.row = 'con';
    o.layers.push({ kind: 'rim', type: 'drk' });
    return o;
  },
  AGENT(w) {
    const o = clone(w); delete o.dir;
    o.body = { root: 'blu', step: 3 }; o.sil = 'col'; o.row = 'neu';
    o.layers = [{ kind: 'acc', ...w.body }, ...w.layers.filter((l) => l.kind === 'acc' && l.root !== 'blu')].slice(0, 2);
    return o;
  },
  INSTR(w) {
    const o = clone(w); delete o.dir;
    o.body = { root: 'blu', step: 1 }; o.row = 'con';
    o.layers = [{ kind: 'acc', root: 'orn', step: 1 }, { kind: 'acc', ...w.body }];
    return o;
  },
  PLACE(w) {
    const o = clone(w); delete o.dir;
    const a = w.layers.find((l) => l.kind === 'acc');
    o.body = { root: 'grn', step: 1 }; o.sil = 'rct';
    o.layers = [{ kind: 'acc', ...(a || w.body) }];
    return o;
  },
  DIM(w) { const o = clone(w); o.layers.push({ kind: 'rim', type: 'lgt' }); return o; },
  AUG(w) { const o = clone(w); o.layers.push({ kind: 'rim', type: 'dbl' }); return o; },
  ANT(w) { const o = clone(w); o.layers.push({ kind: 'spk', tone: 'blk' }); return o; },
  // Встречные основы 2.6 (§4.5): одно понятие с двух концов. Ступень тела — мотивация (к следующему — от себя,
  // к предыдущему — к себе), различает же знак: стрелка над полем
  OUT(w) { const o = clone(w); o.body = { ...o.body, step: 3 }; o.dir = 'out'; return o; },
  IN(w) { const o = clone(w); o.body = { ...o.body, step: 2 }; o.dir = 'in'; return o; },
  // Обозначение и версия 2.7 (§4.6): учреждённое, формальное — знак «=» под полем; достигнутая цель — мишень над полем
  FML(w) { const o = clone(w); o.fml = true; return o; },
  CPT(w) { const o = clone(w); o.cpt = true; return o; },
};

const LEX = new Map();
export const lookup = (id) => LEX.get(id);

export function evalExpr(e, row) {
  e = e.trim();
  const m = /^([A-Z]+)\((.*)\)$/.exec(e);
  if (m) {
    if (!RULES[m[1]]) throw new Error('нет правила ' + m[1]);
    return RULES[m[1]](evalExpr(m[2]));
  }
  if (e.includes('&')) {
    const parts = e.split('&').map((x) => evalExpr(x));
    const o = clone(parts[0]);
    o.fused = parts.slice(1);
    return o;
  }
  // мера (2.6, §3.17): «size~3» — то же качество на мере 3 из 9
  { const mm = /^([a-z_]+)~([1-9])$/.exec(e); if (mm) { const w = LEX.get(mm[1]); if (!w) throw new Error('нет слова ' + mm[1]); const o = clone(w); o.measure = +mm[2]; o.scaleOf = mm[1]; return o; } }
  if (/^[a-z_]+$/.test(e)) {
    const w = LEX.get(e);
    if (!w) throw new Error('нет слова ' + e);
    return clone(w);
  }
  const o = parseFormula(e);
  o.row = row || 'neu';
  return o;
}

// Сборка словаря: производные могут ссылаться на слова ниже по списку, поэтому — проходами
{
  const pending = [
    ...WORDS.map(([id, ru, f, row, why]) => ({ id, ru, f, row, why })),
    ...DERIVED.map(([id, ru, f, why]) => ({ id, ru, f, why, derived: true })),
  ];
  for (let pass = 0; pass < 6 && pending.length; pass++) {
    for (let i = pending.length - 1; i >= 0; i--) {
      const e = pending[i];
      try {
        const w = evalExpr(e.f, e.row);
        if (e.row) w.row = e.row;
        Object.assign(w, { id: e.id, ru: e.ru, f: e.f, why: e.why, derived: !!e.derived || /^[A-Z]/.test(e.f) || e.f.includes('&') });
        LEX.set(e.id, w);
        pending.splice(i, 1);
      } catch (err) {
        if (pass === 5) throw err;
      }
    }
  }
}
// Шкалы (2.6, §3.17): слова на девяти мерах — для перевода «величина на мере 9» → «исполинский»
export const SCALES = {
  size: ['ничтожный', 'крохотный', 'маленький', 'небольшой', 'средний', 'немалый', 'большой', 'огромный', 'исполинский'],
  speed: ['недвижный', 'еле ползущий', 'медленный', 'неспешный', 'умеренный', 'скорый', 'быстрый', 'стремительный', 'мгновенный'],
  heat: ['ледяной', 'стылый', 'холодный', 'прохладный', 'умеренный', 'тёплый', 'горячий', 'жаркий', 'раскалённый'],
  age: ['только что возникший', 'совсем новый', 'новый', 'свежий', 'зрелый', 'немолодой', 'старый', 'ветхий', 'древний'],
  light: ['непроглядный', 'очень тёмный', 'тёмный', 'сумрачный', 'умеренно светлый', 'светловатый', 'светлый', 'яркий', 'ослепительный'],
};
export const MEASURE_WORD = ['ничтожно', 'едва', 'мало', 'чуть меньше середины', 'средне', 'чуть больше середины', 'много', 'очень много', 'предельно'];

export const ORDER = [...WORDS.map((w) => w[0]), ...DERIVED.map((w) => w[0])];
export const ALL = ORDER.map((id) => LEX.get(id));

const base = (b) => b.root + (b.step > 1 ? '^' + b.step : '');
const layerText = (l) => (l.kind === 'bnd' ? base(l.from) + '>' + base(l.to) : l.tone || l.type || base(l));

// Каноническая запись формулы
export function canon(w) {
  const s = base(w.body) + '.' + w.sil + w.layers.map((l) => ' +' + l.kind + ':' + layerText(l)).join('') + (w.measure ? ' ~' + w.measure : '') + (w.dir ? ' ' + (w.dir === 'out' ? '→' : '←') : '') + (w.fml ? ' =' : '') + (w.cpt ? ' ◎' : '');
  return w.fused && w.fused.length ? [s, ...w.fused.map(canon)].join(' & ') : s;
}

// Ключ различения (§1.4): ступень тела не различает; ступень слоя различает только у фиолетового
const layerKey = (l) => l.kind + ':' + (l.kind === 'bnd' ? base(l.from) + '>' + base(l.to) : l.tone || l.type || (l.root === 'vio' ? base(l) : l.root));
export function key(w) {
  const own = w.body.root + '.' + w.sil + '|' + w.layers.map(layerKey).sort().join(',') + (w.measure ? '~' + w.measure : '') + (w.dir ? '>' + w.dir : '') + (w.fml ? '=' : '') + (w.cpt ? '◎' : '');
  return w.fused && w.fused.length ? own + '&' + w.fused.map(key).join('&') : own;
}

// Проверка словаря (§8.1)
export function validate() {
  const problems = [];
  const seen = new Map();
  for (const w of ALL) {
    const k = key(w);
    if (seen.has(k)) problems.push(`омоним: ${w.id} = ${seen.get(k)} (${k})`);
    else seen.set(k, w.id);
    if (w.layers.length > 3) problems.push(`перегруз ${w.id}: ${w.layers.length} слоёв`);
    for (const l of w.layers) if (l.kind === 'acc' && l.root === w.body.root && w.body.root !== 'vio') problems.push(`акцент своего корня: ${w.id}`);
    if (!w.derived && w.layers.some((l) => l.kind === 'halo' || l.kind === 'rim' || (l.kind === 'spk' && l.tone === 'blk'))) {
      problems.push(`словообразовательный знак в простом слове: ${w.id}`);
    }
  }
  return problems;
}

// Слияния в сути и облике (§3.13, Приложение A.7)
export function specMerges() {
  const simple = ALL.filter((w) => !(w.fused && w.fused.length));
  const group = (f) => {
    const g = new Map();
    for (const w of simple) { const k = f(w); if (!g.has(k)) g.set(k, []); g.get(k).push(w); }
    return [...g.values()].filter((v) => v.length > 1);
  };
  return {
    cte: group((w) => w.body.root + '|' + w.layers.map(layerKey).sort().join(',')),
    csv: group((w) => w.body.root + '.' + w.sil),
  };
}
