// Рисованные книжные вещи: атлас корешков с названиями, развороты фолианта, буквы на клавишах машинки.
import { seeded } from '../../build/mesher.js';
import { BOOK, SPREADS } from '../../core/book.js';
const SERIF = 'Georgia, "Times New Roman", "Liberation Serif", serif';
// ── корешки: 32 × 4 ячейки по 64 × 512; последние 32 — четыре собрания по восемь томов
export const SPINE = { cols: 32, rows: 4, singles: 96, sets: 4, vols: 8 };
const TITLES = [
  ['ГОМЕР', 'Илиада'],
  ['ГОМЕР', 'Одиссея'],
  ['ГЕСИОД', 'Труды и дни'],
  ['ЭСХИЛ', 'Орестея'],
  ['СОФОКЛ', 'Царь Эдип'],
  ['ЕВРИПИД', 'Медея'],
  ['АРИСТОФАН', 'Облака'],
  ['ГЕРОДОТ', 'История'],
  ['ФУКИДИД', 'История войны'],
  ['КСЕНОФОНТ', 'Анабасис'],
  ['ПЛАТОН', 'Государство'],
  ['ПЛАТОН', 'Пир'],
  ['АРИСТОТЕЛЬ', 'Метафизика'],
  ['АРИСТОТЕЛЬ', 'Никомахова этика'],
  ['АРИСТОТЕЛЬ', 'Поэтика'],
  ['ЭПИКТЕТ', 'Беседы'],
  ['СЕНЕКА', 'Письма к Луцилию'],
  ['ЦИЦЕРОН', 'Об обязанностях'],
  ['ЛУКРЕЦИЙ', 'О природе вещей'],
  ['VERGILIVS', 'AENEIS'],
  ['HORATIVS', 'CARMINA'],
  ['ОВИДИЙ', 'Метаморфозы'],
  ['ТАЦИТ', 'Анналы'],
  ['СВЕТОНИЙ', 'Жизнь двенадцати цезарей'],
  ['ПЛИНИЙ', 'Естественная история'],
  ['МАРК АВРЕЛИЙ', 'К себе'],
  ['АВГУСТИН', 'Исповедь'],
  ['БОЭЦИЙ', 'Утешение философией'],
  ['ДАНТЕ', 'Божественная комедия'],
  ['ПЕТРАРКА', 'Канцоньере'],
  ['БОККАЧЧО', 'Декамерон'],
  ['МАКИАВЕЛЛИ', 'Государь'],
  ['ЭРАЗМ', 'Похвала глупости'],
  ['МОР', 'Утопия'],
  ['МОНТЕНЬ', 'Опыты'],
  ['СЕРВАНТЕС', 'Дон Кихот'],
  ['ШЕКСПИР', 'Гамлет'],
  ['ШЕКСПИР', 'Буря'],
  ['БЭКОН', 'Новый Органон'],
  ['ГАЛИЛЕЙ', 'Диалог'],
  ['ДЕКАРТ', 'Рассуждение о методе'],
  ['ПАСКАЛЬ', 'Мысли'],
  ['СПИНОЗА', 'Этика'],
  ['ГОББС', 'Левиафан'],
  ['МИЛЬТОН', 'Потерянный рай'],
  ['ЛОКК', 'Опыт о разумении'],
  ['НЬЮТОН', 'Начала'],
  ['ЛЕЙБНИЦ', 'Монадология'],
  ['СВИФТ', 'Путешествия Гулливера'],
  ['ДЕФО', 'Робинзон Крузо'],
  ['ВОЛЬТЕР', 'Кандид'],
  ['РУССО', 'Общественный договор'],
  ['ЮМ', 'Трактат о природе'],
  ['СМИТ', 'Богатство народов'],
  ['КАНТ', 'Критика чистого разума'],
  ['ГЁТЕ', 'Фауст'],
  ['ШИЛЛЕР', 'Разбойники'],
  ['ГЕГЕЛЬ', 'Феноменология духа'],
  ['ШОПЕНГАУЭР', 'Мир как воля'],
  ['ОСТИН', 'Гордость и предубеждение'],
  ['БАЙРОН', 'Дон Жуан'],
  ['ГЮГО', 'Отверженные'],
  ['БАЛЬЗАК', 'Отец Горио'],
  ['СТЕНДАЛЬ', 'Красное и чёрное'],
  ['ФЛОБЕР', 'Госпожа Бовари'],
  ['ДИККЕНС', 'Холодный дом'],
  ['ДАРВИН', 'Происхождение видов'],
  ['ГУМБОЛЬДТ', 'Космос'],
  ['КАРАМЗИН', 'История государства'],
  ['КРЫЛОВ', 'Басни'],
  ['ГРИБОЕДОВ', 'Горе от ума'],
  ['ПУШКИН', 'Евгений Онегин'],
  ['ЛЕРМОНТОВ', 'Герой нашего времени'],
  ['ГОГОЛЬ', 'Мёртвые души'],
  ['ТУРГЕНЕВ', 'Записки охотника'],
  ['ГОНЧАРОВ', 'Обломов'],
  ['ТЮТЧЕВ', 'Стихотворения'],
  ['ТОЛСТОЙ', 'Война и мир'],
  ['ТОЛСТОЙ', 'Анна Каренина'],
  ['ДОСТОЕВСКИЙ', 'Братья Карамазовы'],
  ['ДОСТОЕВСКИЙ', 'Идиот'],
  ['ЧЕХОВ', 'Рассказы'],
  ['ЛЕСКОВ', 'Очарованный странник'],
  ['СОЛОВЬЁВ', 'Оправдание добра'],
  ['ДАЛЬ', 'Толковый словарь'],
  ['ЕВКЛИД', 'Начала'],
  ['ПТОЛЕМЕЙ', 'Альмагест'],
  ['КОПЕРНИК', 'О вращениях'],
  ['КЕПЛЕР', 'Новая астрономия'],
  ['VITRVVIVS', 'DE ARCHITECTVRA'],
  ['ПАЛЛАДИО', 'Четыре книги об архитектуре'],
  ['LIVIVS', 'AB VRBE CONDITA'],
  ['CAESAR', 'DE BELLO GALLICO'],
  ['ЖУКОВСКИЙ', 'Баллады'],
  ['БАТЮШКОВ', 'Опыты'],
  ['ГЕРЦЕН', 'Былое и думы'],
];
const SETS = [
  ['ЭНЦИКЛОПЕДИЯ', 'Словарь', '#3a2a22'],
  ['ПЛУТАРХ', 'Жизнеописания', '#2f4a3a'],
  ['ПУШКИН', 'Сочинения', '#5e2320'],
  ['ГИББОН', 'Упадок Рима', '#283a5a'],
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
// тона кожи и ткани вокруг пяти основных цветов книг (book1…book5)
const BASE = [[111, 35, 32], [44, 74, 53], [43, 58, 92], [123, 90, 52], [201, 185, 148]];
/** Основной цвет ячейки: номер материала book1…book5 для торцов. */
export const spineBase = cell =>
  cell >= SPINE.singles ? [0, 1, 0, 2][Math.floor((cell - SPINE.singles) / SPINE.vols)] : cell % 5;
const rgb = (c, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, v * k)) | 0).join(',')})`;
export function spines(cv) {
  const W = 64,
    H = 512,
    cv2 = cv;
  cv2.width = W * SPINE.cols;
  cv2.height = H * SPINE.rows;
  const x = cv2.getContext('2d'),
    r = seeded(1847);
  const gold = (y0, y1) => {
    const g = x.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#f3d98f');
    g.addColorStop(0.5, '#c79a45');
    g.addColorStop(1, '#8a6528');
    return g;
  };
  const fit = (t, w, h, max) => {
    let s = max;
    x.font = `${s}px ${SERIF}`;
    const m = x.measureText(t).width;
    if (m > w) s = Math.max(8, (s * w) / m);
    return Math.min(s, h);
  };
  for (let c = 0; c < SPINE.cols * SPINE.rows; c++) {
    const X0 = (c % SPINE.cols) * W,
      Y0 = Math.floor(c / SPINE.cols) * H,
      set = c >= SPINE.singles ? SETS[Math.floor((c - SPINE.singles) / SPINE.vols)] : null,
      vol = (c - SPINE.singles) % SPINE.vols,
      [au, ti] = set ? [set[0], set[1]] : TITLES[c % TITLES.length],
      kind = set ? 4 : Math.floor(r() * 4);
    const base = set ? set[2].match(/\w\w/g).map(h => parseInt(h, 16)) : BASE[c % 5].map(v => v * (0.78 + 0.42 * r())),
      light = base[0] + base[1] + base[2] > 420,
      ink = light ? '#2a1d14' : null;
    x.save();
    x.translate(X0, Y0);
    x.beginPath();
    x.rect(0, 0, W, H);
    x.clip();
    x.fillStyle = rgb(base);
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = 0.06 + 0.06 * r();
      x.fillStyle = r() < 0.5 ? '#000' : '#fff';
      x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * (kind === 1 ? 1 : 6));
    }
    x.globalAlpha = 1;
    // скруглённый корешок: края темнее
    const sh = x.createLinearGradient(0, 0, W, 0);
    sh.addColorStop(0, 'rgba(0,0,0,.45)');
    sh.addColorStop(0.22, 'rgba(0,0,0,0)');
    sh.addColorStop(0.55, 'rgba(255,255,255,.08)');
    sh.addColorStop(0.8, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,.5)');
    x.fillStyle = sh;
    x.fillRect(0, 0, W, H);
    const rule = (y, h = 3) => {
        x.fillStyle = ink || gold(y, y + h);
        x.fillRect(4, y, W - 8, h);
      },
      band = y => {
        x.fillStyle = 'rgba(0,0,0,.45)';
        x.fillRect(0, y + 7, W, 4);
        x.fillStyle = 'rgba(255,255,255,.22)';
        x.fillRect(0, y, W, 3);
        rule(y - 5, 2);
        rule(y + 13, 2);
      };
    let t0 = 120,
      t1 = 440;
    if (kind === 0) {
      for (const y of [40, 470]) band(y);
      x.fillStyle = '#1c1210';
      x.fillRect(5, 112, W - 10, 300);
      x.strokeStyle = '#b08a44';
      x.lineWidth = 2;
      x.strokeRect(8, 116, W - 16, 292);
      t0 = 124;
      t1 = 404;
    } else if (kind === 1) {
      for (const y of [18, 26, 486, 494]) rule(y, 2);
    } else if (kind === 2) {
      x.fillStyle = light ? '#5c2a20' : '#e8dcbc';
      x.fillRect(0, 22, W, 70);
      rule(18, 2);
      rule(94, 2);
      x.fillStyle = light ? '#e8dcbc' : '#2a1d14';
      const s = fit(au, W - 12, 22, 18);
      x.font = `${s}px ${SERIF}`;
      x.textAlign = 'center';
      x.fillText(au.length > 7 ? au.slice(0, 6) + '.' : au, W / 2, 62);
      t0 = 110;
    } else {
      for (const y of [30, 468]) {
        rule(y, 3);
        rule(y + 7, 1);
        for (const q of [-1, 1]) {
          x.fillStyle = ink || gold(y, y + 30);
          x.beginPath();
          x.ellipse(W / 2 + q * 9, y + (y < 100 ? 20 : -14), 5, 3, q * 0.6, 0, 7);
          x.fill();
        }
      }
    }
    if (set) {
      for (const y of [24, 488]) rule(y, 3);
      x.fillStyle = '#1c1210';
      x.fillRect(4, 60, W - 8, 58);
      x.fillStyle = gold(60, 118);
      x.textAlign = 'center';
      x.font = `bold 30px ${SERIF}`;
      x.fillText(ROMAN[vol], W / 2, 102);
      x.font = `13px ${SERIF}`;
      x.fillText(au.slice(0, 7), W / 2, 50);
      t0 = 140;
      t1 = 470;
    }
    // название вдоль корешка: снизу вверх по-русски, сверху вниз по-латыни
    const latin = /^[A-Z]/.test(ti),
      text = set ? ti : ti,
      len = t1 - t0;
    x.save();
    x.translate(W / 2, latin ? t0 : t1);
    x.rotate(latin ? Math.PI / 2 : -Math.PI / 2);
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    let s = fit(text, len, 30, 30),
      L = [text];
    if (s < 17 && text.includes(' ')) {
      const w = text.split(' '),
        m = Math.ceil(w.length / 2);
      L = [w.slice(0, m).join(' '), w.slice(m).join(' ')];
      s = Math.min(...L.map(t => fit(t, len, 22, 22)));
    }
    x.fillStyle = ink || gold(-20, 20);
    x.font = `${s}px ${SERIF}`;
    L.forEach((t, i) => {
      const w = x.measureText(t).width;
      x.fillText(t, (len - w) / 2, (i - (L.length - 1) / 2) * s * 1.05);
    });
    if (kind !== 2 && !set) {
      x.font = `${Math.min(14, s * 0.6)}px ${SERIF}`;
      x.globalAlpha = 0.85;
      const a = au.length > 12 ? au.split(' ').pop() : au;
      void a;
    }
    x.restore();
    x.restore();
  }
  return cv2;
}
// ── фолиант: разворот в 2048 × 1418, левая страница — первый отрывок, правая — второй
export function folio(cv, spread = 0) {
  const W = (cv.width = 2048),
    H = (cv.height = 1418),
    x = cv.getContext('2d'),
    r = seeded(31 + spread);
  x.fillStyle = '#e9dfc4';
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 1600; i++) {
    x.globalAlpha = 0.035;
    x.fillStyle = r() < 0.6 ? '#8a6a3a' : '#fff';
    x.beginPath();
    x.arc(r() * W, r() * H, 2 + r() * 22, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  const gut = x.createLinearGradient(W / 2 - 170, 0, W / 2 + 170, 0);
  gut.addColorStop(0, 'rgba(90,60,30,0)');
  gut.addColorStop(0.47, 'rgba(90,60,30,.28)');
  gut.addColorStop(0.5, 'rgba(60,40,20,.42)');
  gut.addColorStop(0.53, 'rgba(90,60,30,.28)');
  gut.addColorStop(1, 'rgba(90,60,30,0)');
  x.fillStyle = gut;
  x.fillRect(W / 2 - 170, 0, 340, H);
  for (const side of [0, 1]) {
    const [no, text] = BOOK[(spread % SPREADS) * 2 + side],
      L = side ? W / 2 + 140 : 120,
      R = side ? W - 120 : W / 2 - 140,
      w = R - L,
      ink = '#2b2119';
    x.fillStyle = '#6d4c30';
    x.textAlign = 'center';
    x.font = `italic 40px ${SERIF}`;
    x.fillText(side ? 'Книга ' + no.split(',')[0] : 'К себе', (L + R) / 2, 130);
    x.fillRect(L + w * 0.3, 154, w * 0.4, 2);
    x.fillStyle = '#8b2a1e';
    x.font = `600 54px ${SERIF}`;
    x.fillText(no, (L + R) / 2, 262);
    // абзац: буквица и строки по ширине
    const size = 66,
      lh = 96,
      cap = text[0],
      rest = text.slice(1);
    x.font = `${size}px ${SERIF}`;
    x.textAlign = 'left';
    const words = rest.split(' '),
      lines = [];
    let line = '',
      y = 380,
      first = true,
      indent = 150;
    for (const word of words) {
      const max = w - (lines.length < 2 ? indent : 0),
        t = line ? line + ' ' + word : word;
      if (x.measureText(t).width > max && line) {
        lines.push(line);
        line = word;
      } else line = t;
    }
    lines.push(line);
    x.fillStyle = '#8b2a1e';
    x.font = `600 190px ${SERIF}`;
    x.fillText(cap, L, y + 106);
    x.font = `${size}px ${SERIF}`;
    x.fillStyle = ink;
    lines.forEach((t, i) => {
      const left = L + (i < 2 ? indent : 0),
        max = R - left,
        ws = t.split(' ');
      if (i < lines.length - 1 && ws.length > 1) {
        const sp = (max - ws.reduce((s, q) => s + x.measureText(q).width, 0)) / (ws.length - 1);
        let px = left;
        for (const q of ws) {
          x.fillText(q, px, y + i * lh);
          px += x.measureText(q).width + sp;
        }
      } else x.fillText(t, left, y + i * lh);
      void first;
    });
    x.fillStyle = '#6d4c30';
    x.textAlign = 'center';
    x.font = `32px ${SERIF}`;
    x.fillText(String(17 + spread * 2 + side), (L + R) / 2, H - 90);
    x.font = `54px ${SERIF}`;
    x.fillText('❧', (L + R) / 2, Math.min(H - 190, y + lines.length * lh + 70));
  }
  return cv;
}
// ── клавиши машинки: 10 × 4, ряды от ближнего к дальнему
export const KEYS = ['ЯЧСМИТЬБЮ,', 'ФЫВАПРОЛДЖ', 'ЙЦУКЕНГШЩЗ', '1234567890'];
export function typeKeys(cv) {
  const S = 128,
    W = (cv.width = S * 10),
    H = (cv.height = S * 4),
    x = cv.getContext('2d');
  x.fillStyle = '#e9e1cb';
  x.fillRect(0, 0, W, H);
  KEYS.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      const cx = i * S + S / 2,
        cy = j * S + S / 2,
        g = x.createRadialGradient(cx - 14, cy - 18, 6, cx, cy, S / 2);
      g.addColorStop(0, '#fbf6e8');
      g.addColorStop(0.8, '#e5dcc2');
      g.addColorStop(1, '#b9ad8e');
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, S / 2, 0, 7);
      x.fill();
      x.strokeStyle = '#1c1612';
      x.lineWidth = 7;
      x.beginPath();
      x.arc(cx, cy, S * 0.42, 0, 7);
      x.stroke();
      x.fillStyle = '#1c1612';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `bold ${ch === ',' ? 72 : 60}px ${SERIF}`;
      x.fillText(ch, cx, cy + 3);
    })
  );
  return cv;
}
