// «Загадки»: числа берутся из генератора, ответ проверяется расчётом ядра.
import { tn } from '../tex.js';
import { h, fmt } from '../dom.js';
import { themeColors } from '../../render/plane.js';
import { addVelocities } from '../../core/metric.js';
import { band, ray, DEG, nmOfPhi } from '../../core/light.js';
import { cssOfNm } from '../../core/color.js';
import { decay, emission } from '../../core/momentum.js';
import { rng } from '../../core/sky.js';
import { circularSpeed, clockRate } from '../../core/gravity.js';
import { particleT } from '../../core/thermo.js';
import { omegaOsc } from '../../core/solids.js';
import { kacWhite } from '../../core/arrows.js';
import { modeLaw } from '../../core/bvp.js';
import { steady, occupation } from '../../core/life.js';
import { maxSize } from '../../core/molecule.js';

const r2 = (x) => Math.round(x * 100) / 100;

function makeRiddles(seed) {
  const R = rng(seed);
  const pick = (a, b) => r2(a + (b - a) * R());
  const b = band();
  const vr = ray(b.red).v, vv = ray(b.violet).v;
  const list = [];
  { const vt = pick(0.05, 0.4), alpha = vt * (1 / vr - 1 / vv);
    list.push({ id: 'trail', mode: 'Небо', q: `Звезда оставила на небе цветовой след длиной $${tn(alpha / DEG, 2)}^\\circ$. Красный край полосы идёт со скоростью ${fmt(vr, 3)}, фиолетовый — ${fmt(vv, 3)}. Какова поперечная скорость звезды?`,
      ans: vt, tol: 0.02, how: `$\\alpha \\approx  v\\perp \\cdot (1/v_{\\text{кр}} - 1/v_{\\text{фиол}})$, откуда $v\\perp  = ${tn(alpha, 4)}/(${tn(1 / vr, 3)} - ${tn(1 / vv, 3)}) = ${tn(vt, 3)}$. Расстояние не нужно.`, trail: { alpha, vr, vv } }); }
  { const v1 = pick(0.3, 0.9), v2 = pick(0.3, 0.9), v = addVelocities(1, v1, v2);
    list.push({ id: 'add', mode: 'Линии', q: `Корабль А летит от дома со скоростью ${fmt(v1, 2)}. С него вперёд запускают зонд Б со скоростью ${fmt(v2, 2)} относительно А. С какой скоростью Б удаляется от дома? (Если бесконечно — введите 0; если обращён — отрицательное число.)`,
      ans: v === Infinity ? 0 : v, tol: 0.02, how: `$v = (v_{1} + v_{2})/(1 - v_{1}v_{2}) = ${tn(v1 + v2, 3)}/${tn(1 - v1 * v2, 3)} = ${tn(v, 3)}$. Углы мировых линий складываются: $\\operatorname{arctg} ${tn(v1, 2)} + \\operatorname{arctg} ${tn(v2, 2)} = ${tn((Math.atan(v1) + Math.atan(v2)) / DEG, 1)}^\\circ$.` }); }
  { const v = pick(0.4, 2), T = Math.round(4 + 8 * R()), tau = T * Math.sqrt(1 + v * v);
    list.push({ id: 'twins', mode: 'Путь', q: `Близнец улетает со скоростью ${fmt(v, 2)} и тут же возвращается с той же скоростью; дома за это проходит ${T} лет. Сколько лет прошло на борту?`,
      ans: tau, tol: 0.02, how: `Каждый участок — гипотенуза: на борту $T\\cdot \\sqrt{1 + v^{2}} = ${T}\\cdot ${tn(Math.sqrt(1 + v * v), 3)} = ${tn(tau, 2)}$ г. Путешественник старше домоседа.` }); }
  { const Lr = pick(1, 5), v = pick(0.3, 3), L2 = Lr * Math.sqrt(1 + v * v);
    list.push({ id: 'rod', mode: 'Линии', q: `Стержень собственной длины ${fmt(Lr, 2)} летит вдоль себя со скоростью ${fmt(v, 2)}. Какой длины он в нашем отсчёте?`,
      ans: L2, tol: 0.02, how: `Сечение наклонённой полосы: $L/\\cos \\theta = L\\cdot \\sqrt{1 + v^{2}} = ${tn(L2, 3)}$. В движении предметы длиннее.` }); }
  { const d = pick(1, 4), t0 = -pick(3, 8), vmin = d / Math.abs(t0);
    list.push({ id: 'dark', mode: 'Небо', q: `Ортогональное тело пролетело в наше мгновение $t_{0} = ${tn(t0, 2)}$ на ближайшем расстоянии ${fmt(d, 2)}. Свет со скоростью ниже какой не дойдёт до нас вовсе (тёмный центр полосы)?`,
      ans: vmin, tol: 0.02, how: `Изображения стоят в $x = \\pm \\sqrt{v^{2}t_{0}^{2} - d^{2}}$; при $v < d/|t_{0}| = ${tn(vmin, 3)}$ корня нет. ${vmin > vr ? 'Это быстрее красного края: часть видимых цветов пропадёт.' : 'Это медленнее красного края: видимы все цвета.'}` }); }
  { const M = 1, m1 = pick(0.2, 0.8), m2 = pick(0.2, 0.8), ok = decay(1, M, m1, m2).possible;
    list.push({ id: 'decay', mode: 'Удары', q: `Покоящаяся частица массы 1 в ортогональном мире хочет распасться на частицы масс ${fmt(m1, 2)} и ${fmt(m2, 2)}. Возможно ли это?`,
      yesno: true, ans: ok, how: `Векторы энергии-импульса должны составить треугольник со сторонами 1, ${fmt(m1, 2)}, ${fmt(m2, 2)}: нужно $m_{1} + m_{2} \\ge  M. ${tn(m1 + m2, 2)}$ ${ok ? '≥' : '<'} 1 — ${ok ? 'возможно' : 'невозможно'}. У нас условие обратное: $M \\ge  m_{1} + m_{2}$ — распад идёт, только если продукты легче целого.` }); }
  { const mu = pick(0.2, 1.4), e = emission(1, 1, 1, mu);
    list.push({ id: 'emit', mode: 'Удары', q: `Покоящаяся частица массы 1 испускает фотон массы ${fmt(mu, 2)} и остаётся частицей массы 1. С какой скоростью она отлетит?`,
      ans: e.emitterSpeed, tol: 0.02, how: `$E_{1} = (M^{2} + m^{2} - \\mu^{2})/2M = 1 - \\mu^{2}/2 = ${tn(e.E1, 3)}, p = \\sqrt{1 - E_{1}^{2}} = ${tn(e.p, 3)}, v = p/E = ${tn(e.emitterSpeed, 3)}$. Энергия упала — скорость выросла.` }); }
  { const dt = pick(1, 6), dx = pick(1, 6), tau = Math.hypot(dt, dx);
    list.push({ id: 'sign', mode: 'Знак', q: `Между двумя событиями на мировой линии тела прошло $\\Delta t = ${tn(dt, 2)}$ года по нашим часам, тело сместилось на $\\Delta x = ${tn(dx, 2)}$ св. г. Сколько лет прошло по часам тела в ортогональном мире?`,
      ans: tau, tol: 0.02, how: `Собственное время — длина отрезка: $\\sqrt{\\Delta t^{2} + \\Delta x^{2}} = ${tn(tau, 3)}$. У нас было бы $\\sqrt{\\Delta t^{2} - \\Delta x^{2}}$${dx < dt ? ' = ' + fmt(Math.sqrt(dt * dt - dx * dx), 3) : ' — а здесь такой отрезок у нас вообще пространственноподобен'}.` }); }
  { const lam = pick(1.15, 2.2), v = 1 / Math.sqrt(lam * lam - 1);
    list.push({ id: 'lambda', mode: 'Свет', q: `Свет имеет длину волны $\\lambda = ${tn(lam, 2)}$ (в единицах $1/\\nu_{\\text{max}}$). С какой скоростью он летит?`,
      ans: v, tol: 0.02, how: `$\\kappa = 1/\\lambda = ${tn(1 / lam, 3)}, \\nu = \\sqrt{1 - \\kappa^{2}} = ${tn(Math.sqrt(1 - 1 / lam / lam), 3)}, v = \\kappa/\\nu = 1/\\sqrt{\\lambda^{2} - 1} = ${tn(v, 3)}$. Чем короче волна, тем быстрее свет.` }); }
  { const ph = Math.round(pick(35, 55)), a = Math.round(pick(5, 25)), v = Math.tan((ph - a) * DEG);
    list.push({ id: 'doppler', mode: 'Свет', q: `Луч с углом $${ph}^\\circ$ на окружности дисперсии летит по +x. Наблюдатель догоняет его, двигаясь по +x с углом мировой линии $${a}^\\circ$. Какую скорость луча он измерит?`,
      ans: v, tol: 0.02, how: `Смена отсчёта поворачивает волновой вектор: угол становится $${ph}^\\circ  - ${a}^\\circ  = ${ph - a}^\\circ$, скорость $\\operatorname{tg} ${ph - a}^\\circ  = ${tn(v, 3)}$. Свет стал медленнее и краснее.` }); }
  { const ph = Math.round(pick(36, 54)), T = Math.round(10 + 40 * R()), r = T * Math.tan(ph * DEG);
    list.push({ id: 'ring', mode: 'Волна', q: `В бассейне вспыхнул импульс. Где будет кольцо цвета с углом $${ph}^\\circ$ через ${T} единиц времени (радиус)?`,
      ans: r, tol: 0.02, how: `Кольцо каждого цвета расходится со своей скоростью $\\operatorname{tg} \\varphi$: $r = T\\cdot \\operatorname{tg} ${ph}^\\circ  = ${tn(r, 2)}$.` }); }
  { const kk = pick(1.1, 2.5), tauE = 1 / Math.sqrt(kk * kk - 1);
    list.push({ id: 'grow', mode: 'Волна', q: `Отсечку сняли. Гармоника с волновым числом $k = ${tn(kk, 2)}\\cdot \\omega _{m}$ растёт экспоненциально. За какое время (в единицах $1/\\omega _{m}$) она вырастает в e раз?`,
      ans: tauE, tol: 0.02, how: `Показатель роста $\\sqrt{k^{2} - \\omega^{2}_{m}} = \\omega _{m}\\cdot \\sqrt{${tn(kk, 2)}^{2} - 1} = ${tn(1 / tauE, 3)}\\cdot \\omega _{m}$; время e-кратного роста $${tn(tauE, 3)}/\\omega _{m}$.` }); }
  { const R0 = Math.round(pick(3, 30)), v = circularSpeed(1, 1, R0);
    list.push({ id: 'circ', mode: 'Тяготение', q: `Какова скорость круговой орбиты на радиусе $r = ${R0}M$ вокруг массы M (её измеряет неподвижный наблюдатель на этом радиусе)?`,
      ans: v, tol: 0.02, how: `$v^{2} = M/(r + 2M) = 1/${R0 + 2}, v = ${tn(v, 4)}$. Ни на каком радиусе не быстрее $1/\\sqrt{2} \\approx  0{,}707$; у нас было бы $M/(r - 2M)$.` }); }
  { const rr = pick(0.5, 6), T = Math.round(pick(5, 40)), far = T / clockRate(1, 1, rr);
    list.push({ id: 'clock', mode: 'Тяготение', q: `Путешественник прожил ${T} лет, неподвижно вися на радиусе $r = ${tn(rr, 2)}M$ у массы M. Сколько лет за это время прошло вдали от массы?`,
      ans: far, tol: 0.02, how: `Часы у массы идут в $\\sqrt{1 + 2M/r} = ${tn(clockRate(1, 1, rr), 4)}$ раза быстрее: вдали прошло $${T}/${tn(clockRate(1, 1, rr), 4)} = ${tn(far, 3)}$ г. — меньше, чем у путешественника.` }); }
  { const v = pick(0.1, 3), E = 1 / Math.sqrt(1 + v * v), T = particleT(1, E);
    list.push({ id: 'ptemp', mode: 'Тепло', q: `Частица массы 1 летит со скоростью ${fmt(v, 2)}. Какова температура её оболочки энергии $T = \\Omega/(d\\Omega/dE)$? (Со знаком.)`,
      ans: T, tol: 0.03, how: `$E = 1/\\sqrt{1 + v^{2}} = ${tn(E, 4)}, T = E(1 - E^{2})/(1 - 2E^{2}) = ${tn(T, 4)}$. ${v < 1 ? 'Медленнее 1 — температура отрицательна.' : 'Быстрее 1 — температура положительна.'}` }); }
  { const slowFirst = R() < 0.5;
    list.push({ id: 'flow', mode: 'Тепло', yesno: true, yes: 'разгоняется', no: 'тормозится', q: `Газ медленных частиц (скорость около 0,2) привели в контакт с газом очень быстрых (около 3). Что будет с частицами ${slowFirst ? 'медленного' : 'быстрого'} газа?`,
      ans: slowFirst, how: 'Медленный газ имеет отрицательную температуру, быстрый — положительную. Отрицательная «горячее»: полная энергия течёт от медленного газа к быстрому. Полная энергия противоположна кинетической, поэтому частицы медленного газа разгоняются, а быстрого — тормозятся. Проверьте во вкладке «Тепло → контакт двух газов».' }); }
  { const lam = pick(0.05, 0.8), Rr = 1 / Math.sqrt(lam), life = Math.PI * Rr;
    list.push({ id: 'sphere', mode: 'Космос', q: `Мир без пыли, с космологической постоянной $\\lambda = \\Lambda/3 = ${tn(lam, 2)}$ и без изотропного вещества. Какое время $\\tau$ отделяет «начало времени» от «конца» вдоль выбранной оси?`,
      ans: life, tol: 0.02, how: `$a'^{2} = 1 - \\lambda a^{2}$: четырёхсфера радиуса $R = 1/\\sqrt{\\lambda} = ${tn(Rr, 3)}, a = R\\cdot \\sin(\\tau/R)$. От полюса до полюса $\\pi R = ${tn(life, 3)}$. Оба «конца» — полюса выбранной оси, а не особенности.` }); }
  { const Dd = Math.round(pick(3, 60)), mm = pick(0.3, 3), w = omegaOsc(Dd, mm);
    list.push({ id: 'osc', mode: 'Вещество', q: `Частица массы $${tn(mm, 2)}\\cdot m_{\\text{ph}}$ сидит на дне ямы глубины $D = ${Dd}\\cdot m_{\\text{ph}}$ формы $-D\\cdot \\sin(\\omega_{m} r)/(\\omega_{m} r)$. Каков шаг уровней $\\hbar \\omega$ у дна в единицах $m_{\\text{ph}}$?`,
      ans: w, tol: 0.02, how: `У дна $U \\approx  D[(\\omega_{m} r)^{2}/6 - 1]$, жёсткость $D\\omega^{2}_{m}/3, \\hbar \\omega/m_{\\text{ph}} = \\sqrt{D/(3m)} = \\sqrt{${Dd}/${tn(3 * mm, 2)}} = ${tn(w, 3)}$. ${w > 1 ? 'Больше 1: фотон не может унести такую порцию — основное состояние заперто.' : 'Меньше 1: основное состояние может излучить и подняться — вещество неустойчиво.'}` }); }
  { const chi = Math.round(pick(10, 80)), c2 = Math.cos(chi * DEG) ** 2, f = (1 + c2) / 3;
    list.push({ id: 'malus3', mode: 'Поляризация', q: `Неполяризованный свет проходит два поперечных поляроида, проволоки которых повёрнуты друг относительно друга на $${chi}^\\circ$. Какая доля фотонов пройдёт в ортогональном мире?`,
      ans: f, tol: 0.02, how: `Неполяризованный свет — три моды поровну, $\\rho = I/3$. Первый поляроид оставляет $2/3$, второй гасит ещё долю: $(1 + \\cos ^{2}\\chi)/3 = (1 + ${tn(c2, 3)})/3 = ${tn(f, 3)}$. У нас было бы $\\tfrac12 \\cdot \\cos ^{2}\\chi = ${tn(c2 / 2, 3)}$: продольная мода у них проходит всегда.` }); }
  { const mu = pick(0.02, 0.2), t = Math.round(pick(2, 12)), w = kacWhite(mu, t);
    list.push({ id: 'kac', mode: 'Две стрелы', q: `Кольцо Каца без мостов: все шары белые, доля меток $\\mu = ${tn(mu, 2)}$. Какая доля шаров будет белой через ${t} тактов (ожидаемая)?`,
      ans: w, tol: 0.02, how: `За такт шар перекрашивается с вероятностью $\\mu$; после t тактов белых в среднем $\\tfrac12 (1 + (1 - 2\\mu)^t) = \\tfrac12 (1 + ${tn(Math.pow(1 - 2 * mu, t), 4)}) = ${tn(w, 4)}$. Порядок забывается за $\\sim 1/(2\\mu)$ тактов — в любую сторону времени.` }); }
  { const M = pick(0.8, 2.4), mmin = M / 2;
    list.push({ id: 'pair', mode: 'Частицы', q: `Фотон массы $M = ${tn(M, 2)}$ (в единицах $m_{\\text{ph}}$) в ортогональном мире превращается в пару заряженных частиц одной массы m. При какой наименьшей m это возможно?`,
      ans: mmin, tol: 0.02, how: `Четырёхвекторы $k = p_{\\text{out}} - p_{\\text{in}}$ образуют евклидов треугольник со сторонами m, m, M: нужно $M \\le  2m, m \\ge  M/2 = ${tn(mmin, 3)}$. У нас наоборот: пара из одного массивного фотона рождается при $M \\ge  2m$ — продукты должны быть легче.` }); }
  { list.push({ id: 'spinor', mode: 'Частицы', q: 'Мировую линию частицы поворачивают в плоскости (t, x): она разгоняется до бесконечной скорости, обращается и возвращается. На какой наименьший угол (в градусах) надо повернуть, чтобы спинор частицы вернулся к себе без смены знака?',
      ans: 720, tol: 0.001, how: 'Поворот на $\\alpha$ в (t, x) поворачивает левый и правый спиноры на $\\pm \\alpha/2$. При $\\alpha = 360^\\circ$ вектор возвращается, а спинор умножается на $e^{i\\pi} = -1$. Без смены знака — только при $720^\\circ$. У нас «смена скорости» — буст, его не довести до полного круга.' }); }
  { const kk = Math.round(pick(1, 9)) * 2 * Math.PI / 64, nu = Math.sqrt(1 - kk * kk), n = Math.round(pick(1, 4)), Tn = n * Math.PI / nu;
    list.push({ id: 'resonance', mode: 'Две стрелы', q: `Поле ортогонального мира задано в моменты 0 и T. Гармоника с $k = ${tn(kk, 4)}\\cdot \\omega_{m}$ колеблется. При какой длине истории T (ближайшей к ${fmt(Tn * 1.03, 2)}) условия в прошлом и будущем для неё противоречат друг другу?`,
      ans: Tn, tol: 0.01, how: `Решение гармоники делится на sin(νT), ν = √(ω²ₘ − k²) = ${fmt(nu, 4)}. Резонанс при νT = nπ: T = ${n}π/${fmt(nu, 4)} = ${fmt(Tn, 3)}. Гармоники с k > ω_m резонансов не имеют — они затухают от концов внутрь (${modeLaw(1, 2, 5).kind === 'exp' ? 'sh' : ''}).` }); }
  { const eps = r2(0.3 + 0.6 * R()), T = r2(0.3 + 2 * R()), n = occupation(eps, T), f = steady(1, eps, n);
    list.push({ id: 'leaf', mode: 'Жизнь', q: `Лист ортогонального мира кормится испусканием света с $\\varepsilon = ${tn(eps, 2)}\\,m_{\\text{ph}}$. Небо светит на этой частоте как фотонный газ при $T = ${tn(T, 2)}$. Какая доля насосов листа будет «сыта» в равновесии с небом, если пищу не тратить?`,
      ans: f, tol: 0.02, how: `Испускание поднимает насос с темпом $\\propto n + 1$, поглощение опускает с темпом $\\propto n$: $f/(1 - f) = (n + 1)/n = e^{\\varepsilon/T} = ${tn(Math.exp(eps / T), 3)}$, откуда $f = ${tn(f, 3)}$. Чем темнее небо, тем ближе к 1; у нас при тех же условиях было бы $1 - f = ${tn(1 - f, 3)}$.` }); }
  { const wb = r2(3 + 12 * R()), N = maxSize('chain', wb);
    list.push({ id: 'chain', mode: 'Вещество', q: `Молекула — цепь одинаковых частиц на одинаковых связях с частотой $\\omega_{b} = ${tn(wb, 2)}\\,m_{\\text{ph}}$. Из скольких частиц наибольшая цепь, основное состояние которой не излучает?`,
      ans: N, tol: 0.001, how: `Нижняя мода свободной цепи из N: $\\omega_{1} = 2\\omega_{b}\\sin(\\pi/2N)$. Нужно $\\omega_{1} > m_{\\text{ph}}$: $\\sin(\\pi/2N) > ${tn(1 / (2 * wb), 4)}$, $N < ${tn(Math.PI / (2 * Math.asin(1 / (2 * wb))), 3)}$, то есть $N = ${N}$ (оценка $\\pi\\omega_{b} \\approx ${tn(Math.PI * wb, 1)}$). Лист со стороной ${N} держит уже ${N * N} частиц.` }); }
  { const t0 = Math.round(20 + 40 * R());
    list.push({ id: 'memory', mode: 'Жизнь', q: `В мире B порядок задан в конце истории. В момент $t = ${t0}$ по нашим часам в нём сделали малое вмешательство. Останется ли его след в моменты раньше ${t0}?`,
      yesno: true, ans: true, how: 'Историю мира B определяет его упорядоченный конец: её считают оттуда назад, и изменение в момент вмешательства расходится к меньшим t. След лежит со стороны большей энтропии мира — для B это наше «раньше». Существо мира B помнит то, что для нас ещё не случилось.' }); }
  return list;
}

