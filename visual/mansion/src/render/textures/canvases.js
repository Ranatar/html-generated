// Картины и шпалеры, нарисованные на холсте браузера: лунные руины, гавань с колоннадой, две шпалеры «тысяча цветов».
import { seeded } from '../../build/mesher.js';
const grad = (x, y0, y1, cs) => {
  const g = x.createLinearGradient(0, y0, 0, y1);
  cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c));
  return g;
};
/** Мазки поверх готовой картины. */
function strokes(x, W, H, r, n = 2600, k = 0.055) {
  for (let i = 0; i < n; i++) {
    x.globalAlpha = k;
    x.fillStyle = r() < 0.5 ? '#fff3d0' : '#1a140e';
    x.fillRect(r() * W, r() * H, 3 + r() * 14, 1 + r() * 2.4);
  }
  x.globalAlpha = 1;
}
function tree(x, r, X, Y, h, c) {
  x.strokeStyle = c[0];
  x.lineWidth = h * 0.05;
  x.beginPath();
  x.moveTo(X, Y);
  x.quadraticCurveTo(X + h * 0.05, Y - h * 0.4, X - h * 0.03, Y - h * 0.7);
  x.stroke();
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.283,
      d = Math.sqrt(r()) * h * 0.3;
    x.fillStyle = c[1 + Math.floor(r() * (c.length - 1))];
    x.beginPath();
    x.ellipse(X + Math.cos(a) * d * 1.2, Y - h * 0.8 + Math.sin(a) * d * 0.7, h * 0.07, h * 0.045, r() * 3, 0, 7);
    x.fill();
  }
}
export function ruins(cv) {
  const W = (cv.width = 768),
    H = (cv.height = 540),
    x = cv.getContext('2d'),
    r = seeded(404);
  x.fillStyle = grad(x, 0, H * 0.66, ['#141d30', '#2b3a52', '#6f7f86']);
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    x.globalAlpha = 0.07;
    x.fillStyle = '#c9d2cf';
    x.beginPath();
    x.ellipse(r() * W, H * (0.1 + 0.4 * r()), 60 + 130 * r(), 6 + 12 * r(), 0, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  const g = x.createRadialGradient(W * 0.64, H * 0.25, 4, W * 0.64, H * 0.25, 150);
  g.addColorStop(0, 'rgba(244,238,214,.95)');
  g.addColorStop(0.13, 'rgba(244,238,214,.9)');
  g.addColorStop(0.17, 'rgba(190,200,200,.35)');
  g.addColorStop(1, 'rgba(120,140,150,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#33434a';
  x.beginPath();
  x.moveTo(0, H * 0.62);
  for (let i = 0; i <= W; i += 8) x.lineTo(i, H * (0.57 + 0.035 * Math.sin(i / 90) + 0.02 * Math.sin(i / 37)));
  x.lineTo(W, H);
  x.lineTo(0, H);
  x.fill();
  x.fillStyle = grad(x, H * 0.62, H * 0.86, ['#4c5c63', '#1f2a35']);
  x.fillRect(0, H * 0.63, W, H * 0.24);
  for (let i = 0; i < 90; i++) {
    x.globalAlpha = 0.5 * r();
    x.fillStyle = '#dfe2cf';
    const y = H * (0.635 + 0.22 * r() ** 1.3);
    x.fillRect(W * 0.64 - 45 + (r() - 0.5) * 60 * (1 + y / H), y, 20 + r() * 50, 1.6);
  }
  x.globalAlpha = 1;
  // колонны: три целые, две обломанные, кусок антаблемента
  const col = (X, h, w, lit) => {
    const y0 = H * 0.86,
      q = x.createLinearGradient(X, 0, X + w, 0);
    q.addColorStop(0, '#3a3f45');
    q.addColorStop(0.7, lit);
    q.addColorStop(1, '#6d746f');
    x.fillStyle = q;
    x.fillRect(X, y0 - h, w, h);
    x.fillRect(X - w * 0.25, y0 - w * 0.3, w * 1.5, w * 0.3);
    x.strokeStyle = 'rgba(20,22,26,.35)';
    for (let k = 1; k < 5; k++) {
      x.beginPath();
      x.moveTo(X + (w * k) / 5, y0 - h);
      x.lineTo(X + (w * k) / 5, y0);
      x.stroke();
    }
  };
  for (const [X, h] of [[96, 292], [172, 292], [248, 292], [330, 168], [406, 96]]) {
    col(X, h, 30, '#a9ab9b');
    if (h > 200) {
      x.fillStyle = '#8f9486';
      x.fillRect(X - 8, H * 0.86 - h - 14, 46, 14);
    }
  }
  x.fillStyle = '#7b8078';
  x.fillRect(78, H * 0.86 - 340, 226, 34);
  x.fillStyle = '#a3a594';
  x.fillRect(72, H * 0.86 - 350, 238, 11);
  x.fillStyle = '#161c1b';
  x.beginPath();
  x.moveTo(0, H);
  x.lineTo(0, H * 0.84);
  for (let i = 0; i <= W; i += 6) x.lineTo(i, H * (0.865 + 0.014 * Math.sin(i / 23) + 0.02 * Math.sin(i / 71)));
  x.lineTo(W, H);
  x.fill();
  tree(x, r, 668, H * 0.9, 250, ['#101614', '#16201b', '#1e2b24', '#27362c']);
  tree(x, r, 40, H * 0.93, 160, ['#101614', '#16201b', '#1e2b24']);
  strokes(x, W, H, r);
  return cv;
}
export function harbour(cv) {
  const W = (cv.width = 768),
    H = (cv.height = 540),
    x = cv.getContext('2d'),
    r = seeded(808),
    hz = H * 0.6;
  x.fillStyle = grad(x, 0, hz, ['#7a9bb4', '#d8cfae', '#f4d692']);
  x.fillRect(0, 0, W, hz);
  const g = x.createRadialGradient(W * 0.52, hz - 34, 5, W * 0.52, hz - 34, 260);
  g.addColorStop(0, 'rgba(255,246,206,1)');
  g.addColorStop(0.09, 'rgba(255,238,180,.95)');
  g.addColorStop(1, 'rgba(250,215,140,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, hz);
  x.fillStyle = grad(x, hz, H, ['#e6c987', '#7d9a92', '#3f5f62']);
  x.fillRect(0, hz, W, H - hz);
  for (let i = 0; i < 420; i++) {
    const y = hz + (H - hz) * r() ** 1.4,
      d = (y - hz) / (H - hz);
    x.globalAlpha = 0.35;
    x.fillStyle = r() < 0.55 ? '#fbe7b0' : '#35535a';
    const c = r() < 0.5 ? W * 0.52 + (r() - 0.5) * (60 + 260 * d) : r() * W;
    x.fillRect(c, y, 8 + 34 * d, 1 + 2.4 * d);
  }
  x.globalAlpha = 1;
  const hall = (X0, n, w, h, y, a, b, dir) => {
    for (let i = 0; i < n; i++) {
      const k = 1 - i * 0.11,
        X = X0 + dir * i * w * 0.92,
        H1 = h * k;
      x.fillStyle = b;
      x.fillRect(X - w * 0.5 * k, y - H1 - 40 * k, w * k * 1.02, 40 * k);
      x.fillStyle = a;
      x.fillRect(X - w * 0.52 * k, y - H1 - 46 * k, w * k * 1.05, 9 * k);
      const q = x.createLinearGradient(X - 12 * k, 0, X + 12 * k, 0);
      q.addColorStop(dir > 0 ? 0 : 1, b);
      q.addColorStop(dir > 0 ? 1 : 0, a);
      x.fillStyle = q;
      x.fillRect(X - 11 * k, y - H1, 22 * k, H1);
      x.fillRect(X - 16 * k, y - H1, 32 * k, 8 * k);
      x.fillRect(X - 16 * k, y - 8 * k, 32 * k, 8 * k);
    }
  };
  hall(46, 5, 66, 300, H * 0.8, '#f0dcae', '#8d7756', 1);
  x.fillStyle = '#6f6350';
  x.fillRect(0, H * 0.8, 330, 26);
  x.fillStyle = '#54493a';
  x.fillRect(0, H * 0.8 + 26, 330, 60);
  hall(740, 4, 58, 210, H * 0.72, '#ead2a0', '#7f6d52', -1);
  x.fillStyle = '#6a5f4e';
  x.fillRect(560, H * 0.72, 210, 40);
  const ship = (X, Y, s) => {
    x.fillStyle = '#4a382a';
    x.beginPath();
    x.moveTo(X - 46 * s, Y - 12 * s);
    x.quadraticCurveTo(X, Y + 16 * s, X + 50 * s, Y - 18 * s);
    x.lineTo(X + 40 * s, Y + 6 * s);
    x.lineTo(X - 36 * s, Y + 6 * s);
    x.fill();
    x.strokeStyle = '#4a382a';
    x.lineWidth = 2.4 * s;
    for (const [m, h] of [[-18, 92], [12, 108], [34, 70]]) {
      x.beginPath();
      x.moveTo(X + m * s, Y);
      x.lineTo(X + m * s, Y - h * s);
      x.stroke();
      x.fillStyle = 'rgba(246,232,196,.92)';
      for (const q of [0.42, 0.78]) {
        x.beginPath();
        x.moveTo(X + (m - 15) * s, Y - h * q * s);
        x.quadraticCurveTo(X + (m + 6) * s, Y - h * (q - 0.12) * s, X + (m - 15) * s, Y - h * (q - 0.28) * s);
        x.lineTo(X + (m + 15) * s, Y - h * (q - 0.28) * s);
        x.quadraticCurveTo(X + (m + 24) * s, Y - h * (q - 0.12) * s, X + (m + 15) * s, Y - h * q * s);
        x.fill();
      }
    }
  };
  ship(476, hz + 30, 1);
  ship(385, hz + 8, 0.45);
  ship(560, hz + 6, 0.35);
  strokes(x, W, H, r);
  return cv;
}
/** Шпалера: тёмное поле в цветах; дерево с птицами либо сидящий единорог в ограде. */
export function millefleurs(cv, unicorn) {
  const W = (cv.width = 900),
    H = (cv.height = 800),
    x = cv.getContext('2d'),
    r = seeded(unicorn ? 61 : 23),
    ground = unicorn ? '#6b2a2a' : '#223228';
  x.fillStyle = ground;
  x.fillRect(0, 0, W, H);
  const pal = ['#e6d6a8', '#d98f72', '#c8a44f', '#9fb6b0', '#e9e2cf', '#b4594c'],
    leaf = unicorn ? ['#5f7048', '#7d8a55', '#3f5238'] : ['#5b7350', '#83935c', '#46603f'];
  for (let i = 0; i < 330; i++) {
    const X = 70 + r() * (W - 140),
      Y = 70 + r() * (H - 140),
      s = 7 + 8 * r();
    x.strokeStyle = leaf[i % 3];
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(X, Y + s * 2.2);
    x.lineTo(X, Y);
    x.stroke();
    x.fillStyle = leaf[(i + 1) % 3];
    for (const q of [-1, 1]) {
      x.beginPath();
      x.ellipse(X + q * s * 0.7, Y + s * 1.4, s * 0.7, s * 0.26, q * 0.6, 0, 7);
      x.fill();
    }
    x.fillStyle = pal[Math.floor(r() * pal.length)];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257;
      x.beginPath();
      x.arc(X + Math.cos(a) * s * 0.46, Y + Math.sin(a) * s * 0.46, s * 0.34, 0, 7);
      x.fill();
    }
    x.fillStyle = '#c8a44f';
    x.beginPath();
    x.arc(X, Y, s * 0.24, 0, 7);
    x.fill();
  }
  const bough = (X0, Y0, X1, Y1, w) => {
      x.strokeStyle = '#8a6a45';
      x.lineWidth = w;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(X0, Y0);
      x.quadraticCurveTo((X0 + X1) / 2 + (Y1 - Y0) * 0.18, (Y0 + Y1) / 2, X1, Y1);
      x.stroke();
    },
    crown = (X, Y, R, n) => {
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283,
          d = Math.sqrt(r()) * R;
        x.fillStyle = ['#7f955c', '#9aa968', '#5f7a4e', '#b3b878'][i % 4];
        x.beginPath();
        x.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, 15, 7.5, r() * 3, 0, 7);
        x.fill();
      }
    };
  if (!unicorn) {
    bough(450, 690, 450, 330, 34);
    for (const [a, b] of [[250, 300], [650, 290], [340, 190], [570, 180], [450, 150]]) {
      bough(450, 440, a, b, 13);
      crown(a, b, 105, 100);
    }
    for (let i = 0; i < 24; i++) {
      x.fillStyle = '#c65a3c';
      x.beginPath();
      x.arc(250 + r() * 400, 110 + r() * 260, 10, 0, 7);
      x.fill();
      x.fillStyle = '#e9b45c';
      x.beginPath();
      x.arc(250 + r() * 400, 110 + r() * 260, 8, 0, 7);
      x.fill();
    }
    const bird = (X, Y, d, c) => {
      x.fillStyle = c;
      x.beginPath();
      x.ellipse(X, Y, 34, 19, -0.3 * d, 0, 7);
      x.fill();
      x.beginPath();
      x.arc(X + d * 30, Y - 20, 12, 0, 7);
      x.fill();
      x.beginPath();
      x.moveTo(X - d * 26, Y + 2);
      x.lineTo(X - d * 82, Y + 30);
      x.lineTo(X - d * 70, Y + 8);
      x.fill();
      x.fillStyle = '#e9b45c';
      x.beginPath();
      x.moveTo(X + d * 40, Y - 24);
      x.lineTo(X + d * 56, Y - 18);
      x.lineTo(X + d * 40, Y - 15);
      x.fill();
      x.fillStyle = '#171310';
      x.beginPath();
      x.arc(X + d * 33, Y - 22, 2.4, 0, 7);
      x.fill();
    };
    bird(330, 520, 1, '#8fb0b4');
    bird(590, 545, -1, '#d39a62');
    bird(230, 250, 1, '#e6d6a8');
    bird(680, 240, -1, '#a35a4a');
    x.fillStyle = '#6f7f4c';
    x.beginPath();
    x.ellipse(450, 712, 190, 34, 0, 0, 7);
    x.fill();
  } else {
    x.fillStyle = '#4e6140';
    x.beginPath();
    x.ellipse(450, 610, 275, 92, 0, 0, 7);
    x.fill();
    bough(560, 600, 575, 230, 22);
    crown(575, 210, 130, 170);
    for (let i = 0; i < 14; i++) {
      x.fillStyle = '#d98f3c';
      x.beginPath();
      x.arc(480 + r() * 190, 130 + r() * 160, 11, 0, 7);
      x.fill();
    }
    // лежащий единорог: круп, грудь, шея, голова, рог, грива
    const c = '#f1eada',
      sh = '#cfc3ab';
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(430, 545, 135, 62, -0.06, 0, 7);
    x.fill();
    x.beginPath();
    x.ellipse(330, 520, 66, 58, 0, 0, 7);
    x.fill();
    x.lineWidth = 58;
    x.strokeStyle = c;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(318, 510);
    x.quadraticCurveTo(282, 440, 300, 378);
    x.stroke();
    x.beginPath();
    x.ellipse(276, 372, 50, 26, 0.42, 0, 7);
    x.fill();
    x.beginPath();
    x.ellipse(240, 392, 22, 16, 0.5, 0, 7);
    x.fill();
    x.beginPath();
    x.moveTo(306, 350);
    x.lineTo(318, 318);
    x.lineTo(328, 356);
    x.fill();
    x.strokeStyle = c;
    x.lineWidth = 24;
    x.beginPath();
    x.moveTo(320, 566);
    x.quadraticCurveTo(250, 590, 262, 618);
    x.quadraticCurveTo(290, 626, 350, 612);
    x.stroke();
    x.beginPath();
    x.moveTo(520, 580);
    x.quadraticCurveTo(590, 606, 520, 626);
    x.lineTo(440, 622);
    x.stroke();
    x.lineWidth = 13;
    x.beginPath();
    x.moveTo(556, 530);
    x.quadraticCurveTo(636, 500, 640, 580);
    x.stroke();
    x.strokeStyle = '#e9d9a8';
    x.lineWidth = 9;
    x.beginPath();
    x.moveTo(280, 350);
    x.lineTo(238, 232);
    x.stroke();
    x.strokeStyle = '#a88f55';
    x.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      x.beginPath();
      x.moveTo(284 - i * 4.7 - 7, 344 - i * 13);
      x.lineTo(284 - i * 4.7 + 5, 338 - i * 13);
      x.stroke();
    }
    x.strokeStyle = sh;
    x.lineWidth = 7;
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      x.beginPath();
      x.moveTo(322 + 10 * t, 362 + 130 * t);
      x.quadraticCurveTo(364, 380 + 130 * t, 352 + 10 * Math.sin(i), 412 + 128 * t);
      x.stroke();
    }
    x.fillStyle = '#1b1612';
    x.beginPath();
    x.arc(272, 364, 4.2, 0, 7);
    x.fill();
    x.strokeStyle = '#b8862f';
    x.lineWidth = 9;
    x.beginPath();
    x.moveTo(276, 446);
    x.quadraticCurveTo(300, 466, 334, 452);
    x.stroke();
    // круглая ограда
    x.strokeStyle = '#a07a48';
    x.lineWidth = 9;
    for (const [dy, k] of [[0, 1], [34, 1]]) {
      x.beginPath();
      x.ellipse(450, 612 + dy, 330, 96, 0, 0.06, Math.PI - 0.06);
      x.stroke();
    }
    for (let i = 0; i <= 14; i++) {
      const a = (Math.PI * i) / 14,
        X = 450 + Math.cos(a) * 330,
        Y = 612 + Math.sin(a) * 96;
      x.lineWidth = 8;
      x.beginPath();
      x.moveTo(X, Y - 26);
      x.lineTo(X, Y + 52);
      x.stroke();
    }
  }
  // кайма
  x.lineWidth = 46;
  x.strokeStyle = unicorn ? '#243a4a' : '#6b2a2a';
  x.strokeRect(23, 23, W - 46, H - 46);
  x.lineWidth = 5;
  x.strokeStyle = '#c8a44f';
  x.strokeRect(48, 48, W - 96, H - 96);
  x.strokeRect(5, 5, W - 10, H - 10);
  const dots = [];
  for (let i = 0; i < 19; i++) dots.push([23 + ((W - 46) * i) / 18, 24], [23 + ((W - 46) * i) / 18, H - 24]);
  for (let i = 1; i < 16; i++) dots.push([24, 23 + ((H - 46) * i) / 16], [W - 24, 23 + ((H - 46) * i) / 16]);
  dots.forEach(([X, Y], i) => {
    x.fillStyle = pal[i % pal.length];
    x.beginPath();
    x.arc(X, Y, 9, 0, 7);
    x.fill();
    x.fillStyle = '#c8a44f';
    x.beginPath();
    x.arc(X, Y, 3.5, 0, 7);
    x.fill();
  });
  // ткацкая фактура: утки и основа
  for (let y = 0; y < H; y += 3) {
    x.globalAlpha = 0.09;
    x.fillStyle = y % 2 ? '#000' : '#fff';
    x.fillRect(0, y, W, 1.4);
  }
  for (let i = 0; i < 9000; i++) {
    x.globalAlpha = 0.07;
    x.fillStyle = r() < 0.5 ? '#fff' : '#000';
    x.fillRect(r() * W, r() * H, 6 + 10 * r(), 2);
  }
  x.globalAlpha = 1;
  return cv;
}
/** Незаконченная картина на мольберте: фойе, парадная лестница, свет из окон над дверью. figure — фигура у подножия лестницы, свежими мазками. */
export const EASEL = { figure: false };
export function easelFoyer(cv) {
  const W = (cv.width = 768),
    H = (cv.height = 540),
    x = cv.getContext('2d'),
    r = seeded(1921);
  // стены и глубина: тёплый полумрак, светлее к лестнице
  x.fillStyle = grad(x, 0, H, ['#3a2e24', '#5c4936', '#2a2119']);
  x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W * 0.5, H * 0.34, 10, W * 0.5, H * 0.4, 420);
  g.addColorStop(0, 'rgba(250,226,170,.55)');
  g.addColorStop(1, 'rgba(250,226,170,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  // окна над дверью (полукруглое и два боковых), из них свет
  x.fillStyle = '#f3e3b8';
  x.beginPath();
  x.arc(W * 0.5, H * 0.17, 52, Math.PI, 0);
  x.lineTo(W * 0.5 + 52, H * 0.25);
  x.lineTo(W * 0.5 - 52, H * 0.25);
  x.fill();
  for (const s of [-1, 1]) x.fillRect(W * 0.5 + s * 120 - 18, H * 0.1, 36, H * 0.15);
  x.strokeStyle = '#4a3a2a';
  x.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    x.beginPath();
    x.moveTo(W * 0.5, H * 0.25);
    x.lineTo(W * 0.5 + i * 24, H * 0.17 - Math.sqrt(Math.max(0, 52 * 52 - (i * 24) ** 2)));
    x.stroke();
  }
  for (let i = 0; i < 9; i++) {
    x.globalAlpha = 0.05;
    x.fillStyle = '#fff1c8';
    x.beginPath();
    x.moveTo(W * 0.5 - 40, H * 0.22);
    x.lineTo(W * 0.5 + 40, H * 0.22);
    x.lineTo(W * (0.62 + 0.03 * i), H * 0.95);
    x.lineTo(W * (0.38 - 0.03 * i), H * 0.95);
    x.fill();
  }
  x.globalAlpha = 1;
  // пол в шашку, сходящийся к лестнице
  const hz = H * 0.62;
  for (let row = 0; row < 9; row++) {
    const y0 = hz + (H - hz) * (row / 9) ** 1.5,
      y1 = hz + (H - hz) * ((row + 1) / 9) ** 1.5;
    for (let c = -9; c <= 9; c++) {
      const k0 = 0.25 + 0.75 * (row / 9) ** 1.5,
        k1 = 0.25 + 0.75 * ((row + 1) / 9) ** 1.5,
        w = 70;
      x.fillStyle = (row + c) % 2 ? '#2b231c' : '#a89474';
      x.beginPath();
      x.moveTo(W / 2 + c * w * k0, y0);
      x.lineTo(W / 2 + (c + 1) * w * k0, y0);
      x.lineTo(W / 2 + (c + 1) * w * k1, y1);
      x.lineTo(W / 2 + c * w * k1, y1);
      x.fill();
    }
  }
  // лестница: широкий марш к площадке, перила по сторонам
  const steps = 11;
  for (let i = 0; i < steps; i++) {
    const t = i / steps,
      y = hz - t * H * 0.3,
      w = (1 - t * 0.45) * W * 0.4;
    x.fillStyle = i % 2 ? '#cdb58c' : '#e3cfa6';
    x.fillRect(W / 2 - w / 2, y - H * 0.03, w, H * 0.03);
    x.fillStyle = 'rgba(40,28,18,.35)';
    x.fillRect(W / 2 - w / 2, y - 2, w, 2);
  }
  x.strokeStyle = '#3c2a1c';
  x.lineWidth = 7;
  for (const s of [-1, 1]) {
    x.beginPath();
    x.moveTo(W / 2 + s * W * 0.2, hz - 4);
    x.lineTo(W / 2 + s * W * 0.11, hz - H * 0.3);
    x.stroke();
    x.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const t = i / 11,
        X = W / 2 + s * W * (0.2 - 0.09 * t),
        Y = hz - 4 - t * H * 0.3;
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(X, Y + 30 * (1 - t * 0.4));
      x.stroke();
    }
    x.lineWidth = 7;
  }
  // колонны по сторонам, тень у краёв
  for (const s of [-1, 1]) {
    const X = W / 2 + s * W * 0.36;
    x.fillStyle = grad(x, 0, H, ['#d8c7a2', '#b19c78']);
    x.fillRect(X - 26, H * 0.06, 52, hz - H * 0.06 + 10);
    x.fillStyle = 'rgba(30,20,12,.35)';
    x.fillRect(X + (s > 0 ? 8 : -26), H * 0.06, 18, hz - H * 0.06 + 10);
  }
  for (const s of [0, 1]) {
    const q = x.createLinearGradient(s ? W : 0, 0, s ? W - 170 : 170, 0);
    q.addColorStop(0, 'rgba(15,10,6,.75)');
    q.addColorStop(1, 'rgba(15,10,6,0)');
    x.fillStyle = q;
    x.fillRect(s ? W - 170 : 0, 0, 170, H);
  }
  strokes(x, W, H, r, 2200, 0.05);
  // незаконченность: верх справа и низ слева — голый грунт с подмалёвком
  x.globalAlpha = 0.9;
  x.fillStyle = '#cbbd9e';
  x.beginPath();
  x.moveTo(W, 0);
  x.lineTo(W * 0.72, 0);
  x.quadraticCurveTo(W * 0.8, H * 0.12, W, H * 0.2);
  x.fill();
  x.beginPath();
  x.moveTo(0, H);
  x.lineTo(0, H * 0.86);
  x.quadraticCurveTo(W * 0.12, H * 0.9, W * 0.22, H);
  x.fill();
  x.globalAlpha = 1;
  x.strokeStyle = 'rgba(70,50,30,.5)';
  x.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    x.beginPath();
    const X = W * 0.76 + r() * W * 0.22,
      Y = r() * H * 0.18;
    x.moveTo(X, Y);
    x.lineTo(X + 30 * r(), Y + 20 * r());
    x.stroke();
  }
  if (EASEL.figure) {
    // фигура на первой ступени: несколько свежих мазков, темнее и плотнее остального, с влажным бликом
    const X = W * 0.5,
      Y = hz - H * 0.015;
    x.fillStyle = '#1d1712';
    x.strokeStyle = '#1d1712';
    x.lineCap = 'round';
    x.lineJoin = 'round';
    // пальто до колен: плечи, расширение книзу; голова запрокинута — смотрит наверх, на окна
    x.beginPath();
    x.moveTo(X - 15, Y - 92);
    x.quadraticCurveTo(X - 19, Y - 60, X - 21, Y - 24);
    x.lineTo(X + 21, Y - 24);
    x.quadraticCurveTo(X + 19, Y - 60, X + 15, Y - 92);
    x.quadraticCurveTo(X, Y - 98, X - 15, Y - 92);
    x.fill();
    x.lineWidth = 7;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(X + s * 7, Y - 26);
      x.lineTo(X + s * 8, Y);
      x.stroke();
      x.beginPath();
      x.moveTo(X + s * 15, Y - 88);
      x.quadraticCurveTo(X + s * 21, Y - 66, X + s * 18, Y - 46);
      x.stroke();
    }
    x.lineWidth = 8;
    x.beginPath();
    x.moveTo(X, Y - 96);
    x.lineTo(X - 1, Y - 103);
    x.stroke();
    x.beginPath();
    x.ellipse(X - 2, Y - 112, 9, 11, -0.35, 0, 7);
    x.fill();
    x.strokeStyle = 'rgba(255,240,205,.55)';
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(X + 13, Y - 86);
    x.quadraticCurveTo(X + 17, Y - 56, X + 19, Y - 28);
    x.stroke();
    x.beginPath();
    x.arc(X + 1, Y - 115, 5, -1.6, 0.2);
    x.stroke();
    x.fillStyle = 'rgba(29,23,18,.35)';
    x.beginPath();
    x.ellipse(X + 18, Y + 4, 30, 6, 0, 0, 7);
    x.fill();
  }
  return cv;
}
