// Проверка интерактивностей: ходьба, двери, краны, рояль, глобус, камин, список дворца. node dev/interact.mjs [папка кадров] [touch]
import { launch, house, URL0 } from './browser.mjs';
import fs from 'node:fs';
const dir = process.argv[2] || '/tmp/interact',
  touch = process.argv[3] === 'touch';
fs.mkdirSync(dir, { recursive: true });
const { browser } = await launch(['--autoplay-policy=no-user-gesture-required']),
  ctx = await browser.newContext({
    viewport: touch ? { width: 390, height: 780 } : { width: 960, height: 600 },
    hasTouch: touch,
    isMobile: touch,
  }),
  page = await ctx.newPage(),
  bad = [];
let n = 0;
page.on('pageerror', e => bad.push('исключение: ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
page.on('console', m => {
  if (m.type() === 'error') bad.push('консоль: ' + m.text().slice(0, 200));
});
const ok = (t, v) => {
    console.log((v ? '✓ ' : '✗ ') + t);
    if (!v) bad.push(t);
  },
  ev = (f, a) => page.evaluate(f, a);
await house(page);
await page.goto(URL0 + '?manual&q=eco&light=day');
await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 100000 });
// время двигает проверка: шаг 40 мс
await ev(() => {
  window.T = performance.now();
  performance.now = () => window.T;
  window.run = (s, d = 0.04) => {
    for (let i = 0; i < s / d; i++) {
      window.T += d * 1000;
      villa.draw(window.T, d);
    }
  };
  const E = villa.engine,
    draw = E.render.bind(E);
  window.real = false;
  E.render = (t, dt) => (window.real ? draw(t, dt) : (E.moveParts(dt), E.games.step(dt), E.stepLamps(dt, t)));
  window.at = (x, z, lx, ly, lz, y = 1.6) => {
    villa.S.view = null;
    villa.S.zone = villa.zoneAt(x, y, z);
    villa.rig.jump([x, y, z], [lx, ly, lz], window.T, () => {});
    run(1.2);
    villa.S.target = null;
    villa.S.view = null;
    villa.S.zone = villa.zoneAt(x, y, z);
    run(0.2);
  };
});
const shot = async name => {
    const u = await ev(() => {
      window.real = true;
      villa.rig.dirty = true;
      run(0.04);
      window.real = false;
    });
    void u;
    await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 });
  },
  pos = () => ev(() => villa.rig.pos.slice());
await ev(() => {
  villa.goTo('living');
  run(9);
});
const p0 = await pos();
await page.keyboard.down('KeyW');
await ev(() => run(1));
await page.keyboard.up('KeyW');
await ev(() => run(0.6));
const p1 = await pos();
ok(
  `W ведёт вперёд (${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(2)} м)`,
  Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 0.8
);
for (const k of ['KeyW', 'KeyA', 'KeyD', 'KeyS']) {
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down(k);
  await ev(() => run(4));
  await page.keyboard.up(k);
  await page.keyboard.up('ShiftLeft');
  const p = await pos();
  ok(
    `${k}: стена держит, посетитель на полу (${p.map(v => v.toFixed(1))}, ${await ev(() => villa.S.zone)})`,
    Math.abs(p[1] - 1.6) < 0.1 || p[1] < 1.7
  );
}
// двери
await ev(() => at(-5.0, 4.6, -3.6, 1.2, 5.4));
let b = await ev(() => [...document.querySelectorAll('#acts button')].map(q => q.textContent));
ok(
  'у двери есть кнопка: ' + b.join(' | '),
  b.some(t => t.includes('дверь'))
);
await shot('door-open');
await page.keyboard.press('KeyE');
await ev(() => run(3));
ok(
  'E закрывает дверь',
  await ev(
    () =>
      villa.engine.shut.has('door-living') &&
      Math.abs(villa.engine.parts.get('door-living:0').angle - villa.engine.parts.get('door-living:0').def.closed) <
        1e-6
  )
);
await shot('door-shut');
await ev(() => {
  at(-5.6, 5.4, -3, 1.6, 5.4);
});
await page.keyboard.down('KeyW');
await ev(() => run(2.2));
await page.keyboard.up('KeyW');
await ev(() => run(1));
ok(
  'дверь распахивается перед идущим',
  await ev(() => !villa.engine.shut.has('door-living') && villa.S.zone === 'foyer')
);
// нажатие на пол
await ev(() => at(-1.2, 7.2, 0.5, 0.0, 4.5));
const q0 = await pos();
await ev(() => {
  villa.tapAt(innerWidth / 2, innerHeight * 0.62);
  run(6);
});
const q1 = await pos();
ok(
  `нажатие на пол ведёт туда (${Math.hypot(q1[0] - q0[0], q1[2] - q0[2]).toFixed(1)} м)`,
  Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) > 0.8
);
ok(
  'после него можно идти к точке',
  await ev(() => {
    villa.goTo('dining');
    run(14);
    return villa.S.zone === 'dining';
  })
);
// вода
for (const [id, a] of [
  ['tap-kitchen', [10.7, -4.2, 11.8, 0.95, -4.5, 1.6]],
  ['tap-tub', [9.1, -5.0, 10.0, 4.2, -6.4, 5.2]],
  ['tap-basin-l', [4.75, -2.3, 3.9, 4.5, -2.15, 5.2]],
  ['tap-shower', [10.0, -1.9, 11.4, 4.5, -0.6, 5.2]],
]) {
  await ev(a => at(...a), a);
  const has = await ev(id => {
    const c = [...document.querySelectorAll('#acts button')].map(q => q.textContent);
    villa.act(villa.ACTIONS.find(q => q.id === id));
    run(0.6);
    return c;
  }, id);
  ok(`${id}: ${has.join(' | ')}`, has.length > 0 && (await ev(id => villa.engine.taps.get(id).on, id)));
  await shot(id);
  await ev(id => {
    villa.act(villa.ACTIONS.find(q => q.id === id));
  }, id);
}
// глобус, сфера, камин
for (const id of ['living-globe', 'library-sphere'])
  ok(
    id + ' крутится и останавливается',
    await ev(id => {
      const a = villa.engine.parts.get(id).angle;
      villa.act(villa.ACTIONS.find(q => q.id === id));
      run(1);
      const c = villa.engine.parts.get(id).angle;
      run(14);
      return a !== c && villa.engine.parts.get(id).spin === 0;
    }, id)
  );
