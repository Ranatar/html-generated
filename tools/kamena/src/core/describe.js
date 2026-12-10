// Опись изделия — словесное ювелирное описание в твёрдом порядке, как блазон:
// рамка → изделие → якорь → тело (вершина, зависимые, соединения) → пунктуация.
// Опись говорит, что лежит на верстаке, а не что сказано.

import { LEX } from '../data/lexicon.js';
import { CUTS, SETTINGS, METALS, GROUNDS, ITEMS, WEAR, MELODIES, CASES, groundOf } from '../data/grammar.js';
import { analyze } from './analyze.js';

const JOIN_WORD = { '=': 'пайкой', '~': 'на цепочке', '-': 'на проволоке', '⋈': 'на шарнире' };

export function describe(u, info = analyze(u)) {
  const f = u.frame;
  const head = [];
  head.push(`${groundOf(f).describe}, ${METALS[f.metal].describe}`);
  if (f.item) head.push(ITEMS[f.item].name);
  if (f.wear) head.push('носится ' + WEAR[f.wear].name);
  if (f.case) head.push(CASES[f.case].describe);
  if (u.anchor === '↥') head.push('ушком вверх');
  if (u.anchor === '⟐') head.push('от замка');
  let s = head.join('; ') + '. ' + cap(nodeText(u.body, info)) + '.';
  if (u.terminator === '!') s += ' Внизу — капля.';
  if (u.terminator === '⟐') s += ' В конце — замок.';
  if (f.motto) s += ` На обороте гравировка: «${f.motto}».`;
  return s.replace(/\s+/g, ' ').replace(/ ,/g, ',');
}

export function stoneDescribe(st, info) {
  const e = LEX[st.mat];
  let t = e ? e.name.toLowerCase() : st.mat;
  if (st.color && e && e.colors) t = MELODIES[st.color].name + ' ' + t;
  t += ' ' + CUTS[st.cut].describe + ' ' + SETTINGS[st.setting].describe;
  if (st.orient.flip === '↓') t += ', перевёрнутый калеттой вверх';
  if (st.orient.axis) t += `, повёрнутый по оси ${st.orient.axis}`;
  if (st.orient.tremble) t += ', на дрожащем штифте';
  if (info && info.vertex && info.vertex.includes(st) && info.hypotactic) t += ' — вершина';
  else if (st.rank != null) t += ` (ранг ${st.rank})`;
  return t;
}

function nodeText(n, info) {
  let t;
  switch (n.type) {
    case 'stone':
      t = stoneDescribe(n, info);
      if (n.inlays && n.inlays.length) t += `; в гнёздах, высверленных в нём, — ${n.inlays.map(g => stoneDescribe(g, info)).join('; ')}`;
      break;
    case 'gap': t = 'пустой крапан'; break;
    case 'pave': t = `поле паве из ${n.n}: ${stoneDescribe(n.stone, info)}`; break;
    case 'rosette': t = `в центре ${nodeText(n.center, info)}; вокруг лучами — ${n.rays.map(r => nodeText(r, info)).join('; ')}`; break;
    case 'axial': t = `по оси${n.counter ? ' с переменой цветов' : ''}: слева ${nodeText(n.a, info)}; в средине ${nodeText(n.m, info)}; справа ${nodeText(n.b, info)}`; break;
    case 'marshal':
      if (n.mode === 'impale') t = `рассечено надвое: слева — ${nodeText(n.parts[0], info)}; справа — ${nodeText(n.parts[1], info)}`;
      else if (n.mode === 'quarter') t = `четверочастно: ${n.parts.map((p, k) => `${['в первой', 'во второй', 'в третьей', 'в четвёртой'][k]} четверти — ${nodeText(p, info)}`).join('; ')}`;
      else t = `${nodeText(n.parts[0], info)}; поверх — щиток претензии: ${nodeText(n.parts[1], info)}`;
      break;
    case 'ring': t = (n.open ? 'разомкнутым кольцом: ' : 'замкнутым кольцом: ') + seqText(n.seq, info); break;
    case 'seq': {
      const pre = { line: 'в ряд: ', stack: 'снизу вверх: ', spiral: 'спиралью: ' }[n.geo];
      t = n.group ? `(группа ${pre}${seqText(n, info)}${n.setting ? ', ' + SETTINGS[n.setting].describe : ''}${n.rank != null ? ', ранг ' + n.rank : ''})` : pre + seqText(n, info);
      break;
    }
    default: t = '';
  }
  if (n.cadence) t += '; и малый каденционный знак — ' + stoneDescribe(n.cadence, info);
  return t;
}

function seqText(q, info) {
  let t = nodeText(q.items[0], info);
  q.ops.forEach((op, k) => {
    const next = nodeText(q.items[k + 1], info);
    if (op.kind === 'geo') t += '; ' + next;
    else if (op.join === '=med') t += `; пайкой через бусину (${LEX[op.via] ? LEX[op.via].name.toLowerCase() : op.via}) — ` + next;
    else t += `; ${JOIN_WORD[op.join]} — ` + next;
  });
  return t;
}

function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
