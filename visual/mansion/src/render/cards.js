// Бумага дворца памяти в самом доме: карточка у каждой вещи и записка со списком на леднике. Это плоскости в мире —
// их заслоняют стены и мебель, у них перспектива и свет места (как у вещей), а не наклейки поверх экрана.
//
// Карточка стоит по-разному, смотря по поверхности:
//   tent  — сложенная домиком, стоит рядом с вещью (стол, полка, камин, сиденье, кровать, пол, камень, рояль);
//   pin   — приколота к стене рядом с вещью на стене;
//   float — лежит на воде рядом с вещью;
//   hang  — висит на нитке: у выдвинутого ящика — на ручке, у шарфа на перилах — под ним.
// Местные оси карточки — оси вещи: начало в опоре, +z — к точке обзора места (у стены — по нормали), +y — вверх.
import * as THREE from 'three';

export const CARD = { w: 0.24, h: 0.12 };
// текстура карточки: лицо 320×160 (вблизи карточка занимает на экране меньше), под ним полоска 16 пикселей чистой бумаги
// для изнанки — 72 карточки не должны занимать сотню мегабайт видеопамяти
const TW = 320,
  TF = 160,
  TB = 16,
  BACK = TB / (TF + TB);
export const NOTE = { w: 0.2, h: 0.28 };
export const cardMode = surface =>
  surface === 'wall'
    ? 'pin'
    : surface === 'water'
      ? 'float'
      : surface === 'drawer' || surface === 'rail'
        ? 'hang'
        : 'tent';

/** Габариты вещи по её пачкам (местные оси, масштаб уже учтён). */
export function bounds(batches) {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const b of batches)
    for (let i = 0; i < b.pos.length; i += 3)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], b.pos[i + k]);
        hi[k] = Math.max(hi[k], b.pos[i + k]);
      }
  return lo[0] > hi[0] ? { lo: [-0.1, 0, -0.1], hi: [0.1, 0.1, 0.1] } : { lo, hi };
}