await ev(() => {
  villa.goTo('living-hearth');
  run(9);
  villa.act(villa.ACTIONS.find(q => q.id === 'fire'));
  run(0.4);
});
ok('камин гаснет', await ev(() => villa.engine.fireOff));
await shot('fire-off');
await ev(() => villa.act(villa.ACTIONS.find(q => q.id === 'fire')));
// рояль
await ev(() => {
  at(-5.2, 5.9, -6.4, 0.9, 7.4);
  villa.act(villa.ACTIONS.find(q => q.id === 'piano'));
  run(1.6);
});
ok('за роялем', await ev(() => villa.S.play === 'piano' && !document.getElementById('keys').hidden));
await page.keyboard.down('KeyZ');
await page.keyboard.down('KeyC');
await page.keyboard.down('KeyB');
ok(
  'аккорд с клавиатуры: ' + (await ev(() => [...villa.engine.keyDown].join())),
  await ev(() => villa.engine.keyDown.size === 3)
);
await shot('piano');
for (const k of ['KeyZ', 'KeyC', 'KeyB']) await page.keyboard.up(k);
ok('клавиши поднялись', await ev(() => villa.engine.keyDown.size === 0));
const hit = await ev(() => {
  const s = new Set();
  for (let x = 10; x < innerWidth; x += 6)
    for (let y = 10; y < innerHeight; y += 6) {
      const k = villa.engine.keyUnder(x, y);
      if (k) s.add(k);
    }
  return s.size;
});
ok(`в кадре достаются ${hit} клавиш`, hit > (touch ? 30 : 60));
await page.keyboard.press('Escape');
await ev(() => run(2));
ok('Escape — встать', await ev(() => !villa.S.play && villa.S.zone === 'living'));
// лестницы: клавишей W и нажатием на ступень
for (const x of [-0.8, 0, 0.9]) {
  await ev(x => {
    at(x, 5.6, x, 1.6, 0);
  }, x);
  await page.keyboard.down('KeyW');
  await ev(() => run(7));
  await page.keyboard.up('KeyW');
  await ev(() => run(0.5));
  const p = await pos();
  ok(`парадная лестница с x = ${x}: глаз на высоте ${p[1].toFixed(2)}`, p[1] > 5.1);
}
await ev(() => at(0, 5.6, 0, 0.9, 0));
ok(
  'нажатие на ступень ведёт на неё',
  await ev(() => {
    villa.tapAt(innerWidth / 2, innerHeight * 0.5);
    run(5);
    return villa.rig.pos[1] > 1.9;
  })
);
ok(
  'парадная дверь: закрытая открывается щелчком, открытая пропускает щелчок в проём — шаг наружу',
  await ev(() => {
    const front = villa.ACTIONS.find(a => a.id === 'door-main');
    if (villa.S.front) villa.act(front);
    run(1);
    at(0, 7.3, 0, 1.4, 10);
    villa.tapAt(innerWidth / 2, innerHeight * 0.55);
    run(1);
    const opened = !!villa.S.front;
    at(0, 7.3, 0, 1.3, 10);
    const z0 = villa.rig.pos[2];
    villa.tapAt(innerWidth / 2, innerHeight * 0.62);
    run(4);
    return opened && !!villa.S.front && villa.rig.pos[2] > z0 + 0.4;
  })
);
await ev(() => {
  at(4.75, 3.35, 4.9, 4.6, 2.4, 5.22);
  villa.rig.yaw = Math.atan2(-0.35, 0.94);
});
await ev(() => {
  villa.rig.pos = [4.78, 5.22, 2.72];
  villa.rig.foot = 3.6;
  villa.rig.yaw = -Math.PI / 2;
  run(0.1);
});
await page.keyboard.down('KeyW');
await ev(() => run(4));
await page.keyboard.up('KeyW');
await ev(() => run(0.6));
const sp = await pos();
ok(`винтовая: W поднимает на чердак (${sp.map(v => v.toFixed(1))}, ${await ev(() => villa.S.zone)})`, sp[1] > 8.5);
await shot('attic-arrive');
ok(
  'пешком с чердака в кабинет',
  await ev(() => {
    villa.goTo('attic');
    run(12);
    villa.goTo('study');
    run(16);
    return villa.S.view === 'study' && villa.rig.pos[1] < 5.4;
  })
);
// метки и кнопки не перекрываются ни в одной точке маршрута
{
  const clash = await ev(() => {
    const bad = [];
    for (const v of villa.VIEWS) {
      villa.goTo(v.id);
      villa.rig.move && (villa.rig.move.dur = 1);
      run(0.8);
      const f = q =>
          [...document.querySelectorAll(q)]
            .filter(b => b.style.visibility !== 'hidden' && b.offsetParent !== null)
            .map(b => [b.textContent, b.getBoundingClientRect()]),
        A = f('#acts button'),
        M = f('#marks button');
      for (const [t, a] of A)
        for (const [u, m] of [...M, ...A])
          if (t !== u && a.left < m.right - 3 && m.left < a.right - 3 && a.top < m.bottom - 3 && m.top < a.bottom - 3)
            bad.push(`${v.id}: ${t} × ${u || 'точка'}`);
    }
    return bad;
  });
  ok('кнопки действий не лежат на метках переходов: ' + clash.slice(0, 4).join('; '), clash.length === 0);
}
// открытая дверь не мешает пройти нажатием
await ev(() => at(-5.4, 5.4, -3.6, 1.1, 5.4));
ok(
  'нажатие в открытый проём ведёт сквозь него, дверь остаётся открытой',
  await ev(() => {
    villa.tapAt(innerWidth / 2, innerHeight * 0.55);
    run(5);
    return !villa.engine.shut.has('door-living') && villa.rig.pos[0] > -4.6;
  })
);
// окно, стул, шахматы, машинка, телескоп
await ev(() => {
  at(9.6, 2.2, 12, 4.9, 1.9, 5.22);
});
await ev(() => {
  villa.act(villa.ACTIONS.find(a => a.id === 'win:win-east1-1.9'));
  run(2.5);
});
ok('окно поднимается', await ev(() => villa.engine.parts.get('sash:win-east1-1.9').angle > 0.5));
await shot('window');
await ev(() => {
  villa.goTo('living');
  run(6);
  villa.act(villa.ACTIONS.find(a => a.id === 'sit:armchair-n'));
  run(1.6);
});
ok('кресло: сели', await ev(() => villa.S.play === 'seat' && villa.rig.pos[1] < 1.3));
await shot('seat');
await page.keyboard.press('Escape');
await ev(() => run(2));
ok('и встали', await ev(() => !villa.S.play && Math.abs(villa.rig.pos[1] - 1.62) < 0.05));
await ev(() => {
  villa.goTo('study-chess');
  run(9);
  villa.act(villa.ACTIONS.find(a => a.id === 'chess'));
  run(1.6);
});
await shot('chess');
const chess = await ev(async () => {
  const E = villa.engine,
    g = E.games.board,
    V = i => {
      const f = i & 7,
        r = i >> 3,
        c = 0.058,
        x = (3.5 - f) * c,
        z = (r - 3.5) * c;
      return E.project([g.position.x + x, g.position.y + 0.722, g.position.z + z]);
    },
    tap = i => {
      const p = V(i);
      villa.tapAt(p.x, p.y);
    };
  const at = [...Array(64).keys()].filter(i => {
    const p = V(i);
    return E.games.pick(p.x, p.y) === i;
  }).length;
  tap(12);
  const sel = E.games.marks.length;
  tap(28);
  run(1);
  const mine = villa.games.G.b[28];
  await new Promise(r => setTimeout(r, 2600));
  run(1);
  return {
    at,
    sel,
    mine,
    side: villa.games.G.side,
    moved: villa.games.G.half + 1,
    text: document.getElementById('d-text').textContent,
  };
});
const free = await ev(async () => {
  const g = villa.games;
  for (const b of document.querySelectorAll('#d-acts button')) if (b.textContent.startsWith('Новая')) b.click();
  while (!document.querySelector('#d-acts button').parentNode.textContent.includes('сильный'))
    [...document.querySelectorAll('#d-acts button')].find(b => b.textContent.startsWith('Соперник')).click();
  const E = villa.engine,
    gb = E.games.board,
    t = i => {
      const p = E.project([
        gb.position.x + (3.5 - (i & 7)) * 0.058,
        gb.position.y + 0.722,
        gb.position.z + ((i >> 3) - 3.5) * 0.058,
      ]);
      villa.tapAt(p.x, p.y);
    };
  t(11);
  t(27);
  let ticks = 0,
    gap = 0,
    last = Date.now();
  const iv = setInterval(() => {
    const n = Date.now();
    gap = Math.max(gap, n - last);
    last = n;
    ticks++;
  }, 20);
  const t0 = Date.now();
  while (g.G.side < 0 && Date.now() - t0 < 9000) await new Promise(r => setTimeout(r, 50));
  clearInterval(iv);
  [...document.querySelectorAll('#d-acts button')].find(b => b.textContent.startsWith('Соперник')).click();
  return { ms: Date.now() - t0, gap, answered: g.G.side > 0 };
});
ok(
  'шахматы: соперник думает в отдельном потоке, страница не замирает ' + JSON.stringify(free),
  free.answered && free.gap < 250
);
ok('шахматы: ' + JSON.stringify(chess), chess.sel === 3 && chess.mine === 1 && chess.side === 1);
await shot('chess-move');
await page.keyboard.press('Escape');
await ev(() => run(2));
await ev(() => {
  villa.goTo('study-window');
  run(9);
  villa.act(villa.ACTIONS.find(a => a.id === 'typewriter'));
  run(1.6);
});
await page.waitForTimeout(150);
await page.keyboard.type('Купить воск\nОтветить Квинту\nПроверить дымоход\nНайти третий том');
await shot('typewriter');
ok('машинка печатает', await ev(() => villa.games.typed().split('\n').length === 4));
await ev(() => {
  [...document.querySelectorAll('#d-acts button')].find(b => b.textContent.includes('дворец')).click();
  run(2);
  [...document.querySelectorAll('#palace button')].find(b => b.textContent.includes('Разложить')).click();
  run(12);
});
ok(
  'лист стал списком дворца',
  await ev(() => villa.palace.P.items.length === 4 && villa.palace.P.items[1].text === 'Ответить Квинту')
);
await shot('typed-palace');
await page.keyboard.press('Escape');
await ev(() => {
  villa.goTo('attic-window');
  run(2);
  villa.goTo('attic-window');
  run(9);
  villa.act(villa.ACTIONS.find(a => a.id === 'gramophone'));
  villa.setHour(20.5, true);
  villa.act(villa.ACTIONS.find(a => a.id === 'scope'));
  run(1.5);
});
await shot('scope-moon');
await ev(() => {
  [...document.querySelectorAll('#d-acts button')].find(b => b.textContent === 'Сатурн').click();
  run(2);
});
await shot('scope-saturn');
await page.keyboard.press('Escape');
await ev(() => run(2));
ok('телескоп: вернулись на чердак', await ev(() => villa.S.zone === 'attic' && villa.engine.playing));
await shot('attic-evening');
await ev(() => {
  villa.setHour(15.2, true);
  villa.act(villa.ACTIONS.find(a => a.id === 'gramophone'));
  villa.goTo('library');
  run(2);
  villa.act(villa.ACTIONS.find(a => a.id === 'lectern'));
  run(1.6);
});
await shot('book');
await page.keyboard.press('ArrowRight');
await ev(() => run(0.35));
await shot('book-flip');
await ev(() => run(1));
ok('фолиант: перевёрнут разворот', await ev(() => villa.engine.games.spread === 1 && villa.S.play === 'book'));
await shot('book-2');
await page.keyboard.press('Escape');
await ev(() => {
  document.querySelector('#palace') && villa.palace.place('');
});
// дворец
await page.keyboard.press('KeyJ');
await ev(() => {
  const s = document.getElementById('palace'),
    b = t => [...s.querySelectorAll('button')].find(q => q.textContent === t);
  b('Все дворцы').click();
  b('Новый дворец').click();
});
await shot('palace-empty');
await ev(() => {
  const s = document.getElementById('palace');
  if (s.hidden) throw new Error('панель дворца закрыта');
  [...s.querySelectorAll('button')].find(b => b.textContent.includes('пример')).click();
  [...s.querySelectorAll('button')].find(b => b.textContent.includes('Разложить')).click();
  run(9);
});
await shot('palace-list');
ok(
  'пункт списка нажимается и ведёт к месту',
  await ev(() => {
    const b = [...document.querySelectorAll('ol.loci button')],
      v = villa.S.view;
    b[3].click();
    run(14);
    return b.length === 6 && villa.S.view !== v && document.querySelectorAll('ol.loci li')[3].className.includes('now');
  })
);
await shot('palace-go');
// свет, время, погода, бумаги
await page.keyboard.press('Escape');
await ev(() => {
  villa.goTo('living');
  run(9);
});
{
  const r = await ev(() => {
    const a = villa.ACTIONS.find(q => q.id === 'switch-living'),
      e = villa.engine,
      g = e.lampState('living');
    villa.act(a);
    run(1);
    const i = villa.engine.lampLvl.length > 2 ? 2 : 0;
    return {
      g,
      now: e.lampState('living'),
      lvl: e.lampLvl[i],
      zone: villa.S.zone,
      play: villa.S.play,
      mode: villa.S.mode,
    };
  });
  ok(
    'выключатель переключает свет гостиной, и он плавно доходит ' + JSON.stringify(r),
    r.now !== r.g && Math.abs(r.lvl - (r.g ? 0 : 1)) < 1e-6
  );
}
ok(
  'свеча на террасе: своё действие и своя группа',
  await ev(() => {
    const a = villa.ACTIONS.find(q => q.id === 'candle');
    villa.act(a);
    return villa.engine.lampState('terrace-candle');
  })
);
ok(
  'режим «сам»: ночью свет горит там, где посетитель',
  await ev(() => {
    document.querySelector('#lamp-mode [data-v=auto]').click();
    villa.setHour(22, true);
    villa.goTo('dining');
    run(12);
    const e = villa.engine;
    return e.lampState('dining') && !e.lampState('bedroom');
  })
);
ok(
  'погода: дождь включает частицы и мокрую землю',
  await ev(() => {
    document.querySelector('#weather-mode [data-v=rain]').click();
    run(0.3);
    const e = villa.engine;
    return e.precip.rain.visible && e.G.uRain.value > 0.5 && e.G.uWet.value > 0.5;
  })
);
ok(
  'погода: снег, иней и лёд зимой',
  await ev(() => {
    document.querySelector('#weather-mode [data-v=snow]').click();
    const d = document.getElementById('date');
    d.value = '2026-12-25';
    d.onchange({ target: d });
    villa.setHour(7, true);
    run(0.3);
    const e = villa.engine;
    return (
      e.precip.snow.visible &&
      e.G.uSnow.value > 0.9 &&
      e.G.uFrost.value > 0.5 &&
      e.G.uIce.value === 1 &&
      e.G.uLeaf.value === 0
    );
  })
);
ok(
  'время по часам посетителя',
  await ev(() => {
    document.querySelector('#time-mode [data-v=clock]').click();
    run(1.2);
    const n = new Date(),
      h = n.getHours() + n.getMinutes() / 60;
    return Math.abs(villa.S.hour - h) < 0.05;
  })
);
await ev(() => {
  document.querySelector('#weather-mode [data-v=auto]').click();
  document.querySelector('#time-mode [data-v=stand]').click();
  villa.setHour(15.2, true);
  villa.goTo('kitchen');
  run(10);
});
ok(
  'записка на кухне читается и попадает в найденное',
  await ev(() => {
    villa.act(villa.ACTIONS.find(a => a.id === 'doc:kitchen-note'));
    run(1.5);
    const p = document.getElementById('paper');
    return (
      !p.hidden &&
      p.textContent.includes('Молоко') &&
      villa.story.found.has('lin-kitchen') &&
      document.getElementById('b-found').textContent.includes('1')
    );
  })
);
await shot('paper');
ok(
  'журнал у телескопа днём не читается, ночью — да',
  await ev(() => {
    villa.games.leave(true);
    villa.goTo('attic-window');
    run(12);
    const a = villa.ACTIONS.find(q => q.id === 'doc:scope-journal');
    villa.act(a);
    run(1);
    const day = !villa.story.found.has('hartley-sky');
    villa.games.leave(true);
    villa.setHour(23, true);
    villa.act(a);
    run(1);
    return day && villa.story.found.has('hartley-sky');
  })
);
// парадная дверь, сон, ночное событие, финал
ok(
  'парадная дверь закрывается и открывается',
  await ev(() => {
    villa.games.leave(true);
    villa.goTo('foyer');
    run(10);
    const a = villa.ACTIONS.find(q => q.id === 'door-main'),
      was = villa.S.front;
    villa.act(a);
    run(3);
    const e = villa.engine,
      one = villa.S.front !== was && e.doorGoal === (villa.S.front ? 1 : 0);
    villa.act(a);
    run(3);
    return one && villa.S.front === was;
  })
);
ok(
  'сон: уснуть ночью, проснуться утром, время стоит',
  await ev(() => {
    villa.setHour(23, true);
    villa.goTo('bedroom');
    run(12);
    villa.act(villa.ACTIONS.find(q => q.id === 'sleep'));
    const on = villa.dreams.on,
      shown = !document.getElementById('dream').hidden;
    villa.dreams.wake();
    return on && shown && villa.S.hour > 7 && villa.S.hour < 9 && villa.time.mode === 'stand';
  })
);
const stand = (id, d = 0.9) => {
  const a = villa.ACTIONS.find(q => q.id === id),
    r = villa.rig,
    n = a.normal || [0, 0, 1],
    fy = a.at[1] > 3.3 ? 3.6 : 0;
  r.mode = 'visit';
  r.move = null;
  r.pos = [a.at[0] + n[0] * d, fy + 1.62, a.at[2] + n[2] * d];
  r.foot = fy;
  villa.S.view = null;
  villa.S.target = null;
  villa.held.clear();
};
ok(
  'ночной знак: рояль у пюпитра, второй за ту же ночь в кабинете не случается, утром — зеркало',
  await ev(
    st => {
      eval(st);
      const T = villa.time;
      villa.games.leave(true);
      T.setMode('stand');
      T.setDate(new Date(2027, 1, 10));
      villa.setHour(23.5, true);
      villa.goTo('living');
      run(10);
      stand('doc:piano', 0.6);
      run(25);
      const p1 = villa.story.events.has('piano');
      localStorage.setItem('villa.typed', 'список дел');
      villa.setHour(1, true);
      T.setDate(new Date(2027, 1, 11));
      villa.goTo('study');
      run(10);
      stand('doc:study-typist', 0.6);
      run(25);
      const p2 = !villa.story.events.has('typewriter');
      villa.setHour(8, true);
      villa.goTo('bath');
      run(10);
      stand('doc:bath-mirror', 0.9);
      run(25);
      const p3 = villa.story.events.has('mirror') && villa.engine.fog && villa.engine.fog.m.visible;
      villa.act(villa.ACTIONS.find(q => q.id === 'doc:bath-mirror'));
      run(1);
      const dry = !!villa.engine.fog.t0;
      villa.story.close();
      return p1 && p2 && p3 && dry;
    },
    stand.toString().replace(/^/, 'var stand = ')
  )
);
ok(
  'строка Нины печатается на листе ниже текста посетителя, сам текст не меняется',
  await ev(
    st => {
      eval(st);
      villa.setHour(23.5, true);
      villa.time.setDate(new Date(2027, 1, 12));
      villa.goTo('study');
      run(10);
      stand('doc:study-typist', 0.6);
      run(25);
      const g = villa.engine.games;
      return villa.story.events.has('typewriter') && g.reply && localStorage.getItem('villa.typed') === 'список дел';
    },
    stand.toString().replace(/^/, 'var stand = ')
  )
);
ok(
  '«Новый лист» уносит строку Нины вместе со старым листом',
  await ev(() => {
    const g = villa.engine.games,
      had = !!g.reply;
    villa.goTo('study');
    villa.act(villa.ACTIONS.find(q => q.kind === 'type'));
    const b = [...document.querySelectorAll('#d-acts button')].find(x => x.textContent === 'Новый лист');
    b.click();
    const gone = !g.reply && localStorage.getItem('villa.ninaOn') === '';
    villa.games.leave(true);
    localStorage.setItem('villa.typed', 'список дел');
    return had && gone;
  })
);
ok(
  'выключатель во время финального мигания гасит свет насовсем',
  await ev(() => {
    const S = villa.S,
      E = villa.engine,
      i = E.lampState('study');
    E.setLamp('study', false, true);
    S.finaleLamp = 'study';
    S.finaleFlicker = setTimeout(() => E.setLamp('study', true), 380);
    villa.act(villa.ACTIONS.find(q => q.id === 'switch-study'));
    return new Promise(r => setTimeout(() => r(!S.finaleFlicker && !S.finaleLamp), 600));
  })
);
ok(
  'граммофон: на четвёртый запуск подряд играет сам и не останавливается до утра',
  await ev(() => {
    const T = villa.time;
    villa.games.leave(true);
    T.setDate(new Date(2027, 1, 14));
    villa.setHour(22, true);
    villa.goTo('attic');
    run(10);
    const g = villa.ACTIONS.find(q => q.id === 'gramophone');
    for (let i = 0; i < 7; i++) {
      villa.act(g);
      run(0.3);
    }
    const self = !!villa.S.discSelf && villa.engine.playing;
    villa.act(g);
    run(0.3);
    const still = villa.engine.playing;
    villa.setHour(23.5, true);
    run(1);
    const night = villa.engine.playing;
    T.setDate(new Date(2027, 1, 15));
    villa.setHour(6.5, true);
    run(1);
    return self && still && night && !villa.engine.playing && !villa.S.discSelf;
  })
);
ok(
  'финал: последний лист дневника зажигает свет в кабинете',
  await ev(() => {
    const s = villa.story;
    for (const id of ['aureli-1917', 'aureli-1920', 'aureli-18', 'keepers-book', 'lin-letter', 'house-today'])
      s.found.add(id);
    villa.games.leave(true);
    villa.goTo('study');
    run(10);
    villa.act(villa.ACTIONS.find(q => q.id === 'doc:desk-letters'));
    run(1);
    const p = document.getElementById('paper');
    for (let i = 0; i < 6; i++) {
      const nx = [...p.querySelectorAll('#paper-nav button')].pop();
      if (nx && !nx.disabled) nx.click();
    }
    return !!s.done && villa.engine.lampState('study');
  })
);
// предметы из записок: ледник, ящик с хлебом, капающий кран, чайник, часы в столовой, ворота, знаки дворца
ok(
  'ледник и ящик с хлебом закрыты, открываются и закрываются',
  await ev(() => {
    villa.games.leave(true);
    villa.setHour(12, true);
    villa.goTo('kitchen');
    run(10);
    const E = villa.engine,
      f = villa.ACTIONS.find(q => q.id === 'fridge'),
      d = villa.ACTIONS.find(q => q.id === 'fridge-drawer'),
      shut0 =
        !E.lidOpen('fridge') &&
        !E.lidOpen('fridge-drawer') &&
        Math.abs(E.parts.get('fridge:0').angle - E.parts.get('fridge:0').def.closed) < 1e-6;
    villa.act(f);
    villa.act(d);
    run(3);
    const open = E.lidOpen('fridge') && E.parts.get('fridge:1').angle === 0 && E.parts.get('fridge:drawer').angle === 0;
    villa.act(f);
    villa.act(d);
    run(3);
    return (
      shut0 &&
      open &&
      !E.lidOpen('fridge') &&
      E.parts.get('fridge:drawer').angle === E.parts.get('fridge:drawer').def.closed
    );
  })
);
ok(
  'закрытый кухонный кран капает',
  await ev(() => {
    const E = villa.engine;
    let drops = 0;
    E.onDrip = () => drops++;
    villa.goTo('kitchen');
    run(10);
    const t = E.taps.get('tap-kitchen');
    if (t.on) villa.act(villa.ACTIONS.find(q => q.id === 'tap-kitchen'));
    run(12);
    return !t.on && drops >= 3;
  })
);
ok(
  'чайник на огне закипает',
  await ev(() => {
    const b = villa.ACTIONS.find(q => q.id === 'burner');
    villa.act(b);
    run(30);
    const on = villa.S.kettleOn;
    villa.act(b);
    run(1);
    return on && !villa.S.kettleOn && !villa.engine.burner.visible;
  })
);
ok(
  'часы в столовой отстают',
  await ev(() => {
    villa.setHour(15, true);
    const h = villa.engine.parts.get('clock-hour').angle,
      real = (-15 * Math.PI) / 6 + 1.72;
    return Math.abs(h - real) > 0.5;
  })
);
ok(
  'за воротами — снова ворота',
  await ev(() => {
    villa.goTo('court');
    run(10);
    villa.act(villa.ACTIONS.find(q => q.id === 'gate'));
    run(3);
    return villa.S.zone === 'court' && villa.rig.pos[2] > 40;
  })
);
// подвал: в обычную ночь лестница возвращает наверх; в ночь верных часов доводит до двери, за ней — подвал и бумаги у края
const down = () => {
  const r = villa.rig;
  villa.S.view = null;
  villa.S.target = null;
  r.mode = 'visit';
  r.move = null;
  r.pos = [13.18, -0.75 + 1.62, -0.6];
  r.foot = -0.75;
  r.yaw = 0;
  r.pitch = -0.3;
  villa.held.clear();
  villa.held.add('KeyW');
};
ok(
  'в обычную ночь лестница в приямке выводит наверх',
  await ev(d => {
    villa.time.setDate(new Date(2026, 8, 19));
    villa.setHour(23, true);
    villa.goTo('side');
    run(10);
    const n0 = +(localStorage.getItem('villa:stairs') || localStorage.getItem('stairs') || 0);
    eval(d)();
    run(7);
    villa.held.clear();
    run(2);
    const p = villa.rig.pos;
    return (
      p[1] > -2.6 &&
      villa.S.zone === 'side' &&
      !villa.engine.lidOpen('cellar-door') &&
      JSON.stringify(localStorage).includes('stairs')
    );
  }, down.toString())
);
ok(
  'в ночь верных часов лестница доводит до двери, дверь открывается, внизу подвал',
  await ev(d => {
    villa.time.setDate(new Date(2027, 3, 6));
    villa.setHour(23.5, true);
    eval(d)();
    run(9);
    villa.held.clear();
    const p = villa.rig.pos,
      atDoor = p[1] < -2.0 && p[2] < -6.8;
    // дверь открывают кнопкой, как посетитель, а не вызовом действия в обход экрана
    const da = villa.ACTIONS.find(q => q.id === 'cellar-door').at;
    villa.rig.yaw = Math.atan2(p[0] - da[0], p[2] - da[2]); // лицом к двери
    villa.rig.pitch = 0;
    villa.rig.dirty = true;
    run(0.5);
    const b = [...document.querySelectorAll('#acts button')].find(q => q.textContent.startsWith('Открыть дверь'));
    if (!b) return false;
    b.click();
    run(2);
    const r = villa.rig;
    r.yaw = Math.PI / 2;
    r.pitch = 0;
    villa.held.add('KeyW');
    run(3);
    villa.held.clear();
    run(1);
    return atDoor && villa.engine.lidOpen('cellar-door') && villa.S.zone === 'cellar' && villa.rig.pos[0] < 11.6;
  }, down.toString())
);
ok(
  'часы в столовой в эту ночь идут верно',
  await ev(() => {
    const h = villa.engine.parts.get('clock-hour').angle,
      real = (-23.5 * Math.PI) / 6 + 1.72;
    return Math.abs(h - real) < 1e-6;
  })
);
ok('бумаги у края читаются', await ev(() => !!villa.ACTIONS.find(q => q.item === 'cellar-note')));
// дворцы: вещи, ладони, четыре способа, растущий подвал, тускнение
ok(
  'у мест лежат вещи, у пятого — бронзовая ладонь, у каждого — карточка; список — запиской на леднике',
  await ev(() => {
    const E = villa.engine;
    return (
      E.palace.children.length === 6 &&
      E.palace.children.every(g => g.getObjectByName('card') && g.getObjectByName('card').material.map) &&
      !!E.note &&
      E.note.userData.zone === 'kitchen' &&
      E.palaceStats.tokens === 6 &&
      E.palaceStats.hands === 1 &&
      E.palaceTokens.children.length > 0
    );
  })
);
ok(
  '«Другая вещь» меняет вещь на месте',
  await ev(() => {
    const P = villa.palace.P,
      i = P.index,
      t = P.items[i].token;
    [...document.querySelectorAll('#palace button')].find(b => b.textContent === 'Другая вещь').click();
    return P.items[i].token !== t && villa.palace.book.serialize().includes(P.items[i].token);
  })
);
await ev(() => {
  villa.palace.place(
    Array.from({ length: 12 }, (_, i) => 'пункт ' + (i + 1)).join('\n'),
    { kind: 'rooms', zones: ['living', 'library', 'foyer', 'dining'] },
    'Двенадцать'
  );
  run(9);
});
await shot('palace-rooms');
{
  const q = await ev(() => {
    const P = villa.palace.P;
    return [
      P.items.length,
      P.items.every(i => ['living', 'library', 'foyer', 'dining'].includes(i.locus.zone)),
      villa.palace.book.list.map(p => p.name).join('|'),
    ];
  });
  ok(`маршрут по выбранным комнатам (${q})`, q[0] === 12 && q[1] && q[2].endsWith('Двенадцать'));
}
const recall = (mode, wrong = 0) =>
  ev(
    ([mode, wrong]) => {
      const P = villa.palace.P,
        btn = t => [...document.querySelectorAll('#palace button')].find(b => b.textContent === t);
      villa.palace.start(mode);
      run(6);
      let n = 0;
      for (let k = 0; k < 40 && !P.finished; k++) {
        const i = document.querySelector('#palace .body > input[type=text]');
        if (i) {
          i.value = n++ < wrong ? 'не помню' : P.current.text;
          i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        } else if (btn('Дальше')) {
          btn('Дальше').click();
          run(6);
        }
      }
      return [
        P.finished,
        P.asked.length,
        P.score,
        document.querySelector('#palace .body').textContent.includes('Вспомнено'),
      ];
    },
    [mode, wrong]
  );
