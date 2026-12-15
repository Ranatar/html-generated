// Опись (§6.4): что нарисовано, словами зрения, в твёрдом порядке — от ядра, затем по сторонам.
import { lemma } from './gloss.js';
import { lookup } from './lexicon.js';
import { describeCell } from './numerals.js';

const ADJ_N = { red: 'красное', orn: 'оранжевое', yel: 'жёлтое', grn: 'зелёное', cyn: 'бирюзовое', blu: 'синее', vio: 'фиолетовое', mag: 'пурпурное' };
const ADJ_F_INS = { red: 'красной', orn: 'оранжевой', yel: 'жёлтой', grn: 'зелёной', cyn: 'бирюзовой', blu: 'синей', vio: 'фиолетовой', mag: 'пурпурной' };
const ADJ_PL_INS = { red: 'красными', orn: 'оранжевыми', yel: 'жёлтыми', grn: 'зелёными', cyn: 'бирюзовыми', blu: 'синими', vio: 'фиолетовыми', mag: 'пурпурными', blk: 'чёрными' };
const ADJ_INS_N = { red: 'красным', orn: 'оранжевым', yel: 'жёлтым', grn: 'зелёным', cyn: 'бирюзовым', blu: 'синим', vio: 'фиолетовым', mag: 'пурпурным' };
const SIL_NOUN = { cir: 'круг', drp: 'капля', col: 'столп', brn: 'ветвь', ray: 'лучи', wav: 'волна', ang: 'углы', rct: 'прямоугольник' };
// Словарь описи по решётке §1.6
const CLD = {
  abs: { weak: 'бледное', mid: 'светлое', strong: 'яркое' },
  neu: { weak: 'тусклое', mid: 'среднее', strong: 'сочное' },
  con: { weak: 'блёклое', mid: 'тёмное', strong: 'глубокое' },
};
const STRENGTH = { re: 'strong', pot: 'strong', opt: 'mid', dub: 'weak', irr: 'weak' };
const SIZE = { def: 'большое', ind: '', gen: 'малое', tr: 'крохотное' };
const EDGE = { pf: 'с резкой кромкой', ipf: 'с туманной кромкой', hab: 'с эхом колец вокруг', prog: 'с нарастающей кромкой' };
const PHASE = { punc: 'кромка вспыхивает лучами', iter: 'кромка ровным пунктиром', intm: 'кромка неровным пунктиром', freq: 'кромка частой точкой', fluc: 'кромка волнистая' };
const REGISTER_FRAME = { say: 'в рамке-реплике с хвостиком к говорящему', think: 'в волнистой рамке мысли', aside: 'в скобках-дугах', eg: 'в пунктирной рамке примера' };
const NUM = { du: 'в две доли', pc: 'в несколько долей', pl: 'мозаикой' };
const SEP = { apart: 'с зазорами', joint: 'из касающихся ячеек', fused: 'слитым зерном' };
const SIM = { same: 'одинаковых', diff: 'разных', fuzzy: 'неправильных' };
const say = (w) => lemma(w).replace(/\./g, ' ');
function texture(fd) {
  if (fd.num === 'sg') return '';
  if (fd.sep === 'fused') return NUM[fd.num] + ', слитым зерном';
  const cells = { du: 'доли', pc: 'доли', pl: 'ячеек' }[fd.num];
  const adj = { same: ['равные', 'равных'], diff: ['разные', 'разных'], fuzzy: ['неправильные', 'неправильных'] }[fd.sim];
  const joint = fd.sep === 'joint' ? ', касающихся' : '';
  const base = fd.num === 'pl' ? `мозаикой из ${SIM[fd.sim]} ${fd.sep === 'joint' ? 'касающихся ' : ''}ячеек` : fd.num === 'du' ? `в две ${adj[0]} доли${joint}` : `в несколько ${adj[1]} долей${joint}`;
  return base + (fd.sep === 'apart' ? ', с зазорами' : '') + (cells ? '' : '');
}
// Сущность «представляемое» (2.4): переворот силуэта; у симметричных — выемка снизу
const ESS_LOOK = { drp: 'отражённое хвостом влево', brn: 'перевёрнутое', ang: 'перевёрнутое' };
const PERSON = { p1: 'сгущённое к середине', p2: 'сгущённое к краю листа', incl: 'сгущённое к середине и к краю', excl: 'с несколькими сгустками' };
const EVID = { rep: 'в просветах', inf: 'с переливом по краю', prsm: 'под молочной вуалью' };
const EXT = { part: 'срезанное с обеих сторон', onset: 'срезанное справа', coda: 'срезанное слева', waxing: 'проступающее слева направо', waning: 'тающее к правому краю' };
const TENSE = { 1: 'фиолетовая полоса прототипа', 2: 'холодная фиолетовая полоса (к синему)', 3: 'тёплая фиолетовая полоса (к пурпурному)' };
const SIDE = { ag: 'к западу', pt: 'к востоку', mod: 'к северу', circ: 'к югу', rel: 'к юго-востоку', caus: 'к востоку', pos: 'к западу' };
// Санкция (2.6): обводка оператора
const SANCTION_LOOK = { epi: 'в двойной обводке', alg: 'в штриховой обводке', ipu: 'в разомкнутой обводке', rfu: 'в двойной перечёркнутой обводке', reb: 'в перечёркнутой обводке', thr: 'в разомкнутой штриховой обводке', exv: 'в разомкнутой точечной обводке', axm: 'в жирной обводке' };
const OP_SHAPE = { asr: 'диск', ver: 'кольцо', dir: 'лучи', dec: 'прямоугольник', adm: 'углы' };
const OP_GENDER = { asr: 'm', ver: 'n', dir: 'pl', dec: 'm', adm: 'pl' };
const agree = (adj, g) => (g === 'n' ? adj.replace(/ый$/, 'ое') : g === 'pl' ? adj.replace(/ый$/, 'ые') : adj);
const LINK = { stretch: 'растяжкой', spiral: 'спиралью, в рамке', bridge: 'пунктирным мостиком', embrace: 'связкой-охватом, двумя дугами обнимающей его с обеих сторон' };
// Валентность (2.7): как нарисована связка к агенсу
const VAL_LINK = { prl: 'двумя параллельными растяжками (параллельно)', cpl: 'двуцветной парой растяжек (вдополнение)', imi: 'растяжкой с пунктирным эхом (подражая)', rsp: 'растяжкой с шевроном (в ответ)' };
// Принадлежность и контекст (2.7)
const AFF = { aso: 'со штрихами одного направления в ячейках (общая цель)', coa: 'с точками через ячейку (взаимодополнение)', var: 'со штрихами вразнобой в ячейках (без общего)' };
const CTX = { fnc: 'с двумя верхними угловыми скобками (функция)', sym: 'в рамке из четырёх угловых скобок (символ)', gst: 'в пунктирном кольце (целое)' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function layerPhrase(l) {
  switch (l.kind) {
    case 'acc': return `с ${ADJ_F_INS[l.root]} вкладкой`;
    case 'spk': return l.tone === 'blk' ? 'с чёрными вкраплениями' : `с ${ADJ_PL_INS[l.root]} вкраплениями`;
    case 'bnd': return l.from.root === 'vio' ? 'с полосой от холодного к тёплому' : `с полосой от ${ADJ_F_INS[l.from.root]} к ${ADJ_F_INS[l.to.root]}`;
    case 'halo': return l.tone === 'wht' ? 'в белом ореоле' : 'в чёрном ореоле';
    case 'rim': return { drk: 'в тёмной кайме', lgt: 'в тонкой светлой кайме', dbl: 'в двойной тёмной кайме' }[l.type];
    default: return '';
  }
}

function wordLook(w, row, mod, spec) {
  const tone = CLD[row][STRENGTH[mod]] + ' ' + ADJ_N[w.body.root];
  if (spec === 'cte') return { head: `${tone} пятно без очертания`, layers: w.layers.map(layerPhrase) };
  if (spec === 'csv') return { head: `очертание-${SIL_NOUN[w.sil]}, проведённое ${CLD[row][STRENGTH[mod]].replace(/ое$/, 'ым')} ${ADJ_INS_N[w.body.root]}`, layers: [] };
  return { head: `${tone} поле-${SIL_NOUN[w.sil]}`, layers: w.layers.map(layerPhrase) };
}

export function describeField(fd) {
  if (fd.gap) return 'пустое очертание серым пунктиром';
  if (fd.swatch) return `малый ${ADJ_N[fd.swatch].replace(/ое$/, 'ый')} прямоугольник в белой рамке — образчик`;
  if (fd.carrier) return `белая рамка с надписью «${fd.carrier.text}» и ${fd.carrier.label === 'place' ? 'зелёным' : 'синим'} ярлыком`;
  if (fd.unknown) return 'неизвестное слово';
  if (fd.numeral) {
    const tone = CLD[fd.row][STRENGTH[fd.mod]] + ' жёлтое';
    const cells = fd.numeral.digits.map(describeCell);
    return [SIZE[fd.def], tone, cells.length > 1 ? `поле-число из ${cells.length} клеток: ` + cells.map((c, i) => `${i + 1}) ${c}`).join('; ') : 'поле-круг, в нём ' + cells[0]].filter(Boolean).join(' ');
  }
  const { head, layers } = wordLook(fd.word, fd.row, fd.mod, fd.spec);
  const first = [SIZE[fd.def], head, layers[0]].filter(Boolean).join(' ');
  const parts = [first, ...layers.slice(1)];
  (fd.fused || []).forEach((p, i) => {
    const seam = fd.seams && fd.seams[i] ? ` (на шве — оранжевое «${say(lookup(fd.seams[i]))}»)` : '';
    parts.push(`сросшееся с ${ADJ_INS_N[p.word.body.root]} полем-${SIL_NOUN[p.word.sil]}${p.word.layers[0] ? ' ' + layerPhrase(p.word.layers[0]) : ''}${seam}`);
  });
  if (fd.category === 'red' && fd.spec !== 'cte') { parts.push(EDGE[fd.aspect] || 'с ровной кромкой'); if (fd.phase) parts.push(PHASE[fd.phase]); }
  if (fd.num !== 'sg') parts.push(texture(fd));
  if (AFF[fd.aff]) parts.push(AFF[fd.aff]);
  if (CTX[fd.ctx]) parts.push(CTX[fd.ctx]);
  if (fd.fml) parts.push('слева вверху знак «=» (формальное)');
  if (fd.cpt) parts.push('справа вверху мишень (достигнутое)');
  if (PERSON[fd.person]) parts.push(PERSON[fd.person]);
  if (EVID[fd.evid]) parts.push(EVID[fd.evid]);
  if (EXT[fd.ext]) parts.push(EXT[fd.ext]);
  if (fd.negHalo) parts.push('в чёрном ореоле');
  if (fd.ess === 'rpv') parts.push(ESS_LOOK[fd.word.sil] || 'с выемкой снизу');
  if (fd.tense) parts.push('поперёк — ' + (fd.tense.remote ? 'широкая ' : '') + TENSE[fd.tense.step]);
  if (fd.dir) parts.push(fd.dir === 'out' ? 'над ним стрелка вправо (от себя)' : 'над ним стрелка влево (к себе)');
  if (fd.measure) parts.push(`под ним линейка меры на ${fd.measure} из 9`);
  return parts.filter(Boolean).join(', ');
}

export function describe(r) {
  const byId = new Map(r.fields.map((f) => [f.id, f]));
  const linkTo = new Map(r.links.filter((l) => l.type !== 'contact').map((l) => [l.to, l]));
  const nameOf = (f) => (f.word ? say(f.word) : f.numeral ? String(f.numeral.value) : f.carrier ? f.carrier.text : '…');
  const out = [];
  r.lines.forEach((ln, i) => {
    const sentences = [];
    ln.cores.forEach((cid, k) => {
      const core = byId.get(cid);
      // сочинённое ядро, касающееся общего участника, стоит без шва (§5.10)
      const inClause = (id) => byId.get(id) && byId.get(id).clause === k && byId.get(id).line === i;
      const joined = k && r.links.some((l) => l.type === 'contact' && inClause(l.from) && byId.get(l.to).line === i && byId.get(l.to).clause < k);
      sentences.push((k ? (joined ? 'Рядом, без шва, касаясь общего участника, — ' : 'Рядом, за вертикальным швом, — ') : 'Посредине — ') + describeField(core) + '.');
      const ops = r.operators.filter((o) => o.over === cid);
      for (const o of ops) sentences.push(`Над ним — ${agree(o.achro ? o.achro.name : 'серый', OP_GENDER[o.illoc])} ${OP_SHAPE[o.illoc]} с линейкой${o.sanction ? ', ' + SANCTION_LOOK[o.sanction] : ''}.`);
      const visit = (pid, depth) => {
        for (const f of r.fields.filter((x) => x.parent === pid)) {
          const l = linkTo.get(f.id);
          const how = f.focus ? 'внахлёст, поверх головы (фокус)' : l.twoWay ? 'двусторонней растяжкой' : l.reverse ? 'обращённой растяжкой' : l.register ? 'спиралью, ' + REGISTER_FRAME[l.register] : l.val ? VAL_LINK[l.val] : LINK[l.type] || 'растяжкой';
          const parent = byId.get(pid);
          const where = depth === 1 ? cap(SIDE[f.role]) : `От поля «${parent.word ? lemma(parent.word) : parent.carrier ? parent.carrier.text : '…'}» ${SIDE[f.role]}`;
          const rel = l.relWord ? `, на связке — оранжевое «${say(l.relWord)}»` : '';
          sentences.push(`${where}, ${how}${rel}, — ${describeField(f)}.`);
          visit(f.id, depth + 1);
        }
      };
      visit(cid, 1);
    });
    // касание: голова касается уже нарисованного участника (2.4)
    for (const l of r.links.filter((x) => x.type === 'contact' && byId.get(x.from).line === i)) {
      const a = byId.get(l.from), b = byId.get(l.to);
      sentences.push(`Поле «${nameOf(a)}» ${SIDE[l.role].replace(/^к /, 'с ').replace('западу', 'запада').replace('востоку', 'востока').replace('северу', 'севера').replace('югу', 'юга').replace('юго-востоку', 'юго-востока')} касается поля «${nameOf(b)}»${l.relWord ? `, на стыке — оранжевое «${say(l.relWord)}»` : ''}: это тот же участник.`);
    }
    if (ln.expr) sentences.push(`У правого конца строки — пурпурная метка-${SIL_NOUN[ln.expr.word.sil]}.`);
    out.push(sentences.join(' '));
    if (ln.seamAfter) out.push(ln.seamAfter.word ? `Шов; на шве — оранжевое «${say(ln.seamAfter.word)}».` : 'Шов.');
  });
  return out.join('\n');
}
