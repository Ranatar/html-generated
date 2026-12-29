// Панель дворцов памяти: книга дворцов, создание (имя, маршрут, список), раскладка по местам дома и четыре способа вспоминать.
// Активный дворец разложен в доме вещами; у каждого пятого места — бронзовая ладонь. Хранится в браузере.
import { Book, parseList, MAX_PALACES, TOKENS, ordinal } from '../core/palace.js';
import { zoneById, ZONES } from '../core/house.js';
import { placeNote, palaceLine } from './palace-music.js';
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return e;
};
const floorOf = z => zoneById[z].floor ?? 0,
  FLOOR_NAMES = ['Первый этаж и сад', 'Второй этаж', 'Чердак'];
const STATE = { fresh: 'свежий', due: 'пора повторить', dusty: 'тускнеет' };
const MODES = [
  ['back', 'С конца', 'с последнего места к первому'],
  ['forward', 'С начала', 'с первого места к последнему'],
  ['random', 'Вразбивку', 'дом называет номер места, вы находите его по ладоням'],
  ['hand', 'От ладони', 'пятёрка мест у ближайшей ладони'],
];
const when = (S, engine) => {
  const h = S.hour ?? 12,
    hm = `в ${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`,
    p = engine.precip || {},
    part = h < 5 ? 'ночью' : h < 11 ? 'утром' : h < 17 ? 'днём' : h < 22 ? 'вечером' : 'ночью',
    sky = p.snow && p.snow.visible ? ', в снег' : p.rain && p.rain.visible ? ', в дождь' : '';
  return hm + ', ' + part + sky;
};
const places = n =>
  n +
  ' ' +
  (n % 10 === 1 && n % 100 !== 11
    ? 'место'
    : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)
      ? 'места'
      : 'мест');