ok(
  'при вспоминании записка на леднике перевёрнута, после — снова список',
  await ev(() => {
    villa.palace.start('back');
    run(2);
    const back = villa.engine.note.userData.back;
    villa.palace.P.phase = 'placed';
    villa.palace.draw();
    return back && !villa.engine.note.userData.back && villa.engine.note.userData.lines === villa.palace.P.items.length;
  })
);
let r = await recall('random', 1);
ok(`вразбивку: все 12 мест, верно 11 (${r})`, r[0] && r[1] === 12 && r[2] === 11 && r[3]);
ok(
  'после вспоминания можно пройти только промолчавшие места',
  await ev(() => {
    const b = [...document.querySelectorAll('#palace button')].find(q =>
      q.textContent.startsWith('Пройти промолчавшие')
    );
    if (!b || !b.textContent.includes('(1)')) return false;
    b.click();
    run(6);
    const P = villa.palace.P;
    return (
      P.walking &&
      P.walking.length === 1 &&
      document.querySelector('#palace .body').textContent.includes('Промолчавшее место 1 из 1')
    );
  })
);
ok(
  'вразбивку дом называет место словом',
  await ev(() => {
    villa.palace.start('random');
    run(2);
    return /^(Первое|Второе|Третье|Четвёртое|Пятое|Шестое|Седьмое|Восьмое|Девятое|Десятое|Одиннадцатое|Двенадцатое) место\./.test(
      [...document.querySelectorAll('#palace .body > p')].map(q => q.textContent).find(t => t.includes('место.')) || ''
    );
  })
);
r = await recall('hand');
ok(`от ладони: пятёрка мест (${r})`, r[0] && r[1] === 5 && r[2] === 5);
r = await recall('forward', 3);
ok(`с начала (${r})`, r[0] && r[1] === 12 && r[2] === 9);
ok(
  'подвал ещё не вырос: не было полного вспоминания',
  await ev(() => !villa.engine.grown && !localStorage.getItem('villa.cellarRows'))
);
r = await recall('back');
ok(`с конца, целиком (${r})`, r[0] && r[2] === 12);
ok(
  'полное вспоминание растит пол подвала на ряд',
  await ev(
    () =>
      JSON.parse(localStorage.getItem('villa.cellarRows')).length === 1 &&
      !!villa.engine.grown &&
      villa.zoneAt(3.7, -3.5, -3.0) === 'cellar' &&
      document.querySelector('#palace .chalk-name')
  )
);
ok(
  'черту подписывают инициалами',
  await ev(() => {
    const i = document.querySelector('#palace .chalk-name input');
    i.value = 'Н. Я.';
    [...document.querySelectorAll('#palace .chalk-name button')][0].click();
    return localStorage.getItem('villa.initials') === 'Н. Я.';
  })
);
r = await recall('back');
ok(
  'повторное полное вспоминание того же дворца пол не растит',
  await ev(() => JSON.parse(localStorage.getItem('villa.cellarRows')).length === 1)
);
await ev(() => {
  villa.S.palaceOn = false;
  villa.goTo('cellar-edge');
  run(14);
});
await shot('cellar-grown');
ok(
  'пора повторить и тускнеет: срок по дням посещений, свет на вещах ниже',
  await ev(() => {
    const P = villa.palace.P,
      d = villa.palace.today();
    P.last = d - 3;
    P.due = d - 2;
    P.level = 0;
    const s1 = P.state(d);
    villa.palace.draw();
    return s1 === 'dusty' && P.bright(d) <= 0.5 && villa.S.dusty.has(P.zones()[0]);
  })
);
ok(
  'письмо дома о тускнеющем дворце — одно в день',
  await ev(() => {
    localStorage.removeItem('villa.palaceMail');
    const a = villa.palace.mail(),
      b = villa.palace.mail();
    return a && /забывать/.test(a.text) && a.loose && !b;
  })
);
ok(
  'строки дворцов в книге хранителей',
  await ev(() => villa.palace.lines().some(l => /^Двенадцать — 12 мест, разложено .+, вспомнено /.test(l)))
);
ok(
  'знаки дворца не видны, пока дворец не открыт',
  await ev(() => {
    villa.S.palaceOn = false;
    villa.draw((window.T += 40), 0.04);
    return villa.engine.palace.children.every(g => !g.visible);
  })
);

