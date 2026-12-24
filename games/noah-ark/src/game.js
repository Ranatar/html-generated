/* ===== 17. Рисование стройки ===== */

const Scene = (() => {
  const { C, FONT, mix, fit } = Paint;
  const SKY = [
    ['#3a4a55', '#c9b58a'],
    ['#46565c', '#e0c78f'],
    ['#4a4641', '#c99a62'],
    ['#2f3436', '#8b8678'],
  ];
  const DARKWOOD = '#5d3d20';
  const plank = (g0, cell, layers) => {
    const base = mix(DARKWOOD, C.pale, Units.clamp((cell.t - 0.62) * 2.4, 0.15, 0.9));
    return cell.lay ? mix('#a9743d', '#1c1712', 0.35 + (0.55 * cell.lay) / Math.max(1, layers)) : base;
  };

  const yard = (canvas, g, time) => {
    const { g: c, w, h: H } = fit(canvas),
      s = Yard.season(g),
      q = Math.floor(s.moon / 3),
      t = g.day + time * 0.0;
    const sky = c.createLinearGradient(0, 0, 0, H * 0.68);
    sky.addColorStop(0, SKY[q][0]);
    sky.addColorStop(1, SKY[q][1]);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, H);
    const gy = H * 0.68,
      k = Math.min((w * 0.8) / 135, (H * 0.42) / 14),
      x0 = w * 0.55 - 67.5 * k,
      base = gy - 1.6 * k;
    /* дальние горы, гора дымится */
    c.fillStyle = mix(SKY[q][1].startsWith('#') ? SKY[q][1] : '#c9b58a', '#4b463d', 0.42);
    c.beginPath();
    c.moveTo(0, gy);
    for (let x = 0; x <= w; x += 8)
      c.lineTo(
        x,
        gy -
          H * (0.07 + 0.03 * Math.sin(x * 0.011 + 1) + 0.016 * Math.sin(x * 0.037)) -
          Math.max(0, 70 - Math.max(12, Math.abs(x - w * 0.9)) * 0.62)
      );
    c.lineTo(w, gy);
    c.fill();
    for (let i = 0; i < 16; i++) {
      const u = (i / 16 + time * 0.01) % 1;
      c.fillStyle = 'rgba(60,56,50,' + 0.16 * (1 - u) + ')';
      c.beginPath();
      c.arc(w * 0.9 + u * 95 + 5 * Math.sin(time * 0.3 + i), gy - H * 0.08 - 68 - u * 85, 6 + u * 20, 0, 7);
      c.fill();
    }
    /* город: растёт вместе с годами */
    c.fillStyle = mix('#4b463d', SKY[q][1], 0.28);
    const rnd = Rng.make(g.seed + 4),
      floors = 2 + Math.min(4, g.day / 900);
    for (let i = 0; i < 17; i++) {
      const bw = 7 + rnd() * 12,
        bh = (0.4 + rnd()) * floors * 6,
        bx = w * 0.015 + i * w * 0.0085 + rnd() * 5;
      c.fillRect(bx, gy - bh - 8, bw, bh + 8);
      if (rnd() < 0.4) {
        c.fillStyle = '#5c6b45';
        c.fillRect(bx + 1, gy - bh - 11, bw - 2, 3);
        c.fillStyle = mix('#4b463d', SKY[q][1], 0.28);
      }
    }
    /* земля */
    const soil = c.createLinearGradient(0, gy, 0, H);
    soil.addColorStop(0, q === 0 ? '#7d7650' : q === 3 ? '#5f5a4c' : '#8d7a55');
    soil.addColorStop(1, '#4b4334');
    c.fillStyle = soil;
    c.fillRect(0, gy, w, H - gy);
    c.strokeStyle = 'rgba(37,33,27,.35)';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, gy + (H - gy) * 0.55);
    c.quadraticCurveTo(w * 0.3, gy + (H - gy) * 0.4, x0 + 20 * k, gy + (H - gy) * 0.5);
    c.stroke();

    const X = m => x0 + m * k,
      Y = z => base - z * k,
      L = 135,
      HH = 13.5,
      D = g.done,
      layers = g.design.pitchIn + g.design.pitchOut;
    /* замысел, процарапанный по воздуху */
    c.strokeStyle = 'rgba(233,226,208,.75)';
    c.lineWidth = 1;
    c.setLineDash([3, 5]);
    c.strokeRect(X(0), Y(HH), L * k, HH * k);
    c.setLineDash([]);
    c.fillStyle = '#7a6748';
    if (D.clear > 0) for (const m of [0, L]) c.fillRect(X(m) - 1.5, gy - 3 * k, 3, 3 * k);
    for (let i = 0; i < 34 * D.cribs; i++) {
      c.fillStyle = '#6b4c2a';
      c.fillRect(X(1 + i * 4), gy - 1.6 * k, 1.4 * k, 1.6 * k);
    }
    if (D.keel > 0) {
      const a = 67.5 * D.keel;
      c.fillStyle = C.gopher;
      c.fillRect(X(67.5 - a), Y(0.5), 2 * a * k, Math.max(2, 0.6 * k));
    }
    /* нутро, рёбра */
    if (D.frames > 0) {
      const n = 100,
        up = Math.round(n * D.frames);
      c.strokeStyle = C.gopher;
      c.lineWidth = Math.max(1, 0.32 * k);
      for (let i = 0; i < n; i++) {
        const j = i % 2 ? n / 2 + (i + 1) / 2 : n / 2 - i / 2,
          built = i < up;
        if (!built) continue;
        c.beginPath();
        c.moveTo(X((j * L) / n), Y(0.3));
        c.lineTo(X((j * L) / n), Y(HH - 0.3));
        c.stroke();
      }
    }
    if (D.inner > 0 && g.design.inner) {
      c.fillStyle = '#4a311b';
      c.fillRect(X(67.5 - 67 * D.inner), Y(HH - 0.8), 134 * D.inner * k, (HH - 1.2) * k);
    }
    if (D.decks > 0) {
      c.strokeStyle = C.pale;
      c.lineWidth = Math.max(1, 0.2 * k);
      for (const z of [4.6, 9]) {
        c.beginPath();
        c.moveTo(X(67.5 - 67 * D.decks), Y(z));
        c.lineTo(X(67.5 + 67 * D.decks), Y(z));
        c.stroke();
      }
    }
    /* пояса правого борта: каждый — тот самый, из расчёта */
    for (let st = 0; st < 24; st++)
      for (let r = 1; r < 9; r++) {
        const cell = g.cells[216 + st * 9 + r];
        if (!cell) continue;
        const a = X((st * L) / 24),
          b = X(((st + 1) * L) / 24),
          y1 = Y((HH * (r - 1)) / 8),
          y2 = Y((HH * r) / 8),
          hh = (y1 - y2) / 2;
        for (let row = 0; row < 2; row++) {
          c.fillStyle = row
            ? mix(DARKWOOD, C.pale, Units.clamp((cell.t - 0.62) * 2.1, 0.1, 0.8))
            : plank(g, cell, layers);
          if (cell.lay) c.fillStyle = plank(g, cell, layers);
          c.fillRect(a, y2 + row * hh, b - a + 0.5, hh - 0.6);
        }
        if (k > 5 && !cell.lay) {
          c.fillStyle = 'rgba(20,18,15,.45)';
          const m = a + (b - a) * ((r * 0.37) % 1);
          c.fillRect(m, y2, 1, hh);
          c.fillRect(a + (b - a) * ((r * 0.61 + 0.2) % 1), y2 + hh, 1, hh);
        }
      }
    if (D.roof > 0) {
      const a = 68.5 * D.roof;
      c.fillStyle = '#6b4c2a';
      c.fillRect(X(67.5 - a), Y(HH + 0.5), 2 * a * k, Math.max(3, 0.7 * k));
      c.fillStyle = '#1c1712';
      c.fillRect(X(67.5 - a), Y(HH - 0.1), 2 * a * k, Math.max(2, 0.42 * k));
    }
    /* леса */
    if ((D.frames > 0.1 && D.shell < 1) || (D.shell >= 1 && D.pitch < 0.98)) {
      c.strokeStyle = 'rgba(120,92,55,.9)';
      c.lineWidth = 1;
      c.beginPath();
      for (let i = 0; i <= 18; i++) {
        const x = X((i * L) / 18);
        c.moveTo(x, gy + 3);
        c.lineTo(x, Y(HH + 1));
        if (i < 18 && i % 3 === 0) {
          c.moveTo(x, gy + 3);
          c.lineTo(X(((i + 1) * L) / 18), Y(HH * 0.5));
        }
      }
      for (const z of [4, 8.4, 12.6]) {
        c.moveTo(X(-1), Y(z));
        c.lineTo(X(L + 1), Y(z));
      }
      c.stroke();
    }
    /* штабеля, котлы, стога */
    const front = gy + (H - gy) * 0.3,
      piles = Math.min(9, Math.ceil(Yard.stock(g) / 90));
    for (let i = 0; i < piles; i++)
      for (let r = 0; r < 3; r++)
        for (let j = 0; j < 4 - r; j++) {
          c.fillStyle = mix(C.gopher, C.pale, ((i * 7 + j * 3 + r) % 5) / 5);
          c.beginPath();
          c.arc(w * 0.2 + i * 27 + j * 6 + r * 3, front - r * 5, 3, 0, 7);
          c.fill();
        }
    for (let i = 0; i < Math.min(5, Math.ceil(g.pitch / 12)); i++) {
      const x = X(L) + 18 + i * 17;
      c.fillStyle = '#14120f';
      c.beginPath();
      c.arc(x, front - 4, 6, 0, Math.PI);
      c.fill();
      c.fillStyle = 'rgba(20,18,15,.18)';
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.arc(x + 3 * Math.sin(time + j + i), front - 14 - j * 9, 3 + j * 1.7, 0, 7);
        c.fill();
      }
    }
    for (let i = 0; i < Math.min(8, Math.ceil(g.hay / 95)); i++) {
      const x = w * 0.045 + i * 19;
      c.fillStyle = '#b8974e';
      c.beginPath();
      c.moveTo(x - 9, front + 26);
      c.quadraticCurveTo(x, front + 2, x + 9, front + 26);
      c.fill();
    }
    /* люди: каждый работник на площадке виден */
    const resting = g.day > 0 && g.day % 7 === 0 && g.rest,
      man = Math.max(4, 1.75 * k);
    let n = 0;
    if (!resting)
      for (const cr of g.crews)
        if (cr.place === 'yard')
          for (let i = 0; i < cr.names.length; i++) {
            const r = Rng.make(cr.id * 97 + i),
              lane = r(),
              up = D.shell > 0.02 && lane > 0.55,
              m = r() * L + 6 * Math.sin(time * (0.15 + 0.2 * r()) + r() * 9),
              x = X(Units.clamp(m, 0, L)),
              y = up
                ? Y([4, 8.4, 12.6][Math.floor(r() * Math.min(3, 1 + D.shell * 3))])
                : gy + 4 + lane * (H - gy) * 0.32;
            c.strokeStyle = c.fillStyle = up ? C.scratch : '#25211b';
            c.lineWidth = Math.max(1.2, man * 0.2);
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x, y - man * 0.7);
            c.stroke();
            c.beginPath();
            c.arc(x, y - man * 0.86, man * 0.15, 0, 7);
            c.fill();
            n++;
          }
    /* обоз */
    const carts = Math.min(6, g.road.length);
    for (let i = 0; i < carts; i++) {
      const p = (time * 0.012 + i / carts) % 1,
        x = p * (x0 + 10 * k),
        y = gy + (H - gy) * (0.55 - 0.1 * p);
      c.fillStyle = '#25211b';
      c.fillRect(x, y - 7, 15, 4);
      c.fillStyle = C.gopher;
      c.fillRect(x - 3, y - 11, 21, 4);
      c.fillStyle = '#25211b';
      c.beginPath();
      c.arc(x + 4, y - 1, 2.6, 0, 7);
      c.arc(x + 13, y - 1, 2.6, 0, 7);
      c.fill();
      c.fillRect(x + 19, y - 8, 9, 5);
    }
    if (q === 3 && Math.floor(g.day / 3) % 4 === 0) {
      c.strokeStyle = 'rgba(200,210,205,.3)';
      c.lineWidth = 1;
      c.beginPath();
      for (let i = 0; i < w / 6; i++) {
        const px = (i * 97.3 + time * 90) % w,
          py = (i * 53.7 + time * 600) % H;
        c.moveTo(px, py);
        c.lineTo(px + 2, py + 11);
      }
      c.stroke();
    }
    if (resting) {
      c.font = '500 15px ' + FONT;
      c.fillStyle = C.ink;
      c.textAlign = 'center';
      c.fillText('День покоя', X(67.5), gy + (H - gy) * 0.75);
    }
    c.font = '500 14px ' + FONT;
    c.textAlign = 'left';
    c.fillStyle = C.ink;
    if (Yard.stock(g) > 1) c.fillText('брус ' + Units.fmt(Yard.stock(g)) + ' м³', w * 0.2 - 4, front - 21);
  };

  const skin = (canvas, g, pick) => {
    const { g: c, w, h: H } = fit(canvas),
      y0 = 26,
      x0 = Math.max(98, w * 0.07),
      cw = (w - x0 - 20) / 24,
      rh = (H - y0 - 10) / 18,
      layers = Math.max(1, g.design.pitchIn + g.design.pitchOut);
    c.clearRect(0, 0, w, H);
    c.font = '500 14px ' + FONT;
    c.fillStyle = C.scratch;
    c.textAlign = 'right';
    c.fillText('левый борт', x0 - 8, y0 + rh * 4.6);
    c.fillText('днище', x0 - 8, y0 + rh * 9.3);
    c.fillText('правый борт', x0 - 8, y0 + rh * 14);
    c.textAlign = 'center';
    for (let st = 0; st < 24; st += 1) if (st % 4 === 3 || !st) c.fillText(String(st + 1), x0 + (st + 0.5) * cw, 17);
    for (let st = 0; st < 24; st++)
      for (let l = 0; l < 18; l++) {
        const id = Paint.LANES[l][0] * 216 + st * 9 + Paint.LANES[l][1],
          q = g.cells[id],
          x = x0 + st * cw,
          y = y0 + l * rh;
        if (!q) {
          c.strokeStyle = 'rgba(233,226,208,.28)';
          c.lineWidth = 1;
          c.strokeRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
          continue;
        }
        c.fillStyle = q.lay
          ? mix('#7a5630', '#1c1712', q.lay / layers)
          : mix(DARKWOOD, C.pale, Units.clamp((q.t - 0.62) * 2.4, 0.15, 0.95));
        c.fillRect(x + 0.5, y + 0.5, cw - 1, rh - 1);
        if (q.seen < 2 && !q.known) {
          c.strokeStyle = 'rgba(233,226,208,.4)';
          c.lineWidth = 1;
          c.beginPath();
          for (let i = 4; i < cw + rh; i += 8) {
            const a = Math.max(0, i - rh),
              b = Math.min(cw, i);
            c.moveTo(x + a, y + (i - a));
            c.lineTo(x + b, y + (i - b));
          }
          c.stroke();
        }
        if (q.known) {
          c.strokeStyle = C.ironLight;
          c.lineWidth = 2;
          c.beginPath();
          const r = Math.min(cw, rh) * 0.3;
          c.moveTo(x + cw / 2 - r, y + rh / 2 - r);
          c.lineTo(x + cw / 2 + r, y + rh / 2 + r);
          c.moveTo(x + cw / 2 + r, y + rh / 2 - r);
          c.lineTo(x + cw / 2 - r, y + rh / 2 + r);
          c.stroke();
        }
      }
    if (pick) {
      c.strokeStyle = C.scratch;
      c.lineWidth = 2.5;
      c.strokeRect(x0 + pick.st * cw, y0 + pick.lane * rh, cw, rh);
    }
    return { x0, y0, cw, rh };
  };

  const SPOTS = {
    city: [0.17, 0.62, 'Город'],
    hill: [0.4, 0.55, 'Холм Ноя'],
    grove: [0.83, 0.2, 'Чёрные скалы, гофер'],
    tar: [0.86, 0.78, 'Дымящаяся гора'],
    river: [0.5, 0.86, 'Великая Река'],
  };
  const map = (canvas, g, time) => {
    const { g: c, w, h: H } = fit(canvas),
      P = id => [SPOTS[id][0] * w, SPOTS[id][1] * H];
    c.clearRect(0, 0, w, H);
    const scr = a => {
        c.strokeStyle = C.scratch;
        c.globalAlpha = a;
      },
      river = dx => {
        c.beginPath();
        c.moveTo(w * 0.98, H * 0.36 + dx);
        c.bezierCurveTo(w * 0.7, H * 0.42 + dx, w * 0.72, H * 0.8 + dx, w * 0.5, H * 0.86 + dx);
        c.bezierCurveTo(w * 0.32, H * 0.92 + dx, w * 0.2, H * 0.82 + dx, 0, H * 0.94 + dx);
      };
    scr(0.8);
    c.lineWidth = 1.4;
    for (const d of [-5, 0, 5]) {
      river(d);
      c.stroke();
    }
    scr(0.55);
    c.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const r = Rng.make(i + 9),
        x = w * (0.72 + 0.24 * r()),
        y = H * (0.07 + 0.09 * r());
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - 13);
      c.moveTo(x - 5, y - 4);
      c.lineTo(x, y - 9);
      c.lineTo(x + 5, y - 4);
      c.stroke();
    }
    const [tx, ty] = P('tar');
    c.beginPath();
    c.moveTo(tx - 46, ty + 14);
    c.lineTo(tx - 9, ty - 36);
    c.lineTo(tx + 9, ty - 36);
    c.lineTo(tx + 46, ty + 14);
    c.stroke();
    const way = (a, b, bend) => {
      const [ax, ay] = P(a),
        [bx, by] = P(b),
        mx = (ax + bx) / 2,
        my = (ay + by) / 2 + bend;
      return {
        path: () => {
          c.beginPath();
          c.moveTo(ax, ay);
          c.quadraticCurveTo(mx, my, bx, by);
        },
        at: t => [
          (1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx,
          (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by,
        ],
      };
    };
    const ways = { grove: way('grove', 'hill', -20), tar: way('tar', 'hill', 20), city: way('city', 'hill', 14) };
    scr(0.6);
    c.setLineDash([5, 6]);
    for (const q of Object.values(ways)) {
      q.path();
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
    const dots = (q, n, color) => {
      for (let i = 0; i < n; i++) {
        const [x, y] = q.at((time * 0.03 + i / n) % 1);
        c.fillStyle = color;
        c.fillRect(x - 4, y - 3, 8, 5);
      }
    };
    dots(ways.grove, Math.min(14, g.oxen >> 1), C.pale);
    if (g.crews.some(q => q.place === 'tar')) dots(ways.tar, 5, C.pitch);
    if (g.done.pier >= 1 && g.rafts)
      for (let i = 0; i < Math.min(6, g.rafts); i++) {
        const t = (time * 0.02 + i / 6) % 1,
          x = w * (0.98 - 0.48 * t),
          y = H * (0.36 + 0.5 * t ** 1.4);
        c.fillStyle = C.gopher;
        c.fillRect(x - 9, y - 3, 18, 6);
      }
    c.fillStyle = C.scratch;
    c.textAlign = 'center';
    const label = (id, line) => {
      const [x, y] = P(id);
      if (id !== 'tar') {
        c.beginPath();
        c.arc(x, y, 5, 0, 7);
        c.fill();
      }
      c.font = '600 17px Vollkorn, serif';
      const up = id === 'river' ? -58 : 0;
      c.fillText(SPOTS[id][2], x, y + 26 + up);
      c.font = '500 14px ' + FONT;
      c.fillText(line, x, y + 44 + up);
    };
    const f = Units.fmt;
    label(
      'city',
      g.mock > 0.6 ? 'смеются в голос' : g.mock > 0.35 ? 'шутят' : g.mock > 0.15 ? 'перестали шутить' : 'молчат'
    );
    label('hill', 'брус ' + f(Yard.stock(g)) + ' м³, смола ' + f(g.pitch) + ' т');
    label('grove', 'лежит ' + f(g.pile.near + g.pile.upper) + ' м³, три дня пути');
    label('tar', 'пять дней пути');
    label('river', g.done.pier >= 1 ? 'причал, лодок: ' + g.rafts : 'причала нет');
  };
  return { yard, skin, map };
})();