// четырёхугольник: углы по кругу (левый низ, правый низ, правый верх, левый верх), нормаль, полоса развёртки [v0, v1]
function quad(G, c, n, v0, v1) {
  const o = G.pos.length / 3;
  for (const p of c) G.pos.push(...p);
  for (let i = 0; i < 4; i++) G.nor.push(...n);
  G.uv.push(0, v0, 1, v0, 1, v1, 0, v1);
  G.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** Плоская карточка: центр c, оси ex (вправо по тексту) и ey (вверх по тексту), нормаль n; с изнанкой или без. */
function sheet(G, c, ex, ey, n, w, h, back) {
  const X = mul(ex, w / 2),
    Y = mul(ey, h / 2),
    lb = add(add(c, mul(X, -1)), mul(Y, -1)),
    rb = add(add(c, X), mul(Y, -1)),
    rt = add(add(c, X), Y),
    lt = add(add(c, mul(X, -1)), Y);
  quad(G, [lb, rb, rt, lt], n, BACK, 1); // лицо — верх текстуры
  if (back) quad(G, [rb, lb, lt, rt], mul(n, -1), 0, BACK); // изнанка — узкая полоска чистой бумаги внизу
}

/** Где стоять карточке при этой вещи: по разметке места spot (dev/anchors.mjs) и габаритам вещи b. */
export function cardSpot(mode, b, spot) {
  const W = CARD.w,
    half = { r: b.hi[0], l: -b.lo[0] },
    gap = mode === 'pin' ? 0.03 : 0.025;
  if (mode === 'hang') return { kind: 'hang' };
  if (spot && spot.lip !== undefined && !spot.r && !spot.l)
    return { kind: 'lip', z: Math.max(spot.lip, b.hi[2] + 0.01) };
  const sides = ['r', 'l'].filter(k => spot && spot[k]);
  for (const k of sides) {
    const [t, lo, hi] = spot[k],
      need = half[k] + gap;
    if (need <= hi + 1e-6) return { kind: 'side', sg: k === 'r' ? 1 : -1, x: Math.max(need, lo) + W / 2, t };
  }
  if (spot && spot.f !== undefined && mode !== 'pin') return { kind: 'front', z: Math.max(spot.f, b.hi[2] + 0.07) };
  if (sides.length) {
    // вещь шире свободного места: карточка — с той стороны, где места больше, вплотную к вещи
    const k = sides.reduce((m, q) => (spot[q][2] > spot[m][2] ? q : m));
    return { kind: 'side', sg: k === 'r' ? 1 : -1, x: half[k] + gap + W / 2, t: spot[k][0] };
  }
  if (mode === 'pin') return { kind: 'below' }; // у колонны, двери, фрамуги — свисает с самой вещи
  // места рядом нет: у высокой вещи (фонарь, лейка, подсвечник) карточка привязана к ней и висит спереди,
  // у низкой — стоит домиком перед ней
  if (b.hi[1] > CARD.h + 0.08) return { kind: 'tied' };
  return { kind: 'front', z: b.hi[2] + 0.07 };
}

/**
 * Геометрия карточки в местных осях вещи. b — габариты вещи (bounds), spot — разметка места. Возвращает пачку
 * { pos, nor, uv, idx }, центр лица (для щелчка) и ломаную нитки, если карточка висит.
 */
export function cardShape(mode, b, spot) {
  const { w: W, h: H } = CARD,
    G = { pos: [], nor: [], uv: [], idx: [] },
    S = cardSpot(mode, b, spot);
  let center,
    thread = null;
  const hangAt = (top, thr) => {
    center = [top[0], top[1] - 0.035 - H / 2, top[2] + 0.004];
    sheet(G, center, [1, 0, 0], [0, 1, 0], [0, 0, 1], W, H, true);
    thread = [...thr, [center[0], center[1] + H / 2, center[2]]];
  };
  if (S.kind === 'hang') {
    // у ящика — на высоте ручки, у шарфа — под перилами
    const top = [0, b.hi[1] > 0.05 ? (b.lo[1] + b.hi[1]) / 2 : b.lo[1] - 0.01, b.hi[2] + 0.006];
    hangAt(top, [top]);
  } else if (S.kind === 'below') {
    const top = [0, b.lo[1] - 0.005, b.hi[2] * 0.5 + 0.01];
    hangAt(top, [[0, (b.lo[1] + b.hi[1]) / 2, b.hi[2] * 0.5], top]);
  } else if (S.kind === 'tied') {
    const top = [0, b.hi[1] * 0.82, b.hi[2] + 0.012];
    hangAt(top, [[0, b.hi[1] * 0.82, b.hi[2] * 0.6], top]);
  } else if (S.kind === 'lip') {
    // нитка от вещи по поверхности к краю и вниз; карточка висит под краем
    const top = [0, -0.004, S.z + 0.006];
    hangAt(top, [[0, 0.012, b.hi[2] * 0.8], [0, 0.003, S.z], top]);
  } else if (mode === 'pin') {
    center = [S.sg * S.x, (b.lo[1] + b.hi[1]) / 2, 0.005];
    sheet(G, center, [1, 0, 0], [0, 1, 0], [0, 0, 1], W, H, false);
  } else {
    const x = S.kind === 'front' ? 0 : S.sg * S.x,
      z = S.kind === 'front' ? S.z : S.t;
    if (mode === 'float') {
      center = [x, 0.006, z];
      sheet(G, center, [1, 0, 0], [0, 0, -1], [0, 1, 0], W, H, false);
    } else {
      // домик: две половинки под углом θ к вертикали, лицо смотрит к зрителю и чуть вверх
      const t = 0.36,
        hs = H * Math.sin(t),
        hc = H * Math.cos(t);
      center = [x, hc / 2 + 0.002, z + hs / 2];
      sheet(G, center, [1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)], W, H, false);
      quad(
        G,
        [
          [x + W / 2, 0.002, z - hs], [x - W / 2, 0.002, z - hs], [x - W / 2, hc + 0.002, z],
          [x + W / 2, hc + 0.002, z],
        ],
        [0, Math.sin(t), -Math.cos(t)],
        0,
        BACK
      );
    }
  }
  return { G, center, thread };
}

const ink = fade => (fade ? 'rgba(60,48,36,.38)' : '#2b2118'),
  paperTone = fade => (fade ? '#d3ccbc' : '#efe6d2');
function paperGrain(x, X0, Y0, W, H, seed) {
  // чуть неровный тон бумаги: несколько светлых и тёмных пятен, чтобы лист не был заливкой
  let s = (Math.abs(seed | 0) % 2147483646) + 1;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) {
    x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(120,96,60,.018)';
    x.beginPath();
    x.arc(X0 + r() * W, Y0 + r() * H, 6 + r() * 30, 0, 7);
    x.fill();
  }
}
function fitLines(x, text, max, size, min, rows) {
  for (; size >= min; size -= 2) {
    x.font = `${size}px "Caveat", "Neucha", cursive`;
    if (x.measureText(text).width <= max) return { size, lines: [text] };
    const lines = [''];
    for (const w of text.split(' ')) {
      const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
      if (x.measureText(t).width <= max || !lines[lines.length - 1]) lines[lines.length - 1] = t;
      else lines.push(w);
    }
    if (lines.length <= rows && lines.every(l => x.measureText(l).width <= max)) return { size, lines };
  }
  x.font = `${min}px "Caveat", "Neucha", cursive`;
  return { size: min, lines: [text] };
}
const texture = c => {
  const q = new THREE.CanvasTexture(c);
  q.anisotropy = 8;
  q.encoding = THREE.sRGBEncoding;
  return q;
};

