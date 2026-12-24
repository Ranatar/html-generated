import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate, overlap, makeWalker } from '../src/core/validate.js';
import { ROOMS, ROUTE, VIEWS, viewById, LOCI } from '../src/rooms/index.js';
import { buildHouse, buildDynamic, floorOf } from '../src/build/index.js';
import { signature } from '../src/build/signature.js';
import { caster } from '../src/build/raycast.js';
import { MATERIALS } from '../src/core/materials.js';
import { Rig, ORBITS, wrap, aim } from '../src/core/rig.js';
import {
  Palace,
  Book,
  parseList,
  matches,
  routeLoci,
  pickToken,
  SURFACES,
  STAGES,
  ordinal,
} from '../src/core/palace.js';
import { sunDirection } from '../src/core/sun.js';
import {
  atmosphere,
  HOURS,
  DATES,
  bakeHours,
  datePair,
  blendHours,
  moonAt,
  moonPhase,
  dayOfYear,
  clockTrue,
  clockHour,
  clockStrikes,
} from '../src/core/light.js';
import {
  SECTIONS,
  sectionRects,
  ZONES,
  zonePath,
  zoneAt,
  LINKS,
  growCellar,
  CELLAR,
  zoneById,
} from '../src/core/house.js';
import { grownPiers } from '../src/rooms/cellar.js';
import { grownSolids, supports } from '../src/core/solids.js';
const mesh = buildHouse(),
  run = r => validate({ rooms: r || ROOMS, floorOf, mesh, route: ROUTE });

for (const c of run()) test('дом: ' + c.rule, () => assert.deepEqual(c.detail, []));

// Валидатор обязан ловить дефекты прежней сцены: портим данные и ждём отказа
const spoil = (zone, f) =>
    ROOMS.map(r =>
      r.zone === zone
        ? {
            ...r,
            items: r.items
              .map(i => ({ ...i }))
              .map(f)
              .filter(Boolean),
          }
        : r
    ),
  failed = r =>
    validate({ rooms: r, floorOf, route: ROUTE })
      .filter(c => !c.ok)
      .map(c => c.rule)
      .join(' | ');
test('валидатор: камин сквозь наружную стену', () =>
  assert.match(failed(spoil('living', i => (i.id === 'fireplace' ? { ...i, x: -12.4 } : i))), /не пересекает стены/));
test('валидатор: шкаф поперёк окна', () =>
  assert.match(failed(spoil('living', i => (i.id === 'bookcase' ? { ...i, x: -9.9, z: 8.7 } : i))), /не заслонены/));
test('валидатор: диван на проходе в гостиную', () =>
  assert.match(
    failed(spoil('living', i => (i.id === 'sofa' ? { ...i, x: -4.4, z: 5.4 } : i))),
    /не заслонены|проходит/
  ));
test('валидатор: пересечение повёрнутых тел', () => {
  const b = (x, ry) => ({ x, z: 0, hx: 1, hz: 0.1, y0: 0, y1: 1, ry, c: Math.cos(ry), s: Math.sin(ry) });
  assert.ok(overlap(b(0, 0), b(1.5, Math.PI / 2)) === 0);
  assert.ok(overlap(b(0, 0), b(1.5, 0)) > 0.15);
});

test('сетка: порядок вершин повторяем, обход треугольников согласован с нормалями', () => {
  assert.equal(signature(buildHouse()), signature(mesh));
  for (const b of [...mesh.batches, ...buildDynamic().batches]) {
    assert.ok(MATERIALS[b.mat], b.mat);
    assert.ok(b.pos.every(Number.isFinite) && b.nor.every(Number.isFinite), b.key);
    for (let i = 0; i < b.nor.length; i += 3)
      assert.ok(Math.hypot(b.nor[i], b.nor[i + 1], b.nor[i + 2]) > 0.9, `${b.key}: нормаль нулевой длины`);
    if (MATERIALS[b.mat].cut) continue;
    let bad = 0;
    for (let i = 0; i < b.idx.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map(k => b.idx[i + k] * 3),
        P = b.pos,
        N = b.nor,
        u = [0, 1, 2].map(k => P[q + k] - P[p + k]),
        v = [0, 1, 2].map(k => P[r + k] - P[p + k]),
        c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if ([0, 1, 2].reduce((s, k) => s + c[k] * (N[p + k] + N[q + k] + N[r + k]), 0) < -1e-9) bad++;
    }
    assert.equal(bad, 0, b.key);
  }
});
test('запечённый свет соответствует текущей геометрии', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../bake/light.json', import.meta.url)));
  assert.equal(m.verts, mesh.verts);
  assert.equal(m.signature, signature(mesh), 'геометрия изменилась — нужен npm run bake');
});

