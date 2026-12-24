// Занятия: сесть, шахматы, пишущая машинка, телескоп, книга. Каждое — место глаз, нижняя панель и выход «Встать».
import { parse, fen, START, moves, make, result, inCheck, think } from '../core/chess.js';
import { wrapText } from '../render/games.js';
import { click, bell, thud } from './sound.js';
import { BOOK, SPREADS } from '../core/book.js';
export function mountPlay({
  S,
  rig,
  engine,
  $,
  el,
  store,
  now,
  refresh,
  loose,
  toPalace,
  evening,
  sheet,
  stopWalk,
  dark,
}) {
  const btn = (t, f, c = '') => el('button', { textContent: t, onclick: f, className: c }),
    text = t => {
      $('d-text').textContent = t;
    };
  let onLeave = null;
  const panel = (acts, body = []) => {
    $('d-acts').replaceChildren(...acts);
    $('d-body').replaceChildren(...body);
    $('desk').hidden = false;
  };
  /** Занять место: kind — занятие, a — действие с глазами eye и целью look. */
  function enter(kind, a, { fov = 60, cut = false } = {}) {
    if (!S.play) {
      S.home = rig.pos.slice();
      S.homeLook = [rig.yaw, rig.pitch];
    } else if (onLeave) {
      onLeave();
      onLeave = null;
    }
    stopWalk();
    S.play = kind;
    S.seat = a;
    S.view = null;
    S.target = null;
    if (kind !== 'seat') sheet(null);
    document.body.dataset.play = kind;
    refresh();
    if (cut) {
      const d = a.look.map((v, i) => v - a.eye[i]);
      rig.cut(now(), () => {
        rig.pos = a.eye.slice();
        rig.yaw = Math.atan2(-d[0], -d[2]);
        rig.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
        rig.fov = fov;
      });
    } else rig.glide(a.eye, a.look, now(), null, fov);
  }
  /** Встать: вернуться туда, откуда садились. quick — без движения, перед другим переходом. */
  function leave(quick = false) {
    if (!S.play) return;
    if (onLeave) onLeave();
    onLeave = null;
    const was = S.play;
    S.play = null;
    S.seat = null;
    document.body.dataset.play = '';
    $('desk').hidden = true;
    $('scope').hidden = true;
    $('paper').hidden = true;
    rig.fovLimit = null;
    const p = S.home;
    S.home = null;
    if (quick) {
      rig.fov = 60;
      rig.pos = p;
      if (was === 'scope') S.zone = 'attic';
      return;
    }
    const [y, q] = S.homeLook,
      look = [p[0] - Math.sin(y) * Math.cos(q), p[1] + Math.sin(q), p[2] - Math.cos(y) * Math.cos(q)];
    if (was === 'scope') rig.jump(p, look, now(), loose);
    else rig.glide(p, look, now(), loose, 60);
    $('stage').focus({ preventScroll: true });
  }
  const up = () => btn('Встать', () => leave(), 'primary');
  function sit(a) {
    enter('seat', a);
    text(a.on === 'Сесть' ? 'Можно осмотреться. Встать — Esc или шаг.' : 'Можно осмотреться, не вставая.');
    panel([up()]);
  }

  // ── шахматы: посетитель играет белыми
  const LEVEL = [
    ['Лёгкий', { depth: 1, ms: 200, slack: 60 }],
    ['Средний', { depth: 2, ms: 600, slack: 20 }],
    ['Сильный', { depth: 4, ms: 1500, slack: 6 }],
  ];
  let G = null,
    past = [],
    sel = -1,
    last = [],
    busy = 0,
    level = +(store.get('chess-level') || 1);
  const board = () => {
    const E = engine();
    if (!G) {
      let f = store.get('chess');
      try {
        G = parse(f || START);
        if (!G.b.includes(6) || !G.b.includes(-6)) throw 0;
      } catch {
        G = parse(START);
      }
    }
    return E;
  };
  /** Поставить фигуры при запуске: на столике всегда стоит начатая партия. */
  const setup = () => {
    const E = board();
    E.games.put(G.b);
    if (G.side < 0 && !result(G)) {
      G.side = -1;
    }
  };
  function state(t) {
    const r = result(G),
      c = inCheck(G);
    text(
      t ||
        (r === 'mate'
          ? G.side > 0
            ? 'Мат. Дом выиграл.'
            : 'Мат. Вы выиграли.'
          : r === 'draw'
            ? 'Ничья.'
            : busy
              ? 'Дом думает…'
              : c
                ? 'Шах. Ваш ход.'
                : 'Ваш ход, вы играете белыми.')
    );
    engine().games.paint({
      sel,
      last,
      to:
        sel >= 0
          ? moves(G)
              .filter(m => m.from === sel)
              .map(m => m.to)
          : [],
      check: c ? G.b.indexOf(6 * G.side) : -1,
    });
    rig.dirty = true;
    $('d-back') && ($('d-back').disabled = !past.length || busy);
  }
  function play(m) {
    const next = make(G, m);
    engine().games.move(m, next.b);
    G = next;
    last = [m.from, m.to];
    sel = -1;
    store.set('chess', fen(G));
    setTimeout(() => click(0.55, 0.4), 330);
  }
  /** Соперник думает в отдельном потоке; если поток недоступен или молчит, ход считается здесь же. */
  let worker = null;
  try {
    if (typeof CHESS_WORKER === 'string' && window.Worker) {
      worker = new Worker(URL.createObjectURL(new Blob([CHESS_WORKER], { type: 'text/javascript' })));
      worker.onerror = () => {
        worker = null;
      };
    }
  } catch {
    worker = null;
  }
  const ask = (pos, opt) =>
    new Promise(done => {
      if (!worker) return done(think(pos, opt));
      const id = Math.random(),
        fall = setTimeout(() => {
          worker = null;
          done(think(pos, opt));
        }, opt.ms + 4000);
      worker.onmessage = e => {
        if (e.data.id !== id) return;
        clearTimeout(fall);
        done(e.data.move);
      };
      worker.postMessage({ id, fen: fen(pos), opt });
    });
  function answer() {
    if (result(G)) return state();
    const id = (busy = now());
    state();
    const opt = LEVEL[level][1],
      t0 = performance.now();
    ask(G, opt).then(m =>
      setTimeout(
        () => {
          if (busy !== id) return;
          busy = 0;
          if (m) play(m);
          state();
        },
        Math.max(0, 520 - (performance.now() - t0))
      )
    );
  }
  function chessTap(x, y) {
    if (busy || result(G) || G.side < 0) return;
    const i = engine().games.pick(x, y);
    if (i < 0) {
      sel = -1;
      return state();
    }
    const L = moves(G).filter(m => m.from === sel && m.to === i);
    if (L.length) {
      past.push(fen(G));
      play(L[0]);
      answer();
    } else {
      sel = G.b[i] > 0 && i !== sel ? i : -1;
      if (sel >= 0) click(0.8, 0.12);
      state();
    }
  }
  function chess(a) {
    enter('chess', a, { fov: innerHeight > innerWidth ? 63 : 46 });
    const lv = btn('Соперник: ' + LEVEL[level][0].toLowerCase(), () => {
      level = (level + 1) % 3;
      store.set('chess-level', level);
      lv.textContent = 'Соперник: ' + LEVEL[level][0].toLowerCase();
    });
    const back = btn('Вернуть ход', () => {
      if (busy || !past.length) return;
      G = parse(past.pop());
      last = [];
      sel = -1;
      store.set('chess', fen(G));
      engine().games.put(G.b);
      state();
    });
    back.id = 'd-back';
    panel([
      btn('Новая партия', () => {
        busy = 0;
        G = parse(START);
        past = [];
        last = [];
        sel = -1;
        store.set('chess', fen(G));
        engine().games.put(G.b);
        state();
      }),
      back,
      lv,
      up(),
    ]);
    onLeave = () => {
      sel = -1;
      engine().games.paint({ last });
    };
    state();
    if (G.side < 0) answer();
  }

  // ── пишущая машинка: текст живёт в поле ввода, лист в кадре повторяет его
  const typed = () => store.get('typed') || '';
  function typewriter(a) {
    enter('type', a, { fov: 48 });
    const t = el('textarea', {
      value: typed(),
      placeholder: 'Печатайте. Каждая строка может стать пунктом дворца памяти.',
      spellcheck: false,
      rows: 3,
    });
    t.setAttribute('aria-label', 'Лист в машинке');
    let prev = t.value,
      rows = wrapText(prev).length;
    t.oninput = () => {
      const v = t.value,
        n = wrapText(v).length;
      if (v.length > prev.length) {
        click(0.9 + 0.3 * Math.random(), 0.28);
        if (n > rows) {
          thud(1.6);
        } else {
          const L = wrapText(v),
            c = L[L.length - 1].length;
          if (c === 29) bell(1900, 0.18);
        }
      } else click(0.6, 0.12);
      prev = v;
      rows = n;
      store.set('typed', v);
      engine().games.type(v);
      rig.dirty = true;
    };
    const copy = btn('Скопировать', async () => {
      try {
        await navigator.clipboard.writeText(t.value);
        copy.textContent = 'Скопировано';
      } catch {
        t.select();
        copy.textContent = 'Выделено, скопируйте';
      }
      setTimeout(() => {
        copy.textContent = 'Скопировать';
      }, 1600);
    });
    text('Лист в машинке');
    panel(
      [
        btn('В дворец памяти', () => {
          if (!t.value.trim()) {
            t.focus();
            return;
          }
          const v = t.value;
          leave(true);
          toPalace(v);
        }),
        copy,
        btn('Новый лист', () => {
          t.value = prev = '';
          rows = 1;
          store.set('typed', '');
          store.set('ninaOn', '');
          engine().games.reply = null; // строка Нины осталась на старом листе
          engine().games.type('');
          thud(1.6);
          rig.dirty = true;
          t.focus();
        }),
        up(),
      ],
      [t]
    );
    setTimeout(() => t.focus({ preventScroll: true }), 60);
  }

  // ── телескоп: окуляр поверх кадра, поле зрения узкое
  // Сатурн — постоянная точка запомненного неба (1921 год); Луна — там же, где её рисует небо.
  const SATURN = [-0.12, 0.4, 0.91],
    HILLS = [0.34, -0.012, 0.94],
    YARD = [0.02, -0.2, 1];
  function scope(a) {
    const at = d => a.eye.map((v, i) => v + d[i] * 40),
      moon = () => {
        const v = engine().skyU.uMoonDir.value;
        return [v.x, v.y, v.z];
      },
      risen = () => moon()[1] > 0.03;
    const turned = store.get('scopeEast') === '1';
    if (turned) store.set('scopeEast', 'seen'); // после ночного щелчка труба смотрит на горы
    const first = turned ? HILLS : dark() ? (risen() ? moon() : SATURN) : [0.02, -0.16, 1];
    S.zone = 'balcony-front';
    enter('scope', { ...a, look: at(first) }, { fov: turned ? 4 : dark() ? 2.6 : 9, cut: true });
    S.zone = 'balcony-front';
    rig.fovLimit = [0.5, 24];
    $('scope').hidden = false;
    engine().scope.value = 1;
    onLeave = () => {
      engine().scope.value = 0;
    };
    const go = (d, f) => {
      rig.glide(rig.pos.slice(), at(d), now(), null, f);
    };
    const list = note => {
      const n = dark();
      text(
        note ||
          (n ? 'Тяните кадр, колесо или щипок меняют увеличение.' : 'Днём видны двор и горы, ночью — Луна и Сатурн.')
      );
      panel([
        ...(n
          ? [
              btn('Луна', () => (risen() ? go(moon(), 1.5) : text('Луна сейчас за горизонтом.'))),
              btn('Сатурн', () => go(SATURN, 0.9)),
            ]
          : [
              btn('Дождаться ночи', () => {
                evening();
                list();
                go(risen() ? moon() : SATURN, 2.6);
              }),
            ]),
        btn('Горы', () => go(HILLS, 5)),
        btn('Двор', () => go(YARD, 14)),
        btn('Отойти', () => leave(), 'primary'),
      ]);
    };
    list(
      turned
        ? 'Труба повёрнута к горам — не туда, где её оставили. Горы в окуляре такие же смутные, как без него.'
        : null
    );
  }

  // ── книга на пюпитре
  // ── фолиант на пюпитре: текст на самих страницах, внизу только листать
  const page = n => {
    const E = engine(),
      to = (n + SPREADS) % SPREADS,
      dir = n > E.games.spread ? 1 : -1;
    if (to === E.games.spread) return;
    E.games.turn(dir, to);
    click(0.35, 0.18);
    setTimeout(() => click(0.3, 0.1), 380);
    rig.dirty = true;
    say(to);
  };
  const say = n => {
    const a = BOOK[n * 2],
      b = BOOK[n * 2 + 1];
    text(`Марк Аврелий, «К себе». Разворот ${n + 1} из ${SPREADS}`);
    $('d-sr').textContent = `${a[0]}. ${a[1]} ${b[0]}. ${b[1]}`;
  };
  function read(a) {
    enter('book', a, { fov: innerHeight > innerWidth ? 58 : 40 });
    panel(
      [
        btn('← Назад', () => page(engine().games.spread - 1)),
        btn('Перевернуть →', () => page(engine().games.spread + 1)),
        up(),
      ],
      [
        el('p', { className: 'fine', textContent: 'Перевод с греческого сделан для этой виллы. Стрелки ← → листают.' }),
        el('p', { id: 'd-sr', className: 'sr' }),
      ]
    );
    say(engine().games.spread);
  }
  const bookKey = e => {
    if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
      page(engine().games.spread + (e.code === 'ArrowRight' ? 1 : -1));
      e.preventDefault();
      return true;
    }
    return false;
  };
  return {
    enter,
    leave,
    sit,
    chess,
    chessTap,
    typewriter,
    scope,
    read,
    bookKey,
    setup,
    get G() {
      return G;
    },
    set G(v) {
      G = v;
      engine().games.put(G.b);
    },
    typed,
  };
}