/** Текстура карточки: верх — лицо с надписью (пустое при вспоминании), низ — изнанка. Нынешнее место — цветная кайма. */
export function cardTexture(text, { current = false, hue = 30, fade = false, pin = false, seed = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = TW;
  c.height = TF + TB;
  const x = c.getContext('2d');
  x.fillStyle = paperTone(fade);
  x.fillRect(0, 0, TW, TF + TB);
  // лицо рисуется в координатах 512×256
  x.save();
  x.scale(TW / 512, TF / 256);
  paperGrain(x, 0, 0, 512, 256, seed);
  // лицо: тонкая рамка от руки и, у нынешнего места, кайма цвета дворца
  x.strokeStyle = current ? `hsl(${hue} 55% 40%)` : 'rgba(120,96,70,.45)';
  x.lineWidth = current ? 14 : 3;
  x.strokeRect(current ? 10 : 14, current ? 10 : 14, current ? 492 : 484, current ? 236 : 228);
  if (pin) {
    // кнопка: шляпка с бликом и тень на бумаге
    x.fillStyle = 'rgba(0,0,0,.25)';
    x.beginPath();
    x.arc(262, 34, 13, 0, 7);
    x.fill();
    x.fillStyle = `hsl(${hue} 45% 38%)`;
    x.beginPath();
    x.arc(256, 30, 12, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,.5)';
    x.beginPath();
    x.arc(252, 26, 4, 0, 7);
    x.fill();
  }
  if (text) {
    x.fillStyle = ink(fade);
    x.textBaseline = 'middle';
    x.textAlign = 'center';
    const { size, lines } = fitLines(x, text, 460, 130, 58, 2),
      shown = lines.slice(0, 2);
    if (lines.length > 2) shown[1] += '…';
    shown.forEach((t, i) => x.fillText(t, 256, 136 + (i - (shown.length - 1) / 2) * size * 0.9, 470));
  }
  x.restore();
  return texture(c);
}

/**
 * Записка со списком на леднике. lines — [{ text, struck }]; title — имя дворца; back — лист перевёрнут
 * (при вспоминании список не подсказывает). Строк больше, чем помещается, — «и ещё N».
 */
export function noteTexture(title, lines, { back = false, fade = false, hue = 30 } = {}) {
  const c = document.createElement('canvas'),
    H = Math.round(512 * (NOTE.h / NOTE.w));
  c.width = 512;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = paperTone(fade);
  x.fillRect(0, 0, 512, H);
  paperGrain(x, 0, 0, 512, H, 7);
  // магнит: латунный кружок наверху
  x.fillStyle = 'rgba(0,0,0,.22)';
  x.beginPath();
  x.arc(262, 40, 22, 0, 7);
  x.fill();
  x.fillStyle = '#a8833f';
  x.beginPath();
  x.arc(256, 34, 21, 0, 7);
  x.fill();
  x.fillStyle = 'rgba(255,240,200,.55)';
  x.beginPath();
  x.arc(249, 27, 7, 0, 7);
  x.fill();
  x.fillStyle = ink(fade);
  x.textBaseline = 'alphabetic';
  if (back) {
    x.textAlign = 'center';
    x.font = '44px "Caveat", "Neucha", cursive';
    x.fillText('всё — на местах', 256, H / 2);
    x.font = '34px "Caveat", "Neucha", cursive';
    x.fillText('вспоминайте по дому', 256, H / 2 + 48);
  } else {
    x.textAlign = 'left';
    const { size } = fitLines(x, title, 440, 54, 34, 1);
    x.font = `${size}px "Caveat", "Neucha", cursive`;
    x.fillText(title, 36, 108, 440);
    x.strokeStyle = `hsl(${hue} 40% 40% / .6)`;
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(36, 122);
    x.lineTo(476, 122);
    x.stroke();
    const step = 40,
      room = Math.floor((H - 160) / step),
      list = lines.length > room ? lines.slice(0, room - 1) : lines;
    x.font = '38px "Caveat", "Neucha", cursive';
    list.forEach((l, i) => {
      const y = 166 + i * step,
        t = `${i + 1}. ${l.text}`;
      x.fillStyle = l.struck ? (fade ? 'rgba(60,48,36,.34)' : 'rgba(43,33,24,.78)') : ink(fade);
      x.fillText(t, 36, y, 440);
      if (l.struck) {
        // зачёркнуто от руки: чуть косая, чуть неровная линия
        const w = Math.min(440, x.measureText(t).width);
        x.strokeStyle = fade ? 'rgba(60,48,36,.35)' : 'rgba(43,33,24,.75)';
        x.lineWidth = 2.5;
        x.beginPath();
        x.moveTo(32, y - 12 + ((i * 7) % 5) - 2);
        x.quadraticCurveTo(36 + w / 2, y - 16 + ((i * 5) % 4), 40 + w, y - 13 + ((i * 3) % 5) - 2);
        x.stroke();
      }
    });
    if (list.length < lines.length) {
      x.fillStyle = ink(fade);
      x.fillText(`… и ещё ${lines.length - list.length}`, 36, 166 + list.length * step, 440);
    }
  }
  return texture(c);
}
/** Лист записки в местных осях: центр, лицо к +z, текстура на весь лист. */
export function noteShape() {
  const G = { pos: [], nor: [], uv: [], idx: [] },
    w = NOTE.w / 2,
    h = NOTE.h / 2;
  quad(
    G,
    [[-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0]],
    [0, 0, 1],
    0,
    1
  );
  return G;
}
