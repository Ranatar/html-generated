/* ===== 13. Рисование ===== */

const Paint = (() => {
  const C = {
    pitch: '#14120f',
    clay: '#4b463d',
    deep: '#3a362f',
    groove: '#2c2923',
    scratch: '#e9e2d0',
    dim: '#c6bda8',
    ink: '#25211b',
    gopher: '#a9743d',
    pale: '#d0a468',
    dark: '#5d3d20',
    water: '#3f5a58',
    wet: '#8fc2bd',
    iron: '#7b3f2a',
    ironLight: '#f2b598',
  };
  const FONT = '"Alegreya Sans", sans-serif';
  const mix = (a, b, t) => {
    const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    return (
      'rgb(' + [0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * Units.clamp(t, 0, 1))).join(',') + ')'
    );
  };
  const fit = canvas => {
    const r = Math.min(2, window.devicePixelRatio || 1),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
      canvas.width = Math.round(w * r);
      canvas.height = Math.round(h * r);
    }
    const g = canvas.getContext('2d');
    g.setTransform(r, 0, 0, r, 0, 0);
    return { g, w, h };
  };
  const grain = (rgb, seed) => {
    const c = document.createElement('canvas');
    c.width = c.height = 220;
    const g = c.getContext('2d'),
      rnd = Rng.make(seed);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = 'rgba(' + rgb[i % 2] + ',' + (0.03 + rnd() * 0.07) + ')';
      const s = 0.5 + rnd() * 1.8;
      g.fillRect(rnd() * 220, rnd() * 220, s * (1 + rnd() * 2), s);
    }
    return 'url(' + c.toDataURL() + ')';
  };
  /* общая ось: корпус, силы и развёртка стоят друг под другом */
  const axis = (w, laneH, hulls) => {
    const L = Math.max(...hulls.map(h => h.L)),
      H = Math.max(...hulls.map(h => h.H));
    return Math.min((w * 0.82) / L, (laneH * 0.62) / (H + 2));
  };
  const elevation = (s, x) => {
    let v = 0;
    const ramp = Math.min(1, s.t / 8);
    for (const q of s.spec.waves) v += q.a * Math.cos(q.kx * x - q.w * s.t - q.e);
    return v * ramp;
  };
  const drop = (g, x, y, r) => {
    g.beginPath();
    g.moveTo(x, y - r * 1.5);
    g.bezierCurveTo(x + r * 1.3, y, x + r, y + r, x, y + r);
    g.bezierCurveTo(x - r, y + r, x - r * 1.3, y, x, y - r * 1.5);
    g.fill();
  };

  const hullShape = (s, k, X, yw, exag) => {
    const h = s.h,
      N = h.STRIPS,
      pt = new Float64Array(N + 1),
      xb = s.broken >= 0 ? ((s.broken + 0.5) / h.STATIONS) * h.L - h.L / 2 : 0;
    for (let i = 0; i <= N; i++) {
      const x = i * h.dx - h.L / 2;
      pt[i] =
        s.zk +
        x * s.trim +
        Units.clamp(s.bend[i] * exag, -h.H * 0.45, h.H * 0.45) -
        (s.broken >= 0 ? s.kink * Math.abs(x - xb) : 0);
    }
    const Y = (i, z) => yw - (pt[i] + z) * k,
      XX = i => X(i * h.dx - h.L / 2);
    const band = (g, z0, z1, a = 0, b = N) => {
      g.beginPath();
      for (let i = a; i <= b; i++) g.lineTo(XX(i), Y(i, z0));
      for (let i = b; i >= a; i--) g.lineTo(XX(i), Y(i, z1));
      g.closePath();
    };
    const line = (g, z, a = 0, b = N) => {
      g.beginPath();
      for (let i = a; i <= b; i++) g.lineTo(XX(i), Y(i, z));
    };
    return { Y, XX, band, line };
  };

  const planks = (g, s, sh, k) => {
    const h = s.h,
      N = h.STRIPS,
      R = h.ROWS,
      z0 = 0,
      step = h.H / 8;
    for (let r = 1; r < R; r++) {
      const beam = Math.max(3, Math.min(N, Math.round((N * 9) / h.L))),
        shift = ((r % (h.d.stagger + 1)) / (h.d.stagger + 1)) * beam;
      for (let a = -Math.round(shift); a < N; a += beam) {
        const i0 = Math.max(0, a),
          i1 = Math.min(N, a + beam);
        if (i1 <= i0) continue;
        const cell = Math.min(h.STATIONS - 1, Math.floor(((i0 + i1) / 2 / N) * h.STATIONS)) * R + r;
        g.fillStyle = mix(C.dark, C.gopher, (s.cells.timber[cell] - 0.72) * 3.4);
        sh.band(g, z0 + step * (r - 1), z0 + step * r, i0, i1);
        g.fill();
        if (k > 2) {
          g.strokeStyle = 'rgba(20,18,15,.55)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(sh.XX(i1), sh.Y(i1, step * (r - 1)));
          g.lineTo(sh.XX(i1), sh.Y(i1, step * r));
          g.stroke();
        }
      }
    }
    g.strokeStyle = C.pitch;
    g.lineWidth = Math.max(0.8, k * 0.12);
    for (let r = 0; r <= 8; r++) {
      sh.line(g, step * r);
      g.stroke();
    }
    /* мокрые швы: смоляная обводка, потом холодный свет */
    const per = N / h.STATIONS;
    for (let st = 0; st < h.STATIONS; st++)
      for (let r = 1; r < R; r++) {
        const id = st * R + r,
          wet = (s.cells.leak[id] * 3600) / ((h.seamRow * h.L) / h.STATIONS);
        if (wet < 0.004) continue;
        const a = Math.round(st * per),
          b = Math.round((st + 1) * per),
          z = step * (r - 0.5),
          t = Units.clamp(Math.log10(wet / 0.004) / 3, 0.15, 1);
        g.lineCap = 'round';
        g.strokeStyle = C.pitch;
        g.lineWidth = 3 + 2.5 * t;
        sh.line(g, z, a, b);
        g.stroke();
        g.strokeStyle = C.wet;
        g.globalAlpha = 0.45 + 0.55 * t;
        g.lineWidth = 1 + 2.5 * t;
        sh.line(g, z, a, b);
        g.stroke();
        g.globalAlpha = 1;
        g.lineCap = 'butt';
      }
  };

  const inside = (g, s, sh, k) => {
    const h = s.h,
      N = h.STRIPS,
      d = h.d,
      bot = h.tb,
      top = h.H - h.tr;
    sh.band(g, 0, h.H);
    g.fillStyle = '#1f1a14';
    g.fill();
    const deck = n => bot + ((top - bot) * n) / d.decks;
    const load = (a, b, z0, z1, color) => {
      sh.band(g, z0, z1, Math.round(a * N), Math.round(b * N));
      g.fillStyle = color;
      g.fill();
    };
    const cells = Math.max(6, Math.round(h.L / 8)),
      cargo = Units.clamp(d.cargo / (h.area * h.H * 0.12), 0, 1);
    if (d.ballast > 0) {
      const z = Math.min(deck(1) - bot, d.ballast / 1.8 / h.area) + bot;
      if (d.ballastAt === 'mid') load(0.32, 0.68, bot, Math.min(deck(1), bot + (z - bot) * 2.4), '#6d675c');
      else if (d.ballastAt === 'ends') {
        load(0.02, 0.22, bot, Math.min(deck(1), bot + (z - bot) * 2.2), '#6d675c');
        load(0.78, 0.98, bot, Math.min(deck(1), bot + (z - bot) * 2.2), '#6d675c');
      } else load(0.01, 0.99, bot, z, '#6d675c');
    }
    const rnd = Rng.make(d.seed + 5);
    for (let n = 0; n < d.decks; n++)
      for (let q = 0; q < cells; q++) {
        const share =
          d.cargoAt === 'low'
            ? 1 - (0.7 * n) / Math.max(1, d.decks - 1)
            : d.cargoAt === 'high'
              ? 0.3 + (0.7 * n) / Math.max(1, d.decks - 1)
              : 0.65;
        const v = rnd(),
          hh = (deck(n + 1) - deck(n)) * 0.8 * share * cargo * (0.5 + 0.6 * v);
        if (hh > 0.05 && v > 0.12)
          load(
            (q + 0.1) / cells,
            (q + 0.9) / cells,
            deck(n) + 0.05,
            deck(n) + hh,
            v > 0.6 ? '#a8894f' : v > 0.35 ? '#7d6a42' : '#5b4a37'
          );
      }
    if (d.tank > 0)
      for (const a of [0.2, 0.46, 0.72]) {
        const w = Units.clamp(d.tank / 3 / (1.8 * h.B * 0.6) / h.L, 0.015, 0.09),
          th = (deck(1) - bot) * 0.6;
        load(a, a + w, bot, bot + (th * d.fill) / 100, '#4f7774');
        sh.band(g, bot, bot + th, Math.round(a * N), Math.round((a + w) * N));
        g.strokeStyle = C.pale;
        g.lineWidth = 1;
        g.stroke();
      }
    const comps = s.flood.length;
    for (let c = 0; c < comps; c++) {
      const z = Math.min(top, bot + s.flood[c] / ((h.area / comps) * h.NET));
      if (z > bot + 0.03) {
        load(c / comps, (c + 1) / comps, bot, z, 'rgba(143,194,189,.62)');
      }
    }
    g.strokeStyle = C.gopher;
    g.lineWidth = Math.max(1, k * 0.12);
    for (let n = 1; n < d.decks; n++) {
      sh.line(g, deck(n));
      g.stroke();
    }
    const ribs = Math.min(150, Math.round(h.L / (d.frame * h.c)));
    if ((h.L / ribs) * k > 3) {
      g.strokeStyle = 'rgba(208,164,104,.28)';
      g.lineWidth = 1;
      for (let n = 1; n < ribs; n++) {
        const i = Math.round((n / ribs) * N);
        g.beginPath();
        g.moveTo(sh.XX(i), sh.Y(i, bot));
        g.lineTo(sh.XX(i), sh.Y(i, top));
        g.stroke();
      }
    }
    for (let c = 0; c <= comps; c++) {
      const i = Math.round((c / comps) * N);
      g.strokeStyle = C.pale;
      g.lineWidth = Math.max(1.5, k * 0.25);
      g.beginPath();
      g.moveTo(sh.XX(i), sh.Y(i, 0));
      g.lineTo(sh.XX(i), sh.Y(i, h.H));
      g.stroke();
    }
    g.fillStyle = C.gopher;
    sh.band(g, 0, Math.max(h.tb, 1.6 / k));
    g.fill();
    sh.band(g, h.H - Math.max(h.tr, 1.6 / k), h.H);
    g.fill();
  };

  const vessel = (g, s, k, X, yw, opt) => {
    const h = s.h,
      sh = hullShape(s, k, X, yw, opt.exag);
    if (opt.view === 'cut') inside(g, s, sh, k);
    else planks(g, s, sh, k);
    if (h.winH > 0) {
      g.fillStyle = C.pitch;
      sh.band(g, h.H - h.tr - h.winH, h.H - h.tr);
      g.fill();
      const n = Math.round(h.L / 3);
      g.fillStyle = C.gopher;
      for (let i = 0; i < n; i++)
        if ((i * 7919) % 100 >= h.d.open) {
          sh.band(
            g,
            h.H - h.tr - h.winH,
            h.H - h.tr,
            Math.round((i / n) * h.STRIPS),
            Math.round(((i + 1) / n) * h.STRIPS)
          );
          g.fill();
        }
    }
    sh.band(g, 0, h.H);
    g.strokeStyle = C.pitch;
    g.lineWidth = 1.5;
    g.stroke();
    if (s.broken >= 0) {
      const i = Math.round(((s.broken + 0.5) / h.STATIONS) * h.STRIPS),
        w = 2 + s.kink * 90;
      g.strokeStyle = C.pitch;
      g.lineWidth = w;
      g.beginPath();
      for (let n = 0; n <= 8; n++) g.lineTo(sh.XX(i) + (n % 2 ? 3 : -3), sh.Y(i, (h.H * n) / 8));
      g.stroke();
    }
    /* человек на крыше — единственная мера, которой верит глаз */
    const pi = Math.round(h.STRIPS * 0.62),
      px = sh.XX(pi),
      py = sh.Y(pi, h.H),
      m = 1.7 * k;
    if (!s.event && m > 3) {
      g.strokeStyle = C.scratch;
      g.fillStyle = C.scratch;
      g.lineWidth = Math.max(1, m * 0.16);
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px, py - m * 0.72);
      g.stroke();
      g.beginPath();
      g.arc(px, py - m * 0.86, m * 0.14, 0, 7);
      g.fill();
    }
    /* замысел: ровный корпус тонкой процарапанной линией */
    if (!s.event && opt.exag > 1) {
      const Z = (x, z) => yw - (s.zk + x * s.trim + z) * k,
        a = -h.L / 2;
      g.strokeStyle = 'rgba(233,226,208,.6)';
      g.lineWidth = 1;
      g.setLineDash([2, 5]);
      g.beginPath();
      g.moveTo(X(a), Z(a, 0));
      g.lineTo(X(a), Z(a, h.H));
      g.lineTo(X(-a), Z(-a, h.H));
      g.lineTo(X(-a), Z(-a, 0));
      g.closePath();
      g.stroke();
      g.setLineDash([]);
    }
    return sh;
  };

  const sea = (canvas, sims, opt) => {
    const { g, w, h: H } = fit(canvas),
      lanes = sims.length,
      laneH = H / lanes,
      k = axis(
        w,
        laneH,
        sims.map(s => s.h)
      );
    const storm = opt.rain === undefined ? sims[0].h.d.waveMode === 'storm' && sims[0].spec.H > 0 : opt.rain;
    g.clearRect(0, 0, w, H);
    sims.forEach((s, n) => {
      const y0 = n * laneH,
        yw = y0 + laneH * 0.64,
        X = x => w / 2 + x * k;
      g.save();
      g.beginPath();
      g.rect(0, y0, w, laneH);
      g.clip();
      const sky = g.createLinearGradient(0, y0, 0, yw);
      sky.addColorStop(0, storm ? '#1b1b19' : '#26241f');
      sky.addColorStop(1, storm ? '#3b403c' : '#716a58');
      g.fillStyle = sky;
      g.fillRect(0, y0, w, laneH);
      const front = new Path2D(),
        stepPx = 4;
      const surf = [];
      for (let px = -stepPx; px <= w + stepPx; px += stepPx) surf.push([px, yw - elevation(s, (px - w / 2) / k) * k]);
      g.fillStyle = opt.ground ? '#57503f' : '#2f4443';
      g.beginPath();
      g.moveTo(0, y0 + laneH);
      for (const [px, py] of surf) g.lineTo(px, py - 5 - 2 * Math.sin(px * 0.021 + s.t * 0.4));
      g.lineTo(w, y0 + laneH);
      g.fill();
      vessel(g, s, k, X, yw, opt);
      if (opt.ground) {
        const soil = g.createLinearGradient(0, yw, 0, y0 + laneH);
        soil.addColorStop(0, '#6b624e');
        soil.addColorStop(1, '#2c2923');
        g.fillStyle = soil;
        g.beginPath();
        g.moveTo(0, y0 + laneH);
        for (let px = 0; px <= w + 12; px += 12)
          g.lineTo(px, yw + 5 * Math.sin(px * 0.013) + 3 * Math.sin(px * 0.05) + 26 * Math.abs(px / w - 0.5) ** 2);
        g.lineTo(w, y0 + laneH);
        g.fill();
        g.restore();
        return;
      }
      front.moveTo(-stepPx, y0 + laneH);
      for (const [px, py] of surf) front.lineTo(px, py);
      front.lineTo(w + stepPx, y0 + laneH);
      front.closePath();
      const deep = g.createLinearGradient(0, yw, 0, y0 + laneH);
      deep.addColorStop(0, 'rgba(63,90,88,.42)');
      deep.addColorStop(1, 'rgba(20,28,28,.88)');
      g.fillStyle = deep;
      g.fill(front);
      g.strokeStyle = 'rgba(203,222,215,.75)';
      g.lineWidth = 1.3;
      g.beginPath();
      for (const [px, py] of surf) g.lineTo(px, py);
      g.stroke();
      if (storm) {
        g.strokeStyle = 'rgba(203,214,208,.16)';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < w / 7; i++) {
          const px = ((i * 97.3 + s.t * 60) % (w + 40)) - 20,
            py = y0 + ((i * 53.7 + s.t * 520) % (laneH * 0.62));
          g.moveTo(px, py);
          g.lineTo(px + 2, py + 13);
        }
        g.stroke();
      }
      if (lanes > 1) {
        g.font = '500 14px ' + FONT;
        g.textAlign = 'left';
        g.fillStyle = C.scratch;
        g.fillText(n ? 'Отложенный' : 'На табличке', 16, y0 + laneH - (w < 620 && n ? 52 : 14));
      }
      g.restore();
    });
    if (lanes > 1) {
      g.fillStyle = C.pitch;
      g.fillRect(0, laneH - 1, w, 2);
    }
    /* мерная верёвка */
    const s = sims[0],
      c = s.h.c,
      cub = [100, 50, 20, 10, 5].find(q => q * c * k < w * 0.3) || 5,
      len = cub * c * k,
      y = H - (w < 620 ? 54 : 16),
      x0 = lanes > 1 ? 120 : 16;
    g.strokeStyle = C.scratch;
    g.fillStyle = C.scratch;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x0 + len, y);
    for (let i = 0; i <= 5; i++) {
      g.moveTo(x0 + (len * i) / 5, y - 4);
      g.lineTo(x0 + (len * i) / 5, y + 4);
    }
    g.stroke();
    g.font = '500 14px ' + FONT;
    g.textAlign = 'left';
    g.fillText(cub + ' локтей, прогиб ×' + opt.exag, x0, y - 10);
    return k;
  };

  const forces = (canvas, s, k) => {
    const { g, w, h: H } = fit(canvas),
      h = s.h,
      N = h.STRIPS,
      X = i => w / 2 + (i * h.dx - h.L / 2) * k;
    g.clearRect(0, 0, w, H);
    g.font = '500 13px ' + FONT;
    const plot = (arr, env, unit, y0, hh, title, cap) => {
      let peak = 0;
      for (const v of env) peak = Math.max(peak, v);
      const top = Math.max(peak * 1.05, cap && cap < peak * 4 ? cap * 1.05 : 0, 1),
        ym = y0 + 18 + hh / 2,
        Y = v => ym - ((v / top) * hh) / 2;
      g.strokeStyle = 'rgba(233,226,208,.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(X(0), ym);
      g.lineTo(X(N), ym);
      g.stroke();
      g.fillStyle = 'rgba(233,226,208,.26)';
      g.beginPath();
      g.moveTo(X(0), ym);
      for (let i = 0; i <= N; i++) g.lineTo(X(i), Y(arr[i]));
      g.lineTo(X(N), ym);
      g.fill();
      g.strokeStyle = C.scratch;
      g.lineWidth = 1.5;
      g.beginPath();
      for (let i = 0; i <= N; i++) g.lineTo(X(i), Y(arr[i]));
      g.stroke();
      g.strokeStyle = 'rgba(233,226,208,.5)';
      g.lineWidth = 1;
      for (const q of [1, -1]) {
        g.beginPath();
        for (let i = 0; i <= N; i++) g.lineTo(X(i), Y(q * env[i]));
        g.stroke();
      }
      if (cap && cap <= top) {
        g.strokeStyle = C.ironLight;
        g.setLineDash([6, 4]);
        for (const q of [1, -1]) {
          g.beginPath();
          g.moveTo(X(0), Y(q * cap));
          g.lineTo(X(N), Y(q * cap));
          g.stroke();
        }
        g.setLineDash([]);
      }
      g.fillStyle = C.scratch;
      g.textAlign = 'left';
      g.fillText(title, 16, y0 + 12);
      const after = 16 + g.measureText(title).width + 12;
      g.textAlign = 'right';
      g.fillText(Units.fmt(peak / 1e6, peak < 1e7 ? 1 : 0) + ' ' + unit, w - 16, y0 + 12);
      if (cap) {
        g.fillStyle = C.ironLight;
        g.textAlign = 'left';
        g.fillText('швы держат ' + Units.fmt(cap / 1e6, cap < 1e7 ? 1 : 0), after, y0 + 12);
      }
    };
    plot(s.V, s.vEnv, 'МН', 2, 52, 'Сдвиг', s.cap);
    plot(s.M, s.mEnv, 'МН·м', 76, 52, 'Изгиб', 0);
  };

  /* развёртка: сверху левый борт, посередине днище, снизу правый */
  const LANES = [];
  for (let r = 8; r >= 0; r--) LANES.push([0, r]);
  for (let r = 0; r <= 8; r++) LANES.push([1, r]);
  /* один ряд чисел во времени: ось от нуля, подписаны край и последнее значение */
  const plot = (canvas, title, xs, ys, color, unit, d = 0) => {
    if (!canvas.isConnected) return;
    const { g, w, h: H } = fit(canvas),
      top = Math.max(1e-6, ...ys),
      low = Math.min(0, ...ys),
      x0 = 6,
      x1 = w - 46,
      y0 = 28,
      y1 = H - 22,
      X = v => x0 + ((v - xs[0]) / Math.max(1e-6, xs[xs.length - 1] - xs[0])) * (x1 - x0),
      Y = v => y1 - ((v - low) / (top - low)) * (y1 - y0);
    g.clearRect(0, 0, w, H);
    g.font = '500 14px ' + FONT;
    g.fillStyle = C.scratch;
    g.textAlign = 'left';
    g.fillText(title, x0, 14);
    g.strokeStyle = 'rgba(233,226,208,.3)';
    g.lineWidth = 1;
    for (const v of [0, top]) {
      g.beginPath();
      g.moveTo(x0, Y(v));
      g.lineTo(x1, Y(v));
      g.stroke();
    }
    g.fillStyle = C.dim;
    g.textAlign = 'left';
    g.fillText(Units.fmt(top, d), x1 + 5, Y(top) + 5);
    if (Y(0) - Y(top) > 14) g.fillText('0', x1 + 5, Y(0) + 5);
    g.fillText(unit + ' ' + Units.fmt(xs[0] < 1 ? 0 : xs[0]), x0, H - 6);
    g.textAlign = 'right';
    g.fillText(Units.fmt(xs[xs.length - 1]), x1, H - 6);
    g.strokeStyle = color;
    g.lineWidth = 1.8;
    g.lineJoin = 'round';
    g.beginPath();
    ys.forEach((v, i) => g.lineTo(X(xs[i]), Y(v)));
    g.stroke();
  };
  const skinBox = (canvas, s, k) => {
    const w = canvas.clientWidth,
      H = canvas.clientHeight,
      y0 = 20,
      rh = (H - y0 - 4) / LANES.length,
      x0 = w / 2 - (s.h.L * k) / 2,
      cw = (s.h.L * k) / s.h.STATIONS;
    return { w, H, y0, rh, x0, cw };
  };
  const cellId = (h, st, lane) => LANES[lane][0] * h.STATIONS * h.ROWS + st * h.ROWS + LANES[lane][1];
  const wetness = (s, id, r, st) => {
    const h = s.h,
      i = Math.floor(((st + 0.5) * h.STRIPS) / h.STATIONS),
      len = ((r ? h.seamRow : h.b[i] / 2 / h.PLANK) * h.L) / h.STATIONS;
    return (s.cells.leak[id] * 3600) / len; // м³/ч на метр шва
  };
  const skin = (canvas, s, k, pick, beat = 1) => {
    const { g } = fit(canvas),
      h = s.h,
      { w, y0, rh, x0, cw } = skinBox(canvas, s, k);
    g.clearRect(0, 0, w, canvas.clientHeight);
    g.font = '500 13px ' + FONT;
    g.fillStyle = C.scratch;
    g.textAlign = 'left';
    g.fillText('Обшивка плашмя', 16, 14);
    if (x0 > 78) {
      g.textAlign = 'right';
      g.fillStyle = C.dim;
      g.fillText('левый', x0 - 8, y0 + rh * 4.8);
      g.fillText('днище', x0 - 8, y0 + rh * 9.6);
      g.fillText('правый', x0 - 8, y0 + rh * 14);
    }
    g.fillStyle = C.pitch;
    g.fillRect(x0 - 1, y0 - 1, cw * h.STATIONS + 2, rh * LANES.length + 2);
    for (let st = 0; st < h.STATIONS; st++)
      for (let l = 0; l < LANES.length; l++) {
        const id = cellId(h, st, l),
          r = LANES[l][1],
          c = s.cells,
          x = x0 + st * cw,
          y = y0 + l * rh;
        g.fillStyle =
          c.pitch[id] < 0.5
            ? mix('#241c14', C.dark, c.pitch[id] * 2)
            : mix(C.dark, C.pale, Math.min(1, c.slip[id] / h.tol));
        g.fillRect(x + 0.5, y + 0.5, cw - 1, rh - 1);
        if (c.work[id] < (h.d.work / 100) * 0.6) {
          g.strokeStyle = C.scratch;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x + 2, y + rh - 1.5);
          g.lineTo(x + Math.min(cw - 2, rh + 2), y + 1.5);
          g.stroke();
        }
        const wet = wetness(s, id, r, st);
        if (wet > 0.004) {
          g.fillStyle = C.wet;
          if (wet > 0.05 && beat < 1) {
            g.globalAlpha = 0.28 * beat;
            g.fillRect(x + 0.5, y + 0.5, cw - 1, rh - 1);
            g.globalAlpha = 1;
          }
          drop(g, x + cw / 2, y + rh * 0.55, Math.min(rh * 0.38, 1.4 + Math.log10(wet / 0.004) * 1.2));
        }
      }
    if (s.lost && s.lost.length)
      for (const comp of s.lost) {
        const n = s.flood.length,
          a = x0 + (cw * h.STATIONS * comp) / n,
          w2 = (cw * h.STATIONS) / n;
        g.fillStyle = 'rgba(63,90,88,.62)';
        g.fillRect(a, y0, w2, rh * LANES.length);
        g.fillStyle = C.scratch;
        g.textAlign = 'center';
        g.fillText('отсек отдан', a + w2 / 2, y0 + rh * 9.6);
      }
    if (pick) {
      g.strokeStyle = C.scratch;
      g.lineWidth = 2;
      g.strokeRect(x0 + pick.st * cw, y0 + pick.lane * rh, cw, rh);
    }
  };

  const profile = (canvas, s) => {
    const { g, w, h: H } = fit(canvas),
      h = s.h,
      k = Math.min((w * 0.62) / h.B, (H * 0.6) / Math.max(h.H, h.B * 0.35)),
      cx = w / 2,
      yw = H * 0.58;
    g.fillStyle = '#4d493f';
    g.fillRect(0, 0, w, H);
    const slope = Math.tan(Units.clamp(s.heel || 0, -0.6, 0.6)),
      Y = px => yw - (px - cx) * slope;
    g.save();
    g.translate(cx, yw);
    g.rotate(-s.roll);
    const bx = (h.B * k) / 2,
      zk = -s.zk * k,
      hh = h.H * k,
      tb = Math.max(2, h.tb * k),
      ts = Math.max(2, h.ts * k),
      tr = Math.max(2, h.tr * k);
    g.fillStyle = '#1f1a14';
    g.fillRect(-bx, zk - hh, 2 * bx, hh);
    let mass = 0;
    for (const v of s.flood) mass += v;
    const lay = Math.min(hh - tb - tr, (mass / (h.area * h.NET)) * k);
    if (lay > 1) {
      g.save();
      g.beginPath();
      g.rect(-bx, zk - hh, 2 * bx, hh - tb);
      g.clip();
      g.translate(0, zk - tb - lay);
      g.rotate(Units.clamp(s.roll, -0.5, 0.5));
      g.fillStyle = 'rgba(143,194,189,.6)';
      g.fillRect(-2 * bx, 0, 4 * bx, 4 * hh);
      g.restore();
    }
    g.fillStyle = C.gopher;
    g.fillRect(-bx, zk - tb, 2 * bx, tb);
    g.fillRect(-bx, zk - hh, 2 * bx, tr);
    g.fillRect(-bx, zk - hh, ts, hh);
    g.fillRect(bx - ts, zk - hh, ts, hh);
    for (let i = 1; i <= h.d.inner; i++) g.fillRect(-bx + (2 * bx * i) / (h.d.inner + 1) - ts / 2, zk - hh, ts, hh);
    g.strokeStyle = C.pale;
    g.lineWidth = 1;
    for (let n = 1; n < h.d.decks; n++) {
      const y = zk - tb - ((hh - tb - tr) * n) / h.d.decks;
      g.beginPath();
      g.moveTo(-bx, y);
      g.lineTo(bx, y);
      g.stroke();
    }
    if (h.winH > 0) {
      g.fillStyle = C.pitch;
      const q = Math.max(2, h.winH * k);
      g.fillRect(-bx - 1, zk - hh + tr, ts + 2, q);
      g.fillRect(bx - ts - 1, zk - hh + tr, ts + 2, q);
    }
    g.fillStyle = C.scratch;
    g.beginPath();
    g.arc(0, zk - h.kg * k, 3.5, 0, 7);
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(63,90,88,.55)';
    g.beginPath();
    g.moveTo(0, Y(0));
    g.lineTo(w, Y(w));
    g.lineTo(w, H);
    g.lineTo(0, H);
    g.fill();
    g.strokeStyle = '#cbded7';
    g.beginPath();
    g.moveTo(0, Y(0));
    g.lineTo(w, Y(w));
    g.stroke();
    g.fillStyle = C.scratch;
    g.font = '500 13px ' + FONT;
    g.textAlign = 'left';
    g.fillText('крен ' + Units.fmt((Math.abs(s.roll) * 180) / Math.PI, 1) + '°', 9, 17);
  };

  const arm = (canvas, s) => {
    const { g, w, h: H } = fit(canvas),
      x0 = 6,
      x1 = w - 6,
      X = a => x0 + ((x1 - x0) * a) / 90;
    let hi = 0.01,
      lo = 0;
    for (const v of s.gz) {
      hi = Math.max(hi, v);
      lo = Math.min(lo, v);
    }
    lo = Math.max(lo, -hi);
    const Y = v => 24 + ((H - 44) * (hi - v)) / (hi - lo);
    g.clearRect(0, 0, w, H);
    g.font = '500 13px ' + FONT;
    g.fillStyle = C.ink;
    g.textAlign = 'left';
    g.fillText('Плечо, которое возвращает, м', x0, 13);
    g.strokeStyle = 'rgba(37,33,27,.4)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x0, Y(0));
    g.lineTo(x1, Y(0));
    g.stroke();
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
    g.beginPath();
    g.save();
    g.rect(0, 16, w, H - 30);
    g.clip();
    g.beginPath();
    for (let i = 0; i <= 30; i++) g.lineTo(X(i * 3), Y(s.gz[i]));
    g.stroke();
    g.restore();
    const a = Math.min(90, (Math.abs(s.roll) * 180) / Math.PI),
      i = Math.min(29, Math.floor(a / 3)),
      v = s.gz[i] + (s.gz[i + 1] - s.gz[i]) * (a / 3 - i);
    g.fillStyle = C.iron;
    g.beginPath();
    g.arc(X(a), Units.clamp(Y(v), 18, H - 18), 4.5, 0, 7);
    g.fill();
    g.fillStyle = C.ink;
    for (const q of [0, 30, 60, 90]) {
      g.textAlign = q === 0 ? 'left' : q === 90 ? 'right' : 'center';
      g.fillText(q + '°', X(q), H - 3);
    }
    g.textAlign = 'right';
    g.fillText(Units.fmt(hi, 1), x1, 13);
  };
  return { plot, C, FONT, mix, fit, sea, forces, skin, skinBox, profile, arm, grain, LANES, cellId, wetness };
})();

