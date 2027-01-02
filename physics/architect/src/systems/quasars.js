// Активное ядро: газ падает в дыру, масса тела при этом не меняется — меняется её состав. Газ кончился — яркая фаза закончилась.
export function runQuasars(bodies, h) {
  const events = [];
  const next = bodies.map(b => {
    if (!b.quasar) return b;
    const q = b.quasar,
      hole = b.m - q.gas;
    // темп пропорционален массе дыры, а она растёт за счёт газа: за такт решение точное (экспонента с ограничением запасом)
    const gas =
      hole > 0
        ? Math.max(0, q.gas - hole * Math.expm1(q.rate * h))
        : Math.max(0, q.gas - q.gas * -Math.expm1(-q.rate * h));
    if (gas > 0) return { ...b, quasar: { ...q, gas } };
    events.push({
      kind: 'quasar.quenched',
      participants: [b.id],
      ruleId: 'quasar.accretion',
      fraction: hole > 0 ? Math.min(1, Math.log1p(q.gas / hole) / q.rate / h) : 1,
      facts: { mass: b.m },
    });
    const { quasar, ...rest } = b;
    return { ...rest, kind: 'blackhole' };
  });
  return { bodies: next, events };
}
