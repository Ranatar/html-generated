// Частицы и античастицы, спин. Иган, «Riemannian Quantum Mechanics [Extra]».
// Квант поля задаётся четырёхвектором k с |k| = m. Энергия всегда положительна: E = |k_t|; знак k_t относительно
// оси времени наблюдателя решает, частица это или античастица (с противоположным зарядом). В римановом мире
// смена отсчёта — поворот, и знак k_t меняется непрерывным поворотом: разделение на частицы и античастицы
// зависит от наблюдателя. У нас знак временной составляющей времениподобного вектора бустом не меняется.

// Вершина «линия заряженной частицы + фотон»: k + p_in = p_out (стрелка заряда — от p_in к p_out).
// |p_in| = |p_out| = m, |k| = M. Евклидов треугольник со сторонами m, m, M: нужно M ≤ 2m.
// Вершина в плоскости (t, x); orient — угол биссектрисы p_in и p_out от оси t.
export function vertex(m, M, orient) {
  if (M > 2 * m) return null;
  const half = Math.asin(M / (2 * m));
  const pin = [m * Math.cos(orient - half), m * Math.sin(orient - half)];
  const pout = [m * Math.cos(orient + half), m * Math.sin(orient + half)];
  const k = [pout[0] - pin[0], pout[1] - pin[1]];
  return { pin, pout, k, opening: 2 * half };
}
// Вектор в отсчёте наблюдателя с осью времени под углом a к оси t: (t′, x′).
export const inFrame = (v, a) => [v[0] * Math.cos(a) + v[1] * Math.sin(a), -v[0] * Math.sin(a) + v[1] * Math.cos(a)];

// Рассказ наблюдателя: кто входит в вершину и кто выходит.
// Линия заряда: вход p_in — частица, если t′ > 0, иначе выходящая античастица с импульсом −p_in;
// выход p_out — частица, если t′ > 0, иначе входящая античастица с −p_out. Фотон k: входит, если t′ > 0, иначе выходит с −k.
export function story(vx, a) {
  const tin = inFrame(vx.pin, a)[0], tout = inFrame(vx.pout, a)[0], tk = inFrame(vx.k, a)[0];
  const before = [], after = [];
  (tin >= 0 ? before : after).push(tin >= 0 ? 'частица' : 'античастица');
  (tout >= 0 ? after : before).push(tout >= 0 ? 'частица' : 'античастица');
  (tk >= 0 ? before : after).push('фотон');
  let name;
  const nb = before.length, hasAnti = before.includes('античастица') || after.includes('античастица');
  if (before.length === 1 && before[0] === 'фотон') name = 'рождение пары';
  else if (after.length === 1 && after[0] === 'фотон') name = 'аннигиляция';
  else if (before.includes('фотон')) name = hasAnti ? 'античастица поглощает фотон' : 'частица поглощает фотон';
  else name = hasAnti ? 'античастица испускает фотон' : 'частица испускает фотон';
  return { before, after, name, t: { pin: tin, pout: tout, k: tk }, n: nb };
}

// Спин. SO(4) = (SU(2) × SU(2))/Z₂: поворот четырёхвектора x ↦ q_L·x·q̄_R (x — кватернион t + xi + yj + zk).
// Поворот на α в плоскости (t, x) и на β в плоскости (y, z): q_L = e^{iθ_L}, q_R = e^{iθ_R}, θ_L = (α + β)/2, θ_R = (β − α)/2.
// Левый спинор (½, 0) умножается на q_L, правый (0, ½) — на q_R.
export function isoclinic(alpha, beta) { return { thL: (alpha + beta) / 2, thR: (beta - alpha) / 2 }; }
const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
export function rotateByQuaternions(thL, thR, v) {
  const qL = [Math.cos(thL), Math.sin(thL), 0, 0], qRc = [Math.cos(thR), -Math.sin(thR), 0, 0];
  return qmul(qmul(qL, v), qRc);
}
export function rotate4(alpha, beta, v) {
  const [t, x, y, z] = v, ca = Math.cos(alpha), sa = Math.sin(alpha), cb = Math.cos(beta), sb = Math.sin(beta);
  return [ca * t - sa * x, sa * t + ca * x, cb * y - sb * z, sb * y + cb * z];
}
