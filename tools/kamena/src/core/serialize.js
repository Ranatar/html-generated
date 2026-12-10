// Каноническая запись изделия (обратная к parse). parse(serialize(x)) ≡ x с точностью до id и span.

const GEO_SIGN = { line: '·', stack: '⇑', spiral: '↝' };

export function serialize(u) {
  const f = u.frame;
  let s = `⟦GROUND: ${f.ground}${f.groundColor ? '[' + f.groundColor + ']' : ''}; METAL: ${f.metal}`;
  if (f.item) s += `; ITEM: ${f.item}`;
  if (f.wear) s += `; WEAR: ${f.wear}`;
  if (f.motto) s += `; MOTTO: "${f.motto.replace(/"/g, '\'')}"`;
  if (f.case) s += `; CASE: ${f.case}`;
  s += '⟧';
  if (u.anchor) s += ' ' + u.anchor;
  s += ' ' + node(u.body, false);
  if (u.terminator) s += ' ' + u.terminator;
  return s;
}

export function stoneText(st) {
  let s = st.mat;
  if (st.color) s += `[${st.color}]`;
  s += '.' + st.cut;
  const o = st.orient || {};
  if (o.flip === '↓') s += '↓';
  if (o.axis) s += '↺' + o.axis;
  if (o.tremble) s += '≈';
  s += `{${st.setting}}`;
  if (st.rank != null) s += `[${st.rank}]`;
  return s;
}

function opText(op, geo) {
  if (op.kind === 'geo') return GEO_SIGN[geo];
  if (op.join === '=med') return `=·${op.via}·`;
  return op.join;
}

function seqText(q) {
  let s = node(q.items[0], true);
  for (let k = 0; k < q.ops.length; k++) s += ' ' + opText(q.ops[k], q.geo) + ' ' + node(q.items[k + 1], true);
  return s;
}

export function node(n, nested) {
  let s;
  switch (n.type) {
    case 'stone': s = stoneText(n) + (n.inlays && n.inlays.length ? ' ⊚(' + n.inlays.map(stoneText).join(', ') + ')' : ''); break;
    case 'gap': s = '__'; break;
    case 'pave': s = `▦(${stoneText(n.stone)}×${n.n})`; break;
    case 'ring': s = (n.open ? '◡[' : '◯[') + seqText(n.seq) + ']'; break;
    case 'axial': s = `[${node(n.a, false)} ∣ ${node(n.m, false)} ∣ ${node(n.b, false)}]` + (n.counter ? '⇄' : ''); break;
    case 'marshal':
      if (n.mode === 'quarter') s = '⊞{' + n.parts.map(p => node(p, false)).join(' ; ') + '}';
      else if (n.mode === 'impale') s = node(n.parts[0], false) + ' ‖ ' + node(n.parts[1], false);
      else s = node(n.parts[0], false) + ' ⊡(' + node(n.parts[1], false) + ')';
      break;
    case 'rosette': s = `${node(n.center, true)} ⊙ {${n.rays.map(r => node(r, false)).join(', ')}}`; break;
    case 'seq': {
      const body = seqText(n);
      const hasGeoOp = n.ops.some(o => o.kind === 'geo');
      const needTag = !hasGeoOp && n.geo !== 'line';
      if (n.group || needTag || (nested && n.items.length > 1)) {
        s = `(${body})` + (needTag ? '_' + n.geo : '');
        if (n.setting) s += `{${n.setting}}`;
        if (n.rank != null) s += `[${n.rank}]`;
      } else s = body;
      break;
    }
    default: throw new Error('неизвестный узел ' + n.type);
  }
  if (n.cadence) s += ' +' + stoneText(n.cadence);
  return s;
}
