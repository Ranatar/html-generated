// Холсты сюжета: портреты хранителей (условные, лица в тени) и карта усадьбы, начерченная Хартли.
import { seeded } from '../../build/mesher.js';
const KEEPERS = [
  {
    bg: ['#2a1d14', '#4a3423'],
    coat: '#1a1411',
    collar: '#d9d0bd',
    hair: '#b9b2a6',
    beard: true,
    skin: '#c99c78',
    light: -1,
    hairShape: 'old',
  },
  {
    bg: ['#1f3433', '#3d5552'],
    coat: '#221a20',
    collar: null,
    hair: '#2a1a12',
    beard: false,
    skin: '#d8b090',
    light: 1,
    hairShape: 'bun',
    pearl: true,
  },
  {
    bg: ['#2f3528', '#566048'],
    coat: '#5a4630',
    collar: '#e4dccb',
    hair: '#6b5a48',
    beard: false,
    skin: '#d2a684',
    light: -1,
    hairShape: 'thin',
    glasses: true,
  },
  {
    bg: ['#4b3a1e', '#8a6b3a'],
    coat: '#5d5e62',
    collar: '#e8e2d6',
    hair: '#3a2a20',
    beard: false,
    skin: '#e0b896',
    light: 1,
    hairShape: 'short',
  },
  {
    bg: ['#1d2a3a', '#3d5470'],
    coat: '#e8e4da',
    collar: null,
    hair: '#1c1612',
    beard: 'stubble',
    skin: '#c08a64',
    light: -1,
    hairShape: 'modern',
  },
];
function strokes(x, W, H, r, cols, n, len, alpha) {
  for (let i = 0; i < n; i++) {
    x.globalAlpha = alpha * (0.4 + 0.6 * r());
    x.strokeStyle = cols[Math.floor(r() * cols.length)];
    x.lineWidth = 2 + r() * 6;
    const px = r() * W,
      py = r() * H,
      a = r() * 6.28;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(
      px + Math.cos(a) * len * 0.5 + (r() - 0.5) * 10,
      py + Math.sin(a) * len * 0.5,
      px + Math.cos(a) * len,
      py + Math.sin(a) * len
    );
    x.stroke();
  }
  x.globalAlpha = 1;
}
/** Портрет k-го хранителя: голова и плечи, свет сбоку, мазки поверх. */
export function portrait(cv, k) {
  const W = (cv.width = 384),
    H = (cv.height = 512),
    x = cv.getContext('2d'),
    p = KEEPERS[k],
    r = seeded(700 + k),
    cx = W / 2 + (r() - 0.5) * 16;
  const bg = x.createRadialGradient(cx - p.light * 80, H * 0.35, 20, W / 2, H / 2, H * 0.7);
  bg.addColorStop(0, p.bg[1]);
  bg.addColorStop(1, p.bg[0]);
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  strokes(x, W, H, r, p.bg, 260, 40, 0.18);
  // плечи и одежда
  x.fillStyle = p.coat;
  x.beginPath();
  x.moveTo(cx - 175, H);
  x.bezierCurveTo(cx - 170, H * 0.72, cx - 90, H * 0.66, cx - 40, H * 0.63);
  x.lineTo(cx + 40, H * 0.63);
  x.bezierCurveTo(cx + 90, H * 0.66, cx + 170, H * 0.72, cx + 175, H);
  x.closePath();
  x.fill();
  if (p.collar) {
    x.fillStyle = p.collar;
    x.beginPath();
    x.moveTo(cx - 42, H * 0.63);
    x.lineTo(cx, H * 0.75);
    x.lineTo(cx + 42, H * 0.63);
    x.lineTo(cx + 26, H * 0.62);
    x.lineTo(cx, H * 0.7);
    x.lineTo(cx - 26, H * 0.62);
    x.closePath();
    x.fill();
  }
  strokes(x, W, H, r, [p.coat, '#000', p.bg[1]], 120, 30, 0.12);
  // шея и голова
  x.fillStyle = p.skin;
  x.fillRect(cx - 22, H * 0.52, 44, H * 0.12);
  x.beginPath();
  x.ellipse(cx, H * 0.42, 58, 76, 0, 0, 7);
  x.fill();
  const sh = x.createLinearGradient(cx - 70 * p.light, 0, cx + 70 * p.light, 0);
  sh.addColorStop(0, 'rgba(255,240,220,0.18)');
  sh.addColorStop(0.55, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(20,10,5,0.55)');
  x.fillStyle = sh;
  x.beginPath();
  x.ellipse(cx, H * 0.42, 58, 76, 0, 0, 7);
  x.fill();
  // глазницы, нос и губы — только тени
  x.fillStyle = 'rgba(40,22,14,0.45)';
  for (const s of [-1, 1]) {
    x.beginPath();
    x.ellipse(cx + s * 22, H * 0.405, 13, 6, 0, 0, 7);
    x.fill();
  }
  x.fillStyle = 'rgba(40,22,14,0.25)';
  x.beginPath();
  x.moveTo(cx + 4 * p.light, H * 0.42);
  x.lineTo(cx + 12 * p.light, H * 0.47);
  x.lineTo(cx, H * 0.475);
  x.fill();
  x.fillStyle = 'rgba(90,40,35,0.35)';
  x.fillRect(cx - 14, H * 0.505, 28, 4);
  if (p.glasses) {
    x.strokeStyle = 'rgba(210,200,170,0.55)';
    x.lineWidth = 2;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.ellipse(cx + s * 22, H * 0.405, 16, 11, 0, 0, 7);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(cx - 6, H * 0.4);
    x.lineTo(cx + 6, H * 0.4);
    x.stroke();
  }
  // волосы
  x.fillStyle = p.hair;
  x.beginPath();
  if (p.hairShape === 'bun') {
    x.ellipse(cx, H * 0.35, 62, 48, 0, Math.PI, 0);
    x.fill();
    x.beginPath();
    x.ellipse(cx + 40 * p.light, H * 0.3, 26, 22, 0, 0, 7);
    x.fill();
  } else if (p.hairShape === 'short') {
    x.ellipse(cx, H * 0.36, 64, 52, 0, Math.PI * 0.95, Math.PI * 2.05);
    x.fill();
    x.fillRect(cx - 64, H * 0.36, 16, 50);
    x.fillRect(cx + 48, H * 0.36, 16, 50);
  } else if (p.hairShape === 'thin') {
    x.ellipse(cx, H * 0.33, 58, 30, 0, Math.PI * 1.15, Math.PI * 1.85);
    x.fill();
    x.fillRect(cx - 60, H * 0.36, 10, 30);
    x.fillRect(cx + 50, H * 0.36, 10, 30);
  } else if (p.hairShape === 'old') {
    x.ellipse(cx, H * 0.34, 62, 42, 0, Math.PI, 0);
    x.fill();
    x.fillRect(cx - 62, H * 0.34, 12, 40);
    x.fillRect(cx + 50, H * 0.34, 12, 40);
  } else {
    x.ellipse(cx, H * 0.34, 62, 44, 0, Math.PI * 0.98, Math.PI * 2.02);
    x.fill();
  }
  if (p.beard === true) {
    x.fillStyle = p.hair;
    x.beginPath();
    x.moveTo(cx - 50, H * 0.45);
    x.quadraticCurveTo(cx, H * 0.66, cx + 50, H * 0.45);
    x.quadraticCurveTo(cx, H * 0.53, cx - 50, H * 0.45);
    x.fill();
  }
  if (p.beard === 'stubble') {
    x.fillStyle = 'rgba(30,22,18,0.3)';
    x.beginPath();
    x.ellipse(cx, H * 0.49, 50, 30, 0, 0, Math.PI);
    x.fill();
  }
  if (p.pearl) {
    x.fillStyle = '#efe8dc';
    for (let i = -5; i <= 5; i++) {
      x.beginPath();
      x.arc(cx + i * 9, H * 0.64 + Math.abs(i) * -1.2 + 8, 3.4, 0, 7);
      x.fill();
    }
  }
  strokes(x, W, H, r, [p.skin, p.hair, p.bg[0]], 90, 18, 0.1);
  // лак и кракелюр
  x.globalAlpha = 0.12;
  x.fillStyle = '#c8a060';
  x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.18;
  x.strokeStyle = '#000';
  x.lineWidth = 0.6;
  for (let i = 0; i < 140; i++) {
    let px = r() * W,
      py = r() * H;
    x.beginPath();
    x.moveTo(px, py);
    for (let j = 0; j < 4; j++) {
      px += (r() - 0.5) * 30;
      py += (r() - 0.5) * 30;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  x.globalAlpha = 1;
  const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.55);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  x.fillStyle = v;
  x.fillRect(0, 0, W, H);
  return cv;
}
/** Карта усадьбы: дом, двор с фонтаном, сад, ворота и пунктиром — граница тумана с пометками Хартли. */
export function estateMap(cv) {
  const W = (cv.width = 1024),
    H = (cv.height = 732),
    x = cv.getContext('2d'),
    r = seeded(1957);
  x.fillStyle = '#dccca4';
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    x.globalAlpha = 0.05 + r() * 0.05;
    x.fillStyle = r() < 0.5 ? '#b9a479' : '#efe2c0';
    x.fillRect(r() * W, r() * H, 2 + r() * 14, 1 + r() * 3);
  }
  x.globalAlpha = 1;
  const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(90,60,20,0.35)');
  x.fillStyle = v;
  x.fillRect(0, 0, W, H);
  // в осях сцены: x → вправо, z → вниз; план 1 м = 7 пикселей, центр сдвинут
  const S = 6.6,
    X = q => W / 2 + q * S,
    Z = q => H * 0.47 + q * S * 0.9;
  x.strokeStyle = '#3a2a1a';
  x.fillStyle = '#3a2a1a';
  x.lineWidth = 2;
  x.strokeRect(X(-12.5), Z(-9.4), 25 * S, 18.8 * S * 0.9);
  x.globalAlpha = 0.25;
  x.fillRect(X(-12.5), Z(-9.4), 25 * S, 18.8 * S * 0.9);
  x.globalAlpha = 1;
  x.beginPath();
  x.ellipse(X(0), Z(28), 2.7 * S, 2.7 * S * 0.9, 0, 0, 7);
  x.stroke();
  x.beginPath();
  x.ellipse(X(0), Z(28), 9 * S, 9 * S * 0.9, 0, 0, 7);
  x.stroke();
  x.strokeRect(X(-14), Z(-38), 28 * S, 26 * S * 0.9);
  x.beginPath();
  x.moveTo(X(-27), Z(44.6));
  x.lineTo(X(-2.4), Z(44.6));
  x.moveTo(X(2.4), Z(44.6));
  x.lineTo(X(27), Z(44.6));
  x.stroke();
  for (const [px, pz] of [
    [-17, 18], [17.5, 17.5], [-19, 31], [19, 32], [-22.8, -17], [22, -20.5], [-22, -36.4], [21, -35.6],
  ]) {
    x.beginPath();
    x.arc(X(px), Z(pz), 3.2 * S * 0.5, 0, 7);
    x.stroke();
  }
  // граница тумана: неровный пунктир
  x.setLineDash([10, 8]);
  x.lineWidth = 2.4;
  x.strokeStyle = '#6a2c1a';
  x.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2,
      rr = 1 + 0.06 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11),
      px = X(Math.cos(a) * 36 * rr),
      pz = Z(Math.sin(a) * 46 * rr + 2);
    i ? x.lineTo(px, pz) : x.moveTo(px, pz);
  }
  x.stroke();
  x.setLineDash([]);
  const hand = (t, px, py, size = 26, rot = 0, col = '#3a2a1a') => {
    x.save();
    x.translate(px, py);
    x.rotate(rot);
    x.fillStyle = col;
    x.font = `${size}px "Bad Script", "Caveat", cursive`;
    x.fillText(t, 0, 0);
    x.restore();
  };
  hand('План усадьбы', 40, 64, 40);
  hand('снято шагами, 1957. С. Х.', 44, 100, 24);
  hand('дом', X(-2), Z(0.5), 26);
  hand('фонтан', X(3.4), Z(27), 22);
  hand('сад', X(-3), Z(-24), 26);
  hand('ворота', X(-4.5), Z(48.5), 22);
  hand('дальше — туман', X(24), Z(-30), 24, -0.5, '#6a2c1a');
  hand('шёл 2 часа на север —', X(-36), Z(-46), 22, 0.15, '#6a2c1a');
  hand('вышел к воротам с юга', X(-34), Z(-42.6), 22, 0.15, '#6a2c1a');
  hand('горы не ближе', X(26), Z(22), 22, 0.6, '#6a2c1a');
  // роза ветров
  x.strokeStyle = '#3a2a1a';
  x.lineWidth = 1.5;
  const cx = W - 90,
    cy = 96;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      l = i % 2 ? 28 : 52;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l);
    x.stroke();
  }
  hand('С', cx - 8, cy - 60, 24);
  return cv;
}
// Мел на полу подвала: черта поперёк прохода и подпись хранителя — докуда дошёл пол при нём.
const MARKS = [
  { t: 'И. В.  1938', font: '"Bad Script", cursive', tilt: -0.02 },
  { t: 'С. Х.  1959', font: '"Caveat", cursive', tilt: 0.03 },
  { t: 'Н. Е.  1977', font: '"Courier New", monospace', tilt: 0 },
  { t: 'Х. С.  1999', font: '"Neucha", cursive', tilt: -0.04 },
  { t: 'Л. М.  2019', font: '"Caveat", cursive', tilt: 0.02 },
];
/** Черты посетителя на выросших рядах: «инициалы · дата · имя дворца». Пишет src/ui/main.js, перерисовывает движок. */
export const VISITOR_MARKS = [];
export const visitorChalk = (cv, k) =>
  chalk(
    cv,
    100 + k,
    VISITOR_MARKS[k]
      ? { t: VISITOR_MARKS[k], font: '"Caveat", cursive', tilt: [0.02, -0.03, 0.01, -0.02][k % 4], size: 62 }
      : { t: '', font: 'serif', tilt: 0 }
  );