/* ===== 14. Слова ===== */

const Words = (() => {
  const f = Units.fmt,
    pl = Units.plural;
  const joints = {
    peg: ['шип', 'шипа', 'шипов'],
    nail: ['гвоздь', 'гвоздя', 'гвоздей'],
    key: ['шпонка', 'шпонки', 'шпонок'],
    mixed: ['соединение', 'соединения', 'соединений'],
    sewn: ['стежок', 'стежка', 'стежков'],
  };
  const count = (n, kind) => n + ' ' + pl(n, ...joints[kind]);
  const span = sec => {
    const h = Math.floor(sec / 3600),
      d = Math.floor(h / 24);
    return d
      ? d + ' ' + pl(d, 'сутки', 'суток', 'суток') + ' ' + (h % 24) + ' ч'
      : h + ' ч ' + (Math.floor(sec / 60) % 60) + ' мин';
  };
  const remedy = (h, stat) => {
    const need = stat.need;
    if (need <= 20 && need > h.d.per) return 'Нужно ' + count(need, h.d.joint) + ' на локоть, стоит ' + h.d.per + '.';
    if (need <= h.d.per)
      return 'По счёту соединений хватает, подводят отдельные места: прибавь чистоты работы или запаса.';
    if (h.d.joint === 'peg' || h.d.joint === 'nail') return 'Сколько их ни ставь, не удержат. Попробуй шпонки.';
    if (h.d.inner < 2) return 'Числом не взять: раздели сдвиг, поставь внутри продольные стены.';
    if (h.d.cloth === 'no') return 'Положи под смолу ткань: такой шов терпит вдвое больше.';
    return 'Нужны толще борта, диагонали или волна поменьше.';
  };
  const verdict = (s, stat) => {
    const h = s.h,
      d = h.d,
      leak = s.leakIn,
      t = s.t;
    if (stat.still.sinks) return ['Не всплыл.', 'Груз тяжелее воды, которую корпус может вытеснить.'];
    if (s.event === 'capsized')
      return [
        'Опрокинулся.',
        stat.still.gm < 0
          ? 'Тяжёлое стоит слишком высоко: корпус не держится прямо и на тихой воде.'
          : 'Качка попала в лад с волной или вода в трюме ушла на один борт.',
      ];
    if (s.event === 'broken')
      return [
        'Корпус разошёлся.',
        'Сечение ' +
          (s.broken + 1) +
          ' из ' +
          h.STATIONS +
          '. Пояса сдвинулись так, что соединения вышли из гнёзд. ' +
          remedy(h, stat),
      ];
    if (s.event === 'sunk') return ['Затонул.', 'Вода приходила быстрее, чем её черпали, и дошла до крыши.'];
    if (stat.still.gm < 0)
      return ['Не стоит прямо.', 'Тяжёлое слишком высоко. Перенеси груз вниз или прибавь балласта.'];
    if (t < 9) return ['Спущен на воду.', 'Волна расходится.'];
    if (leak > d.bail && leak > 0.5)
      return [
        'Не вычерпать.',
        'Приходит ' + f(leak, leak < 10 ? 1 : 0) + ' м³ в час, черпают ' + f(d.bail) + '. ' + remedy(h, stat),
      ];
    if (s.slipMax > h.tol * 1.1 && leak < Math.max(0.5, d.bail * 0.1))
      return [
        'Швы ползут.',
        'Пояса ходят на ' +
          f(s.slipMax, 1) +
          ' мм, смола терпит ' +
          f(h.tol, 1) +
          '. Пока сухо, но она рвётся. ' +
          remedy(h, stat),
      ];
    if (leak >= Math.max(0.5, d.bail * 0.1))
      return [
        'Держится на вёдрах.',
        'Приходит ' + f(leak, 1) + ' м³ в час, и это успевают вычерпать. ' + (s.slipMax > h.tol ? remedy(h, stat) : ''),
      ];
    if (s.acc > 0.25)
      return [
        'Сухо, но людей и зверей швыряет.',
        'Рывки до ' +
          f(s.acc, 2) +
          ' g. ' +
          (h.d.form === 'box' && stat.still.gm > 6
            ? 'Корпус слишком лёгок и встаёт резко: прибавь балласта.'
            : 'Волна бьёт в лад с качкой.'),
      ];
    return [
      'Сухо.',
      'Запас по сдвигу — в ' +
        f(stat.cap / Math.max(1, stat.env.vMax), 1) +
        ' раза. ' +
        (stat.cap > 3 * stat.env.vMax ? 'Больше, чем нужно этой волне.' : ''),
    ];
  };

  /* строка: ключ, подпись, значение, тревога, откуда взялось */
  const READS = [
    [
      'leak',
      'Вода приходит',
      s => f(s.leakIn, s.leakIn < 10 ? 1 : 0) + ' м³/ч',
      s => s.leakIn > s.h.d.bail,
      s =>
        'Сумма по всем швам ниже воды. Через узкую щель вода идёт как куб её ширины: щель вдвое шире пьёт в восемь раз больше. Вычерпывают ' +
        f(s.h.d.bail) +
        ' м³/ч; восемь человек по восемь часов дают около шести.',
    ],
    [
      'hold',
      'Воды в трюме',
      s => f(Sim.floodMass(s) / 1000) + ' т',
      s => Sim.floodMass(s) > s.h.mass * 0.1,
      s => 'Пришло ' + f(s.taken) + ' м³, вычерпано ' + f(s.bailed) + ' м³. Отсеков: ' + s.flood.length + '.',
    ],
    [
      'slip',
      'Пояса ползут на',
      s => f(s.slipMax, 2) + ' мм',
      s => s.slipMax > s.h.tol,
      (s, a) =>
        'Смола терпит ' +
        f(s.h.tol, 2) +
        ' мм. По счёту на такой волне худшее соединение несёт ' +
        f(a.worst.force / 1000, 1) +
        ' кН и уступает на ' +
        f(a.worst.slip, 2) +
        ' мм. ' +
        (a.need <= 60
          ? 'Чтобы смола терпела, нужно ' + count(a.need, s.h.d.joint) + ' на локоть.'
          : 'Числом соединений этого не исправить.'),
    ],
    [
      'sigma',
      'Напряжение в брусе',
      s => f(s.sigma / 1e6, 1) + ' МПа',
      s => s.sigma > 8e6,
      s =>
        'Изгибающий момент, делённый на момент сопротивления. Дерево вдоль волокон держит в работе 8–10 МПа (допущение). Стыки вразбежку на ' +
        s.h.d.stagger +
        ' ' +
        pl(s.h.d.stagger, 'ряд', 'ряда', 'рядов') +
        ' оставляют целыми ' +
        f(s.h.butt * 100) +
        ' % сечения.',
    ],
    [
      'acc',
      'Рывок на борту',
      s => f(s.acc, 2) + ' g',
      s => s.acc > 0.25,
      (s, a) =>
        'Складывается из подъёма, килевой и бортовой качки. Свой период бортовой качки — ' +
        f(a.still.period, 1) +
        ' с. Чем лёгче и шире корпус, тем резче он встаёт.',
    ],
    [
      'draft',
      'Осадка',
      s => f(Units.clamp(-s.zk, 0, 999), 2) + ' м',
      (s, a) => a.still.sinks,
      s =>
        'Масса ' +
        f(s.h.mass / 1000) +
        ' т: ' +
        s.h.loads
          .filter(l => l.m > 0)
          .map(l => l.name + ' ' + f(l.m / 1000))
          .join(', ') +
        '. Делим на плотность воды и площадь ' +
        f(s.h.area) +
        ' м².',
    ],
    [
      'gm',
      'Остойчивость',
      (s, a) => f(a.still.gm, 1) + ' м',
      (s, a) => a.still.gm < 0.5,
      (s, a) =>
        'Метацентрическая высота. Половина осадки ' +
        f(a.still.T / 2, 1) +
        ', плюс ' +
        f(a.still.bm, 1) +
        ' от ширины, минус высота центра тяжести ' +
        f(s.h.kg, 1) +
        (a.still.slosh > 0.05 ? ', минус ' + f(a.still.slosh, 1) + ' за плещущую воду в ларях' : '') +
        '. Много — не всегда хорошо: корпус дёргается.',
    ],
    [
      'lift',
      'Всплытие с клетей',
      (s, a) => (s.h.d.lift === 'yes' ? 'ровное' : f(a.lift.slip, 2) + ' мм'),
      (s, a) => s.h.d.lift === 'no' && a.lift.slip > s.h.tol,
      (s, a) =>
        s.h.d.lift === 'yes'
          ? 'Взято на веру. Сними это внизу страницы и увидишь счёт для площадки с уклоном полпроцента.'
          : 'Корма уже на плаву, а нос ещё лежит и несёт ' +
            f(a.lift.react / Units.g / 1000) +
            ' т. Пояса сдвинутся на ' +
            f(a.lift.slip, 2) +
            ' мм, смола терпит ' +
            f(s.h.tol, 2) +
            '.',
    ],
    [
      'heat',
      'Внутри теплее на',
      (s, a) => (a.heat === null ? 'воздух стоит' : s.h.d.units ? f(a.heat) + ' °C' : 'зверей нет'),
      (s, a) => a.heat === null || a.heat > 20,
      (s, a) =>
        a.heat === null
          ? 'Окно закрыто или его нет: тёплому воздуху некуда уйти.'
          : 'Безветрие. ' +
            f(s.h.d.units) +
            ' овечьих единиц греют на ' +
            f(s.h.d.units / 10) +
            ' кВт, тепло уходит только через открытую часть окна.',
    ],
  ];
  const COSTS = [
    [
      'wood',
      'Дерево',
      s => f(s.h.volume) + ' м³',
      null,
      s =>
        f(s.h.supply.trees) +
        ' деревьев, ' +
        f(s.h.supply.beams) +
        ' брусьев: одно дерево даёт четыре бруса, около двух кубометров. Борта ' +
        f(s.h.wood.side) +
        ', днище ' +
        f(s.h.wood.bottom) +
        ', крыша ' +
        f(s.h.wood.roof) +
        ', внутренние стены ' +
        f(s.h.wood.inner) +
        ', шпангоуты ' +
        f(s.h.wood.frames) +
        ', ярусы и переборки ' +
        f(s.h.wood.decks + s.h.wood.bulk) +
        ' м³.',
    ],
    [
      'pitch',
      'Смола',
      s => f(s.h.supply.pitch) + ' т',
      null,
      s =>
        f(s.h.supply.pitch / 0.08) +
        ' ослиных вьюков по 80 кг. Слой 5 мм на ' +
        f(s.h.skin) +
        ' м² поверхности, слоёв: ' +
        s.h.layers +
        '.',
    ],
    [
      'iron',
      'Железо',
      s => f(s.h.supply.iron) + ' т',
      null,
      () => 'Гвозди и железные диагонали. Пилы и скобы не считаны.',
    ],
    [
      'pins',
      'Соединений',
      s => f(s.h.connectors),
      null,
      s =>
        'По ' +
        s.h.d.per +
        ' на локоть каждого шва. Тесно поставленные мешают друг другу: в полную силу работает ' +
        f((s.h.pegs / s.h.perM) * 100) +
        ' %.',
    ],
    [
      'labour',
      'Труд шестидесяти человек',
      s => {
        const y = s.h.supply.labour / 60 / 250;
        return y < 1
          ? f(y * 250) + ' дней'
          : y < 10
            ? f(y, 1) + ' года'
            : f(y) + ' ' + pl(Math.round(y), 'год', 'года', 'лет');
      },
      null,
      s =>
        f(s.h.supply.labour) +
        ' человеко-дней при 250 рабочих днях в году. Одиннадцать дней на кубометр дерева, остальное — гнёзда и смола (допущение). Подвоз не считан.',
    ],
  ];
  const cell = (s, pick) => {
    const h = s.h,
      id = Paint.cellId(h, pick.st, pick.lane),
      [side, r] = Paint.LANES[pick.lane],
      c = s.cells;
    const where =
      (r
        ? (side ? 'Правый' : 'Левый') + ' борт, ' + r + '-й пояс снизу'
        : 'Днище, ' + (side ? 'правая' : 'левая') + ' половина') +
      ', сечение ' +
      (pick.st + 1);
    const leak = c.leak[id] * 3600;
    return (
      where +
      '. Дерево ' +
      (c.timber[id] > 0.93 ? 'плотное' : c.timber[id] > 0.86 ? 'среднее' : 'рыхлое') +
      ', работа ' +
      (c.work[id] < (h.d.work / 100) * 0.6 ? 'с браком' : c.work[id] > 0.9 ? 'чистая' : 'обычная') +
      '. Ползёт на ' +
      f(c.slip[id], 2) +
      ' мм, смолы цело ' +
      f(c.pitch[id] * 100) +
      ' %, щель ' +
      f(c.gap[id], 2) +
      ' мм, ' +
      (leak > 0.0005 ? 'пьёт ' + (leak < 0.1 ? f(leak * 1000, 1) + ' л/ч.' : f(leak, 1) + ' м³/ч.') : 'сухо.')
    );
  };
  return { verdict, READS, COSTS, cell, span, count };
})();