test('видимость: список слоёв есть для каждой зоны и включает её соседей', () => {
  const p = JSON.parse(fs.readFileSync(new URL('../bake/pvs.json', import.meta.url))),
    layers = new Set(mesh.batches.map(b => b.zone + '|' + b.layer));
  for (const z of ZONES) {
    assert.ok(p[z.id], z.id);
    for (const k of p[z.id]) assert.ok(layers.has(k), k);
    for (const l of LINKS)
      if (l.a === z.id || l.b === z.id)
        for (const k of layers)
          if (k.startsWith((l.a === z.id ? l.b : l.a) + '|')) assert.ok(p[z.id].includes(k), `${z.id}: ${k}`);
  }
});
test('граф: ссылки точек, маршрута и мест памяти целы', () => {
  assert.equal(new Set(VIEWS.map(v => v.id)).size, VIEWS.length);
  for (const r of ROUTE) assert.ok(viewById[r], r);
  for (const l of LOCI) assert.ok(viewById[l.view], l.id);
  for (const l of LINKS) for (const s of [l.a, l.b]) assert.ok(ZONES.some(z => z.id === s));
  for (const z of ZONES) assert.deepEqual(zonePath('court', z.id).slice().reverse()[0], z.id);
});
test('маршрут соседних точек не перескакивает через зоны', () => {
  for (let i = 1; i < ROUTE.length; i++)
    assert.ok(zonePath(viewById[ROUTE[i - 1]].zone, viewById[ROUTE[i]].zone).length <= 3, ROUTE[i]);
});
test('зона по координатам', () => {
  assert.equal(zoneAt(-8, 1.6, 4), 'living');
  assert.equal(zoneAt(-8, 5.2, 4), 'bedroom');
  assert.equal(zoneAt(0, 1, 30), 'court');
});