const date = () => new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export function mountPalace({
  box,
  loci,
  viewById,
  goTo,
  engine,
  rig,
  store,
  view,
  onFull = () => false,
  initials = () => {},
}) {
  box.setAttribute('aria-live', 'polite'); // ответ дома («Верно: …», «Вспомнено 3 из 4») экранный чтец читает сам
  const book = new Book(loci, floorOf),
    today = () => {
      try {
        return Math.max(1, JSON.parse(store.get('visits') || '[]').length);
      } catch {
        return 1;
      }
    };
  let screen = 'work',
    extra = [],
    draft = null,
    mode = 'back',
    grewNow = false;
  const P = () => book.current,
    save = () => store.set('palaces', book.serialize());
  const hue = p => (30 + 47 * Math.max(0, book.list.indexOf(p))) % 360;
  const draw = () => {
    const p = P();
    dusty();
    if (!p) {
      engine.setPalace([]);
      engine.setNote(null);
      rig.dirty = true;
      return;
    }
    const b = p.bright(today()),
      h = hue(p);
    const st = p.state(today());
    engine.setPalace(
      p.items.map((it, i) => {
        const show = p.visible(i) && it.state !== 'skip',
          l = it.locus;
        return {
          id: l.id,
          anchor: l.anchor,
          normal: l.normal,
          surface: l.surface,
          card: l.card,
          yaw: l.yaw,
          zone: l.zone,
          at: l.at,
          token: it.token,
          hand: p.hand(i) ? l.hand || { p: [l.anchor[0] + 0.25, l.anchor[1], l.anchor[2]] } : null,
          hue: h,
          bright: b,
          shown: show,
          current: i === p.index && !(p.phase === 'recall' && p.mode === 'random' && it.state === 'hidden'),
          label: show ? it.text : '',
        };
      }),
      { dust: st === 'dusty', fade: st === 'dusty' }
    );
    // записка на леднике: разложенное зачёркнуто, не поместившееся — нет; при вспоминании лист перевёрнут
    engine.setNote({
      title: p.name,
      lines: [...p.items.map(it => ({ text: it.text, struck: true })), ...extra.map(text => ({ text, struck: false }))],
      back: p.phase === 'recall',
      fade: st === 'dusty',
      hue: h,
    });
    rig.dirty = true;
  };
  /** Подойти к нынешнему месту; при вспоминании вразбивку дом только называет номер, искать — посетителю. */
  const visit = (force = false) => {
    const p = P(),
      c = p && p.current;
    if (!c) return;
    draw();
    if (p.phase === 'recall' && p.mode === 'random' && !force) {
      render();
      return;
    }
    const v = viewById[c.locus.view],
      s = view();
    if (s.view === v.id && !s.target && s.mode === 'visit') rig.turn(c.locus.at, performance.now());
    else goTo(v.id, c.locus.at);
    render();
  };
  /** Комнаты дворцов, которые тускнеют: свет там зажигается не сразу. */
  const dusty = () => {
    const d = today();
    view().dusty = new Set(book.list.filter(p => p.state(d) === 'dusty').flatMap(p => p.zones()));
  };
  /** Письмо дома о тускнеющих дворцах — не чаще раза в день посещений. */
  const mail = () => {
    const d = today();
    if (+(store.get('palaceMail') || 0) >= d) return null;
    const due = book.list
      .filter(p => p.state(d) !== 'fresh')
      .sort((a, b) => (b.state(d) === 'dusty') - (a.state(d) === 'dusty'));
    if (!due.length) return null;
    const p = due[0],
      z = p
        .zones()
        .slice(0, 2)
        .map(q => zoneById[q].title.toLowerCase());
    store.set('palaceMail', String(d));
    const text =
      p.state(d) === 'dusty'
        ? `Давно никто не заходил — ${z.join(', ')}. Кое-что там начинает себя забывать. Вещи «${p.name}» лежат, но уже не уверены, что их положили нарочно.`
        : `${z[0][0].toUpperCase() + z[0].slice(1)} тускнеет. Вещи «${p.name}» ждут, когда их спросят. Срок подошёл; если пройти их сегодня, они вспомнят, зачем лежат.`;
    return { id: 'house-palace', item: 'mailbox', hand: 'house', title: 'Письмо без подписи', loose: true, text };
  };
  const lines = () => book.list.map(p => p.line());
  const pick = i => {
    const p = P();
    if (!p || i < 0 || i >= p.items.length) return;
    if (p.go(i)) visit(true);
  };
  const where = it => `${zoneById[it.locus.zone].title}, ${it.locus.title.toLowerCase()}`;
  const acts = (...b) => el('div', { className: 'acts' }, ...b),
    btn = (t, f, c = '') => el('button', { textContent: t, onclick: f, className: c });
  const list = p => {
    const o = el('ol', { className: 'loci' });
    p.items.forEach((it, i) => {
      const show = p.visible(i) && it.state !== 'skip',
        li = el(
          'li',
          { className: (i === p.index ? 'now ' : '') + (p.phase === 'recall' ? it.state || '' : '') },
          el(
            'button',
            { onclick: () => pick(i), title: 'Пойти к этому месту' },
            el('span', { textContent: (p.hand(i) ? '✋' : '') + (i + 1) }),
            el(
              'div',
              {},
              el('b', { textContent: show ? it.text : '…' }),
              el('small', { textContent: where(it) + (show && p.phase === 'placed' ? ` — ${TOKENS[it.token]}` : '') })
            )
          )
        );
      o.append(li);
    });
    return o;
  };
  function render() {
    paint();
    box.scrollTop = 0;
  }
  function finish() {
    const p = P(),
      full = p.review(today(), date());
    grewNow = false;
    if (full) setTimeout(() => palaceLine(p), 1900); // целиком вспомненный дворец звучит своей линией
    if (full && !p.grew && p.items.length >= 7) {
      p.grew = true;
      grewNow = !!onFull(p);
    }
    save();
    draw();
  }

  /** Книга: все дворцы с состоянием. */
  function shelf() {
    box.append(el('p', { textContent: 'Дворцов может быть несколько; в доме разложен один — активный.' }));
    const ul = el('ol', { className: 'loci' });
    for (const p of book.list) {
      const st = p.state(today());
      ul.append(
        el(
          'li',
          { className: p.id === book.active ? 'now' : '' },
          el(
            'div',
            { className: 'palace-row' },
            el(
              'div',
              {},
              el('b', { textContent: p.name }),
              el('small', {
                textContent: `${places(p.items.length)} · ${STATE[st]}${p.placed ? ' · разложено ' + p.placed.date + ', ' + p.placed.when : ''}`,
              })
            ),
            acts(
              p.id !== book.active
                ? btn('Сделать активным', () => {
                    book.active = p.id;
                    save();
                    screen = 'work';
                    p.phase = 'placed';
                    p.index = 0;
                    draw();
                    render();
                  })
                : null,
              btn(
                'Вспомнить',
                () => {
                  book.active = p.id;
                  save();
                  screen = 'work';
                  start(mode);
                },
                st === 'fresh' ? '' : 'primary'
              ),
              btn('Разложить заново', () => {
                draft = { name: p.name, route: p.route, text: p.items.map(i => i.text).join('\n'), replace: p.id };
                screen = 'new';
                render();
              }),
              btn(
                'Удалить',
                () => {
                  if (confirmDel === p.id) {
                    book.remove(p.id);
                    confirmDel = null;
                    save();
                    draw();
                  } else confirmDel = p.id;
                  render();
                },
                confirmDel === p.id ? 'primary' : ''
              )
            )
          )
        )
      );
    }
    box.append(
      ul,
      acts(
        book.list.length < MAX_PALACES
          ? btn(
              'Новый дворец',
              () => {
                draft = null;
                screen = 'new';
                render();
              },
              book.list.length ? '' : 'primary'
            )
          : el('span', { className: 'fine', textContent: `Не больше ${MAX_PALACES} дворцов.` }),
        P()
          ? btn('К активному', () => {
              screen = 'work';
              render();
            })
          : null
      )
    );
    if (confirmDel)
      box.append(el('p', { className: 'fine', textContent: 'Нажмите «Удалить» ещё раз, чтобы стереть дворец.' }));
  }
  let confirmDel = null;

  /** Создание: имя, маршрут, список. */
  function form() {
    const d = draft || {
      name: book.list.length ? 'Дворец ' + (book.list.length + 1) : 'Первый',
      route: { kind: 'all' },
      text: '',
    };
    draft = d;
    const name = el('input', {
      type: 'text',
      value: d.name,
      maxLength: 40,
      oninput: () => {
        d.name = name.value;
      },
    });
    name.setAttribute('aria-label', 'Имя дворца');
    const count = el('p', { className: 'fine' }),
      recount = () => {
        const n = book.lociOf(d.route).length;
        count.textContent = `Мест на маршруте: ${n}.`;
      };
    const kinds = el('div', { className: 'seg', role: 'radiogroup' }),
      rooms = el('div', { className: 'rooms-pick' }),
      floorSel = el('select', {
        onchange: () => {
          d.route = { kind: 'floor', floor: +floorSel.value };
          recount();
        },
      });
    FLOOR_NAMES.forEach((t, i) =>
      floorSel.append(el('option', { value: i, textContent: t, selected: d.route.floor === i }))
    );
    floorSel.setAttribute('aria-label', 'Этаж');
    const zones = ZONES.filter(z => loci.some(l => l.zone === z.id)),
      picked = new Set(d.route.kind === 'rooms' ? d.route.zones : []);
    for (const f of [0, 1, 2]) {
      const g = zones.filter(z => floorOf(z.id) === f);
      if (!g.length) continue;
      rooms.append(el('small', { textContent: FLOOR_NAMES[f] }));
      for (const z of g) {
        const c = el('input', {
          type: 'checkbox',
          checked: picked.has(z.id),
          onchange: () => {
            if (c.checked) picked.add(z.id);
            else picked.delete(z.id);
            d.route = { kind: 'rooms', zones: zones.map(q => q.id).filter(q => picked.has(q)) };
            recount();
          },
        });
        rooms.append(el('label', {}, c, ' ' + z.title + ` (${loci.filter(l => l.zone === z.id).length})`));
      }
    }
    const setKind = k => {
      d.route =
        k === 'all'
          ? { kind: 'all' }
          : k === 'floor'
            ? { kind: 'floor', floor: +floorSel.value }
            : { kind: 'rooms', zones: zones.map(q => q.id).filter(q => picked.has(q)) };
      for (const b of kinds.children) b.setAttribute('aria-pressed', String(b.dataset.k === k));
      floorSel.hidden = k !== 'floor';
      rooms.hidden = k !== 'rooms';
      recount();
    };
    for (const [k, t] of [
      ['all', 'Весь дом'],
      ['floor', 'Этаж'],
      ['rooms', 'Комнаты'],
    ])
      (kinds.append(el('button', { textContent: t, onclick: () => setKind(k), type: 'button' })),
        (kinds.lastChild.dataset.k = k));
    const t = el('textarea', {
      value: d.text,
      placeholder: 'Например:\nпозвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг',
      oninput: () => {
        d.text = t.value;
      },
    });
    t.setAttribute('aria-label', 'Список, по одному пункту на строку');
    const ol = el('ol', { className: 'steps' });
    for (const q of [
      'Впишите, что хотите запомнить: дела, покупки, тезисы, имена.',
      'Дом положит на каждое место маршрута свою вещь и пункт к ней.',
      'Обойдите места. У каждого свяжите пункт с вещью и комнатой в одну нелепую картину.',
      'Потом вспомните: с конца, с начала, вразбивку или от ладони.',
    ])
      ol.append(el('li', { textContent: q }));
    box.append(
      el('p', { textContent: 'Старый приём ораторов: легче запомнить путь по дому, чем список.' }),
      ol,
      el('label', { className: 'field' }, 'Имя ', name),
      el('p', { className: 'fine', textContent: 'Маршрут' }),
      kinds,
      floorSel,
      rooms,
      count,
      t,
      acts(
        btn(
          'Разложить по дому',
          () => {
            const l = parseList(t.value);
            if (!l.length) {
              t.focus();
              return;
            }
            if (d.route.kind === 'rooms' && !d.route.zones.length) return;
            create(d, l);
          },
          'primary'
        ),
        !d.text
          ? btn('Подставить пример', () => {
              t.value = d.text =
                'позвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг\nлампочка в прихожую\nдочитать Спинозу';
              t.focus();
            })
          : null,
        book.list.length
          ? btn('Отмена', () => {
              draft = null;
              screen = book.current ? 'work' : 'shelf';
              render();
            })
          : null
      )
    );
    setKind(d.route.kind);
  }
  function create(d, texts) {
    if (d.replace) book.remove(d.replace);
    const r = book.add(d.name.trim() || 'Дворец', d.route, texts, {
      day: today(),
      date: date(),
      when: when(view(), engine),
    });
    if (!r) return;
    extra = r.rest;
    draft = null;
    screen = 'work';
    save();
    visit();
  }
  /** Черта внизу подписывается инициалами посетителя — спрашиваются один раз. */
  function chalkName() {
    const has = store.get('initials'),
      i = el('input', { type: 'text', maxLength: 12, value: has || '', placeholder: 'Н. Я.' });
    i.setAttribute('aria-label', 'Инициалы для меловой черты');
    const go = () => {
      if (!i.value.trim()) return;
      initials(i.value);
      grewNow = false;
      render();
    };
    i.onkeydown = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        go();
      }
    };
    return el(
      'div',
      { className: 'chalk-name' },
      el('p', {
        textContent: has
          ? 'Внизу, у края, легла новая плита, и на ней ваша черта.'
          : 'Внизу, у края, легла новая плита. Чем подписать черту на ней?',
      }),
      has ? null : i,
      has ? null : acts(btn('Подписать', go, 'primary'))
    );
  }
  function start(m) {
    const p = P();
    mode = m;
    let s = 0;
    if (m === 'hand') {
      const pos = rig.pos || [0, 0, 0];
      let best = 1e9;
      p.items.forEach((it, i) => {
        if (!p.hand(i)) return;
        const a = it.locus.at,
          d = Math.hypot(a[0] - pos[0], a[1] - pos[1], a[2] - pos[2]);
        if (d < best) {
          best = d;
          s = i - 4;
        }
      });
      if (best === 1e9) s = 0;
    }
    p.recall(m, s);
    visit();
  }
  const modes = () =>
    el(
      'div',
      { className: 'acts' },
      ...MODES.map(([k, t, tip]) => btn(t, () => start(k), k === mode ? 'primary' : '')).map((b, i) => {
        b.title = MODES[i][2];
        if (MODES[i][0] === 'hand' && P().items.length < 5) b.disabled = true;
        return b;
      })
    );

  function paint() {
    box.replaceChildren();
    const p = P();
    if (screen === 'new' || !book.list.length) {
      form();
      return;
    }
    if (screen === 'shelf' || !p) {
      shelf();
      return;
    }
    const head = el(
      'p',
      { className: 'palace-head' },
      el('b', { textContent: p.name }),
      ` · ${places(p.items.length)} · ${STATE[p.state(today())]} `,
      btn('Все дворцы', () => {
        screen = 'shelf';
        render();
      })
    );
    const c = p.current;
    box.append(head);
    if (p.phase !== 'recall') {
      box.append(
        p.walking
          ? el('p', { className: 'fine', textContent: `Промолчавшее место ${p.pos + 1} из ${p.walking.length}.` })
          : null,
        el('p', {}, el('b', { textContent: c.text }), ` — ${where(c)}. Здесь лежит ${TOKENS[c.token]}.`),
        el('p', {
          className: 'fine',
          textContent:
            'Представьте пункт вместе с вещью и комнатой — чем нелепее, тем крепче. Нажмите пункт ниже или вещь в доме, чтобы пойти к ней.',
        })
      );
      if (extra.length)
        box.append(
          el('p', { className: 'fine', textContent: `Не поместилось: ${extra.join(', ')}. Выберите маршрут длиннее.` })
        );
      box.append(
        acts(
          btn('← Предыдущее', () => {
            if (p.step(-1)) visit();
          }),
          (p.walking ? p.pos < p.walking.length - 1 : p.index < p.items.length - 1)
            ? btn(
                'Следующее место',
                () => {
                  if (p.step(1)) visit();
                },
                'primary'
              )
            : null,
          btn('Другая вещь', () => {
            p.retoken(p.index);
            save();
            draw();
            render();
          })
        ),
        el('p', { className: 'fine', textContent: 'Вспомнить:' }),
        modes(),
        acts(
          btn('Разложить заново', () => {
            draft = { name: p.name, route: p.route, text: p.items.map(i => i.text).join('\n'), replace: p.id };
            screen = 'new';
            render();
          })
        ),
        list(p)
      );
      return;
    }
    if (p.finished) {
      const all = p.asked.length,
        sc = p.asked.filter(i => i.state === 'right').length;
      box.append(
        el(
          'p',
          {},
          el('b', { textContent: `Вспомнено ${sc} из ${all}.` }),
          sc === all
            ? ' Дом держит этот список.'
            : ' Вернитесь к местам, которые промолчали, и сделайте их картины резче.'
        ),
        grewNow ? chalkName() : null,
        acts(
          p.missed.length
            ? btn(
                `Пройти промолчавшие (${p.missed.length})`,
                () => {
                  p.walk(p.missed);
                  visit(true);
                },
                'primary'
              )
            : null,
          btn(
            'Пройти места заново',
            () => {
              p.phase = 'placed';
              p.walking = null;
              p.index = 0;
              visit();
            },
            p.missed.length ? '' : 'primary'
          )
        ),
        el('p', { className: 'fine', textContent: 'Вспомнить ещё раз:' }),
        modes(),
        list(p)
      );
      return;
    }
    const n = p.seq.length,
      k = p.pos + 1,
      label =
        p.mode === 'random'
          ? `${(t => t[0].toUpperCase() + t.slice(1))(ordinal(p.index + 1))} место. Найдите его по ладоням — они у каждого пятого места.`
          : `${where(c)}. Что здесь лежало?`;
    if (c.state === 'hidden') {
      const i = el('input', { type: 'text', autocomplete: 'off' });
      i.setAttribute('aria-label', 'Что лежало на этом месте');
      const go = () => {
        if (!i.value.trim()) return;
        if (p.answer(i.value)) placeNote(p, p.index);
        if (p.finished) finish();
        else draw();
        render();
      };
      i.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          go();
        }
      };
      box.append(
        el('p', { className: 'fine', textContent: `${k} из ${n}` }),
        el('p', { textContent: label }),
        i,
        acts(
          btn('Ответить', go, 'primary'),
          btn('Показать', () => {
            p.reveal();
            if (p.finished) finish();
            else draw();
            render();
          }),
          p.mode === 'random' ? btn('Где это?', () => visit(true)) : null
        ),
        list(p)
      );
    } else
      box.append(
        el('p', {}, c.state === 'right' ? 'Верно: ' : 'Здесь было: ', el('b', { textContent: c.text })),
        acts(
          btn(
            'Дальше',
            () => {
              if (p.step(1)) visit();
            },
            'primary'
          )
        ),
        list(p)
      );
  }
  book.load(store.get('palaces'), store.get('palace'), { day: today(), date: date(), when: 'до перестройки дома' });
  if (book.list.length) save();
  screen = book.current ? 'work' : 'new';
  if (book.current) draw();
  render();
  return {
    get P() {
      return P();
    },
    book,
    pick,
    visit,
    render,
    draw,
    today,
    mail,
    lines,
    /** Текст с машинки: открыть форму нового дворца с этим списком. */
    fill: t => {
      draft = { name: 'С машинки', route: { kind: 'all' }, text: parseList(t).join('\n') };
      screen = 'new';
      render();
    },
    /** Сразу разложить список (проверки): новый дворец по всему дому. */
    place: (t, route = { kind: 'all' }, name = 'Проверка') => create({ name, route }, parseList(t)),
    start,
  };
}
