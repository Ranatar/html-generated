// Проверка высказывания: четыре уровня замечаний (план §3).
//   assemble — «не собирается»: механический запрет (§1.8, §4.5)
//   grammar  — «не читается»: грамматическая ошибка (§5.5)
//   apophatic — то, о чём язык молчит (Прил. D)
//   marked   — допустимо, но заметно (§6.5, регистры, диалекты)
// Каждое замечание: { level, code, msg, ids:[id камней/узлов], ref }

import { LEX } from '../data/lexicon.js';
import { CUTS, dissolves, METALS, groundOf } from '../data/grammar.js';
import { analyze, headStones } from './analyze.js';
import { matchIdiom } from './idiom.js';

export const LEVELS = {
  assemble: 'не собирается',
  grammar: 'не читается',
  apophatic: 'апофатика',
  marked: 'маркировано',
};

export function validate(u, info = analyze(u)) {
  const out = [];
  const add = (level, code, msg, ids, ref) => out.push({ level, code, msg, ids: ids || [], ref: ref || null });

  for (const rec of info.stones) {
    const st = rec.stone, e = LEX[st.mat];
    if (!e) { add('grammar', 'unknown-mat', `неизвестный вид «${st.mat}»`, [st.id], 'Прил. A'); continue; }
    // цвет
    if (e.colors) {
      if (!st.color) add('grammar', 'color-missing', `${e.name}: вид многоцветен, нужен цвет — ${e.colors.map(c => '[' + c + ']').join(' ')}`, [st.id], '§10.1');
      else if (!e.colors.includes(st.color)) add('grammar', 'color-bad', `${e.name} не бывает цвета [${st.color}]`, [st.id], '§10.1');
    } else if (st.color) {
      add('grammar', 'color-lexicalized', `${e.name}: цвет лексикализован, [${st.color}] писать нельзя` + hintForColor(st.mat, st.color), [st.id], '§5.5, правило 3');
    }
    // огранка
    if (!e.cuts.includes(st.cut)) {
      add('assemble', 'cut', `${e.name} не режут огранкой «${CUTS[st.cut].name}»; допустимы: ${e.cuts.map(c => CUTS[c].name).join(', ')}`, [st.id], '§4.5');
      if (e.organic && (st.cut === 'bri' || st.cut === 'fac' || st.cut === 'stp')) add('apophatic', 'D5', 'Прошлое не может быть событием: оно лежит или нанизано (Прил. D.5)', [st.id], 'Прил. D.5');
    }
    // ось плеохроизма
    if (st.orient.axis) {
      if (!e.pleo) add('grammar', 'axis-nonpleo', `${e.name} не плеохроичен: поворот ↺${st.orient.axis} ничего не выбирает`, [st.id], '§1.3');
      else if (!e.pleo[st.orient.axis]) add('grammar', 'axis-missing', `у вида ${e.name} нет оси ${st.orient.axis}`, [st.id], 'Прил. A.1');
    }
    // гнездо (§5.8)
    if (st.inlays && st.inlays.length) {
      if (e.cleavage === 'perfect') add('assemble', 'inlay-cleavage', `${e.name} с совершенной спайностью: под сверлом расколется — гнезда в нём не высверлить`, [st.id], '§5.8');
      if (st.cut === 'raw') add('assemble', 'inlay-raw', `${e.name} без огранки: гнездо сверлят в обработанном камне`, [st.id], '§5.8');
    }
    if (rec.ctx.role === 'inlay') {
      const host = rec.ctx.host, hr = info.effRank.get(host.id) || host.rank || 1, gr = info.effRank.get(st.id);
      if (gr <= hr) add('grammar', 'inlay-rank', `вставка (ранг ${gr}) не может быть старше носителя (ранг ${hr}) или равна ему: вмещённое подчинено вмещающему`, [st.id, host.id], '§5.8');
      if (!['flu', 'bez', 'pra'].includes(st.setting)) add('assemble', 'inlay-setting', `в гнезде камня — только заподлицо {flu}, глухая {bez} или крапановая {pra} оправа`, [st.id], '§5.8');
    }
    // напряжённая оправа
    if (st.setting === 'ten' && e.mohs[0] < 9) add('assemble', 'tension', `${e.name} (твёрдость ${fmtMohs(e)}) раскрошится в напряжённой оправе: нужна твёрдость 9–10`, [st.id], '§1.1.1');
    // нагрузка
    if (rec.load && e.mohs[0] < 7 && !st.orient.tremble) {
      add('apophatic', 'D1', `${e.name} (твёрдость ${fmtMohs(e)}) несёт ${rec.dependents} зависим${plural(rec.dependents, 'ое', 'ых', 'ых')} в индикативе. Мягкий корень не держит нагрузки — кроме как в дрожащей оправе ≈`, [st.id], '§1.1.1, Прил. D.1');
    }
    if (e.service) add('marked', 'service', `${e.name} — служебный минерал без лексического значения`, [st.id], 'Прил. A');
  }

  // две вершины
  for (const t of info.ties) {
    const ids = t.idx.map(k => t.seq.items[k].id);
    add('grammar', 'two-heads', `две вершины ранга [${t.rank}] в одной гипотактической конструкции`, ids, '§5.5, правило 4');
  }

  // соединения: органика и опал под пайкой
  for (const j of info.joins) {
    if (j.op.join !== '=' && j.op.join !== '=med') continue;
    for (const side of [j.left, j.right]) {
      for (const st of headStones(side, info)) {
        const e = LEX[st.mat];
        if (e && e.heatSensitive) {
          add('assemble', 'heat', `${e.name} ${e.organic ? 'плавится' : 'растрескается'} под пайкой «${j.op.join === '=med' ? '=·' + j.op.via + '·' : '='}»; органика и опал соединяются только цепью «~»`, [st.id], '§1.8, Прил. D.2');
          if (e.organic && !out.some(x => x.code === 'D2' && x.join === j)) { add('apophatic', 'D2', 'Нет высказывания «время необходимо» — только «время, или…»', [st.id], 'Прил. D.2'); out[out.length - 1].join = j; }
        }
      }
    }
    if (j.op.join === '=med' && !LEX[j.op.via]) add('grammar', 'medium', `неизвестный медиум «${j.op.via}»`, [], '§6.2');
  }

  // капля и спайность
  if (u.terminator === '!') {
    const last = lastStone(u.body, info);
    if (last) {
      const e = LEX[last.mat];
      if (e && e.cleavage === 'perfect') add('assemble', 'drop-cleavage', `${e.name} со спайностью расколется под каплей «!»`, [last.id], '§1.8');
    }
  }

  // контраст металла и подложки (Г-1)
  if (dissolves(u.frame.metal, u.frame.ground, u.frame.groundColor)) {
    const vids = info.vertex.map(s => s.id);
    if (vids.length && info.hypotactic) add('marked', 'enquerre', `Оправа вершины растворяется: ${METALS[u.frame.metal].name} на поле «${groundOf(u.frame).name}». Изделие для расспросов — оно спрашивает адресата «почему?»`, vids, '§6.5');
    else add('marked', 'dissolve', `${cap(METALS[u.frame.metal].name)} сливается с полем «${groundOf(u.frame).name}»: оправы немы, падеж и тема-рема читаются как намёк`, [], '§6.5');
  }

  // золото и прозрачность (D.3)
  if (u.frame.ground === 'gold') {
    const v = info.vertex.find(s => LEX[s.mat] && LEX[s.mat].optic === 'transparent' && LEX[s.mat].melody === 'wht');
    if (v) add('apophatic', 'D3', 'Сквозь прозрачную вершину видно лишь золото: на догматическом фоне явное запечатано', [v.id], 'Прил. D.3');
  }

  // регистры и диалекты
  const lusters = new Set(info.stones.map(r => LEX[r.stone.mat] && LEX[r.stone.mat].luster));
  if (lusters.has('metallic') && lusters.has('pearly')) add('marked', 'register', 'Резкий металлический блеск рядом с интимным перламутровым: столкновение регистров', [], '§1.5');
  // материковый (кварцевый) строй — общая основа и смешения не создаёт; смешение — когда два строя представлены хотя бы двумя камнями каждый
  const dcount = {};
  for (const r of info.stones) { const d = LEX[r.stone.mat] && LEX[r.stone.mat].dialect; if (d && d !== 'mainland') dcount[d] = (dcount[d] || 0) + 1; }
  const dialects = new Set(Object.keys(dcount).filter(d => dcount[d] >= 2));
  if (dialects.size > 1) add('marked', 'dialect', 'Смешение диалектов: ' + [...dialects].map(d => ({ north: 'северный', east: 'восточный', south: 'южный', mainland: 'материковый' })[d]).join(', '), [], '§9.4');

  // каденция
  for (const rec of info.stones.filter(r => r.ctx.role === 'cadence')) {
    const st = rec.stone, of = rec.ctx.of;
    if (st.setting !== 'flu' && st.setting !== 'wir') add('grammar', 'cadence-setting', 'Каденционный знак ставится в заглублённую {flu} или проволочную {wir} оправу', [st.id], '§9.6');
    const idiom = matchIdiom({ frame: u.frame, body: stripCadence(of) });
    if (!idiom) add('marked', 'cadence-no-idiom', 'Каденционный знак при неидиоматической композиции: различать нечего', [st.id], '§9.6');
  }

  // перемена цветов без различия мелодий (§5.6)
  for (const c of info.constructions) {
    if (c.kind !== 'axial' || !c.node.counter) continue;
    const ha = headStones(c.node.a, info)[0], hb = headStones(c.node.b, info)[0];
    const ma = ha && (ha.color || (LEX[ha.mat] && LEX[ha.mat].melody)), mb = hb && (hb.color || (LEX[hb.mat] && LEX[hb.mat].melody));
    if (ma && ma === mb) add('marked', 'counter-same', 'Перемена цветов без различия: у краёв оси одна мелодия, хиазм ничего не меняет', [ha.id, hb.id], '§5.6');
  }

  const order = { assemble: 0, grammar: 1, apophatic: 2, marked: 3 };
  out.sort((a, b) => order[a.level] - order[b.level]);
  return out;
}

function stripCadence(n) { const c = Object.assign({}, n); delete c.cadence; return c; }

function lastStone(n, info) {
  const all = info.stones.filter(r => r.ctx.role !== 'cadence');
  return all.length ? all[all.length - 1].stone : null;
}

function hintForColor(mat, color) {
  const hints = { 'ONX:red': 'сердолик', 'RUB:blu': 'сапфир', 'SAP:red': 'рубин', 'SAP:yel': 'жёлтый сапфир (YSA)', 'SAP:wht': 'белый сапфир (WSA)', 'CRY:vio': 'аметист', 'CRY:blk': 'морион (MRN)', 'CRY:yel': 'цитрин', 'EME:blu': 'аквамарин' };
  const h = hints[mat + ':' + color];
  return h ? `; вероятно, нужен ${h}` : '';
}
function fmtMohs(e) { return e.mohs[0] === e.mohs[1] ? String(e.mohs[0]).replace('.', ',') : `${String(e.mohs[0]).replace('.', ',')}–${String(e.mohs[1]).replace('.', ',')}`; }
function plural(n, one, few, many) { const m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return one; if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few; return many; }
function cap(s) { return s[0].toUpperCase() + s.slice(1); }