// ── камера
const pump = (r, t0, dt = 16, n = 1000) => {
  let t = t0;
  for (let i = 0; i < n && r.busy; i++) r.update((t += dt));
  return t;
};
test('камера: совпавшие углы и дистанция при другом центре всё равно доезжают', () => {
  const r = new Rig();
  r.orbit = { ...ORBITS.front, target: [20, 9, -20] };
  r.toOrbit('front', 0);
  r.update(16);
  assert.ok(r.busy);
  pump(r, 16);
  assert.deepEqual(r.orbit.target, ORBITS.front.target);
});
test('камера: повторный выбор той же точки', () => {
  const r = new Rig();
  for (let i = 0; i < 3; i++) {
    r.toOrbit('front', i * 5000);
    pump(r, i * 5000);
  }
  assert.ok(!r.busy);
  assert.ok(Math.abs(r.orbit.az - ORBITS.front.az) < 1e-9);
});
test('камера: быстрые переходы A → B → C кончаются в C', () => {
  const r = new Rig();
  let a = [],
    t = 0;
  for (const p of [[0, 1.6, 0], [5, 1.6, 5], [9, 1.6, 1]]) {
    r.jump(p, [0, 1, 0], t, () => a.push(p[0]));
    r.update((t += 100));
  }
  pump(r, t);
  assert.deepEqual(r.pos, [9, 1.6, 1]);
  assert.deepEqual(a, [9]);
  assert.equal(r.fade, 0);
});
test('камера: кратчайший поворот через границу угла', () => {
  const r = new Rig();
  r.mode = 'visit';
  r.pos = [0, 1.6, 0];
  r.yaw = 3.0;
  r.turn(
    [Math.sin(3.0) * 5, 1.6, Math.cos(3.0) * 5].map((v, i) => (i === 0 ? v : v)),
    0
  );
  let mx = 0,
    y = r.yaw;
  const end = r.move.end.yaw,
    need = Math.abs(wrap(end - 3.0));
  let t = 0,
    sum = 0;
  while (r.busy) {
    r.update((t += 16));
    sum += Math.abs(wrap(r.yaw - y));
    mx = Math.max(mx, Math.abs(wrap(r.yaw - y)));
    y = r.yaw;
  }
  assert.ok(sum <= need + 1e-6);
  assert.ok(mx < 0.3);
});
test('камера: жест прерывает облёт и отдаёт взгляд при ходьбе, путь доходит до конца', () => {
  const r = new Rig();
  r.toOrbit('garden', 0);
  r.update(300);
  r.drag(10, 0);
  assert.ok(!r.busy);
  r.mode = 'visit';
  r.pos = [0, 1.62, 0];
  let done = false;
  r.walk(
    Array.from({ length: 40 }, (_, i) => [0, 0, -i * 0.1]),
    3.9,
    [0, 1.6, -10],
    1000,
    () => {
      done = true;
    }
  );
  r.update(1400);
  r.drag(200, 0);
  const y = r.yaw;
  r.update(1600);
  assert.equal(r.yaw, y);
  pump(r, 1600);
  assert.ok(done);
  assert.ok(Math.abs(r.pos[2] + 3.9) < 1e-6);
});
test('камера: остановка на полпути и пределы масштаба', () => {
  const r = new Rig();
  r.mode = 'visit';
  r.walk(
    [[0, 0, 0], [0, 0, -5]],
    5,
    [0, 1, -9],
    0
  );
  r.update(800);
  assert.ok(r.stop());
  assert.ok(r.pos[2] < 0 && r.pos[2] > -5);
  for (let i = 0; i < 99; i++) r.zoom(0.5);
  assert.ok(r.fov >= 32);
  r.mode = 'orbit';
  for (let i = 0; i < 99; i++) r.zoom(2);
  assert.ok(r.orbit.dist <= 110);
});
test('камера: прицел смотрит на цель', () => {
  const { yaw, pitch } = aim([0, 1, 0], [3, 1, -3]);
  assert.ok(Math.abs(-Math.sin(yaw) - Math.SQRT1_2) < 1e-9 && Math.abs(-Math.cos(yaw) + Math.SQRT1_2) < 1e-9);
  assert.equal(pitch, 0);
});
test('путь: дом проходится от фонтана до верхней галереи одним следом', () => {
  const w = makeWalker(ROOMS, floorOf),
    p = w.path([5.1, -0.75, 31.2], [-0.3, 3.6, -4.7]);
  assert.ok(p);
  assert.ok(Math.abs(p[p.length - 1][1] - 3.6) < 1e-6);
});