/* ===== 18. Стройка и плавание: страница ===== */

const Game = (() => {
  const $ = id => document.getElementById(id),
    { el, setText, store } = Widgets,
    f = Units.fmt,
    pl = Units.plural;
  const SAVE = 'ark.yard',
    ui = {
      g: null,
      tab: 'yard',
      speed: 0,
      acc: 0,
      last: 0,
      time: 0,
      draft: null,
      pick: null,
      reg: {},
      shown: false,
      texts: 0,
      patching: false,
      base: null,
    };
  const coin = v => f(v) + ' ' + pl(Math.round(v), 'сикль', 'сикля', 'сиклей');
  const ACTS = ['Пролог', 'I. Счёт', 'II. Остов', 'III. Обшивка', 'IV. Груз', 'V. Дверь', 'VI. Вода'];
  const DAYS = [0, 2, 12, 45],
    SEADAYS = [0, 0.6, 3, 12],
    STORMRATE = [0, 120, 360, 900];
  const button = (text, fn, props = {}) => {
    const { pressed, ...rest } = props,
      b = el('button', { type: 'button', className: 'pick', textContent: text, ...rest });
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', fn);
    return b;
  };
  const save = () => {
    const g = ui.g;
    if (!g) return;
    if (g.phase === 'sea') Voyage.freeze(g);
    if (!store.set(SAVE, JSON.stringify(g)) && !ui.warned) {
      ui.warned = true;
      ui.noStore = true;
    }
  };
  const load = text => {
    try {
      const g = JSON.parse(text);
      if (g && g.v === 2)
        Object.assign(g, {
          v: 3,
          act: 0,
          seen: {},
          rel: {},
          hon: { t: 0, s: 0, l: 0, n: 0, q: 0 },
          lastScene: g.day,
          seventh: null,
          dead: g.dead || [],
          dry: false,
          pending: null,
        });
      return g &&
        g.v === 3 &&
        g.seen &&
        g.hon &&
        g.rel &&
        Array.isArray(g.cells) &&
        g.cells.length === Yard.CELLS &&
        Array.isArray(g.crews) &&
        Array.isArray(g.log) &&
        g.done &&
        g.rs
        ? Yard.refit(g)
        : null;
    } catch (e) {
      return null;
    }
  };
  const speed = n => {
    ui.speed = n;
    [...$('speeds').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
  };
  const picks = (label, options, value, set) => {
    const box = el('fieldset', { className: 'choice' }, el('legend', { textContent: label })),
      row = el('div', { className: 'picks' });
    for (const [k, o] of Object.entries(options))
      row.append(
        button(
          o.name || o,
          () => {
            set(k);
            render();
          },
          { pressed: String(value) === k }
        )
      );
    box.append(row);
    return box;
  };
  const svg = (path, size, cls) => {
    const NS = 'http://www.w3.org/2000/svg',
      e = document.createElementNS(NS, 'svg'),
      p = document.createElementNS(NS, 'path');
    e.setAttribute('viewBox', size);
    e.setAttribute('class', cls);
    e.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', path);
    e.append(p);
    return e;
  };
  const SIGNS = {
    herd: 'M4 6C4 2 8 3 8 7M16 6C16 2 12 3 12 7M6 8H14L10 17Z',
    deer: 'M10 17V9M10 9L4 3M10 9L16 3M7 6L4 8M13 6L16 8',
    giants: 'M3 17V8C3 3 15 3 15 9V17M15 9C18 9 18 14 16 15M7 17V12H11V17',
    hunters: 'M3 5L10 3L17 5L15 14L10 17L5 14ZM7 9V10M13 9V10M8 13L10 12L12 13',
    birds: 'M2 8C6 4 9 6 10 10C11 6 14 4 18 8',
    small: 'M3 14C3 7 14 6 16 12C17 14 15 15 13 15H5M16 12C19 12 19 7 17 6',
  };
  const sign = id => svg(SIGNS[id] || '', '0 0 20 20', 'sign');
  /* счёт чертами: пятая перечёркивает четыре */
  const tally = n => {
    const box = el('span', { className: 'tally' });
    for (let i = 0; i < Math.ceil(n / 5) && i < 12; i++) {
      const k = Math.min(5, n - i * 5);
      let d = '';
      for (let j = 0; j < Math.min(4, k); j++) d += 'M' + (2 + j * 4) + ' 1V14';
      if (k === 5) d += 'M0 11L16 4';
      box.append(svg(d, '0 0 ' + (k === 5 ? 16 : k * 4) + ' 15', ''));
    }
    return box;
  };
  const line = (label, value, cls) =>
    el(
      'p',
      { className: 'row' + (cls ? ' ' + cls : '') },
      el('span', { textContent: label }),
      el('b', { textContent: value })
    );

  /* --- вкладки --- */
  const TABS = {
    yard: 'Площадка',
    tablet: 'Табличка',
    skin: 'Обшивка',
    roads: 'Дороги',
    people: 'Люди',
    book: 'Хроника',
    past: 'Разбор',
  };
  const panel = () => $('yardSide');

  const TAB_TITLES = {
    yard: 'Стройка и список работ',
    tablet: 'Проект корпуса и опыты',
    skin: 'Обшивка: кто клал и кто смотрел',
    roads: 'Лес, волы, закупки',
    people: 'Артели, наём, деньги',
    book: 'Записи и сохранение',
    past: 'Как шла стройка',
    pens: 'Кто из зверей где стоит',
    sea: 'Корпус на волне и восемь пар рук',
    end: 'Чем кончилось',
  };
  const drafted = g => g.phase === 'yard' && !!ui.draft && Yard.OPEN.some(k => g.design[k] !== ui.draft[k]);
  /* сколько метров зыби терпят швы; считается заново, только когда сменился проект */
  const strength = design => {
    const key = Design.encode(design);
    if (ui.holdKey !== key) {
      ui.holdKey = key;
      ui.holdVal = Yard.holds(Hull.build(design));
    }
    return ui.holdVal;
  };
  const verdict = v =>
    v < 1
      ? ['Разойдётся в первую же бурю.', 'bad']
      : v < 2.5
        ? ['До берега может не дойти.', 'bad']
        : v < 4
          ? ['Выдержит, если работа будет чистой.', '']
          : ['Есть запас и на плохие руки.', ''];
  /* первые шаги и последние сборы: список, который сам себя отмечает */
  const steps = () => {
    const g = ui.g;
    if (g.guideOff) return '';
    const men = Yard.people(g),
      late = g.done.shell > 0.8,
      list = late
        ? [
            [g.hay >= 590, 'Сено на год', 'Есть ' + f(g.hay) + ' т, нужно 590.', 'roads'],
            [g.fish >= 45, 'Рыба для хищных', 'Есть ' + f(g.fish) + ' т, нужно 45.', 'roads'],
            [
              !g.cells.some(c => c && c.known && !c.noted),
              'Разобраться с браком',
              'Переложить его или записать, где он: на воде найдут сразу.',
              'skin',
            ],
          ]
        : [
            [
              strength(g.design) >= 2.5,
              'Сделать счёт крепче',
              'Швы терпят зыбь до ' + span(Yard.range(g, strength(g.design), 1), 1) + ' м. Нужно хотя бы 2,5.',
              'tablet',
            ],
            [
              men >= 45,
              'Нанять людей',
              'Сейчас ' +
                men +
                ', нужно около 50. ' +
                (g.offers.length ? 'У ворот ждут.' : 'Приходят раз в три-четыре недели.'),
              'people',
            ],
            [g.oxen >= 14, 'Купить волов', 'Сейчас пар: ' + g.oxen + '. Нужно хотя бы 14.', 'roads'],
            [
              g.check !== 'none',
              'Решить, кто принимает швы',
              'Это внизу слева. Сим видит почти всё, Хам — половину.',
              'people',
            ],
            [g.day > 0, 'Пустить время', 'Само остановится, когда понадобится решение.', ''],
          ];
    if (list.every(q => q[0])) return '';
    const box = el(
      'section',
      { className: 'steps' },
      el('h2', { textContent: late ? 'Пока не пришла вода' : 'С чего начать' })
    );
    for (const [done, name, text, tab] of list)
      box.append(
        el(
          'button',
          {
            type: 'button',
            className: 'step1' + (done ? ' done' : ''),
            onclick: () => {
              if (tab) {
                ui.tab = tab;
                render();
              } else speed(2);
            },
          },
          el('i', { textContent: done ? '✓' : '' }),
          el('b', { textContent: name }),
          el('span', { textContent: text })
        )
      );
    box.append(
      button(
        'Больше не подсказывать',
        () => {
          g.guideOff = true;
          render();
        },
        { className: 'plain' }
      )
    );
    return box;
  };
  const yardSide = () => [
    steps(),
    el('h2', { textContent: 'Работы' }),
    el('p', { className: 'hint', textContent: 'Кнопка справа меняет очередь: ждать, наравне, сначала.' }),
    works(),
  ];
  const works = () => {
    const g = ui.g,
      n = Yard.hullOf(g).norm,
      ready = [],
      box = el('div', { className: 'works' });
    for (const t of Yard.TASKS) {
      if (t.id !== 'check' && !Yard.active(g, t) && g.done[t.id] < 1) continue;
      const seenLeft = g.cells.filter(c => c && c.seen < 2).length;
      if (t.id === 'check' && !seenLeft) continue;
      if (t.id === 'pier' && !g.prior.pier) continue; // строится с вкладки «Дороги»
      if (t.id !== 'check' && g.done[t.id] >= 1) {
        ready.push(t.name.toLowerCase());
        continue;
      }
      const open = Yard.ready(g, t),
        done = t.id === 'check' ? 1 - seenLeft / Math.max(1, g.cells.filter(Boolean).length) : g.done[t.id],
        bar = el('i');
      bar.style.width = done * 100 + '%';
      const row = el(
        'div',
        { className: 'work' + (done >= 1 ? ' done' : open ? '' : ' wait') },
        el('span', { textContent: t.name }),
        el('span', { className: 'bar' }, bar)
      );
      if (done < 1)
        row.append(
          button(
            ['ждать', 'наравне', 'сначала'][g.prior[t.id]],
            () => {
              g.prior[t.id] = (g.prior[t.id] + 1) % 3;
              render();
            },
            { className: 'prior p' + g.prior[t.id], title: 'Очерёдность: ждать, наравне, сначала' }
          )
        );
      else row.append(el('em', { textContent: 'готово' }));
      if (!open && done < 1) {
        const need = t.needs.find(([id, q]) => !(id === 'inner' && !g.design.inner) && g.done[id] < q - 1e-9);
        if (need) row.append(el('small', { textContent: 'сперва: ' + Yard.TASK[need[0]].name.toLowerCase() }));
      }
      box.append(row);
    }
    if (ready.length) box.append(el('p', { className: 'hint', textContent: 'Готово: ' + ready.join(', ') + '.' }));
    return box;
  };

  const est = design => {
    const g = ui.g,
      key = Design.encode(design) + g.day + g.know;
    if (ui.estKey === key + (design === g.design)) return ui.estVal;
    const fake = { ...g, design },
      H = Yard.hullOf(fake),
      h = H.hull,
      men = g.crews.reduce((s, c) => s + c.names.length, 0);
    const v = {
      labour: Yard.remaining(fake),
      lumber: Math.max(0, Yard.lumberNeed(fake) - Yard.stock(g)),
      pitch: H.norm.pitchTon,
      holds: Yard.holds(h),
      T: Hydro.draft(h),
      gm: Hydro.still(h).gm,
      period: Hydro.still(h).period,
      years: Yard.remaining(fake) / Math.max(1, men * 0.72 * 0.93 * 300),
      iron: h.supply.iron,
      h,
      still: Hydro.still(h),
      n: H.norm,
    };
    Yard.hullOf(g);
    return v;
  };
  const span = (r, d = 0) => {
    const [a, b] = r;
    return f(a, d) === f(b, d) ? f(a, d) : f(a, d) + '–' + f(b, d);
  };
  /* четыре держат корпус, пятый съедает больше всего труда */
  const MAIN = [['joint', 'per'], ['inner', 'cloth'], ['side']];
  const NOTES = {
    bottom: 'Тяжелее и дороже, но на сдвиг влияет мало',
    side: 'Прочности почти не даёт, а труда съедает больше всего',
    ballastAt: 'Ровно — безопаснее. Иначе корпус гнёт и на тихой воде',
    roof: 'Держит только себя и дождь',
    inner: 'Делят сдвиг с бортами. Сильно помогают',
    frame: 'Реже рёбра — меньше труда, доска гнётся сильнее',
    stagger: 'Чтобы стыки не пришлись на одно место',
    bulk: 'Держат воду в одном отсеке. От трёх отсеков',
    joint: 'От этого корпус зависит больше всего',
    per: 'Чаще — крепче, но и труда больше',
    diag: 'Берут на себя часть сдвига',
    pitchOut: 'Каждый слой — ещё смола и труд',
    pitchIn: 'Вторая преграда, если снаружи порвётся',
    cloth: 'Шов терпит вдвое большее смещение',
    ballast: 'Держит на киле. Много — тяжелее волне и рукам',
    tank: 'Дождь их пополняет. Полные добавляют веса',
    window: 'Ниже — душно, выше — заливает',
  };
  const tablet = (side, stage) => {
    const g = ui.g;
    ui.draft = ui.draft || { ...g.design };
    for (const k of Yard.OPEN) if (Yard.locked(g, k)) ui.draft[k] = g.design[k];
    ui.reg = {};
    const field = k => {
      let q = Design.BY_KEY[k];
      if (k === 'joint') {
        q = { ...q, options: { ...q.options } };
        delete q.options.sewn;
      }
      const c = Widgets.control(
        q,
        ui.reg,
        () => ui.draft,
        patch => {
          ui.draft = Design.normalize({ ...ui.draft, ...patch, ...Yard.FIXED });
          Widgets.sync(ui.reg, ui.draft);
          tabletSide();
        },
        'y-'
      );
      const why = Yard.locked(g, k);
      if (why) {
        c.classList.add('locked');
        c.title = why;
        for (const x of c.querySelectorAll('input,button')) x.disabled = true;
        c.append(el('small', { textContent: why }));
      } else if (NOTES[k]) c.append(el('span', { className: 'note', textContent: NOTES[k] }));
      return c;
    };
    const grid = groups =>
      el(
        'div',
        { className: 'tabletGrid' },
        ...groups.map(([title, keys]) =>
          el('section', {}, title ? el('h2', { textContent: title }) : '', ...keys.map(field))
        )
      );
    const rest = Yard.OPEN.filter(k => !MAIN.flat().includes(k)),
      of = group => rest.filter(k => Design.BY_KEY[k].group === group),
      more = el(
        'details',
        { className: 'more', open: !!ui.more },
        el('summary', { textContent: 'Подробнее: остальные ' + rest.length + ', их можно не трогать' }),
        grid([
          ['Дерево', of('wood')],
          ['Швы', of('seam')],
          ['Груз', of('load')],
        ])
      );
    more.addEventListener('toggle', () => {
      ui.more = more.open;
    });
    stage.append(
      el('div', { className: 'mainPicks' }, el('h2', { textContent: 'Главное' }), grid(MAIN.map(keys => ['', keys]))),
      more
    );
    Widgets.sync(ui.reg, ui.draft);
    tabletSide();
  };
  const tabletSide = () => {
    const g = ui.g,
      side = panel(),
      a = est(g.design),
      b = est(ui.draft),
      diff = Yard.OPEN.some(k => g.design[k] !== ui.draft[k]),
      rg = (v, i) => Yard.range(g, v, i);
    ui.open = ui.open || {};
    const h = b.h,
      J = Design.BY_KEY.joint.options[h.d.joint].name.toLowerCase();
    const WHY = {
      'Швы терпят зыбь до':
        'В каждом сечении сдвиг держат ' +
        h.nw +
        ' ' +
        pl(h.nw, 'стенка', 'стенки', 'стенок') +
        ': два борта и то, что внутри. Соединения: ' +
        J +
        ', ' +
        h.d.per +
        ' на локоть. Смола терпит, пока пояса сползают меньше чем на ' +
        f(h.tol, 1) +
        ' мм. Вместе это ' +
        f(Seams.capacity(h) / 1e6, 1) +
        ' МН. Дальше шов рвёт.',
      'Осталось труда, лет':
        f(b.labour) +
        ' человеко-дней. Обшивка из них ' +
        f(b.n.shell.pd * (1 - g.done.shell)) +
        ', остов и нутро ' +
        f(['frames', 'inner', 'decks'].reduce((q, k) => q + (b.n[k] ? b.n[k].pd * (1 - g.done[k]) : 0), 0)) +
        ', смола ' +
        f(b.n.pitch.pd * (1 - g.done.pitch)) +
        '. Каждое соединение сверлят и забивают, поэтому вдвое чаще шпонки — почти вдвое дольше обшивка.',
      'Ещё нужно бруса':
        'Всего в корпусе ' +
        f(h.wood.total || Object.values(h.wood).reduce((q, v) => q + v, 0)) +
        ' м³. Днище ' +
        h.d.bottom +
        ' см, борт ' +
        h.d.side +
        ', крыша ' +
        h.d.roof +
        '. Считается то, что ещё не уложено и не лежит на площадке.',
      'Смолы на весь корпус':
        'Слоёв: снаружи ' +
        h.d.pitchOut +
        ', внутри ' +
        h.d.pitchIn +
        (h.d.cloth === 'yes' ? '. Ткань впитывает ещё столько же, сколько слой' : '') +
        '. Площадь борта и днища от толщины не зависит, поэтому каждый слой стоит одинаково.',
      Железа:
        h.d.joint === 'nail' || h.d.joint === 'mixed'
          ? 'Почти всё уходит в гвозди: их столько, сколько соединений.'
          : 'Железо идёт на скобы и петли. Шпонкам и шипам оно не нужно.',
      Осадка:
        'Корпус с балластом, кормом и водой весит ' +
        f(h.mass / 1000) +
        ' т. Он садится, пока не вытеснит столько же: ' +
        f(h.mass / 1000) +
        ' т делим на площадь днища.',
      'Качнёт за':
        'Чем быстрее корпус возвращается, тем жёстче рывок. Остойчивость ' +
        f(b.still.gm, 1) +
        ' м: ширина её прибавляет, груз наверху отнимает. Балласт внизу делает возврат быстрее, а не мягче.',
    };
    const row = (label, x, y) => {
      const box = el(
        'details',
        { className: 'count', open: !!ui.open[label] },
        el(
          'summary',
          {},
          el('span', { textContent: label }),
          el('b', {}, x, diff && y !== x ? el('span', { textContent: ' → ' + y }) : '')
        ),
        el('p', { textContent: WHY[label] })
      );
      box.addEventListener('toggle', () => {
        ui.open[label] = box.open;
      });
      return box;
    };
    const head = el('div'),
      [says, tone] = verdict(strength(ui.draft));
    head.append(el('p', { className: 'verdict ' + tone, textContent: says }));
    if (diff) {
      const now = Yard.stiffness(ui.draft),
        weak = g.cells.filter(c => c && Yard.stiffness(c) < now * 0.8).length;
      head.append(
        el('p', {
          className: 'hint strong',
          textContent: weak
            ? 'Уже уложено ' +
              weak +
              ' ' +
              pl(weak, 'пояс', 'пояса', 'поясов') +
              ' по старому счёту. Они останутся слабее, пока их не переложат.'
            : 'Пока это черта на глине. Стройка пойдёт по новому счёту, когда ты его примешь.',
        }),
        el(
          'div',
          { className: 'actions' },
          button('Принять новый счёт', () => {
            Yard.adopt(g, ui.draft);
            ui.draft = null;
            save();
            render();
          }),
          button('Вернуть прежний', () => {
            ui.draft = null;
            render();
          })
        )
      );
    } else {
      const weak = Yard.weaker(g);
      if (weak.length)
        head.append(
          el(
            'div',
            { className: 'actions' },
            button(
              'Переложить ' +
                weak.length +
                ' ' +
                pl(weak.length, 'слабый пояс', 'слабых пояса', 'слабых поясов') +
                ', ' +
                redoText(g, weak),
              () => {
                Yard.redo(g, weak);
                render();
              }
            )
          )
        );
    }
    side.replaceChildren(
      el('h2', { textContent: 'Что выходит по счёту' }),
      head,
      row('Швы терпят зыбь до', span(rg(a.holds, 1), 1) + ' м', span(rg(b.holds, 1), 1) + ' м'),
      row('Осталось труда, лет', span(rg(a.years, 2), 1), span(rg(b.years, 2), 1)),
      row('Ещё нужно бруса', span(rg(a.lumber, 3)) + ' м³', span(rg(b.lumber, 3)) + ' м³'),
      row('Смолы на весь корпус', span(rg(a.pitch, 4)) + ' т', span(rg(b.pitch, 4)) + ' т'),
      row('Железа', f(a.iron) + ' т', f(b.iron) + ' т'),
      row('Осадка', span(rg(a.T, 5), 1) + ' м', span(rg(b.T, 5), 1) + ' м'),
      row('Качнёт за', span(rg(a.period, 6), 1) + ' с', span(rg(b.period, 6), 1) + ' с'),
      el('p', {
        className: 'hint',
        textContent:
          g.know < 3
            ? 'Мы считаем грубо, поэтому вместо чисел — промежутки. Опыты их сузят. Годы считаны для всех, кто сейчас с нами. Тронь строку, чтобы увидеть, из чего она сложена.'
            : 'Точнее без большой воды не узнать.',
      })
    );
    side.append(el('h2', { textContent: 'Опыты' }));
    for (const [id, t] of Object.entries(Yard.TRIES))
      side.append(
        el(
          'div',
          { className: 'try' + (g.tries[id] ? ' done' : '') },
          el('p', { textContent: t.text }),
          g.tries[id]
            ? el('em', {
                textContent:
                  'сделано' +
                  (id === 'tar' ? '. ' + ['Держит густая.', 'Держит средняя.', 'Держит жидкая.'][g.bestMix] : ''),
              })
            : button(
                t.name + ', ' + t.pay + ' сиклей',
                () => {
                  if (Yard.experiment(g, id)) render();
                },
                { disabled: g.money < t.pay }
              )
        )
      );
  };

  const cellWords = (g, id) => {
    const q = g.cells[id],
      side = id >= 216,
      r = id % 9,
      st = Math.floor((id % 216) / 9),
      where =
        (r
          ? (side ? 'Правый' : 'Левый') + ' борт, ' + r + '-й пояс снизу'
          : 'Днище, ' + (side ? 'правая' : 'левая') + ' половина') +
        ', сечение ' +
        (st + 1) +
        '. ';
    if (!q) return where + 'Ещё не уложен.';
    const seen =
      q.seen === 2 || q.known
        ? q.w * q.fit < Yard.BAD
          ? 'Сим смотрел: брак. '
          : q.w * q.fit > 0.88
            ? 'Сим смотрел: чисто. '
            : 'Сим смотрел: сойдёт. '
        : q.seen === 1
          ? 'Хам говорит, что чисто. '
          : 'Не проверял никто, записано со слов. ';
    return (
      where +
      'Гофер: ' +
      Yard.GROVES[q.grove].name +
      (q.dry < 0.7 ? ', клали сырым' : '') +
      '. Клал ' +
      q.man +
      ', ' +
      Yard.crewName(g, q.crew) +
      ', ' +
      Yard.date(q.day).toLowerCase() +
      '. ' +
      seen +
      (q.lay ? 'Смолы слоёв: ' + q.lay + '.' : 'Не просмолен.')
    );
  };
  const legend = items =>
    el('p', { className: 'legend' }, ...items.map(([k, t]) => el('span', {}, el('i', { className: 'sw ' + k }), t)));
  const skinTab = (side, stage) => {
    const g = ui.g,
      c = el('canvas', { id: 'yardSkin', tabIndex: 0 });
    c.setAttribute('aria-label', 'Развёртка обшивки, стрелками выбирается пояс');
    stage.append(
      c,
      legend([
        ['empty', 'ещё не уложен'],
        ['raw', 'уложен, без смолы'],
        ['tar', 'просмолён'],
        ['hatch', 'никто не проверял'],
        ['cross', 'известный брак'],
      ])
    );
    const choose = (st, lane) => {
      if (st < 0 || st > 23 || lane < 0 || lane > 17) return;
      ui.pick = { st, lane };
      skinSide();
    };
    c.addEventListener('pointerdown', e => {
      const b = c.getBoundingClientRect(),
        q = ui.box;
      if (q) choose(Math.floor((e.clientX - b.left - q.x0) / q.cw), Math.floor((e.clientY - b.top - q.y0) / q.rh));
    });
    c.addEventListener('keydown', e => {
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (m) {
        e.preventDefault();
        const p = ui.pick || { st: 11, lane: 8 };
        choose(p.st + m[0], p.lane + m[1]);
      }
    });
    skinSide();
  };
  const redoText = (g, ids) => {
    const d = Math.max(1, Math.round(Yard.redoDays(g, ids).days));
    return '≈ ' + d + ' ' + pl(d, 'день', 'дня', 'дней') + ' всей площадки';
  };
  const pickId = () =>
    ui.pick ? Paint.LANES[ui.pick.lane][0] * 216 + ui.pick.st * 9 + Paint.LANES[ui.pick.lane][1] : -1;
  const skinSide = () => {
    const g = ui.g,
      side = panel(),
      id = pickId(),
      laid = g.cells.filter(Boolean),
      bad = g.cells.reduce((a, c, i) => {
        if (c && c.known) a.push(i);
        return a;
      }, []),
      blind = laid.filter(c => c.seen < 2).length;
    side.replaceChildren(
      el('h2', { textContent: 'Обшивка плашмя' }),
      line('Уложено поясов', laid.length + ' из ' + Yard.CELLS),
      line('Принято со слов', String(blind)),
      line('Известный брак', String(bad.length), bad.length ? 'bad' : ''),
      el('p', {
        className: 'hint',
        textContent: 'Если записать, где брак, на воде его найдут сразу. Если нет, придётся искать в темноте.',
      }),
      el('p', {
        className: 'cell',
        textContent: id >= 0 ? cellWords(g, id) : 'Тронь пояс, чтобы узнать, кто его клал.',
      })
    );
    const a = el('div', { className: 'actions' });
    if (id >= 0 && g.cells[id])
      a.append(
        button('Вскрыть и переложить, ' + redoText(g, [id]), () => {
          Yard.redo(g, [id]);
          render();
        })
      );
    if (bad.length)
      a.append(
        button('Переложить весь известный брак, ' + redoText(g, bad), () => {
          Yard.redo(g, bad);
          render();
        })
      );
    const raw = bad.filter(i => !g.cells[i].noted).length;
    if (raw)
      a.append(
        button('Записать места брака в хронику', () => {
          for (const i of bad) g.cells[i].noted = true;
          Yard.note(
            g,
            'Плохие швы, ' +
              bad.length +
              ': ' +
              bad.slice(0, 6).map(Story.place).join('; ') +
              (bad.length > 6 ? '; остальные на обороте.' : '.')
          );
          g.log[g.log.length - 1].kind = 't';
          g.hon.t++;
          render();
        })
      );
    if (blind)
      a.append(
        button(
          g.prior.check ? 'Сим уже проверяет' : 'Проверить принятое со слов',
          () => {
            g.prior.check = g.prior.check ? 0 : 2;
            render();
          },
          { pressed: g.prior.check > 0 }
        )
      );
    side.append(
      a,
      el('h2', { textContent: 'Чем мажем' }),
      picks('Смола на швы', Object.fromEntries(Yard.MIX.map((n, i) => [i, n])), g.mix, k => {
        g.mix = +k;
      }),
      el('p', {
        className: 'hint',
        textContent: g.tries.tar
          ? 'Опыт показал, что держит ' + ['густая', 'средняя', 'жидкая'][g.bestMix] + '.'
          : 'Какая удержит, на глаз не скажешь. На табличке есть опыт с тремя швами.',
      })
    );
  };

  const counter = (label, value, less, more, note) =>
    el(
      'div',
      { className: 'counter' },
      el('span', { textContent: label }),
      el(
        'span',
        { className: 'step' },
        button(
          '−',
          () => {
            less();
            render();
          },
          { ariaLabel: label + ': меньше' }
        ),
        el('b', { textContent: value }),
        button(
          '+',
          () => {
            more();
            render();
          },
          { ariaLabel: label + ': больше' }
        )
      ),
      note ? el('small', { textContent: note }) : ''
    );
  const roads = (side, stage) => {
    const g = ui.g,
      need = Yard.lumberNeed(g) - Yard.stock(g);
    stage.append(el('canvas', { id: 'yardMap' }));
    const shop = el('div', { className: 'picks' }),
      item = (what, text, cost) =>
        shop.append(
          button(
            text + ' — ' + coin(cost),
            () => {
              Yard.buy(g, what);
              render();
            },
            { disabled: g.money < cost }
          )
        );
    item('pitch', 'Смола, 10 т', g.deal ? 24 : 32);
    item('iron', 'Железо, 2 т', 16);
    item('hay', 'Сено, 25 т', 45);
    item('fish', 'Сушёная рыба, 10 т', 20);
    side.append(
      el('h2', { textContent: 'Возить' }),
      counter(
        'Воловьи пары',
        String(g.oxen),
        () => Yard.sell(g, 'ox'),
        () => Yard.buy(g, 'ox'),
        'Пара стоит 24 сикля и везёт кубометр за семь дней. Нужно ещё ' +
          f(Math.max(0, need)) +
          ' м³' +
          (need > 50 && g.oxen ? ', с этими парами года на ' + f(Math.max(1, (need * 7) / g.oxen / 330)) : '') +
          '.'
      ),
      g.done.pier >= 1
        ? counter(
            'Лодки на сплаве',
            String(g.rafts),
            () => Yard.sell(g, 'raft'),
            () => Yard.buy(g, 'raft'),
            'Лодка — 18 сиклей и 2 в луну. Быстро, но брус приходит мокрым; летом Река мелеет.'
          )
        : button(
            g.prior.pier ? 'Причал строится: ' + f(g.done.pier * 100) + ' %' : 'Строить причал для сплава',
            () => {
              g.prior.pier = g.prior.pier ? 0 : 2;
              render();
            },
            { pressed: g.prior.pier > 0 }
          ),
      el('h2', { textContent: 'Купить' }),
      shop,
      el('h2', { textContent: 'Лежит у нас' }),
      line('Смола', f(g.pitch) + ' т, на корпус нужно ' + f(Yard.hullOf(g).norm.pitchTon)),
      line('Железо', f(g.iron, 1) + ' т'),
      line('Сено', f(g.hay) + ' т, на год нужно 590'),
      line('Рыба', f(g.fish) + ' т, хищным на год нужно 45'),
      el('h2', { textContent: 'Лес' }),
      picks(
        'Где рубить',
        { near: 'Ближний склон', both: 'Оба', upper: 'Верхний' },
        g.grove.near === 1 ? 'near' : g.grove.upper === 1 ? 'upper' : 'both',
        k => {
          g.grove =
            k === 'near' ? { near: 1, upper: 0 } : k === 'upper' ? { near: 0, upper: 1 } : { near: 0.5, upper: 0.5 };
        }
      ),
      el('p', {
        className: 'hint',
        textContent:
          'Ближний: ' +
          Yard.GROVES.near.note +
          '. Верхний: ' +
          Yard.GROVES.upper.note +
          ', рубить в полтора раза дольше.',
      }),
      picks('Отбор по кольцам', { 0: 'Брать всё', 1: 'Смотреть торец', 2: 'Только лучшее' }, g.sort, k => {
        g.sort = +k;
      }),
      picks('Торцы смотрит', Yard.JUDGE, g.judge, k => {
        g.judge = k;
      }),
      el('p', {
        className: 'hint',
        textContent: {
          sim: 'Сим смотрит ровно и никуда не торопится.',
          ham: 'Хам пропускает больше, и возы уходят быстрее.',
          me: 'Мне будут показывать торцы. Как выберу, такая и пойдёт партия.',
        }[g.judge],
      }),
      picks('Сырой брус в обшивку', { true: 'Можно', false: 'Ждать сухого' }, g.wet, k => {
        g.wet = k === 'true';
      })
    );
  };

  const WORDS = {
    tired: t => (t < 0.25 ? 'свежи' : t < 0.5 ? 'держатся' : t < 0.75 ? 'устали' : 'валятся с ног'),
    grief: x => (x < 0.15 ? '' : x < 0.4 ? ', ворчат' : ', собираются уходить'),
    skill: s => (s > 0.92 ? 'мастера' : s > 0.84 ? 'умелые' : s > 0.76 ? 'средние' : 'неумелые'),
  };
  const peopleTab = (side, stage) => {
    const g = ui.g,
      list = el('div', { className: 'crews' });
    for (const c of g.crews) {
      const row = el('div', { className: 'picks' });
      for (const [k, name] of Object.entries(Yard.PLACES))
        row.append(
          button(
            name,
            () => {
              g.auto = false;
              c.place = k;
              render();
            },
            { pressed: c.place === k }
          )
        );
      const card = el(
        'article',
        { className: 'crew' },
        el(
          'h3',
          {},
          c.kin ? '' : svg(Yard.stamp(g, c.id), '0 0 20 20', 'sign'),
          c.kin ? 'Сыновья Ноя и я' : 'Артель ' + c.names[0]
        ),
        el('p', {
          textContent:
            c.names.length +
            ' чел., ' +
            Yard.CRAFTS[c.craft].name +
            ', ' +
            WORDS.skill(c.skill) +
            '. Сейчас ' +
            WORDS.tired(c.tired) +
            WORDS.grief(c.grief) +
            '.',
        }),
        tally(c.names.length),
        el('p', { className: 'names', textContent: c.names.join(', ') }),
        row
      );
      if (!c.kin)
        card.append(
          el(
            'p',
            { className: 'foot' },
            el('span', {
              textContent: c.free ? 'работают за хлеб' : coin(c.names.length * c.wage * Yard.price(g)) + ' в луну',
            }),
            button(
              'Отпустить',
              () => {
                Yard.dismiss(g, c.id, false);
                Yard.minor(g, 'Отпустили артель ' + c.names[0] + '. Расплатились до последнего дня.');
                render();
              },
              { className: 'plain' }
            )
          )
        );
      list.append(card);
    }
    stage.append(list);
    side.append(el('h2', { textContent: 'Просятся в работу' }));
    if (!g.offers.length)
      side.append(
        el('p', { className: 'hint', textContent: 'Сегодня у ворот никого. Заходят раз в три-четыре недели.' })
      );
    for (const c of g.offers)
      side.append(
        el(
          'div',
          { className: 'offer' },
          el('p', {
            textContent:
              'Артель ' +
              c.names[0] +
              ': ' +
              c.names.length +
              ' чел., ' +
              Yard.CRAFTS[c.craft].name +
              ', ' +
              WORDS.skill(c.skill) +
              ', ' +
              (c.free ? 'за хлеб' : coin(c.names.length * c.wage * Yard.price(g)) + ' в луну') +
              '.',
          }),
          button(
            'Взять',
            () => {
              Yard.hire(g, c.id);
              render();
            },
            { disabled: !c.free && g.money < c.names.length }
          )
        )
      );
    side.append(
      el('h2', { textContent: 'Как работать' }),
      picks('Людей расставляет', { true: 'Иафет', false: 'Я сам' }, g.auto, k => {
        g.auto = k === 'true';
        if (g.auto) Yard.advise(g);
      }),
      picks('Темп', Yard.PACE, g.pace, k => {
        g.pace = k;
      }),
      picks('Швы принимает', Yard.CHECK, g.check, k => {
        g.check = k;
      }),
      picks('Седьмой день', { true: 'Покой', false: 'Работать' }, g.rest, k => {
        g.rest = k === 'true';
      }),
      line('Труда осталось, лет', span(Yard.range(g, est(g.design).years, 2), 1)),
      line('Уходит за год', coin(Yard.outgo(g))),
      line('Приходит за год', coin(Yard.INCOME)),
      line(
        'Хватит',
        Yard.outgo(g) <= Yard.INCOME
          ? 'надолго'
          : g.money <= 0
            ? 'уже не хватает'
            : 'на ' + f(g.money / (Yard.outgo(g) - Yard.INCOME), 1) + ' года',
        Yard.outgo(g) > Yard.INCOME && g.money < (Yard.outgo(g) - Yard.INCOME) * 2 ? 'bad' : ''
      )
    );
  };
  const give = (name, text, type) => {
    const a = el('a', {
      href: URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })),
      download: name,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const FAITH = [
    'Откуда столько воды и куда она потом ушла.',
    'Почему звери пришли сами и не съели друг друга у двери.',
    'Что корпус всплыл весь сразу, а не носом. Иначе он переломился бы на стапеле.',
    'Кто закрыл дверь снаружи.',
    'Остальное посчитано. Если что-то сломалось, виновато не чудо.',
  ];
  const bookTab = (side, stage) => {
    const g = ui.g,
      all = [
        ...g.log.map(l => ({
          t: Yard.date(l.day),
          text: l.text,
          minor: l.minor,
          year: 'Год ' + (Math.floor(l.day / 360) + 1),
        })),
        ...(g.sea
          ? g.sea.notes.map(l => ({ t: 'На воде, день ' + (l.day + 1), text: l.text, sea: true, year: 'Вода' }))
          : []),
      ],
      box = el('div', { className: 'book' });
    const shown = ui.onlyMain ? all.filter(l => !l.minor) : all;
    if (!ui.fromStart) shown.reverse();
    const nav = el('nav', { className: 'years' });
    nav.setAttribute('aria-label', 'Перейти к году');
    let year = null;
    for (const l of shown) {
      const p = el(
        'p',
        { className: l.sea ? 'sea' : l.minor ? 'minor' : '' },
        el('time', { textContent: l.t }),
        l.text
      );
      if (l.year !== year) {
        year = l.year;
        nav.append(
          el('button', {
            type: 'button',
            textContent: year,
            onclick: () => stage.scrollTo({ top: p.offsetTop - nav.offsetHeight - 10 }),
          })
        );
      }
      box.append(p);
    }
    if (nav.children.length > 1) stage.append(nav);
    stage.append(box);
    const file = el('input', { type: 'file', accept: '.json', hidden: true });
    file.addEventListener('change', async () => {
      const q = file.files[0] && load(await file.files[0].text());
      if (q) {
        ui.g = q;
        ui.draft = null;
        ui.pick = null;
        ui.tab = 'yard';
        save();
        render();
      } else side.append(el('p', { className: 'hint strong', textContent: 'Это не файл партии, или он испорчен.' }));
    });
    side.append(
      el('h2', { textContent: 'Повесть' }),
      picks('Читать', { false: 'С последней', true: 'С начала' }, !!ui.fromStart, k => {
        ui.fromStart = k === 'true';
      }),
      picks('Показывать', { false: 'Всё', true: 'Без мелочей' }, !!ui.onlyMain, k => {
        ui.onlyMain = k === 'true';
      }),
      el(
        'div',
        { className: 'actions' },
        button('Сохранить повесть текстом', () => {
          const out = ['План Ковчега', ''],
            add = (t, x) => out.push(t, x, '');
          for (const l of g.log) if (!l.minor) add(Yard.date(l.day), l.text);
          if (g.sea) {
            out.push('Дальше пишет Адатанеса', '');
            for (const l of g.sea.notes) add('На воде, день ' + (l.day + 1), l.text);
          }
          if (g.phase === 'end') {
            const e = Story.ending(g);
            out.push(e.title, '', ...Story.EPILOGUE[e.final], ...Story.PEOPLE[e.people], ...Story.BOOK[e.book]);
          }
          give('noah-ark-' + g.seed + '.txt', out.join('\n'), 'text/plain');
        })
      ),
      el('h2', { textContent: 'Взято на веру' }),
      ...FAITH.map(t => el('p', { className: 'hint', textContent: t })),
      el('h2', { textContent: 'Партия' }),
      line('Зерно', String(g.seed)),
      line('Погибли на стройке', String(g.stats.dead)),
      line('Переложено поясов', String(g.stats.redone)),
      el('p', {
        className: 'hint',
        textContent:
          'Партия сохраняется сама, одна, без отката. Одно и то же зерно даёт тот же срок, то же море и тех же людей у ворот.' +
          (ui.noStore ? ' Сейчас браузер не даёт сохранять: сохрани файлом.' : ''),
      }),
      el(
        'div',
        { className: 'actions' },
        button('Сохранить файлом', () => {
          if (g.phase === 'sea') Voyage.freeze(g);
          give('noah-ark-' + g.seed + '.json', JSON.stringify(g), 'application/json');
        }),
        button('Открыть файл', () => file.click()),
        button('Начать заново', () => intro(true))
      ),
      file
    );
  };

  /* --- вода --- */
  const seaTab = (side, stage) => {
    const c = el('canvas', { id: 'seaBig' }),
      fc = el('canvas', { id: 'stormForces', hidden: true }),
      k = el('canvas', { id: 'seaSkin', tabIndex: 0 }),
      storm = el('div', { id: 'stormBar' });
    c.setAttribute('aria-label', 'Ковчег на воде');
    k.setAttribute('aria-label', 'Обшивка: где мокро');
    stage.append(
      storm,
      el('div', { className: 'seaWrap' }, c),
      fc,
      k,
      legend([
        ['dry', 'спокоен'],
        ['edge', 'на пределе'],
        ['drop', 'течёт'],
      ]),
      el('p', { id: 'seaCell' })
    );
    const at = (st, lane) => {
      if (st < 0 || st > 23 || lane < 0 || lane > 17) return;
      ui.pick = { st, lane };
      if (ui.patching && Voyage.patch(ui.g, pickId())) ui.patching = false;
      seaSide();
    };
    k.addEventListener('pointerdown', e => {
      const s = Voyage.wake(ui.g),
        b = k.getBoundingClientRect(),
        q = Paint.skinBox(k, s, ui.k);
      at(Math.floor((e.clientX - b.left - q.x0) / q.cw), Math.floor((e.clientY - b.top - q.y0) / q.rh));
    });
    k.addEventListener('keydown', e => {
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (m) {
        e.preventDefault();
        const p = ui.pick || { st: 11, lane: 8 };
        at(p.st + m[0], p.lane + m[1]);
      }
    });
    seaSide();
  };
  /* что записал рассказчик в те дни, когда клали этот пояс */
  const told = (g, id) => {
    const q = g.cells[id];
    if (!q) return '';
    let hit = null;
    for (const l of g.log) {
      if (l.day > q.day) break;
      if (l.kind) hit = l;
    }
    if (!hit || q.day - hit.day > 240) return ' В те дни он не записал ничего.';
    const t = hit.text.length > 170 ? hit.text.slice(0, 160).replace(/\s\S*$/, '') + '…' : hit.text;
    return ' В те дни он записал: «' + t.replace(/[«»]/g, '') + '»';
  };
  const seaSide = () => {
    const g = ui.g,
      v = g.sea,
      side = panel();
    if (!v) return;
    const s = Voyage.wake(g),
      hold = Voyage.openFlood(s) / 1000,
      notes = el('div', { className: 'notes' });
    for (const n of v.notes.slice(-3).reverse())
      notes.append(el('p', {}, el('time', { textContent: 'День ' + (n.day + 1) }), n.text));
    const tip = el(
      'details',
      { className: 'count', open: ui.seaTip === undefined ? v.day < 20 : ui.seaTip },
      el('summary', {}, el('b', { textContent: 'Что здесь делать' })),
      el('p', {
        textContent:
          'В спокойные дни ничего: Емзара раздаёт дела сама. Следи за водой в трюме и усталостью. В шторм сверху появятся кнопки. Мокрый шов на развёртке отмечен каплей, тронь его.',
      })
    );
    tip.addEventListener('toggle', () => {
      ui.seaTip = tip.open;
    });
    side.replaceChildren(
      tip,
      el('h2', { textContent: 'Адатанеса пишет' }),
      notes,
      line('Приходит воды', f(v.leakDay || 0, 0) + ' м³ в сутки', (v.leakDay || 0) > 80 ? 'bad' : ''),
      line('Стоит в трюме', f(hold) + ' т', hold > 300 ? 'bad' : ''),
      line(
        'Сена',
        f(v.hay) + ' т' + (v.hay < (Voyage.LAND - v.day) * 1.5 ? ', не хватит' : ''),
        v.hay < (Voyage.LAND - v.day) * 1.5 ? 'bad' : ''
      ),
      line('Рыбы', f(v.fish) + ' т'),
      line('Питьевой воды', f(v.water) + ' т'),
      line('Смолы для заплат', f(v.tar, 1) + ' т'),
      line('Внутри теплее на', f(v.heat) + ' °C', v.heat > 26 ? 'bad' : ''),
      line('Люди', WORDS.tired(v.tired)),
      line('Родов живо', v.alive.filter(n => n > 0).length + ' из ' + Beasts.KINDS.length, v.lost.length ? 'bad' : ''),
      el('h2', { textContent: 'Восемь пар рук' }),
      picks('Дела раздаёт', { true: 'Емзара', false: 'Я сам' }, v.auto, q => {
        v.auto = q === 'true';
      })
    );
    const total = Object.values(v.jobs).reduce((a, b) => a + b, 0);
    for (const [id, name] of Object.entries(Voyage.JOBS))
      side.append(
        counter(
          name,
          String(v.jobs[id]),
          () => {
            if (v.jobs[id] > 0) {
              v.auto = false;
              v.jobs[id]--;
            }
          },
          () => {
            v.auto = false;
            if (total < 8) v.jobs[id]++;
            else {
              const o = Object.keys(v.jobs)
                .filter(q => q !== id)
                .sort((a, b) => v.jobs[b] - v.jobs[a])[0];
              if (v.jobs[o] > 0) {
                v.jobs[o]--;
                v.jobs[id]++;
              }
            }
          }
        )
      );
    if (total < 8) side.append(el('p', { className: 'hint', textContent: 'Без дела: ' + (8 - total) + '.' }));
    side.append(
      picks('Ставни окна', { 5: 'Закрыты', 40: 'Наполовину', 100: 'Открыты' }, v.shut, q => {
        v.shut = +q;
      }),
      el('h2', { textContent: 'Загоны' })
    );
    const bad = Beasts.conflicts(v.place);
    for (const q of Beasts.GROUPS) {
      const idx = Beasts.KINDS.map((x, i) => [x, i]).filter(([x]) => x.group === q.id),
        hp = idx.reduce((a, [, i]) => a + (v.alive[i] ? v.health[i] : 0), 0) / idx.length;
      side.append(
        line(
          q.name,
          idx.every(([, i]) => !v.alive[i])
            ? 'пусто'
            : hp > 0.85
              ? 'здоровы'
              : hp > 0.6
                ? 'беспокойны'
                : hp > 0.35
                  ? 'слабеют'
                  : 'гибнут',
          hp < 0.6 ? 'bad' : ''
        )
      );
    }
    const id = pickId(),
      note = $('seaCell');
    if (note)
      setText(
        note,
        id < 0
          ? 'Тронь мокрое место, чтобы узнать, кто его клал.'
          : (s.cells.leak[id] * 3600 * 24 > 0.05
              ? 'Пьёт ' + f(s.cells.leak[id] * 86400, 1) + ' м³ в сутки. '
              : 'Сухо. ') +
              cellWords(g, id) +
              told(g, id)
      );
    stormBar();
  };
  const laneOf = id => ({
    st: Math.floor((id % 216) / 9),
    lane: Paint.LANES.findIndex(q => q[0] === (id < 216 ? 0 : 1) && q[1] === id % 9),
  });
  const stormBar = () => {
    const g = ui.g,
      v = g.sea,
      bar = $('stormBar');
    if (!bar) return;
    if (!v || !v.storm || v.over) {
      bar.replaceChildren();
      bar.dataset.key = '';
      return;
    }
    const w = v.storm,
      tip = Voyage.advice(g),
      left = 'Шторм, ещё ' + f(Math.max(0, w.left / 3600), 1) + ' ч',
      key = [
        w.allHands,
        v.shut,
        ui.patching,
        ui.giving,
        ui.tossing,
        w.patches,
        v.hay < 80,
        v.tar <= 0.05,
        w.huddle,
        Voyage.wake(g).lost.length,
      ].join();
    /* совет держится хотя бы секунду с лишним, чтобы его успеть прочесть */
    const now = performance.now();
    if (!ui.tip || ui.tip.at + 1400 < now || ui.tip.act === 'wait' || !ui.tip.text)
      if (!ui.tip || ui.tip.text !== tip[1]) ui.tip = { act: tip[0], text: tip[1], id: tip[2], at: now };
    const advise = () => {
      setText($('stormTip'), ui.tip.text + (ui.tip.act === 'give' && !ui.speed ? ' Время остановлено.' : ''));
      for (const b of bar.querySelectorAll('button')) b.classList.toggle('urged', b.dataset.act === ui.tip.act);
    };
    if (bar.dataset.key === key) {
      setText(bar.firstChild, left);
      advise();
      return;
    }
    ui.tip = { act: tip[0], text: tip[1], id: tip[2], at: now };
    bar.dataset.key = key;
    bar.replaceChildren();
    bar.append(
      el('b', { textContent: 'Шторм, ещё ' + f(Math.max(0, w.left / 3600), 1) + ' ч' }),
      button(
        'Все к вёдрам',
        () => {
          w.allHands = !w.allHands;
          stormBar();
        },
        { pressed: !!w.allHands }
      ),
      button(
        'Закрыть ставни',
        () => {
          v.shut = 5;
          seaSide();
        },
        { disabled: v.shut <= 5 }
      ),
      button(
        ui.patching ? 'Тронь пояс на развёртке' : 'Наложить пластырь, есть ' + (5 - (w.patches || 0)),
        () => {
          ui.patching = !ui.patching;
          /* совет назвал шов — сразу показать его на развёртке */
          if (ui.patching && ui.tip && ui.tip.act === 'patch' && ui.tip.id !== undefined) ui.pick = laneOf(ui.tip.id);
          stormBar();
        },
        { pressed: ui.patching, disabled: (w.patches || 0) >= 5 || v.tar <= 0.05 }
      ),
      button(
        ui.tossing ? 'Точно выбросить? 60 т не вернуть' : 'Выбросить сено',
        () => {
          if (!ui.tossing) {
            ui.tossing = true;
            stormBar();
            return;
          }
          ui.tossing = false;
          Voyage.jettison(g);
          seaSide();
        },
        { disabled: v.hay < 80 }
      ),
      button(
        'Согнать зверей к середине',
        () => {
          w.huddle = true;
          v.tired = Math.min(1, v.tired + 0.05);
          seaSide();
        },
        { pressed: !!w.huddle, disabled: !!w.huddle }
      ),
      Voyage.wake(g).flood.length > 2
        ? button(
            ui.giving ? 'Точно отдать? Вода останется там' : 'Отдать отсек',
            () => {
              if (!ui.giving) {
                ui.giving = true;
                stormBar();
                return;
              }
              ui.giving = false;
              Voyage.yieldBay(g);
              seaSide();
            },
            { disabled: Voyage.wake(g).lost.length > 0 }
          )
        : '',
      button('Переждать не глядя', () => {
        v.storm = null;
        Voyage.step(g, true);
        render();
      })
    );
    [...bar.querySelectorAll('button')].forEach(b => {
      const t = b.textContent;
      b.dataset.act = /вёдрам/.test(t)
        ? 'bail'
        : /ставни/.test(t)
          ? 'shut'
          : /пояс|пластырь/.test(t)
            ? 'patch'
            : /зверей/.test(t)
              ? 'huddle'
              : /отдать|Отдать/.test(t)
                ? 'give'
                : /глядя/.test(t)
                  ? 'wait'
                  : 'toss';
    });
    bar.append(el('p', { id: 'stormTip' }));
    advise();
  };

  /* --- загрузка перед дверью --- */
  const pens = (side, stage) => {
    const g = ui.g,
      place = (g.place = g.place || JSON.parse(JSON.stringify(Beasts.DEFAULT))),
      grid = el('div', { className: 'pens' });
    ui.hold = ui.hold || 'herd';
    for (let deck = 2; deck >= 0; deck--)
      for (let bay = 0; bay < 3; bay++) {
        const here = Beasts.GROUPS.filter(q => place[q.id][0] === deck && place[q.id][1] === bay);
        grid.append(
          button(
            ['Нижний', 'Средний', 'Верхний'][deck] + ' ярус, ' + ['нос', 'середина', 'корма'][bay],
            () => {
              place[ui.hold] = [deck, bay];
              render();
            },
            { className: 'pen' }
          )
        );
        if (here.length) {
          const kinds = here.reduce((q, z) => q + z.kinds.length, 0);
          grid.lastChild.append(
            el('b', {}, ...here.map(q => sign(q.id)), here.map(q => q.name).join(', ')),
            el('span', {
              textContent:
                kinds +
                ' ' +
                pl(kinds, 'род', 'рода', 'родов') +
                ', ' +
                f(here.reduce((q, z) => q + z.kinds.reduce((m, x) => m + 2 * x.pairs, 0), 0)) +
                ' голов',
            })
          );
        }
      }
    stage.append(
      el(
        'div',
        { className: 'pensWrap' },
        el('p', {
          className: 'voice',
          textContent:
            'Звери входят по двое. Реши, кто где будет стоять, пока дверь открыта. Выбери справа, кого ведёшь, и тронь загон.',
        }),
        grid
      )
    );
    const bad = Beasts.conflicts(place);
    side.append(el('h2', { textContent: 'Кого ведёшь' }));
    for (const q of Beasts.GROUPS)
      side.append(
        button(
          q.name +
            ': ' +
            q.kinds.length +
            ' ' +
            pl(q.kinds.length, 'род', 'рода', 'родов') +
            ', ' +
            f(Beasts.units(q.id)) +
            ' овец по корму',
          () => {
            ui.hold = q.id;
            render();
          },
          { pressed: ui.hold === q.id, className: 'pick wide', title: q.kinds.map(x => x.name).join(', ') }
        )
      );
    side.append(
      el('p', {
        className: 'hint' + (bad.length ? ' strong' : ''),
        textContent: bad.length
          ? 'Хищные стоят рядом: ' +
            Beasts.GROUPS.filter(q => bad.includes(q.id))
              .map(q => q.name.toLowerCase())
              .join(', ') +
            '. Те не будут ни есть, ни спать.'
          : 'Хищные стоят отдельно.',
      }),
      el('p', {
        className: 'hint',
        textContent:
          'Внизу качает меньше, но жарко и сыро. Наверху легче дышать, но швыряет. Все звери вместе весят меньше пятидесяти тонн, корпус этого не заметит. Сено заметит.',
      }),
      picks('Куда сено', { low: 'Вниз', even: 'Поровну', high: 'Наверх' }, g.stow, k => {
        g.stow = k;
      }),
      el('p', {
        className: 'hint',
        textContent: {
          low: 'Внизу оно держит корпус на киле, но первым намокнет, если будет течь.',
          even: 'Часть намокнет, часть нет.',
          high: 'Наверху сухо. Но сотни тонн над головой делают качку длиннее и глубже.',
        }[g.stow],
      }),
      line('Сено', f(Math.min(760, g.hay)) + ' т, нужно 590', g.hay < 560 ? 'bad' : ''),
      line('Рыба', f(Math.min(60, g.fish)) + ' т, нужно 45', g.fish < 40 ? 'bad' : '')
    );
  };

  /* --- разбор: стройка, прокрученная по лунам --- */
  const past = (g, i) => {
    // площадка, какой она была в ту луну
    const p = g.hist[i];
    let left = p.men - 4;
    const crews = g.crews
      .concat(g.gone)
      .filter(c => {
        if (c.kin) return true;
        if (left <= 0) return false;
        left -= c.names.length;
        return true;
      })
      .map(c => ({ ...c, place: 'yard' }));
    return {
      ...g,
      day: p.d,
      done: { ...g.done, ...p.done },
      cells: g.cells.map(c => (c && c.day <= p.d ? (p.done.pitch > 0.02 ? c : { ...c, lay: 0 }) : null)),
      crews,
      road: [],
      lots: [{ v: p.stock, dry: 1, q: 1, grove: 'near' }],
      pitch: p.pitch,
      hay: p.hay,
    };
  };
  const replay = (g, auto) => {
    const n = g.hist.length,
      c = el('canvas', { id: 'pastView' }),
      date = el('b'),
      r = el('input', { type: 'range', min: 0, max: n - 1, value: auto ? 0 : n - 1 });
    r.setAttribute('aria-label', 'Луна');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Стройка в выбранную луну');
    ui.past = { i: +r.value, shown: -1, run: auto && !ui.still, slider: r, date, clock: 0 };
    const go = button(ui.past.run ? 'Стоять' : 'Прокрутить', () => {
      const p = ui.past;
      p.run = !p.run;
      if (p.run && p.i >= n - 1) p.i = 0;
      go.textContent = p.run ? 'Стоять' : 'Прокрутить';
    });
    ui.past.go = go;
    r.addEventListener('input', () => {
      ui.past.run = false;
      go.textContent = 'Прокрутить';
      ui.past.i = +r.value;
    });
    return el('div', { className: 'replayBox' }, c, el('div', { className: 'replay' }, go, r, date));
  };
  const pastDraw = (g, gap) => {
    const p = ui.past,
      c = $('pastView');
    if (!p || !c || !g.hist.length) return;
    if (p.run) {
      p.clock += gap;
      if (p.clock > 0.09) {
        p.clock = 0;
        p.i++;
        if (p.i >= g.hist.length - 1) {
          p.i = g.hist.length - 1;
          p.run = false;
          p.go.textContent = 'Прокрутить';
        }
        p.slider.value = p.i;
      }
    }
    const size = c.clientWidth + 'x' + c.clientHeight;
    if (p.shown === p.i && p.size === size) return;
    p.shown = p.i;
    p.size = size;
    Scene.yard(c, past(g, p.i), 0);
    setText(p.date, Yard.date(g.hist[p.i].d));
  };
  const pastTab = (side, stage) => {
    const g = ui.g,
      H = g.hist;
    if (H.length < 2) {
      stage.append(
        el(
          'div',
          { className: 'book' },
          el('p', { textContent: 'Пока смотреть нечего. Пройдёт пара лун, и здесь появится, как всё шло.' })
        )
      );
      side.append(el('h2', { textContent: 'Разбор' }));
      return;
    }
    const plots = el('div', { className: 'plots' });
    stage.append(replay(g, false), plots);
    const years = H.map(q => q.d / 360),
      chart = (title, xs, ys, color, unit, d = 0) => {
        const c = el('canvas');
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', title);
        plots.append(c);
        requestAnimationFrame(() => Paint.plot(c, title, xs, ys, color, unit, d));
      };
    if (g.sea && g.sea.hist.length > 2) {
      const W = g.sea.hist,
        days = W.map((_, i) => i + 1);
      chart(
        'Приходит воды, м³ в сутки',
        days,
        W.map(q => q[0]),
        Paint.C.wet,
        'день'
      );
      chart(
        'Волна, м',
        days,
        W.map(q => q[2]),
        Paint.C.wet,
        'день',
        1
      );
      chart(
        'Живо родов',
        days,
        W.map(q => q[3]),
        Paint.C.pale,
        'день'
      );
    }
    chart(
      'Корпус готов, %',
      years,
      H.map(q =>
        Yard.TASKS.filter(t => (g.done[t.id] > 0 || Yard.active(g, t)) && !['pier', 'check'].includes(t.id)).reduce(
          (a, t, _, l) => a + ((q.done[t.id] || 0) * 100) / l.length,
          0
        )
      ),
      Paint.C.pale,
      'год'
    );
    chart(
      'Людей на стройке',
      years,
      H.map(q => q.men),
      Paint.C.scratch,
      'год'
    );
    chart(
      'Серебро, сиклей',
      years,
      H.map(q => q.money),
      Paint.C.ironLight,
      'год'
    );
    side.append(el('h2', { textContent: 'Где ушло время' }));
    let last = 0,
      slow = [];
    for (const t of Yard.TASKS) {
      if (t.id === 'check') continue;
      const a = H.find(q => q.done[t.id] > 0.001),
        b = H.find(q => q.done[t.id] >= 0.999);
      if (!a) continue;
      const m = ((b ? b.d : H[H.length - 1].d) - a.d) / 30 + 1;
      slow.push([m, t]);
      side.append(line(t.name, f(m) + ' ' + pl(Math.round(m), 'луна', 'луны', 'лун') + (b ? '' : ', не кончено')));
    }
    const idle = H.filter(
      (q, i) =>
        i &&
        Math.abs(
          Object.values(q.done).reduce((x, y) => x + y, 0) - Object.values(H[i - 1].done).reduce((x, y) => x + y, 0)
        ) < 0.002
    ).length;
    side.append(
      line('Лун, когда почти ничего не двигалось', String(idle), idle > 12 ? 'bad' : ''),
      line('Потрачено', coin(g.stats.spent)),
      el('p', { className: 'hint', textContent: 'Прокрутка только показывает. Назад стройка не идёт.' })
    );
  };

  /* --- исход --- */
  /* чем кончилось, без иносказаний: повесть — ниже */
  const plainly = (g, e, o) => {
    const years = d => f(d / 360, 1) + ' года';
    if (o.hull === 'barn') return 'Вода не пришла. Корпус строили ' + years(g.day) + '.';
    if (!g.sea) return 'Не успели: вода пришла через ' + years(g.flood) + ', а корпус не был закрыт.';
    const shut = 'Корпус закрыли до воды. ';
    if (e.alive) return shut + 'Год на воде пережили, вышло родов: ' + o.kinds + ' из ' + o.of + '.';
    const why = {
      broken: 'корпус переломился',
      sunk: 'разошлось больше швов, чем успевали вычерпать',
      capsized: 'корпус лёг на борт',
    };
    return (
      shut +
      'На ' +
      (o.day + 1) +
      '-й день ' +
      (why[g.sea.over] || 'корпус погиб') +
      '. Ниже показан шов, с которого началось.'
    );
  };
  const endTab = (side, stage) => {
    const g = ui.g,
      o = g.outcome,
      e = Story.ending(g),
      names = Story.roster(g),
      dead = new Set(g.dead),
      barn = o.hull === 'barn',
      para = (list, cls) => list.map(t => el('p', { className: cls || '', textContent: t }));
    const box = el(
        'div',
        { className: 'ending' },
        el('h1', { textContent: e.title }),
        el('p', { className: 'outcome', textContent: plainly(g, e, o) }),
        ...para(Story.EPILOGUE[e.final], 'voice')
      ),
      roll = [
        el('h2', { textContent: 'Работали на корпусе' }),
        el('p', { className: 'roll', textContent: names.map(n => n + (dead.has(n) ? ' †' : '')).join(', ') + '.' }),
      ];
    if (e.final === 'names') box.append(...roll);
    if (!barn) box.append(...para([...Story.PEOPLE[e.people], ...Story.BOOK[e.book]], 'voice'));
    const said = Story.echoes(g);
    if (said.length) box.append(el('h2', { textContent: 'Что отозвалось' }), ...para(said, 'voice'));
    const own = (g.sea ? g.sea.notes : g.log).filter(l => l.kind),
      final = own[own.length - 1];
    if (final)
      box.append(
        el('h2', { textContent: 'Последняя табличка' }),
        el('p', { className: 'voice', textContent: final.text })
      );
    if (g.sea && !e.alive && o.worst !== undefined)
      box.append(
        el('h2', { textContent: 'Шов, с которого началось' }),
        el('p', { textContent: cellWords(g, o.worst) })
      );
    if (e.final !== 'names') box.append(...roll);
    const facts = el('details', { className: 'facts' }, el('summary', { textContent: 'Как было на самом деле' })),
      say = t => facts.append(el('p', { textContent: t }));
    if (g.sea) {
      say(
        e.alive
          ? 'На сушу вышли ' +
              o.kinds +
              ' ' +
              pl(o.kinds, 'род', 'рода', 'родов') +
              ' из ' +
              o.of +
              '.' +
              (o.lost.length ? ' Не вышли: ' + o.lost.join(', ') + '.' : '')
          : 'Это случилось на ' + (o.day + 1) + '-й день.'
      );
      say(
        'За всё время пришло ' +
          f(o.taken) +
          ' м³ воды. Самый сильный шторм — волна ' +
          f(Math.max(...Voyage.schedule(g.seed).map(q => q.hs)), 1) +
          ' м.'
      );
    } else {
      const u = Yard.TASKS.filter(t => Yard.active(g, t) && !['pier', 'check'].includes(t.id));
      if (u.length)
        say('Не готово: ' + u.map(t => t.name.toLowerCase() + ' (' + f(g.done[t.id] * 100) + ' %)').join(', ') + '.');
    }
    const bad = g.cells.filter(c => c && c.w * c.fit < Yard.BAD),
      avg = k => g.cells.reduce((q, c) => q + (c ? c[k] : 0), 0) / Math.max(1, g.cells.filter(Boolean).length);
    say(
      'Брака в обшивке: ' +
        bad.length +
        ', никто не заметил ' +
        bad.filter(c => c.seen < 2 && !c.known).length +
        ', записано, где искать, ' +
        bad.filter(c => c.noted).length +
        '. Работа в среднем ' +
        f(avg('w') * 100) +
        ' из ста, сухость бруса ' +
        f(avg('dry') * 100) +
        '. Швы терпели зыбь до ' +
        f(Yard.holds(Yard.hullOf(g).hull), 1) +
        ' м.'
    );
    say(
      barn
        ? 'Воды не должно было быть с самого начала. Узнать это до срока нельзя, но звери у холма так и не появились.'
        : 'Вода пришла в срок, назначенный в первый день: ' + Yard.date(g.flood).toLowerCase() + '.'
    );
    say(
      'В хронике: как было — ' +
        (g.hon.t + g.hon.n) +
        ', смягчено — ' +
        g.hon.s +
        ', неправды — ' +
        g.hon.l +
        ', промолчал — ' +
        g.hon.q +
        '.'
    );
    box.append(facts);
    if (g.hist.length > 3) box.append(replay(g, true));
    stage.append(box);
    store.set('ark.hull', Design.encode(Design.normalize({ ...g.design, cargo: 860 })));
    side.append(
      el('h2', { textContent: 'Дальше' }),
      el(
        'div',
        { className: 'actions' },
        button('Новая партия', () => intro(true)),
        button('То же зерно ещё раз', () => begin(g.seed)),
        button('Этот корпус в лабораторию', () => {
          App.show('lab');
          Lab.change({ ...g.design, cargo: 860, waveMode: 'storm', waveH: 5, waveL: 135, waveDir: 20 }, 'book');
        }),
        button('Перечитать хронику', () => {
          ui.tab = 'book';
          render();
        })
      )
    );
  };

  /* --- вступление --- */
  const begin = seed => {
    ui.g = Yard.create(seed);
    ui.draft = null;
    ui.pick = null;
    ui.tab = 'yard';
    ui.base = null;
    ui.wasSpeed = 0;
    $('card').hidden = true;
    $('card').dataset.kind = '';
    Story.open(ui.g, 'bone');
    speed(0);
    save();
    render();
  };
  const intro = again => {
    speed(0);
    const card = $('card'),
      num = el('input', {
        type: 'number',
        min: 1,
        max: 999999,
        value: 1 + Math.floor(Math.random() * 99999),
        id: 'seedBox',
      });
    card.replaceChildren(
      el('p', {
        className: 'voice',
        textContent:
          'Ной сидит у дома на холме и чертит костью по глине. Триста локтей в длину, пятьдесят в ширину, тридцать в высоту. Больше ему не сказали ничего.',
      }),
      el('p', {
        textContent:
          'Всё остальное решаешь ты: толщину, соединения, людей, лес, смолу. Построй корпус, пока не пришла вода, и проживи на ней год. Срока не знает никто, проверка будет одна.',
      }),
      el('p', {
        textContent:
          'Ты ещё и записываешь. Сначала будет короткая сцена, потом на площадке появится список, с чего начать.',
      }),
      el(
        'div',
        { className: 'actions' },
        button('Начать стройку', () => begin(Units.clamp(Math.round(+num.value) || 1, 1, 999999))),
        button('Прочитать руководство', () => App.show('guide')),
        again && ui.g
          ? button('Вернуться', () => {
              card.hidden = true;
              render();
            })
          : ''
      ),
      el(
        'p',
        { className: 'hint' },
        el('label', { htmlFor: 'seedBox', textContent: 'Зерно партии ' }),
        num,
        ' То же число — та же партия.'
      )
    );
    card.dataset.kind = '';
    card.hidden = false;
  };
  /* торец бревна: кольца, а в них вся жизнь дерева */
  const logEnd = (kind, seed) => {
    const r = Rng.make(seed + 3),
      n = kind === 'wide' ? 7 : 15,
      off = kind === 'bent' ? 13 : 1.5,
      NS = 'http://www.w3.org/2000/svg',
      s = document.createElementNS(NS, 'svg'),
      add = (tag, a) => {
        const e = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(a)) e.setAttribute(k, v);
        s.append(e);
      };
    s.setAttribute('viewBox', '0 0 130 130');
    s.setAttribute('role', 'img');
    s.setAttribute(
      'aria-label',
      'Торец: ' +
        {
          good: 'кольца частые и ровные',
          wide: 'кольца редкие, широкие',
          bent: 'сердцевина сбита к краю',
          knot: 'сучок у сердцевины',
          crack: 'трещина от сердцевины',
        }[kind]
    );
    add('circle', { cx: 65, cy: 65, r: 60, fill: '#d0a468', stroke: '#3a2816', 'stroke-width': 5 });
    for (let i = 1; i < n; i++) {
      const q = i / n;
      add('ellipse', {
        cx: 65 - off * (1 - q),
        cy: 65 + off * 0.4 * (1 - q),
        rx: 57 * q * (1 + 0.03 * (r() - 0.5)),
        ry: 57 * q * (1 + 0.03 * (r() - 0.5)),
        fill: 'none',
        stroke: '#7a4c1e',
        'stroke-width': kind === 'wide' ? 2.2 : 1.3,
      });
    }
    if (kind === 'knot')
      for (const [x, y] of [
        [84, 48],
        [48, 82],
      ]) {
        add('ellipse', { cx: x, cy: y, rx: 9, ry: 6, fill: '#5d3d20' });
        add('ellipse', { cx: x, cy: y, rx: 14, ry: 10, fill: 'none', stroke: '#5d3d20', 'stroke-width': 1.5 });
      }
    if (kind === 'crack') add('path', { d: 'M62 66L78 50L82 40L104 22L86 44L80 55L66 69Z', fill: '#25211b' });
    return s;
  };
  const eventCard = () => {
    const g = ui.g,
      card = $('card'),
      p = g.pending;
    if (!p) {
      if (card.dataset.kind) {
        card.hidden = true;
        card.dataset.kind = '';
      }
      return;
    }
    const key = [p.id, p.scene || p.omen || '', p.step].join();
    if (card.dataset.kind === key && !card.hidden) return;
    const v = Happenings.view(g),
      list = v.choices.map((c, i) => ({ ...c, i })).filter(c => !c.hide);
    card.dataset.kind = key;
    card.classList.toggle('wide', p.id === 'scene');
    const art =
      p.ctx && p.ctx.art === 'logs'
        ? el('div', { className: 'logs' }, ...p.ctx.kinds.map((q, i) => logEnd(q, g.day + i)))
        : '';
    card.replaceChildren(
      art,
      ...v.text.map(t => el('p', { className: 'voice', textContent: t })),
      v.ask ? el('p', { className: 'ask', textContent: v.ask }) : '',
      el(
        'div',
        { className: 'answers' },
        ...list.map(c =>
          button(c.write ? '«' + c.text + '»' : c.text, () => answer(c.i), {
            disabled: !c.ok,
            className: 'answer' + (c.write ? ' write' : c.quiet ? ' quiet' : ''),
          })
        )
      )
    );
    card.hidden = false;
    card.scrollTop = 0;
    card.focus({ preventScroll: true });
    const cue = {
      flute: () => Sound.flute(1),
      s52: () => Sound.flute(1.25),
      song3: () => Sound.flute(1.5),
      dark: () => Sound.knock(3),
      s0: () => {
        Sound.knock(3, 0.3, 0.35);
        Sound.knock(2, 0.3, 0.3, 1.6);
      },
      s150: Sound.thud,
      door: () => 0,
    }[p.scene];
    if (cue && p.step === 'choice') cue();
    if (p.scene === 'door' && p.step === 'record') Sound.thud();
    if ((p.scene === 's0' && p.step === 'record') || (p.scene === 's318' && p.step === 'record'))
      Sound.knock(3, 0.3, 0.6);
  };
  const halt = ([head, body, to, label]) => {
    const card = $('card');
    card.dataset.kind = 'halt';
    card.classList.remove('wide');
    const leave = tab => {
      card.hidden = true;
      card.dataset.kind = '';
      if (tab) ui.tab = tab;
      render();
    };
    card.replaceChildren(
      el('p', { className: 'voice', textContent: head }),
      el('p', { textContent: body }),
      el(
        'div',
        { className: 'actions' },
        to ? button(label, () => leave(to)) : '',
        button('Знаю, пусть идёт', () => {
          leave('');
          speed(ui.wasSpeed || 2);
        })
      )
    );
    card.hidden = false;
    card.querySelector('button').focus({ preventScroll: true });
  };
  const answer = i => {
    const g = ui.g,
      was = g.phase;
    if (performance.now() - (ui.cutAt || -999) < 350) return; // время прервалось под рукой: это нажатие было не сюда
    Happenings.choose(g, i);
    if (g.phase !== was) {
      ui.tab = '';
      ui.wasSpeed = 0;
    }
    save();
    render();
    if (!g.pending && g.phase !== 'end') {
      if (g.phase !== was) speed(1);
      else if (ui.wasSpeed) speed(ui.wasSpeed);
    }
  };

  /* --- сборка экрана --- */
  const render = () => {
    const g = ui.g;
    if (!g) return;
    const stage = $('yardStage'),
      side = panel(),
      sea = g.phase === 'sea',
      keep = side.scrollTop,
      same = ui.drawn === ui.tab + g.phase;
    const tabs = sea
      ? { sea: 'Вода', book: 'Хроника', past: 'Разбор' }
      : g.phase === 'end'
        ? { end: 'Исход', book: 'Хроника', past: 'Разбор' }
        : g.omens.includes('beasts') && !g.dry
          ? { ...TABS, pens: 'Загоны' }
          : TABS;
    if (!tabs[ui.tab]) ui.tab = Object.keys(tabs)[0];
    $('yardTabs').replaceChildren(
      ...Object.entries(tabs).map(([k, n]) => {
        const b = el('button', {
          type: 'button',
          textContent: n + (k === 'tablet' && drafted(g) ? ' •' : ''),
          title: k === 'tablet' && drafted(g) ? 'Здесь есть непринятый счёт' : TAB_TITLES[k] || '',
          onclick: () => {
            ui.tab = k;
            render();
          },
        });
        b.setAttribute('aria-pressed', String(ui.tab === k));
        return b;
      })
    );
    $('game').dataset.act = g.sea ? 6 : g.act;
    stage.replaceChildren();
    stage.className = 'stage t-' + ui.tab;
    side.replaceChildren();
    if (ui.tab === 'yard') {
      stage.append(el('canvas', { id: 'yardView' }));
      side.append(...yardSide());
    } else if (ui.tab === 'tablet') tablet(side, stage);
    else if (ui.tab === 'skin') skinTab(side, stage);
    else if (ui.tab === 'roads') roads(side, stage);
    else if (ui.tab === 'people') peopleTab(side, stage);
    else if (ui.tab === 'book') bookTab(side, stage);
    else if (ui.tab === 'past') pastTab(side, stage);
    else if (ui.tab === 'sea') seaTab(side, stage);
    else if (ui.tab === 'pens') pens(side, stage);
    else endTab(side, stage);
    side.scrollTop = same ? keep : 0;
    ui.drawn = ui.tab + g.phase;
    ui.sideDay = g.day;
    strip();
    eventCard();
    draw();
  };
  const strip = () => {
    const g = ui.g,
      sea = g.phase === 'sea' || g.sea;
    setText(
      $('yardDate'),
      g.phase === 'end' && !g.sea
        ? ''
        : g.sea
          ? 'На воде, день ' + (g.sea.day + 1)
          : 'Год ' +
            (Math.floor(g.day / 360) + 1) +
            ', луна ' +
            (Math.floor((g.day % 360) / 30) + 1) +
            ', день ' +
            ((g.day % 30) + 1)
    );
    setText(
      $('yardMoney'),
      g.sea || g.phase === 'end'
        ? ''
        : f(g.money) + ' ' + pl(Math.round(g.money), 'сикль', 'сикля', 'сиклей') + ', ' + Yard.people(g) + ' человек'
    );
    const box = $('yardStrip');
    $('speeds').hidden = g.phase === 'end' || !!g.pending;
    setText($('yardAct'), g.phase === 'end' ? '' : ACTS[g.sea ? 6 : g.act]);
    box.hidden = !!sea || g.phase !== 'yard';
    if (box.hidden) return;
    const [head, body, tab, label] = Yard.reason(g),
      go = $('whyGo');
    setText($('whyHead'), head);
    setText($('whyBody'), body);
    setText(go, label);
    go.hidden = !tab || tab === ui.tab;
    go.dataset.tab = tab;
    let n = g.log.length - 1;
    while (n > 0 && g.log[n].minor) n--;
    setText($('lastNote'), g.log[n] ? g.log[n].text : '');
    const o = $('orders'),
      key = g.pace + g.check + g.rest;
    if (o.dataset.key !== key) {
      o.dataset.key = key;
      o.replaceChildren(
        ...[
          ['Темп', Yard.PACE, 'pace'],
          ['Швы принимает', Yard.CHECK, 'check'],
        ].map(([name, opt, k]) =>
          el(
            'div',
            { className: 'order' },
            el('span', { textContent: name }),
            ...Object.entries(opt).map(([v, q]) =>
              button(
                q.name,
                () => {
                  g[k] = v;
                  strip();
                },
                { pressed: g[k] === v, className: 'mini' }
              )
            )
          )
        )
      );
    }
  };
  const draw = () => {
    const g = ui.g,
      t = ui.time;
    if (!g) return;
    let c;
    if ((c = $('yardView'))) Scene.yard(c, g, t);
    else if ((c = $('yardSkin'))) ui.box = Scene.skin(c, g, ui.pick);
    else if ((c = $('yardMap'))) Scene.map(c, g, t);
    else if ($('pastView')) pastDraw(g, ui.gap || 0);
    else if ((c = $('seaBig'))) {
      const s = Voyage.wake(g),
        v = g.sea,
        ground = v.day >= Voyage.AGROUND,
        day = v.sea[Math.min(v.day, Voyage.LAND - 1)];
      if (ground) {
        s.zk = -0.6;
        s.trim = 0.004;
        s.roll = 0.01;
        s.bend.fill(0);
      }
      ui.k = Paint.sea(c, [s], { view: 'cut', exag: 25, rain: day.rain > 0, ground });
      Paint.skin($('seaSkin'), s, ui.k, ui.pick, ui.still ? 1 : 0.5 + 0.49 * Math.sin(t * 2.6));
      const fc = $('stormForces');
      if (fc.hidden !== !v.storm) fc.hidden = !v.storm;
      if (v.storm) Paint.forces(fc, s, ui.k);
    }
  };
  /* спокойные дни: корпус качается на той же волне, но без износа */
  const sway = (g, dt) => {
    const s = Voyage.wake(g),
      v = g.sea;
    if (v.storm || v.day >= Voyage.AGROUND || s.event) return;
    const day = v.sea[v.day];
    if (ui.base !== s || !ui.swell) {
      ui.base = s;
      ui.swell = Hydro.spectrum({ ...s.h.d, waveMode: 'storm', waveH: 1, waveL: 110, waveDir: 35, seed: g.seed });
      ui.amps = ui.swell.waves.map(w => w.a);
      ui.hs = 1;
      s.t = 20;
    }
    ui.hs += (day.hs - ui.hs) * Math.min(1, dt);
    ui.swell.waves.forEach((w, i) => {
      w.a = ui.amps[i] * ui.hs;
    });
    s.spec = ui.swell;
    const keep = [s.leakIn, s.taken];
    Sim.step(s, dt, 0);
    [s.leakIn, s.taken] = keep;
  };
  const tick = now => {
    if (!ui.shown) return;
    const g = ui.g,
      gap = Math.min(0.05, (now - ui.last) / 1000 || 0);
    ui.last = now;
    ui.gap = gap;
    if (!(ui.still && !ui.speed)) ui.time += gap;
    if (g && $('card').hidden) {
      if (g.phase === 'yard' && ui.speed) {
        ui.acc += gap * DAYS[ui.speed];
        let n = 0;
        while (ui.acc >= 1 && g.phase === 'yard' && !g.pending && n++ < 12) {
          ui.acc--;
          Yard.step(g);
          if (g.day % 7 === 0) ui.dirty = true;
        }
        if (g.pending) {
          ui.wasSpeed = ui.speed;
          ui.cutAt = now;
          speed(0);
          ui.acc = 0;
          save();
          render();
        } else if (g.phase === 'end') {
          speed(0);
          ui.tab = 'end';
          save();
          render();
        } else if (g.done.keel > 0.08 && g.done.keel < 0.3 && !g.stuckAt.keel && strength(g.design) < 2.5) {
          /* последний миг, когда толщину ещё можно изменить */
          g.stuckAt.keel = g.day;
          ui.wasSpeed = ui.speed;
          speed(0);
          ui.acc = 0;
          halt([
            '«Ещё не поздно, — сказал Сим и сел на килевой брус, чтобы его не тянули дальше. — Посчитай снова».',
            'По нынешнему счёту швы терпят зыбь до ' +
              span(Yard.range(g, strength(g.design), 1), 1) +
              ' м. ' +
              verdict(strength(g.design))[0] +
              ' Когда киль ляжет, толщину днища и борта уже не изменить.',
            'tablet',
            'К табличке',
          ]);
        } else if (g.stuck >= 6 && g.day - (g.stuckAt[g.short] || -999) > 180) {
          g.stuckAt[g.short] = g.day;
          g.stuck = 0;
          ui.wasSpeed = ui.speed;
          speed(0);
          ui.acc = 0;
          halt(Yard.reason(g));
        }
      } else if (g.phase === 'sea') {
        const v = g.sea;
        if (v.storm) {
          if (ui.speed) {
            const n = Math.max(1, Math.round(gap * 60));
            for (let i = 0; i < n && v.storm && gap > 0; i++) {
              Voyage.stormStep(g, gap / n, STORMRATE[ui.speed]);
              /* от первых вышедших досок до разрыва — одна волна: время встаёт само, иначе не успеть */
              if (v.storm && !v.storm.warned && Voyage.advice(g)[0] === 'give') {
                v.storm.warned = true;
                ui.tip = null;
                speed(0);
                stormBar();
                break;
              }
            }
            if (g.phase === 'end') {
              ui.tab = 'end';
              speed(0);
              save();
              render();
            }
          }
        } else {
          if (gap > 0 && !ui.still) sway(g, gap);
          if (ui.speed) {
            ui.acc += gap * SEADAYS[ui.speed];
            if (ui.acc >= 1) {
              ui.acc = Math.min(1, ui.acc - 1);
              Voyage.step(g, false);
              ui.dirty = true;
              if (g.pending) {
                ui.wasSpeed = ui.speed;
                ui.cutAt = now;
                speed(0);
                save();
                render();
              }
              if (v.storm) {
                speed(1);
                ui.swell = null;
                render();
              }
              if (g.phase === 'end') {
                ui.tab = 'end';
                speed(0);
                save();
                render();
              }
            }
          }
        }
      }
    }
    if (g && g.phase === 'sea')
      Sound.water(
        Voyage.wake(g),
        {
          rain: g.sea.day < Voyage.LAND && g.sea.sea[g.sea.day].rain > 0,
          ground: g.sea.day >= Voyage.AGROUND,
          hs: g.sea.sea[Math.min(g.sea.day, Voyage.LAND - 1)].hs,
          still: !!ui.still && !g.sea.storm,
        },
        gap
      );
    else if (g && g.phase !== 'end') Sound.yard(g, !!ui.speed && $('card').hidden, gap);
    else Sound.quiet();
    draw();
    ui.since = (ui.since || 0) + gap;
    if (g && ui.since > 0.3) {
      ui.since = 0;
      strip();
      if (g.sea && g.sea.storm) {
        stormBar();
        ui.slow = (ui.slow || 0) + 1;
        if (ui.slow % 5 === 0) ui.dirty = true;
      }
      if (ui.dirty && !ui.pressing) {
        ui.dirty = false;
        const busy = panel().contains(document.activeElement) && document.activeElement.tagName !== 'BUTTON';
        if (ui.tab === 'yard') {
          const at = panel().scrollTop,
            a = [...panel().querySelectorAll('button')].indexOf(document.activeElement);
          panel().replaceChildren(...yardSide());
          panel().scrollTop = at;
          if (a >= 0) {
            const b = panel().querySelectorAll('button')[a];
            if (b) b.focus({ preventScroll: true });
          }
        } else if ((ui.tab === 'people' || ui.tab === 'roads') && !busy) {
          const all = () => [...$('yardMain').querySelectorAll('button')],
            a = all().indexOf(document.activeElement);
          render();
          if (a >= 0 && all()[a]) all()[a].focus({ preventScroll: true });
        } else if (ui.tab === 'sea' && !busy) {
          const a = [...panel().querySelectorAll('button')].indexOf(document.activeElement),
            at = panel().scrollTop;
          seaSide();
          panel().scrollTop = at;
          if (a >= 0) {
            const b = panel().querySelectorAll('button')[a];
            if (b) b.focus({ preventScroll: true });
          }
        }
      }
      ui.saveClock = (ui.saveClock || 0) + 1;
      if (ui.saveClock % 20 === 0 && ui.speed) save();
    }
    requestAnimationFrame(tick);
  };
  const build = () => {
    ['Стоять', 'Дни', 'Недели', 'Луны'].forEach((n, i) =>
      $('speeds').append(
        button(n, () => speed(i), {
          pressed: i === 0,
          title: [
            'Остановить время (пробел)',
            'Два дня в секунду (1)',
            'Почти две недели в секунду (2)',
            'Полторы луны в секунду (3)',
          ][i],
        })
      )
    );
    $('whyGo').addEventListener('click', () => {
      ui.tab = $('whyGo').dataset.tab;
      render();
    });
    document.addEventListener('keydown', e => {
      if (!ui.shown || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
      const digit = /^Digit[1-9]$/.test(e.code) ? +e.code.slice(5) : 0;
      if (!$('card').hidden) {
        const b = digit && $('card').querySelectorAll('.answer')[digit - 1];
        if (b && !b.disabled) b.click();
        return;
      }
      /* после нажатия на скорость пробел должен останавливать время, а не нажимать её ещё раз */
      const onBar = e.target.closest && e.target.closest('#speeds, #yardTabs');
      if (e.code === 'Space' && !onBar && /^(BUTTON|SUMMARY)$/.test(e.target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        speed(ui.speed ? 0 : ui.wasSpeed || 1);
      } else if (digit >= 1 && digit <= 3 && !$('speeds').hidden) speed(digit);
    });
    /* пока палец на кнопке, панель не перестраивается, иначе нажатие потеряется */
    document.addEventListener(
      'pointerdown',
      () => {
        ui.pressing = true;
      },
      true
    );
    for (const e of ['pointerup', 'pointercancel'])
      document.addEventListener(
        e,
        () =>
          setTimeout(() => {
            ui.pressing = false;
          }, 60),
        true
      );
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && ui.g) save();
    });
    window.addEventListener('pagehide', () => {
      if (ui.g) save();
    });
    /* шрифты приходят отдельно от страницы: неподвижные рисунки перечерчиваются, когда те загрузятся */
    if (document.fonts && document.fonts.addEventListener)
      document.fonts.addEventListener('loadingdone', () => {
        if (!ui.shown || !ui.g) return;
        if (ui.past) ui.past.shown = -1;
        if (ui.tab === 'past') render();
      });
    ui.still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  };
  const show = on => {
    ui.shown = on;
    $('game').hidden = !on;
    if (!on) {
      if (ui.g) save();
      return;
    }
    if (!ui.built) {
      ui.built = true;
      build();
      const g = load(store.get(SAVE));
      if (g) {
        ui.g = g;
        render();
      } else {
        ui.g = Yard.create(1);
        ui.g.guideOff = true; // пока партии нет, подсказывать нечего
        render();
        ui.g = null;
        intro(false);
      }
    }
    ui.last = performance.now();
    requestAnimationFrame(tick);
  };
  const pause = () => {
    if (!ui.speed) return;
    ui.wasSpeed = ui.speed;
    speed(0);
  };
  return { show, ui, render, begin, speed, pause, cellWords };
})();