export function createRiddles() {
  const body = h('div', { class: 'doc-body' });
  const el = h('main', { class: 'mode doc', id: 'mode-riddles' }, body);
  let seed = 1;

  function drawTrail(c, tr) {
    const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * dpr) || 600; c.height = Math.round(220 * dpr);
    const g = c.getContext('2d'), T = themeColors(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = c.width / dpr, H = 220;
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    const b = band(), len = Math.min(W * 0.7, Math.max(40, tr.alpha / DEG * 60));
    for (let i = 0; i <= 100; i++) { const u = i / 100, phi = b.red + u * (b.violet - b.red); g.fillStyle = cssOfNm(nmOfPhi(phi, b)); g.fillRect(W / 2 - len / 2 + u * len, H / 2 - 3, len / 100 + 1, 6); }
    g.fillStyle = T.dim; g.font = '13px Spectral, serif'; g.fillText('красный край', W / 2 - len / 2 - 20, H / 2 + 24); g.fillText('фиолетовый край', W / 2 + len / 2 - 70, H / 2 - 14);
    g.fillText('(масштаб условный)', 10, H - 10);
  }

  function render() {
    const list = makeRiddles(seed);
    body.replaceChildren(
      h('h2', null, 'Загадки'),
      h('p', null, 'По одной-две задачи на каждый прибор. Числа подставляются случайно; ответ проверяется тем же расчётом, что и в приборах (допуск 2 %). Единицы: скорость синего света — 1.'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { seed = (seed * 48271) % 2147483647; render(); } }, '⟳ новые числа')),
      ...list.map((r, i) => {
        const verdict = h('div', { class: 'verdict' });
        const how = h('p', { class: 'explain', hidden: true }, r.how);
        let ctl;
        const judge = (ok) => { verdict.className = 'verdict ' + (ok ? 'ok' : 'bad'); verdict.textContent = ok ? 'Верно.' : 'Неверно — попробуйте ещё или посмотрите решение.'; };
        if (r.yesno) ctl = h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => judge(r.ans === true) }, r.yes || 'возможно'), h('button', { class: 'btn', onclick: () => judge(r.ans === false) }, r.no || 'невозможно'));
        else {
          const inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'ответ' });
          const go = () => { const v = parseFloat(inp.value.replace(',', '.').replace('−', '-')); if (!isFinite(v)) { verdict.textContent = 'Нужно число.'; return; } judge(Math.abs(v - r.ans) <= r.tol * Math.max(1, Math.abs(r.ans))); };
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
          ctl = h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: go }, 'проверить'));
        }
        const card = h('div', { class: 'riddle' }, h('div', { class: 'q' }, h('b', null, (i + 1) + '. '), r.mode ? h('span', { class: 'tag' }, r.mode) : null, ' ', r.q));
        if (r.trail) { const c = h('canvas'); card.append(c); requestAnimationFrame(() => drawTrail(c, r.trail)); }
        card.append(ctl, verdict, h('button', { class: 'btn small', onclick: () => { how.hidden = !how.hidden; } }, 'решение'), how);
        return card;
      }));
  }

  return {
    id: 'riddles', title: 'Загадки', hint: 'Посчитать самому', el,
    activate() { render(); },
    redraw() { if (!el.hidden) render(); },
    getState: () => ({ s: seed }),
    setState(s) { if (s && typeof s.s === 'number' && s.s > 0) seed = s.s; },
  };
}