// ── свет
test('свет: веса запечённых часов складываются в единицу, свет непрерывен по часу в любую дату', () => {
  for (const day of [1, 80, 172, 262, 355]) {
    let prev = null;
    for (let h = 0; h <= 24; h += 0.05) {
      const a = atmosphere(h, day);
      assert.ok(Math.abs(a.weights.reduce((x, y) => x + y, 0) - 1) < 1e-9);
      if (prev)
        for (const k of ['sun', 'lamp', 'out', 'in'])
          assert.ok(Math.abs(a[k] - prev[k]) < 0.12, `${k} в ${h} дня ${day}`);
      prev = a;
    }
  }
  assert.equal(atmosphere(20.5).sun, 0);
  assert.equal(atmosphere(2, 172).sun, 0);
});
test('свет: опорные часы дат — после восхода, полдень, перед закатом; даты смешиваются по склонению', () => {
  for (const d of Object.values(DATES)) {
    const h = bakeHours(d);
    assert.equal(h.length, 5);
    assert.equal(h[2], 12);
    for (const k of [0, 4]) {
      const e = atmosphere(h[k], d).elevation;
      assert.ok(e > 2 && e < 9, `${d}: ${e}`);
    }
  }
  assert.deepEqual(datePair(DATES.win), { a: 'win', b: 'eq', t: 0 });
  assert.equal(datePair(DATES.sum).t, 1);
  assert.ok(Math.abs(blendHours(DATES.eq)[4] - bakeHours(DATES.eq)[4]) < 1e-9);
});
test('Луна: фаза по дате, полная Луна стоит напротив солнца', () => {
  assert.ok(Math.abs(moonPhase(new Date(Date.UTC(2000, 0, 6, 18, 14)))) < 1e-6);
  const p = moonPhase(new Date(Date.UTC(2024, 3, 23, 23, 49)));
  assert.ok(Math.abs(p - 0.5) < 0.04, p);
  const m = moonAt(0, 114, 0.5);
  assert.ok(m.elevation > 10 && m.lit > 0.99);
  assert.equal(dayOfYear(new Date(2026, 11, 22)), 356);
});
test('разрезы: рассечённые тела не пересекают проём над лестницей', () => {
  for (const id in SECTIONS) assert.ok(sectionRects(id).length > 8);
  assert.ok(!sectionRects('long').some(r => r.kind === 'ink' && r.a < 1 && r.b > 1 && r.y0 > 3 && r.y1 < 3.7));
});
// ── дворец памяти
test('дворец: разбор списка, раскладка по порядку, лишнее не теряется', () => {
  assert.deepEqual(parseList('1. хлеб\n- соль; \n\n • ключ'), ['хлеб', 'соль', 'ключ']);
  const p = new Palace(LOCI),
    rest = p.place(Array.from({ length: LOCI.length + 2 }, (_, i) => 'пункт ' + i));
  assert.equal(rest.length, 2);
  assert.equal(p.items[0].locus.id, 'court-1');
  assert.equal(p.items.at(-1).locus.id, LOCI.at(-1).id);
  for (let i = 1; i < p.items.length; i++) assert.notEqual(p.items[i].token, p.items[i - 1].token);
});
test('дворец: обратный обход, ответы, счёт', () => {
  const p = new Palace(LOCI);
  p.place(['ёлка', 'письмо Марку', 'хлеб']);
  p.recall(-1);
  assert.equal(p.current.text, 'хлеб');
  assert.equal(p.visible(2), false);
  assert.equal(p.answer('ХЛЕБ!'), true);
  assert.ok(p.step());
  assert.equal(p.answer('письмо марко'), true);
  p.step();
  assert.equal(p.answer('сосна'), false);
  assert.ok(p.finished);
  assert.equal(p.score, 2);
  assert.equal(p.step(), false);
});
test('дворец: сравнение терпит опечатку в длинном слове, но не в коротком', () => {
  assert.ok(matches('елка', 'Ёлка'));
  assert.ok(matches('билеты на четверк', 'билеты на четверг'));
  assert.ok(!matches('кот', 'код'));
  assert.ok(!matches('', 'код'));
  assert.ok(matches('архив', 'позвонить в архив и узнать часы работы читального зала'));
  assert.ok(!matches('хлеб', 'позвонить в архив и узнать часы'));
});
test('дворец: испорченное сохранение не ломает страницу', () => {
  assert.deepEqual(Palace.texts('{'), []);
  assert.deepEqual(Palace.texts(null), []);
  const p = new Palace(LOCI);
  p.place(['а', 'б']);
  assert.deepEqual(Palace.texts(p.save()), ['а', 'б']);
});
test('солнце: полдень равноденствия и запад после полудня', () => {
  const s = sunDirection({ lat: 42, facadeAzimuth: 180, dayOfYear: 81, hour: 12 });
  assert.ok(Math.abs(s.elevation - 48) < 0.01 && Math.abs(s.azimuth - 180) < 1e-6 && s.dir[2] > 0);
  assert.ok(sunDirection({ lat: 42, facadeAzimuth: 180, dayOfYear: 81, hour: 16 }).dir[0] < 0);
});

// ── действия и рояль
const { ACTIONS } = await import('../src/rooms/actions.js'),
  { layout, keyAt } = await import('../src/render/keys.js'),
  { pianoSamples } = await import('../src/ui/sound.js');
test('рояль: 88 клавиш, под пальцем именно она', () => {
  const k = layout(1.3);
  assert.equal(k.length, 88);
  assert.equal(k.filter(q => !q.black).length, 52);
  for (const q of k) assert.equal(keyAt(k, q.x, q.black ? 0.75 : 0.83, 0.85), q.midi);
  assert.equal(keyAt(k, 0, 0.5, 0.85), null);
});
test('рояль: высота звука верна, звук затухает', () => {
  for (const m of [33, 57, 69, 93]) {
    const sr = 22050,
      s = pianoSamples(m, sr),
      f = 440 * 2 ** ((m - 69) / 12),
      P = q => {
        let a = 0,
          b = 0;
        for (let i = 2000; i < 12000; i++) {
          a += s[i] * Math.cos((2 * Math.PI * q * i) / sr);
          b += s[i] * Math.sin((2 * Math.PI * q * i) / sr);
        }
        return a * a + b * b;
      };
    assert.ok(P(f) > 8 * Math.max(P(f * 2 ** (1 / 12)), P(f / 2 ** (1 / 12))), 'нота ' + m);
    const e = (a, b) => s.slice(a, b).reduce((x, v) => x + v * v, 0) / (b - a);
    assert.ok(e(0, 4000) > 4 * e(s.length - 6000, s.length - 2000));
  }
});
test('действия: зоны существуют, точки лежат в своих комнатах', () => {
  for (const a of ACTIONS) {
    for (const z of a.sides || [a.zone])
      assert.ok(
        ZONES.some(q => q.id === z),
        a.id
      );
    if (a.zone) assert.equal(zoneAt(...a.at), a.zone, a.id);
    if (a.kind === 'tap') assert.ok(a.from[1] > a.bottom + 0.1, a.id);
  }
});

