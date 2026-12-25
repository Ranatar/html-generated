// Вещи хранителей в доме: подсветка под курсором вблизи, взять — вещь снимается и поворачивается к вам, карточка сбоку;
// «Повертеть» открывает окно осмотра. Узнанное хранится в браузере; часть вещей открывается и меняется по ходу истории.
import { HANDS, DOCS } from '../story/texts.js';
import { KEEPERS_COUNT } from '../story/belongings.js';
import { play as playMusic, RANK } from './music.js';
import { placeBelongings, fixtures } from '../rooms/belongings-place.js';

const WHO = { colonel: 'Хозяина нет в книге хранителей', visitor: 'Ваше', null: 'Чья — неизвестно' };

export function mountBelongings({
  engine,
  rig,
  S,
  store,
  story,
  games,
  palace,
  $,
  el,
  sheet,
  toast,
  walker,
  makeSolid,
  sight,
}) {
  const list = placeBelongings(),
    byId = new Map(list.map(b => [b.id, b])),
    seen = new Set(JSON.parse(store.get('belongings') || '[]')),
    hands = new Map();
  for (const d of DOCS) {
    if (!hands.has(d.hand)) hands.set(d.hand, []);
    hands.get(d.hand).push(d.id);
  }
  const save = () => store.set('belongings', JSON.stringify([...seen]));
  const visits = () => {
    try {
      return JSON.parse(store.get('visits') || '[]').length;
    } catch {
      return 1;
    }
  };
  const rows = () => {
    try {
      return JSON.parse(store.get('cellarRows') || '[]').length;
    } catch {
      return 0;
    }
  };
  /** Условие из данных: doc:ID, seen:ID, palace, rows, done, visits:N. */
  function cond(c) {
    if (!c) return true;
    const [k, v] = c.split(':');
    if (k === 'doc') return story().found.has(v);
    if (k === 'seen') return seen.has(v);
    if (k === 'palace') return !!(palace() && palace().book.list.length);
    if (k === 'rows') return rows() > 0;
    if (k === 'done') return !!story().done;
    if (k === 'visits') return visits() >= +v;
    return false;
  }
  const hidden = b => !!b.hidden && !cond(b.hidden);
  const ownerKnown = b =>
    b.owner === 'visitor' ||
    (b.owner === 'colonel'
      ? cond('doc:aureli-1917')
      : !!b.owner && (hands.get(b.owner) || []).some(id => story().found.has(id)));
  const nextYear = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toLocaleDateString('ru-RU');
  };
  const palaceFirst = () => {
    const P = palace(),
      p = P && P.book.list[0];
    return p && p.items[0] ? p.items[0].text : '…';
  };
  const fill = t =>
    t
      .replace('{initials}', store.get('initials') || '…')
      .replace('{nextYear}', nextYear())
      .replace('{palaceFirst}', palaceFirst());

  // ── сцена: вещи и подставки
  const fx = fixtures();
  engine.setBelongings([
    ...list.map(b => ({
      id: b.id,
      zone: b.zone,
      kind: b.kind,
      opt: b.opt,
      pos: b.pos,
      yaw: b.yaw,
      hangs: b.hangs,
      hidden: hidden(b),
    })),
    ...fx.map(f => ({ id: 'fixture:' + f.kind, zone: f.zone, kind: f.kind, pos: f.pos, yaw: f.yaw })),
  ]);
  for (const f of fx)
    if (f.solid)
      walker.setExtra(
        [makeSolid('stand-' + f.kind, f.pos[0], f.pos[2], f.solid, f.solid, f.pos[1], f.pos[1] + 1.9)],
        'fixture-' + f.kind
      );
  /** Действия для кнопок и касаний: по одному на вещь. */
  const actions = list.map(b => ({
    id: 'belong:' + b.id,
    kind: 'belong',
    bid: b.id,
    zone: b.zone,
    at: b.reach,
    r: b.hangs ? 0.32 : 0.16,
    on: 'Взять: ' + b.title.split(/[,.«]/)[0].trim().toLowerCase(),
    hide: () => hidden(b) || taken === b.id,
  }));

  // ── подсветка вблизи
  let hoverId = null;
  function hover(x, y) {
    if (S.mode !== 'visit' || (S.play && S.play !== 'seat') || engine.inspect) return set(null);
    const { o, d } = engine.ray(x, y);
    let best = null,
      bt = 2.2;
    for (const a of actions) {
      if (a.zone !== S.zone || a.hide()) continue;
      const q = a.at.map((v, i) => v - o[i]),
        t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
      if (t < 0.2 || t > bt) continue;
      if (Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) < a.r && sight(rig.pos, a.at)) {
        bt = t;
        best = a.bid;
      }
    }
    set(best);
  }
  function set(id) {
    if (id === hoverId) return;
    hoverId = id;
    engine.belongHover(id);
    document.body.style.cursor = id ? 'pointer' : '';
    rig.dirty = true;
  }

  // ── взять: вещь выходит к вам
  let taken = null,
    anim = null;
  const M4 = (pos, yaw) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, pos[0], pos[1], pos[2], 1];
  };
  function take(id) {
    const b = byId.get(id);
    if (!b || hidden(b)) return;
    if (taken) putBack(true);
    set(null);
    taken = id;
    // откуда смотреть: висящую вещь — снимают и поворачивают лицом; прочее — приподнимают
    const front =
      b.place === 'dressing' && b.hangs
        ? b.yaw - Math.PI / 2
        : b.place === 'dressing' || b.shelf || b.jar || b.drawer
          ? b.yaw
          : Math.atan2(rig.pos[0] - b.pos[0], rig.pos[2] - b.pos[2]);
    const fv = [Math.sin(front), Math.cos(front)],
      out = b.hangs ? 0.55 : b.shelf ? 0.18 : 0.12,
      up = b.hangs ? -0.1 : b.place === 'foyer' && b.pos[1] < 0.5 ? 0.55 : 0.1;
    const to = [b.pos[0] + fv[0] * out, b.pos[1] + up, b.pos[2] + fv[1] * out],
      look = b.hangs ? [to[0], to[1] - 0.5, to[2]] : [to[0], to[1] + 0.06, to[2]];
    const eye = [
      look[0] + fv[0] * (b.hangs ? 1.35 : 0.62),
      look[1] + (b.hangs ? 0.12 : 0.34),
      look[2] + fv[1] * (b.hangs ? 1.35 : 0.62),
    ];
    const g = engine.belongTake(id);
    anim = { g, from: b.yaw, to: front, a: b.pos, b: to, t: 0 };
    games.enter('belong', { eye, look }, { fov: 50 });
    card(id);
    if (!seen.has(id)) {
      // полковник — не хранитель: своей темы нет, только чужой звук при первом осмотре шинели (docs/plan-music.md)
      if (id === 'colonel-greatcoat') playMusic('colonel', { rank: RANK.motif, delay: 0.4 });
      seen.add(id);
      save();
      story().renderList();
    }
    rig.dirty = true;
  }
  /** Положить вещь: по умолчанию она плавно возвращается на своё место (quick — сразу, перед другой вещью). */
  function putBack(quick = false) {
    if (!taken) return;
    engine.belongInspect(null);
    $('inspect').hidden = true;
    document.body.classList.remove('inspecting');
    $('paper').classList.remove('thing');
    const at = anim && pose(anim);
    taken = null;
    if (quick || !at) {
      anim = null;
      engine.belongTake(null);
    } else anim = { g: anim.g, a: at.p, b: anim.a, from: at.yaw, to: anim.from, t: 0, back: true };
    rig.dirty = true;
  }
  const pose = q => {
    const k = q.t * q.t * (3 - 2 * q.t);
    return {
      p: q.a.map((v, i) => v + (q.b[i] - v) * k),
      yaw: q.from + (((q.to - q.from + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k,
    };
  };
  function step(dt) {
    if (taken && S.play !== 'belong') {
      putBack();
      $('paper').hidden = true;
    }
    if (!anim) return;
    anim.t = Math.min(1, anim.t + dt / (anim.back ? 0.45 : 0.55));
    const q = pose(anim);
    anim.g.matrix.fromArray(M4(q.p, q.yaw));
    rig.dirty = true;
    if (anim.t >= 1 && anim.back) {
      // долетела: снова в общей сетке комнаты, на прежнем месте
      anim = null;
      if (!taken) engine.belongTake(null);
    }
  }

  // ── карточка
  function lines(b) {
    const ex = (b.extra || []).filter(e => cond(e.when));
    const pocketEx = ex.filter(e => e.pocket).map(e => fill(e.text)),
      textEx = ex.filter(e => !e.pocket).map(e => fill(e.text));
    const out = [];
    if (b.label) out.push('Метка: ' + fill(b.label) + '.');
    if (b.pocket || pocketEx.length)
      out.push(
        (b.kind === 'chest' || b.place === 'attic' ? 'Внутри: ' : 'В кармане: ') +
          (pocketEx.length ? pocketEx.join(' ') : fill(b.pocket))
      );
    out.push(fill(b.text), ...textEx);
    return out;
  }
  function card(id, remote = false) {
    const b = byId.get(id),
      p = $('paper'),
      h = (b.owner && HANDS[b.owner]) || null,
      known = ownerKnown(b);
    p.style.setProperty('--paper', h ? h.paper : '#ece2cc');
    p.style.setProperty('--ink', h ? h.ink : '#2e241b');
    p.style.setProperty('--hand', 'Cormorant, Georgia, serif');
    p.style.setProperty('--size', '20px');
    p.classList.remove('typed');
    p.classList.toggle('thing', !remote);
    $('paper-title').textContent = b.title;
    $('paper-text').replaceChildren(...lines(b).map(t => el('p', { textContent: t })));
    $('paper-who').textContent = known
      ? (h ? `${h.name}${b.year ? ', ' + b.year : ''}` : WHO[b.owner]) + (b.owner === 'colonel' ? ', 1917' : '')
      : WHO.null;
    const nav = $('paper-nav');
    nav.replaceChildren();
    if (!remote)
      nav.append(el('button', { className: 'turn', textContent: 'Повертеть', onclick: () => inspect(true) }));
    if (b.gives === 'clock-key' && !store.get('clockKey'))
      nav.append(
        el('button', {
          textContent: 'Взять ключ',
          onclick: () => {
            store.set('clockKey', '1');
            toast('Ключ в кармане. Часы в столовой можно завести.');
            card(id, remote);
          },
        })
      );
    if (!remote)
      nav.append(
        el('button', {
          textContent: 'Положить на место',
          onclick: () => {
            $('paper').hidden = true;
            games.leave();
          },
        })
      );
    p.hidden = false;
    p.scrollTop = 0;
    p.tabIndex = -1;
    p.focus({ preventScroll: true });
  }

  // ── окно осмотра
  let drag = null;
  function inspect(on) {
    if (on && taken) {
      engine.belongInspect(taken);
      $('inspect').hidden = false;
      document.body.classList.add('inspecting');
      $('inspect').focus({ preventScroll: true });
    } else {
      engine.belongInspect(null);
      $('inspect').hidden = true;
      document.body.classList.remove('inspecting');
    }
    rig.dirty = true;
  }
  const box = $('inspect');
  box.addEventListener('pointerdown', e => {
    box.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    engine.inspectView((e.clientX - drag.x) * 0.01, (e.clientY - drag.y) * 0.008, null);
    drag = { x: e.clientX, y: e.clientY };
    rig.dirty = true;
  });
  for (const t of ['pointerup', 'pointercancel'])
    box.addEventListener(t, () => {
      drag = null;
    });
  box.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      engine.inspectView(0, 0, engine.inspect.zoom * Math.exp(e.deltaY * 0.001));
      rig.dirty = true;
    },
    { passive: false }
  );
  box.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
    if (k) {
      engine.inspectView(k[0], k[1], null);
      rig.dirty = true;
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=') engine.inspectView(0, 0, engine.inspect.zoom * 0.85);
    else if (e.key === '-') engine.inspectView(0, 0, engine.inspect.zoom / 0.85);
    else if (e.key === 'Escape') {
      inspect(false);
      e.stopPropagation();
    }
    rig.dirty = true;
  });
  $('inspect-close').onclick = () => inspect(false);

  /** Раз в секунду: вещи, которые открылись по ходу истории. */
  let last = 0;
  function tick(t) {
    if (t - last < 1000) return;
    last = t;
    for (const b of list) if (b.hidden) engine.belongHidden(b.id, hidden(b));
  }
  /** Раздел «Вещи» в записной книжке. */
  function foundList() {
    const L = list.filter(b => seen.has(b.id));
    if (!L.length) return [];
    return [
      el('h3', { textContent: `Вещи — ${L.length} из ${list.length}` }),
      el(
        'ol',
        { className: 'docs' },
        ...L.map(b =>
          el(
            'li',
            {},
            el(
              'button',
              {
                onclick: () => {
                  sheet(null);
                  card(b.id, true);
                },
              },
              el('b', { textContent: b.title }),
              el('small', {
                textContent: ownerKnown(b)
                  ? b.owner && HANDS[b.owner]
                    ? HANDS[b.owner].name
                    : WHO[b.owner]
                  : WHO.null,
              })
            )
          )
        )
      ),
    ];
  }
  /** Завести часы в столовой ключом Аурели: бьют по разу за каждого, кто держал дом. */
  const wind = { kind: 'wind', strikes: KEEPERS_COUNT };
  return {
    actions,
    take,
    putBack,
    hover,
    step,
    tick,
    card,
    foundList,
    seen,
    list,
    byId,
    get taken() {
      return taken;
    },
    inspect,
    wind,
    cond,
    lines,
  };
}