/* ===== 19. Вход ===== */

const App = {
  sound(on) {
    const b = document.getElementById('soundOn'),
      ok = Sound.enable(on);
    b.setAttribute('aria-pressed', String(ok));
    b.textContent = ok ? 'Звук включён' : 'Звук выключен';
    document.getElementById('levels').hidden = !ok;
    Widgets.store.set('ark.sound', ok ? '1' : '0');
  },
  show(mode) {
    const from = App.mode === 'lab' ? 'lab' : Game.ui.tab;
    if (mode === 'guide' && App.mode === 'yard') Game.pause();
    if (mode === 'guide' && App.mode === 'guide') mode = App.back || 'yard';
    else if (mode === 'guide') App.back = App.mode;
    App.mode = mode;
    Sound.quiet();
    document.getElementById('toGuide').setAttribute('aria-pressed', String(mode === 'guide'));
    document.getElementById('toYard').setAttribute('aria-pressed', String(mode === 'yard'));
    document.getElementById('toLab').setAttribute('aria-pressed', String(mode === 'lab'));
    Game.show(mode === 'yard');
    Lab.show(mode === 'lab');
    Guide.show(mode === 'guide', from);
  },
  start() {
    const root = document.documentElement.style;
    root.setProperty('--grain-wet', Paint.grain(['20,18,15', '233,226,208'], 3));
    root.setProperty('--grain-dry', Paint.grain(['68,61,49', '233,226,208'], 9));
    if (/[?&]test\b/.test(location.search)) {
      document.body.replaceChildren(
        Widgets.el(
          'main',
          { id: 'test' },
          Widgets.el('h1', { textContent: 'Самопроверка' }),
          Widgets.el('p', { textContent: 'Считаю. Это займёт около минуты, страница в это время не отвечает.' })
        )
      );
      setTimeout(App.report, 60);
      return;
    }
    const $ = id => document.getElementById(id),
      levels = Widgets.store.get('ark.levels');
    let saved = {};
    try {
      saved = JSON.parse(levels || '{}') || {};
    } catch (e) {
      saved = {};
    }
    $('soundOn').addEventListener('click', () => App.sound(!Sound.st.on));
    $('toGuide').addEventListener('click', () => App.show('guide'));
    for (const k of ['work', 'water']) {
      const r = $('level-' + k);
      if (Number.isFinite(saved[k])) r.value = saved[k];
      Sound.level(k, r.value / 100);
      r.addEventListener('input', () => {
        Sound.level(k, r.value / 100);
        Widgets.store.set(
          'ark.levels',
          JSON.stringify({ work: +$('level-work').value, water: +$('level-water').value })
        );
      });
    }
    if (Widgets.store.get('ark.sound') === '1') {
      const wake = () => {
        document.removeEventListener('pointerdown', wake, true);
        if (!Sound.st.on && Widgets.store.get('ark.sound') === '1') App.sound(true);
      };
      $('soundOn').textContent = 'Звук включится';
      document.addEventListener('pointerdown', wake, true);
    }
    document.getElementById('toYard').addEventListener('click', () => App.show('yard'));
    document.getElementById('toLab').addEventListener('click', () => App.show('lab'));
    App.show(Design.decode(location.hash.slice(1)) ? 'lab' : 'yard');
  },
  report() {
    const { el } = Widgets,
      list = SelfTest.run(),
      good = list.filter(t => t.pass).length,
      table = el('table');
    for (const t of list)
      table.append(
        el(
          'tr',
          {},
          el('td', { textContent: t.pass ? '✓' : '✗' }),
          el('td', { textContent: t.name }),
          el('td', { textContent: t.got })
        )
      );
    document.body.replaceChildren(
      el('main', { id: 'test' }, el('h1', { textContent: 'Самопроверка: ' + good + ' из ' + list.length }), table)
    );
  },
};

App.start();