/* ===== 15. Общие элементы управления ===== */

const Widgets = (() => {
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const setText = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  const ICONS = {
    peg: 'M2 6H32M2 14H32M12 2V18M15 2V18M12 2H15M12 18H15',
    nail: 'M2 6H32M2 14H32M16 3V17L17 18L18 17V3M13 3H21',
    key: 'M2 10H11V6H23V10H32M11 10V14H23V10',
    mixed: 'M2 10H7V6H17V10H32M7 10V14H17V10M25 3V17M22 3H28',
    sewn: 'M2 10H32M5 15L10 5M12 15L17 5M19 15L24 5M26 15L31 5',
  };
  /* control(параметр, реестр, как узнать значения, что сделать при смене) */
  const picker = (p, reg, get, set) => {
    const box = el('fieldset', { className: 'choice' }, el('legend', { textContent: p.label })),
      row = el('div', { className: 'picks' }),
      buttons = {};
    for (const [name, o] of Object.entries(p.options)) {
      const b = el('button', { type: 'button', className: 'pick' });
      if (p.key === 'joint')
        b.innerHTML = '<svg viewBox="0 0 34 20" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>';
      b.append(o.name || o);
      b.addEventListener('click', () => set({ [p.key]: name }));
      buttons[name] = b;
      row.append(b);
    }
    box.append(row);
    reg[p.key] = { box, buttons };
    return box;
  };
  const slider = (p, reg, get, set, prefix = 'p-') => {
    const unit = el('span'),
      id = prefix + p.key;
    const number = el('input', { type: 'number', min: p.min, max: p.max, step: p.step, id }),
      range = el('input', { type: 'range', min: p.min, max: p.max, step: p.step });
    range.setAttribute('aria-label', p.full || p.label);
    range.addEventListener('input', () => set({ [p.key]: +range.value }));
    number.addEventListener('change', () => {
      set({ [p.key]: number.value === '' ? get()[p.key] : +number.value });
      number.value = +get()[p.key].toFixed(1);
    });
    const box = el(
      'div',
      { className: 'param' },
      el('label', { htmlFor: id, textContent: p.label }),
      el('span', { className: 'amount' }, number, ' ', unit),
      range
    );
    reg[p.key] = { box, range, number, unit, forms: p.unit };
    return box;
  };
  const control = (p, reg, get, set, prefix) =>
    p.options ? picker(p, reg, get, set) : slider(p, reg, get, set, prefix);
  const sync = (reg, design) => {
    for (const [key, c] of Object.entries(reg)) {
      const v = design[key];
      if (c.buttons)
        for (const [name, b] of Object.entries(c.buttons)) b.setAttribute('aria-pressed', String(name === v));
      else {
        c.range.value = v;
        if (document.activeElement !== c.number) c.number.value = +v.toFixed(1);
        setText(c.unit, Array.isArray(c.forms) ? Units.plural(v, ...c.forms) : c.forms);
      }
    }
  };
  const store = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
        return true;
      } catch (e) {
        return false;
      }
    },
    drop(k) {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        /* хранилища нет */
      }
    },
  };
  return { el, setText, control, sync, store };
})();

