// «След вмешательства» (§11.4): можно ли узнать о чужой руке по записям самих обсерваторий. Судим только по архивам групп:
// скачок размера орбиты и планета, которой раньше не было. Ни журнал автора, ни тела мира сюда не попадают.
export const LEVELS = { hidden: 'незаметно', doubtful: 'сомнительно', plain: 'заметно' };
export const levelOf = sigma => (sigma < 2 ? 'hidden' : sigma <= 5 ? 'doubtful' : 'plain');
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

/** Наибольший скачок ряда измерений в погрешностях: ряд делится надвое, и средние половин сравниваются. */
export function jumpOf(rs) {
  let best = { sigma: 0, at: null, before: null, after: null };
  if (rs.length < 6) return best;
  for (let k = 3; k <= rs.length - 3; k++) {
    const a = rs.slice(0, k),
      b = rs.slice(k),
      ma = mean(a.map(r => r.value)),
      mb = mean(b.map(r => r.value)),
      e = Math.hypot(Math.hypot(...a.map(r => r.error)) / a.length, Math.hypot(...b.map(r => r.error)) / b.length),
      sigma = Math.abs(mb - ma) / Math.max(e, 1e-300);
    if (sigma > best.sigma) best = { sigma, at: rs[k].event, before: ma, after: mb };
  }
  // ряд перебирали по всем делениям: случайный максимум больше обычного, поэтому поправка на число попыток
  const tries = rs.length - 5;
  return { ...best, sigma: Math.max(0, best.sigma - Math.sqrt(2 * Math.log(tries))) };
}
/** @returns {{sigma, level, clues: [{group, name, kind, sigma, text}]}} */
export function detect(society) {
  const clues = [];
  for (const g of society?.groups ?? []) {
    const about = new Set(g.archive.filter(r => r.topic === 'orbit').map(r => r.about));
    for (const id of about) {
      const rs = g.archive.filter(r => r.topic === 'orbit' && r.about === id).sort((a, b) => a.event - b.event),
        j = jumpOf(rs);
      if (j.sigma > 0)
        clues.push({
          group: g.id,
          name: g.name,
          kind: 'orbit',
          sigma: j.sigma,
          at: j.at,
          before: j.before,
          after: j.after,
          records: rs.length,
        });
    }
    // новая планета: остальные осмотрены не раз, а эта впервые попалась позже
    const seen = new Map();
    for (const r of g.archive.filter(x => x.topic === 'place').sort((a, b) => a.received - b.received))
      seen.set(r.about, [...(seen.get(r.about) ?? []), r.received]);
    for (const [id, times] of seen) {
      const others = [...seen].filter(([k]) => k !== id);
      if (others.length && others.every(([, q]) => q.filter(t => t < times[0]).length >= 3))
        clues.push({
          group: g.id,
          name: g.name,
          kind: 'body',
          sigma: 6,
          at: times[0],
          about: id,
          records: times.length,
        });
    }
  }
  clues.sort((a, b) => b.sigma - a.sigma);
  const sigma = clues[0]?.sigma ?? 0;
  return { sigma, level: levelOf(sigma), clues };
}