// ── лестницы, лучи, шахматы
const { stroll, spiralStep, groundHit } = await import('../src/core/walk.js'),
  chess = await import('../src/core/chess.js'),
  { PRELUDE } = await import('../src/ui/sound.js'),
  { wrapText } = await import('../src/render/games.js').catch(() => ({}));
test('ходьба: парадная лестница проходится клавишами вверх и вниз при любом заходе', () => {
  const w = makeWalker(ROOMS, floorOf);
  for (const x of [-1, -0.6, 0, 0.6, 1])
    for (const a of [-0.2, 0, 0.2])
      for (const up of [1, 0]) {
        if (up && Math.abs(x + a * 9) > 1.1 && Math.abs(x) === 1) continue;
        let p = up ? { x, z: 5.5, foot: 0 } : { x: x * 0.6, z: -4.6, foot: 3.6 };
        for (let i = 0; i < 420; i++)
          p = stroll(w, p.x, p.z, p.foot, Math.sin(a) * 0.04, (up ? -1 : 1) * Math.cos(a) * 0.04) || p;
        assert.ok(up ? p.foot > 3.5 : p.foot < 0.1, `x ${x}, угол ${a}: высота ${p.foot.toFixed(2)}`);
      }
});
test('ходьба: винтовая лестница ведёт из кабинета на чердак и обратно', () => {
  let p = { x: 4.95, z: 2.64, foot: 3.62 },
    yaw = -Math.PI / 2;
  for (let i = 0; i < 400; i++) {
    const q = spiralStep(p.x, p.z, p.foot, -Math.sin(yaw) * 0.035, -Math.cos(yaw) * 0.035);
    if (!q) break;
    p = q;
    yaw += q.turn;
  }
  assert.ok(p.foot > 7.1, String(p.foot));
  const w = makeWalker(ROOMS, floorOf);
  assert.ok(w.path([5, 3.6, 4], [0, 7.2, 0]) && w.path([0, 7.2, 0], [5, 3.6, 4]));
});
test('луч под ноги находит ступень, а не пол под ней', () => {
  const h = groundHit([0, 1.62, 5.5], [0, -0.12, -0.99]);
  assert.ok(h.at[1] > 0.4 && h.at[2] < 3.6, JSON.stringify(h));
  assert.equal(groundHit([0, 1.62, 5.5], [0, 0.2, -1]), null);
});
test('шахматы: число позиций совпадает с известными', () => {
  for (const [f, d, n] of [
    [chess.START, 3, 8902],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 2, 2039],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1', 3, 9483],
  ])
    assert.equal(chess.perft(chess.parse(f), d), n);
});
test('шахматы: соперник ставит мат в один ход, запись позиции обратима', () => {
  const s = chess.parse('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'),
    m = chess.think(s, { depth: 3 });
  assert.equal(chess.result(chess.make(s, m)), 'mate');
  assert.equal(chess.fen(chess.parse(chess.START)), chess.START);
});
test('граммофон: в прелюдии 32 такта по пять нот', () => {
  assert.equal(PRELUDE.length, 32);
  assert.ok(PRELUDE.every(b => b.length === 5 && b.every((n, i) => !i || n >= b[i - 1])));
});
if (wrapText)
  test('машинка: перенос строк не теряет слов', () => {
    const t = 'дочитать третий том и ответить на письмо из Самары до четверга';
    assert.equal(wrapText(t).join(' '), t);
    assert.ok(wrapText(t).every(s => s.length <= 34));
  });