/* ===== 16. Лаборатория ===== */

const Lab = (() => {
  const $ = id => document.getElementById(id);
  const { el, setText, store } = Widgets;
  const TRIALS = [
    ['Тихая вода', () => ({ waveH: 0 })],
    ['Зыбь во всю длину', h => ({ waveMode: 'swell', waveL: h.L, waveH: Math.min(5, h.L / 25), waveDir: 0 })],
    ['Короткая толчея', h => ({ waveMode: 'storm', waveL: h.L / 3, waveH: Math.min(3, h.L / 40), waveDir: 30 })],
    [
      'Зыбь в борт',
      h => ({ waveMode: 'swell', waveL: Math.max(60, h.B * 5), waveH: Math.min(4, h.B / 5), waveDir: 90 }),
    ],
    ['Большой шторм', h => ({ waveMode: 'storm', waveL: h.L, waveH: Math.min(8, h.L / 14), waveDir: 15 })],
  ];
  const RATES = [60, 360, 1800];
  const SEA_ONLY = new Set(['waveMode', 'waveH', 'waveL', 'waveDir', 'bail', 'door', 'lift', 'units']);
  const st = {
    design: null,
    sim: null,
    stat: null,
    kept: null,
    view: 'side',
    exag: 25,
    rate: 360,
    paused: false,
    pick: null,
    k: 1,
    last: 0,
    texts: 0,
    controls: {},
    preset: 'genesis',
    lastVerdict: '',
  };

  const study = h => {
    const env = Hydro.envelope(h),
      d = h.d;
    const A = d.window > 0 ? (h.winH * 2 * (h.L + h.B) * d.open) / 100 : 0;
    const heat =
      d.units === 0
        ? 0
        : A > 0
          ? ((d.units * 100) / (((1200 * 0.6 * A) / 3) * Math.sqrt((Units.g * h.winH) / 290))) ** (2 / 3)
          : null;
    return {
      env,
      worst: Seams.worst(h, env.V),
      need: Seams.needed(h, env.V),
      cap: Seams.capacity(h),
      still: Hydro.still(h),
      lift: Hydro.liftOff(h),
      heat,
    };
  };
  const launch = design => {
    const h = Hull.build(design),
      sim = Sim.create(h),
      stat = study(h);
    sim.cap = stat.cap;
    return { sim, stat };
  };
  const relaunch = () => {
    Object.assign(st, launch(st.design));
    if (st.kept) st.kept = { ...launch({ ...st.kept.design, ...seaOf(st.design) }), design: st.kept.design };
    st.texts = 0;
  };
  const seaOf = d => ({ waveMode: d.waveMode, waveH: d.waveH, waveL: d.waveL, waveDir: d.waveDir, seed: d.seed });
  const reseas = () => {
    for (const run of [st, st.kept])
      if (run) {
        const h = run.sim.h;
        Object.assign(h.d, run === st ? st.design : seaOf(st.design));
        run.sim.spec = Hydro.spectrum(h.d);
        run.stat = study(h);
        run.sim.cap = run.stat.cap;
      }
    st.texts = 0;
  };
  let hashTimer = 0;
  const remember = () => {
    clearTimeout(hashTimer);
    hashTimer = setTimeout(() => {
      try {
        history.replaceState(null, '', '#' + Design.encode(st.design));
      } catch (e) {
        /* с диска может быть запрещено */
      }
    }, 300);
  };

  const change = (patch, preset = null) => {
    const seaOnly = Object.keys(patch).every(k => SEA_ONLY.has(k));
    st.design = Design.normalize({ ...st.design, ...patch });
    if (preset || !seaOnly) st.preset = preset;
    sync();
    if (seaOnly) reseas();
    else relaunch();
    remember();
  };
  const sync = () => {
    Widgets.sync(st.controls, st.design);
    for (const b of $('presets').children) b.setAttribute('aria-pressed', String(b.dataset.id === st.preset));
    const beam = st.controls.beam;
    beam.range.disabled = beam.number.disabled = st.design.form === 'round';
  };
  const control = p => Widgets.control(p, st.controls, () => st.design, change);

  /* три задания для первого раза: увидеть поломку, починить, удешевить */
  const strength = () => {
    if (st.strongFor !== st.sim.h) {
      st.strongFor = st.sim.h;
      st.strong = Yard.holds(st.sim.h);
    }
    return st.strong;
  };
  const sameSize = d => d.form === 'box' && d.length === 300 && d.beam === 50 && d.height === 30;
  const FIRSTWOOD = Hull.build(Design.preset('genesis')).volume;
  const m = v => Units.fmt(v, 1);
  const DRILLS = [
    {
      name: 'Посмотри, как он сдаёт',
      text: 'Это ковчег по первому счёту: доски на шипах, внутри пусто. Волна пять метров. Подожди и прочти справа, что случилось.',
      done: s => s.event === 'broken' || s.event === 'sunk',
      now: s => 'На воде ' + Words.span(s.slow) + '.',
      hint: 'Кнопка «Износ» под рисунком ускоряет время. Если корпус держится, выбери наверху «Ковчег Бытия».',
    },
    {
      name: 'Сделай, чтобы он выдержал',
      text: 'Тот же размер, та же волна в пять метров. Меняй швы и то, что внутри.',
      done: (s, d) => sameSize(d) && strength() >= 5,
      now: (s, d) =>
        sameSize(d) ? 'Сейчас швы терпят ' + m(strength()) + ' м из 5.' : 'Верни размер: 300, 50 и 30 локтей.',
      hint: 'Шпонки вместо шипов, две-три продольные стены, ткань под смолой. Потом прибавляй соединений.',
    },
    {
      name: 'Теперь дешевле',
      text: 'Пусть терпит те же пять метров, но дерева уйдёт не больше, чем на первый корпус.',
      done: (s, d) => sameSize(d) && strength() >= 5 && s.h.volume <= FIRSTWOOD,
      now: (s, d) =>
        sameSize(d)
          ? 'Терпит ' +
            m(strength()) +
            ' м из 5. Дерева ' +
            Units.fmt(s.h.volume) +
            ' м³, можно ' +
            Units.fmt(FIRSTWOOD) +
            '.'
          : 'Верни размер: 300, 50 и 30 локтей.',
      hint: 'Толщина почти не помогает против сдвига, а дерева берёт больше всего. Попробуй железные диагонали.',
    },
  ];
  const drill = () => {
    const box = $('drill'),
      n = st.drill;
    if (n < 0) {
      if (st.drillShown !== -1) {
        st.drillShown = -1;
        box.className = 'off';
        box.replaceChildren(
          Widgets.el('button', {
            type: 'button',
            className: 'plain',
            textContent: 'Показать задания',
            onclick: () => step(0),
          })
        );
      }
      return;
    }
    const q = DRILLS[n];
    if (st.drillShown !== n) {
      st.drillShown = n;
      box.className = '';
      const quit = Widgets.el('button', {
        type: 'button',
        className: 'plain',
        textContent: q ? 'Без заданий' : 'Закрыть',
        onclick: () => step(-1),
      });
      if (!q)
        box.replaceChildren(
          Widgets.el('h2', { textContent: 'Все три сделаны' }),
          Widgets.el('p', {
            textContent: 'Запомни этот счёт: на стройке пригодится. Дальше испытывай что хочешь, хоть куб Гильгамеша.',
          }),
          quit
        );
      else
        box.replaceChildren(
          Widgets.el('h2', { textContent: 'Задание ' + (n + 1) + ' из ' + DRILLS.length + '. ' + q.name }),
          Widgets.el('p', { textContent: q.text }),
          Widgets.el('p', { id: 'drillNow' }),
          Widgets.el(
            'details',
            {},
            Widgets.el('summary', { textContent: 'Подсказка' }),
            Widgets.el('p', { textContent: q.hint })
          ),
          quit
        );
    }
    if (!q) return;
    setText($('drillNow'), q.now(st.sim, st.design));
    if (q.done(st.sim, st.design)) step(n + 1);
  };
  const step = n => {
    st.drill = n;
    Widgets.store.set('ark.drill', String(n));
    drill();
  };

  const reads = (host, rows) =>
    rows.map(([key, label, value, alarm, why]) => {
      const val = el('span', { className: 'val' }),
        note = el('p', { className: 'why' });
      const box = el('details', {}, el('summary', {}, el('span', { textContent: label }), val), note);
      box.addEventListener('toggle', () => {
        st.texts = 0;
      });
      host.append(box);
      return { box, val, note, value, alarm, why };
    });
  const refresh = () => {
    const s = st.sim,
      [head, body] = Words.verdict(s, st.stat),
      key = head + body.replace(/[\d,]+/g, '');
    if (key !== st.lastVerdict || st.texts % 4 === 0) {
      $('verdict').replaceChildren(el('b', { textContent: head }), ' ' + body);
      st.lastVerdict = key;
    }
    setText($('clock'), 'На воде ' + Words.span(s.slow) + (s.spec.limited ? '. Волна круче не бывает: ломается.' : ''));
    drill();
    for (const r of st.rows) {
      const text = r.value(s, st.stat),
        other = st.kept ? r.value(st.kept.sim, st.kept.stat) : '';
      if (r.shown !== text + '|' + other) {
        r.shown = text + '|' + other;
        r.val.replaceChildren(text);
        if (other) r.val.append(el('span', { textContent: other }));
      }
      if (r.alarm) r.box.classList.toggle('bad', !!r.alarm(s, st.stat));
      if (r.box.open) setText(r.note, r.why(s, st.stat));
    }
    setText(
      $('cellNote'),
      st.pick ? Words.cell(s, st.pick) : 'Тронь пояс, чтобы узнать, что с ним: дерево, работа, смола, щель.'
    );
    const p =
      Design.PRESETS.find(q => q.id === st.preset) ||
      (st.preset === 'book'
        ? { note: 'Корпус, который ты построил в хронике, — каким он был на табличке, без ошибок артелей.' }
        : null);
    setText(
      $('seaNote'),
      p
        ? p.note
        : 'Свой корпус: ' +
            [st.design.length, st.design.beam, st.design.height].join('\u00a0×\u00a0') +
            ' ' +
            Units.plural(st.design.height, 'локоть', 'локтя', 'локтей') +
            '.'
    );
  };

  const draw = () => {
    const sims = st.kept ? [st.sim, st.kept.sim] : [st.sim];
    st.k = Paint.sea($('sea'), sims, { view: st.view, exag: st.exag });
    Paint.forces($('forces'), st.sim, st.k);
    Paint.skin($('skin'), st.sim, st.k, st.pick);
    Paint.profile($('profile'), st.sim);
    Paint.arm($('arm'), st.sim);
  };
  const tick = now => {
    if (!st.shown) return;
    const gap = Math.min(0.05, (now - st.last) / 1000 || 0);
    st.last = now;
    if (!st.paused) {
      const n = Math.max(1, Math.round(gap * 60));
      for (const run of [st, st.kept])
        if (run) {
          const s = run.sim,
            gone = -s.zk > s.h.H + 25 || (s.event && s.t - (s.endAt = s.endAt || s.t) > 60);
          if (!gone && gap > 0) for (let i = 0; i < n; i++) Sim.step(s, gap / n, st.rate);
        }
    }
    draw();
    if (!st.paused) Sound.water(st.sim, { rain: st.design.waveMode === 'storm' && st.design.waveH > 0 }, gap);
    else Sound.quiet();
    st.sinceText = (st.sinceText || 0) + gap;
    if (st.sinceText > 0.25 || st.texts === 0) {
      st.sinceText = 0;
      refresh();
      st.texts++;
    }
    requestAnimationFrame(tick);
  };

  const copy = async button => {
    const link = location.href.split('#')[0] + '#' + Design.encode(st.design);
    let done = false;
    try {
      await navigator.clipboard.writeText(link);
      done = true;
    } catch (e) {
      const t = el('textarea', { value: link });
      document.body.append(t);
      t.select();
      try {
        done = document.execCommand('copy');
      } catch (e2) {
        done = false;
      }
      t.remove();
    }
    const was = button.textContent;
    button.textContent = done ? 'Скопировано' : 'Она в адресе';
    setTimeout(() => {
      button.textContent = was;
    }, 1600);
  };
  const press = (host, label, fn, pressed) => {
    const b = el('button', { type: 'button', className: 'pick', textContent: label });
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', () => fn(b));
    host.append(b);
    return b;
  };

  const build = () => {
    const was = parseInt(Widgets.store.get('ark.drill'), 10);
    st.drill = Number.isFinite(was) ? Units.clamp(was, -1, DRILLS.length) : 0;
    const groups = [
      ['size', 'Меры', true],
      ['wood', 'Дерево', true],
      ['seam', 'Швы', true],
      ['load', 'Груз', false],
    ];
    for (const [id, title, open] of groups) {
      const body = el('div', { className: 'group-body' });
      for (const p of Design.PARAMS) if (p.group === id) body.append(control(p));
      $('groups').append(
        el('details', { className: 'group', open }, el('summary', {}, el('h2', { textContent: title })), body)
      );
    }
    for (const p of Design.PARAMS) if (p.group === 'wave') $('weather').append(control(p));
    const trials = el('div', { id: 'trials' }, 'Испытания:');
    for (const [name, make] of TRIALS)
      trials.append(
        el('button', {
          type: 'button',
          textContent: name,
          onclick: () => {
            change(make(st.sim.h));
            relaunch();
          },
        })
      );
    $('weather').append(trials);
    for (const p of Design.PRESETS) {
      const b = el('button', { type: 'button', textContent: p.name, onclick: () => change(Design.preset(p.id), p.id) });
      b.dataset.id = p.id;
      $('presets').append(b);
    }

    const bar = $('seaBar'),
      mk = (text, fn, pressed) => {
        const b = press(bar, text, fn, pressed);
        b.className = '';
        return b;
      };
    const side = mk(
        'Борт',
        () => {
          st.view = 'side';
          mark();
        },
        true
      ),
      cut = mk(
        'Разрез',
        () => {
          st.view = 'cut';
          mark();
        },
        false
      );
    const mark = () => {
      side.setAttribute('aria-pressed', String(st.view === 'side'));
      cut.setAttribute('aria-pressed', String(st.view === 'cut'));
    };
    mk('Прогиб ×25', b => {
      st.exag = st.exag === 25 ? 60 : st.exag === 60 ? 1 : 25;
      b.textContent = 'Прогиб ×' + st.exag;
    });
    const speed = mk('', () => {
      st.rate = RATES[(RATES.indexOf(st.rate) + 1) % RATES.length];
      name();
    });
    const name = () => {
      speed.textContent = 'Износ ×' + st.rate;
    };
    name();
    st.pauseButton = mk('Пауза', () => pause());

    const a = $('actions');
    press(a, 'Спустить заново', () => relaunch());
    st.keepButton = press(a, 'Сравнить', () => {
      st.kept = st.kept ? null : { ...launch(st.design), design: { ...st.design } };
      st.keepButton.textContent = st.kept ? 'Не сравнивать' : 'Сравнить';
      if (st.kept) relaunch();
      st.texts = 0;
    });
    press(a, 'Ссылка', copy);
    st.rows = [...reads($('reads'), Words.READS), ...reads($('costs'), Words.COSTS)];

    const faith = $('faith');
    faith.append(
      el('p', {
        textContent:
          'Откуда столько воды и куда она ушла. Почему звери пришли сами. Этого счёт не касается. А вот два чуда можно снять:',
      })
    );
    for (const p of Design.PARAMS) if (p.group === 'faith') faith.append(control(p));

    const skin = $('skin');
    skin.addEventListener('pointerdown', e => {
      const r = skin.getBoundingClientRect(),
        b = Paint.skinBox(skin, st.sim, st.k),
        x = Math.floor((e.clientX - r.left - b.x0) / b.cw),
        y = Math.floor((e.clientY - r.top - b.y0) / b.rh);
      st.pick = x >= 0 && x < st.sim.h.STATIONS && y >= 0 && y < Paint.LANES.length ? { st: x, lane: y } : null;
      st.texts = 0;
    });
    skin.addEventListener('keydown', e => {
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!move) return;
      e.preventDefault();
      const p = st.pick || { st: 11, lane: 8 };
      st.pick = {
        st: Units.clamp(p.st + move[0], 0, st.sim.h.STATIONS - 1),
        lane: Units.clamp(p.lane + move[1], 0, Paint.LANES.length - 1),
      };
      st.texts = 0;
    });
    document.addEventListener('keydown', e => {
      if (
        !st.shown ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (/^(INPUT|BUTTON|SUMMARY|TEXTAREA)$/.test(e.target.tagName) && e.code !== 'KeyR') ||
        e.target.type === 'number'
      )
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        pause();
      } else if (e.code === 'KeyR') relaunch();
    });
    window.addEventListener('hashchange', () => {
      const d = Design.decode(location.hash.slice(1));
      if (d) {
        App.show('lab');
        change(d, match(d));
      }
    });
  };
  const pause = (v = !st.paused) => {
    st.paused = v;
    st.pauseButton.textContent = v ? 'Пустить' : 'Пауза';
  };
  const match = d => {
    const code = Design.encode(d),
      p = Design.PRESETS.find(q => Design.encode(Design.preset(q.id)) === code);
    return p ? p.id : null;
  };

  const fromBook = () => {
    // корпус последней хроники среди готовых
    const code = store.get('ark.hull'),
      d = Design.decode(code || '');
    let b = [...$('presets').children].find(q => q.dataset.id === 'book');
    if (!d) return;
    if (!b) {
      b = el('button', { type: 'button', textContent: 'Из хроники' });
      b.dataset.id = 'book';
      $('presets').append(b);
    }
    b.onclick = () => change({ ...d, waveMode: 'storm', waveH: 5, waveL: 135, waveDir: 20 }, 'book');
  };
  const show = on => {
    st.shown = on;
    $('lab').hidden = !on;
    if (!on) return;
    if (!st.design) {
      build();
      st.design = Design.decode(location.hash.slice(1)) || Design.preset('genesis');
      st.preset = match(st.design);
      relaunch();
      sync();
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) pause(true);
    }
    fromBook();
    st.last = performance.now();
    requestAnimationFrame(tick);
  };
  return { show, st, change, relaunch, pause };
})();