/** u — вдоль черты (поперёк прохода), v — вдоль прохода; прозрачный фон, мел с пропусками. */
export function chalk(cv, k, mark = null) {
  const W = (cv.width = 1024),
    H = (cv.height = 192),
    x = cv.getContext('2d'),
    r = seeded(930 + k * 17),
    m = mark || MARKS[k];
  x.clearRect(0, 0, W, H);
  x.strokeStyle = 'rgba(236,232,222,1)';
  x.lineCap = 'round';
  // черта: несколько неровных проходов мелом
  for (let p = 0; p < 3; p++) {
    x.lineWidth = 5 + r() * 4;
    x.beginPath();
    let y = H * 0.72 + (r() - 0.5) * 6;
    x.moveTo(16 + r() * 20, y);
    for (let i = 1; i <= 24; i++) {
      y += (r() - 0.5) * 3;
      x.lineTo(16 + ((W - 40) * i) / 24, y);
    }
    x.stroke();
  }
  x.save();
  x.translate(W * 0.08, H * 0.48);
  x.rotate(m.tilt);
  x.fillStyle = 'rgba(236,232,222,1)';
  x.font = `${m.size || (k === 2 ? 64 : 86)}px ${m.font}`;
  x.fillText(m.t, 0, 0);
  x.restore();
  // мел ложится неровно: выбить пропуски
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 2600; i++) {
    x.globalAlpha = 0.3 + r() * 0.7;
    x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2);
  }
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  return cv;
}
/** За краем подвала: почти чёрное, редкие холодные точки и едва заметная дымка. Повторяется без шва. */
export function voidSky(cv) {
  const S = (cv.width = cv.height = 1024),
    x = cv.getContext('2d'),
    r = seeded(4242);
  x.fillStyle = '#04060c';
  x.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) {
    const px = r() * S,
      py = r() * S,
      rad = 60 + r() * 220,
      col = `rgba(${(18 + r() * 14) | 0},${(20 + r() * 16) | 0},${(40 + r() * 30) | 0},0.22)`;
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S]) {
        const cx = px + dx,
          cy = py + dy,
          g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
  }
  for (let i = 0; i < 260; i++) {
    const b = r(),
      px = r() * S,
      py = r() * S,
      rad = 2 + 7 * b * b * b,
      col = `${(200 + r() * 55) | 0},${(210 + r() * 45) | 0},255`;
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S]) {
        const cx = px + dx,
          cy = py + dy;
        if (cx < -12 || cx > S + 12 || cy < -12 || cy > S + 12) continue;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad * 2.2);
        g.addColorStop(0, `rgba(${col},${0.55 + 0.45 * b})`);
        g.addColorStop(0.35, `rgba(${col},${0.25 + 0.3 * b})`);
        g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g;
        x.fillRect(cx - rad * 2.2, cy - rad * 2.2, rad * 4.4, rad * 4.4);
      }
  }
  return cv;
}