test('часы в столовой: верные ночи по календарю, в високосный год тоже', () => {
  for (const y of [2027, 2028])
    for (const [m, d] of [[3, 7], [6, 13], [9, 18]]) {
      const day = dayOfYear(new Date(y, m, d));
      assert.ok(clockTrue(day - 1, y, 23), `${y}-${m + 1}-${d}: вечер накануне`);
      assert.ok(clockTrue(day, y, 1), `${y}-${m + 1}-${d}: после полуночи`);
      assert.ok(!clockTrue(day, y, 13), `${y}-${m + 1}-${d}: днём уже нет`);
      assert.ok(!clockTrue(day - 1, y, 11), `${y}-${m + 1}-${d}: утром накануне ещё нет`);
      assert.equal(clockHour(1.5, day, y), 1.5);
      assert.equal(clockStrikes(23.2, day - 1, y), 11);
    }
  const day = dayOfYear(new Date(2027, 3, 8));
  assert.ok(Math.abs(clockHour(15, day, 2027) - 15) >= 2);
  assert.equal(clockStrikes(15.66, day, 2027), ((Math.round(clockHour(15.66, day, 2027)) % 12) + 12) % 12 || 12);
});
// ── дворцы v2
const floorOfZone = z => (ZONES.find(x => x.id === z) || {}).floor ?? 0;
test('дворцы: маршрут — весь дом, этаж, отдельные комнаты; порядок обхода общий', () => {
  const all = routeLoci(LOCI),
    f1 = routeLoci(LOCI, { kind: 'floor', floor: 1 }, floorOfZone),
    rooms = routeLoci(LOCI, { kind: 'rooms', zones: ['kitchen', 'living'] });
  assert.equal(all.length, LOCI.length);
  assert.ok(f1.length > 5 && f1.every(l => floorOfZone(l.zone) === 1));
  assert.deepEqual(
    [...new Set(rooms.map(l => l.zone))],
    ['living', 'kitchen']
      .filter(z => LOCI.findIndex(l => l.zone === z) >= 0)
      .sort((a, b) => LOCI.findIndex(l => l.zone === a) - LOCI.findIndex(l => l.zone === b))
  );
});
test('дворцы: вещь по поверхности, соседние не повторяются, смена вещи', () => {
  assert.ok(SURFACES.table.includes(pickToken('table', 'хлеб')));
  assert.ok(SURFACES.wall.includes(pickToken('wall', 'x')));
  const p = new Palace(LOCI);
  p.place(['а', 'б', 'в', 'г', 'д', 'е', 'ж']);
  for (let i = 1; i < p.items.length; i++) assert.notEqual(p.items[i].token, p.items[i - 1].token);
  const t0 = p.items[0].token;
  p.retoken(0);
  assert.notEqual(p.items[0].token, t0);
  assert.ok(p.items[0].own);
});
test('дворцы: четыре способа вспоминать', () => {
  const p = new Palace(LOCI),
    T = Array.from({ length: 12 }, (_, i) => 'пункт ' + i);
  p.place(T);
  p.recall('forward');
  assert.equal(p.current.text, 'пункт 0');
  p.recall('back');
  assert.equal(p.current.text, 'пункт 11');
  p.recall('random');
  const seen = new Set();
  do seen.add(p.index);
  while (p.step());
  assert.equal(seen.size, 12);
  p.recall('hand', 4);
  assert.equal(p.current.text, 'пункт 4');
  assert.equal(p.asked.length, 5);
  for (let i = 0; i < 5; i++) {
    p.answer(p.current.text);
    p.step();
  }
  assert.ok(p.finished);
  assert.ok(p.hand(4) && p.hand(9) && !p.hand(5));
});
test('дворцы: повторение по ступеням 1-3-7-21-60, откат при ошибках, тускнение', () => {
  const p = new Palace(LOCI);
  p.place(['а', 'б', 'в', 'г', 'д'], { day: 10 });
  assert.equal(p.due, 11);
  assert.equal(p.state(10), 'fresh');
  assert.equal(p.state(11), 'due');
  assert.equal(p.state(12), 'dusty');
  const run = ok => {
    p.recall('back');
    for (const it of p.items) {
      p.answer(ok ? p.current.text : 'нет');
      p.step();
    }
  };
  run(true);
  assert.ok(p.review(12));
  assert.equal(p.level, 1);
  assert.equal(p.due, 12 + STAGES[1]);
  assert.equal(p.bright(13), 1);
  run(false);
  assert.ok(!p.review(15));
  assert.equal(p.level, 0);
  assert.equal(p.due, 16);
});
test('дворцы: книга — несколько дворцов, активный, сохранение v2 и перенос старого списка', () => {
  const b = new Book(LOCI, floorOfZone);
  b.load(null, JSON.stringify({ v: 1, items: ['ёлка', 'хлеб'] }), { day: 1 });
  assert.equal(b.list.length, 1);
  assert.equal(b.current.name, 'Первый');
  const r = b.add(
    'Кухня',
    { kind: 'rooms', zones: ['kitchen'] },
    ['соль', 'перец', 'мука', 'сахар', 'чай', 'кофе', 'рис'],
    { day: 2 }
  );
  assert.equal(r.rest.length, 2);
  assert.equal(b.active, r.palace.id);
  const c = new Book(LOCI, floorOfZone).load(b.serialize());
  assert.equal(c.list.length, 2);
  assert.equal(c.current.name, 'Кухня');
  assert.equal(c.current.items[0].locus.zone, 'kitchen');
  assert.equal(c.current.items[0].token, r.palace.items[0].token);
  c.remove(c.active);
  assert.equal(c.current.name, 'Первый');
  assert.deepEqual(new Book(LOCI, floorOfZone).load('{', null).list, []);
});
test('дворцы: опора каждого места лежит на поверхности дома — луч вниз или в стену попадает в сетку в пределах 2 см', () => {
  const cast = caster(mesh.batches),
    bad = [];
  for (const l of LOCI) {
    assert.ok(SURFACES[l.surface], l.id + ': ' + l.surface);
    const a = l.anchor,
      n = l.normal,
      lift = ['seat', 'bed'].includes(l.surface) ? 0.02 : 0;
    if (l.surface === 'water') continue; // вода — анимированная поверхность вне сетки дома
    const h = n
        ? cast([a[0] + n[0] * 0.05, a[1], a[2] + n[1] * 0.05], [-n[0], 0, -n[1]], 0.2)
        : cast([a[0], a[1] + 0.05, a[2]], [0, -1, 0], 0.2),
      gap = h ? h.d - 0.05 - lift : 1;
    if (Math.abs(gap) > 0.02) bad.push(`${l.id} ${gap.toFixed(3)}`);
    if (l.hand && Math.hypot(l.hand.p[0] - l.at[0], l.hand.p[2] - l.at[2]) > 2.3) bad.push(l.id + ' ладонь далеко');
  }
  assert.deepEqual(bad, []);
});
test('дворцы: порядковые числительные и обход промолчавших мест', () => {
  assert.deepEqual([1, 7, 12, 20, 40, 42, 72].map(ordinal), [
    'первое',
    'седьмое',
    'двенадцатое',
    'двадцатое',
    'сороковое',
    'сорок второе',
    'семьдесят второе',
  ]);
  const p = new Palace(LOCI);
  p.place(['а', 'б', 'в', 'г', 'д']);
  p.recall('forward');
  const ans = ['а', 'нет', 'в', 'нет', 'д'];
  for (const a of ans) {
    p.answer(a);
    p.step();
  }
  p.go(4);
  assert.ok(p.finished);
  assert.deepEqual(p.missed, [1, 3]);
  assert.ok(p.walk(p.missed));
  assert.equal(p.phase, 'placed');
  assert.equal(p.current.text, 'б');
  assert.ok(p.step());
  assert.equal(p.current.text, 'г');
  assert.ok(!p.step());
  p.recall('back');
  assert.equal(p.walking, null);
});
test('подвал растёт: край, зона, опора пола и столбы арочного ряда двигаются вместе', () => {
  try {
    growCellar(4);
    assert.equal(CELLAR.edge, 4.0 - 2.4);
    assert.equal(zoneById.cellar.rect[0], CELLAR.edge);
    assert.ok(supports(2.0, -3.0).includes(CELLAR.yBot));
    assert.ok(!supports(1.4, -3.0).includes(CELLAR.yBot));
    const s = grownSolids(grownPiers(4));
    assert.equal(s.length, 1);
    assert.ok(Math.abs(s[0].x - 2.25) < 1e-9 && s[0].y0 === CELLAR.yBot);
    const w = makeWalker(ROOMS, floorOf);
    w.setExtra(s);
    assert.ok(w.near(2.25, s[0].z).includes(s[0]));
    w.setExtra([]);
    assert.ok(!w.near(2.25, s[0].z).includes(s[0]));
  } finally {
    growCellar(0);
  }
});