// ── вещи хранителей
ok(
  'вещи: 59 на местах, в гардеробной — вешалки и обувь',
  await ev(() => {
    villa.games.leave(true);
    villa.goTo('dressing');
    run(8);
    return (
      villa.belong.list.length === 59 &&
      villa.engine.belong.items.size >= 59 &&
      villa.ACTIONS.filter(a => a.kind === 'belong').length === 59
    );
  })
);
ok(
  'вещи: подсветка под курсором только вблизи',
  await ev(() => {
    const b = villa.belong.byId.get('hartley-tweed'),
      E = villa.engine;
    villa.rig.pos = [
      b.pos[0] + Math.sin(b.yaw - Math.PI / 2) * 1.2,
      b.pos[1] - 0.6,
      b.pos[2] + Math.cos(b.yaw - Math.PI / 2) * 1.2,
    ];
    const p = [b.pos[0], b.pos[1] - 0.45, b.pos[2]];
    villa.rig.yaw = Math.atan2(villa.rig.pos[0] - p[0], villa.rig.pos[2] - p[2]);
    villa.rig.pitch = 0;
    run(0.5);
    villa.belong.hover(innerWidth / 2, innerHeight / 2);
    const near = E.belong.hoverId === 'hartley-tweed';
    villa.goTo('dressing');
    run(4);
    villa.rig.pos = [villa.rig.pos[0], villa.rig.pos[1], villa.rig.pos[2]];
    villa.belong.hover(5, 5);
    return near && !E.belong.hoverId;
  })
);
ok(
  'вещи: взять, карточка, осмотр с вращением, положить на место',
  await ev(() => {
    villa.belong.take('hartley-tweed');
    run(1.5);
    const p = document.getElementById('paper'),
      card = !p.hidden && p.classList.contains('thing') && /Твидовый/.test(p.textContent) && villa.S.play === 'belong';
    [...document.querySelectorAll('#paper-nav button')].find(b => b.textContent === 'Повертеть').click();
    const yaw0 = villa.engine.inspect.yaw;
    document
      .getElementById('inspect')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const turned =
      villa.engine.inspect.yaw !== yaw0 &&
      !document.getElementById('inspect').hidden &&
      document.body.classList.contains('inspecting');
    document.getElementById('inspect-close').click();
    const back = !villa.engine.inspect && !document.body.classList.contains('inspecting');
    [...document.querySelectorAll('#paper-nav button')].find(b => b.textContent.startsWith('Положить')).click();
    run(1.5);
    return card && turned && back && !villa.belong.taken && p.hidden && villa.S.play !== 'belong';
  })
);
ok(
  'вещи: закрыть карточку крестиком — вещь возвращается на место, игрок снова ходит',
  await ev(() => {
    const id = 'irena-shoes',
      it = villa.engine.belong.items.get(id),
      before = it.M.elements.slice(12, 15).join(',');
    villa.goTo('dressing');
    run(6);
    villa.belong.take(id);
    run(1);
    const moved = villa.engine.belong.takenGroup.matrix.elements.slice(12, 15).join(',') !== before;
    document.getElementById('paper-close').click();
    run(0.2);
    const free = villa.S.play !== 'belong' && document.getElementById('paper').hidden && !villa.belong.taken;
    run(1.2);
    const home =
      !villa.engine.belong.taken && !villa.engine.belong.takenGroup && it.M.elements.slice(12, 15).join(',') === before;
    const p0 = villa.rig.pos.slice();
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    run(0.8);
    dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    const walked = Math.hypot(villa.rig.pos[0] - p0[0], villa.rig.pos[2] - p0[2]) > 0.2;
    // и шаг при взятой вещи тоже кладёт её
    villa.belong.take(id);
    run(1);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', key: 's' }));
    run(0.3);
    dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS', key: 's' }));
    run(1);
    return [moved, free, home, walked, !villa.belong.taken && villa.S.play !== 'belong'].every(Boolean);
  })
);
ok(
  'вещи: осмотренная попадает в записную книжку и в хранилище',
  await ev(
    () =>
      villa.belong.seen.has('hartley-tweed') &&
      Object.keys(localStorage).some(k => /belongings/.test(k) && localStorage.getItem(k).includes('hartley-tweed'))
  )
);
ok(
  'вещи: шинель полковника появляется только после записи 1917 года',
  await ev(() => {
    const s = villa.story.found,
      had = s.has('aureli-1917');
    s.delete('aureli-1917');
    villa.belong.tick((window.T += 2000));
    const hid =
      villa.engine.belong.items.get('colonel-greatcoat').hidden &&
      villa.ACTIONS.find(a => a.id === 'belong:colonel-greatcoat').hide();
    s.add('aureli-1917');
    villa.belong.tick((window.T += 2000));
    const shown = !villa.engine.belong.items.get('colonel-greatcoat').hidden;
    if (!had) s.delete('aureli-1917');
    return hid && shown;
  })
);
ok(
  'вещи: карманы пальто посетителя наполняются (дворец, ряды, финал)',
  await ev(() => {
    const b = villa.belong.byId.get('visitor-coat'),
      t = villa.belong.lines(b).join(' '),
      ex = b.extra.filter(e => villa.belong.cond(e.when));
    return ex.length > 0 && ex.every(e => t.includes(e.text.split('{')[0].slice(0, 24)));
  })
);
ok(
  'вещи: ключ из жилета Аурели — и часы бьют семь раз',
  await ev(() => {
    const wind = villa.ACTIONS.find(a => a.kind === 'wind'),
      before = wind.hide();
    villa.belong.take('aureli-waistcoat');
    run(1);
    [...document.querySelectorAll('#paper-nav button')].find(b => b.textContent === 'Взять ключ').click();
    [...document.querySelectorAll('#paper-nav button')].find(b => b.textContent.startsWith('Положить')).click();
    run(1.5);
    const after = !wind.hide();
    villa.act(wind);
    run(0.5);
    return (
      before &&
      after &&
      villa.belong.wind.strikes === 7 &&
      /пробили семь/.test(document.getElementById('toast').textContent)
    );
  })
);
ok(
  'двери по сезону: зимой в сад и на оба балкона закрыты, летом открыты',
  await ev(() => {
    const D = ['door-terrace', 'door-balcony-front', 'door-balcony-garden'];
    villa.time.setDate(new Date(2026, 11, 24));
    const win = D.every(d => villa.engine.shut.has(d)) && !villa.S.front;
    villa.time.setDate(new Date(2026, 6, 10));
    const sum = D.every(d => !villa.engine.shut.has(d)) && villa.S.front;
    villa.time.setDate(new Date(2026, 11, 24));
    return win && sum;
  })
);
ok(
  'автосвет: ясным зимним днём в светлой спальне ламп нет, на тёмном чердаке горят, вечером горят и в спальне',
  await ev(() => {
    villa.time.setLamps('auto');
    villa.time.setSky('clear');
    villa.setHour(12.5, true);
    const lit = z => {
      villa.goTo(z);
      run(6);
      villa.time.tickLamps(true);
      const a = villa.ACTIONS.find(q => q.kind === 'lamp' && q.zone === z);
      return villa.engine.lampState(a.group);
    };
    const day = !lit('bedroom') && lit('attic');
    villa.setHour(19, true);
    const eve = lit('bedroom');
    villa.time.setSky('auto');
    return day && eve;
  })
);
await page.keyboard.press('Escape');
// подсказка: третий день посещений без находок — строка в записной книжке и одно сообщение на экране
{
  const q = await browser.newContext({ viewport: { width: 960, height: 600 } }),
    p2 = await q.newPage();
  await q.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const d = n => new Date(Date.now() - n * 864e5).toDateString();
    localStorage.setItem('villa.visits', JSON.stringify([d(3), d(2), d(1)]));
    localStorage.setItem('villa.lastNew', '1');
    localStorage.setItem('villa.came', String(Date.now() - 3 * 864e5));
  });
  await house(p2);
  await p2.goto(URL0 + '?manual&q=eco&light=day');
  await p2.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 100000 });
  const h = await p2.evaluate(() => {
    const t = [...document.querySelectorAll('#found .hint')].map(e => e.textContent);
    return [t[0] || '', localStorage.getItem('villa.hintSeen') || ''];
  });
  ok(`подсказка после двух дней без находок: «${h[0]}»`, h[0].startsWith('Подсказка: ') && h[1] === h[0]);
  await q.close();
}
await browser.close();
console.log(bad.length ? 'Не прошло: ' + bad.join('\n') : 'Всё прошло');
process.exit(bad.length ? 1 : 0);
