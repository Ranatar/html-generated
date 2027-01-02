// Бумаги хранителей: подойти к вещи, взять лист, прочесть; найденное — в записной книжке.
// Ночные события: рояль, машинка, шахматы, телескоп, кран и зеркало — по одному за ночь, когда посетитель рядом.
// Финал: прочитан последний лист дневника строителя — в кабинете сам зажигается свет и на столе появляется новая страница.
import { DOCS, HANDS, fill } from '../story/texts.js';
import { STORY_ITEMS } from '../rooms/story.js';
import { PIANO, world, itemById } from '../rooms/actions.js';
import { zoneById } from '../core/house.js';
import { GROUPS } from '../rooms/index.js';
import { floorOf } from '../build/index.js';
import { noteOn, click, drip, PRELUDE } from './sound.js';
import { play as playMusic, addBlocker, RANK } from './music.js';
const byItem = {};
for (const d of DOCS) (byItem[d.item] = byItem[d.item] || []).push(d);
const WALL = new Set(['portrait', 'card', 'mailbox']);
const PORTRAITS = ['aureli', 'irena', 'hartley', 'nina', 'javier'];
/** Бумаги на вещах, которые уже есть в доме: где лежат (местная точка вещи), как назвать действие, висит ли на стене. */
const EXTRA = {
  'kitchen-pantry': [[0, 1.3, 0.34], 'Прочитать журнал починок', true],
  'attic-gramophone': [[0.25, 0.85, 0], 'Посмотреть конверт пластинки'],
  'dining-clock': [[0, 1.85, 0.2], 'Рассмотреть циферблат', true],
  sundial: [[0, 1.0, 0.25], 'Прочитать надпись'],
  'study-typist': [[0.32, 0.85, 0.05], 'Взять рукопись'],
  'library-lectern': [[0, 1.12, 0.1], 'Прочитать пометки на полях'],
  'study-chess': [[0.2, 0.74, 0.25], 'Взять карточку из-под доски'],
  'bath-mirror': [[0, 0, 0.15], 'Посмотреть в зеркало', true],
  'attic-easel': [[0, 1.2, 0.3], 'Рассмотреть картину', true],
  'study-desk': [[0, 0.8, 0], 'Прочитать новую страницу'],
};
const TITLES = {
  'kitchen-pantry': 'журнал починок на кладовой',
  'attic-gramophone': 'конверт пластинки у граммофона',
  'dining-clock': 'циферблат часов',
  sundial: 'солнечные часы',
  'study-typist': 'рукопись у машинки',
  'library-lectern': 'поля фолианта',
  'study-chess': 'карточка под шахматной доской',
  'bath-mirror': 'зеркало',
  'attic-easel': 'картина на мольберте',
  'study-desk': 'стол в кабинете',
  piano: 'пюпитр рояля',
};
/** Действия «прочесть» у вещей с бумагами и «рассмотреть» у портретов. */
export const STORY_ACTS = [
  ...STORY_ITEMS.filter(s => byItem[s.id] || s.build === 'portrait').map(s => {
    const wall = WALL.has(s.build),
      n = [Math.sin(s.ry), 0, Math.cos(s.ry)],
      up = s.build === 'journal' ? 0.48 : 0.06;
    return {
      id: 'doc:' + s.id,
      kind: 'doc',
      item: s.id,
      zone: s.zone,
      at: wall ? s.at.map((v, i) => v + n[i] * 0.1) : [s.at[0], s.at[1] + up, s.at[2]],
      r: wall ? 0.45 : 0.35,
      on:
        s.build === 'portrait' ? 'Рассмотреть портрет' : s.build === 'mailbox' ? 'Открыть почтовый ящик' : 'Прочитать',
      wall,
      normal: n,
      portrait: s.build === 'portrait' ? PORTRAITS[s.k] : null,
    };
  }),
  {
    id: 'doc:piano',
    kind: 'doc',
    item: 'piano',
    zone: 'living',
    at: [PIANO.look[0], PIANO.look[1] + 0.4, PIANO.look[2]],
    r: 0.3,
    on: 'Взять листок с пюпитра',
    wall: false,
    normal: [0, 0, 1],
  },
  ...Object.entries(EXTRA).map(([id, [p, on, wall]]) => {
    const it = itemById(id),
      ry = it.ry || 0;
    return {
      id: 'doc:' + id,
      kind: 'doc',
      item: id,
      zone: it.zone,
      at: world(id, p),
      r: 0.35,
      on,
      wall: !!wall,
      normal: [Math.sin(ry), 0, Math.cos(ry)],
      finale: id === 'study-desk' || undefined,
    };
  }),
];
/** Ночные события: где происходят; зеркало — утром после любого из них. */
const EVENTS = [
  { id: 'piano', zone: 'living', at: () => PIANO.look },
  { id: 'typewriter', zone: 'study', at: () => world('study-typist', [0, 0.8, 0]) },
  { id: 'chess', zone: 'study', at: () => world('study-chess', [0, 0.75, 0]) },
  { id: 'scope', zone: 'attic', at: () => world('attic-telescope', [0, 1.3, 0]) },
  { id: 'tap', zone: 'kitchen', at: () => world('kitchen-sink', [0, 0.9, 0]) },
  { id: 'mirror', zone: 'bath', at: () => world('bath-mirror', [0, 0, 0]), morning: true },
];
export const NINA = 'ТЫ ЗДЕСЬ НЕ ОДИН. ЭТО ХОРОШАЯ НОВОСТЬ.';
/** Маленькая доска к записке Лин: чёрный ферзь на d7. */
const FIGURES = {
  d7: () => {
    let q = '';
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        q += `<rect x="${c * 12}" y="${r * 12}" width="12" height="12" fill="${(r + c) % 2 ? '#8a7356' : '#e8dcc0'}"/>`;
    return `<svg viewBox="-10 -2 108 108" width="150" height="150" role="img" aria-label="Чёрный ферзь на поле d7">${q}<circle cx="42" cy="18" r="4.4" fill="#1d1712"/><path d="M36.5 22 L47.5 22 L46 15 L44 18 L42 13 L40 18 L38 15 Z" fill="#1d1712"/><text x="42" y="104" font-size="7" text-anchor="middle" fill="#3a2e22">a b c d e f g h</text></svg>`;
  },
};
const where = item => {
  const s = STORY_ITEMS.find(q => q.id === item),
    z = s ? s.zone : (itemById(item) || { zone: 'living' }).zone;
  return `${zoneById[z].title.toLowerCase()}, ${s ? s.title.toLowerCase() : TITLES[item] || item}`;
};
// как вызвать знак (docs/story-events.md, «Ночные знаки»): ночью подождать у вещи, зеркало — утром после ночи со знаком
const EVENT_HOW = {
  piano: 'ночью постойте у рояля в гостиной',
  typewriter: 'напечатайте что-нибудь на машинке в кабинете и ночью постойте у неё',
  chess: 'ночью постойте у шахматного столика в кабинете',
  scope: 'ночью постойте у телескопа на чердаке',
  tap: 'ночью постойте у мойки на кухне',
  mirror: 'утром после ночи, когда что-то случилось, подойдите к зеркалу в ванной',
};
export function mountStory({
  S,
  rig,
  $,
  el,
  store,
  games,
  sheet,
  engine,
  toast,
  dark,
  palaces = () => null,
  things = () => null,
  onFinale = () => {},
}) {
  const load = (k, d) => {
    try {
      return JSON.parse(store.get(k) || d);
    } catch {
      return JSON.parse(d);
    }
  };
  const came = +(store.get('came') || 0) || Date.now(),
    found = new Set(load('found', '[]')),
    events = new Set(load('events', '[]')),
    visits = load('visits', '[]'),
    dreamt = load('dreamt', '[]'),
    nights = load('nights', '{}');
  let done = load('finale', 'null'),
    cur = null;
  if (!store.get('came')) store.set('came', String(came)); // день прихода — первый вход, дальше не пересчитывается
  {
    const today = new Date().toDateString();
    if (visits[visits.length - 1] !== today) {
      visits.push(today);
      // все дни, без обрезки: по их числу считаются подсказка и бумаги «на N-й день» (раньше хранились последние 60 —
      // после шестидесятого дня число переставало расти, и подсказка больше не появлялась)
      store.set('visits', JSON.stringify(visits));
    }
  }
  const save = () => store.set('found', JSON.stringify([...found]));
  const night = () => dark();
  /** Можно ли сейчас прочесть бумагу. */
  const open = d =>
    (d.after || []).every(a => found.has(a)) &&
    (!d.need || found.size >= d.need) &&
    (!d.visit || visits.length >= d.visit) &&
    (!d.event || events.has(d.event)) &&
    (!d.night || night()) &&
    (!d.finale || !!done);
  function addDream(d) {
    if (!dreamt.some(q => q.id === d.id)) {
      dreamt.push({ id: d.id, lines: d.lines });
      store.set('dreamt', JSON.stringify(dreamt));
      renderList();
    }
  }
  function show(d, list = null) {
    const h = HANDS[d.hand],
      p = $('paper'),
      P = palaces(),
      extra = d.id === 'keepers-book' && P && P.lines().length ? '\n\n' + P.lines().join('\n') : '',
      body = (fill(d.text, came, done) + extra).split(/\n\n+/);
    p.style.setProperty('--paper', h.paper);
    p.style.setProperty('--ink', h.ink);
    p.style.setProperty('--hand', h.font);
    p.style.setProperty('--size', h.size + 'px');
    p.classList.toggle('typed', !!h.typed);
    $('paper-text').replaceChildren(...body.map(t => el('p', { textContent: t })));
    if (d.figure && FIGURES[d.figure]) {
      const f = el('div', { className: 'figure' });
      f.innerHTML = FIGURES[d.figure]();
      $('paper-text').append(f);
    }
    $('paper-title').textContent = d.title;
    $('paper-who').textContent = `${h.name}${h.years ? ', ' + h.years : ''}`;
    const nav = $('paper-nav');
    nav.replaceChildren();
    if (list && list.length > 1) {
      const i = list.indexOf(d);
      nav.append(
        el('button', { textContent: '←', disabled: i <= 0, onclick: () => show(list[i - 1], list) }),
        el('span', { textContent: `${i + 1} из ${list.length}` }),
        el('button', { textContent: '→', disabled: i >= list.length - 1, onclick: () => show(list[i + 1], list) })
      );
    }
    p.hidden = false;
    p.scrollTop = 0;
    p.tabIndex = -1;
    p.focus({ preventScroll: true });
    if (!d.loose && !found.has(d.id)) {
      sign(d);
      found.add(d.id);
      save();
      store.set('lastNew', String(visits.length));
      if (d.id === 'aureli-19' && !done) finale();
    }
    cur = d;
    renderList();
    if (d.id === 'mirror-word' && store.get('fog') === '1') {
      store.set('fog', 'dry');
      engine().dryMirror();
    }
  }
  /** Подпись руки (docs/plan-music.md, Д1): первая бумага хранителя — его мотив, каждая следующая — голова
   *  его ячейки; бумаги без подписи — аккорд дома. Звучит через 0,6 с после листа; не время — пропускается. */
  function sign(d) {
    const keeper = ['aureli', 'irena', 'hartley', 'nina', 'javier', 'lin'].includes(d.hand);
    if (!keeper && d.hand !== 'house') return;
    const first = !DOCS.some(x => x.hand === d.hand && x !== d && found.has(x.id)),
      name = !keeper ? 'house-chord' : first ? 'motif-' + d.hand : `motif-${d.hand}-head`;
    lastSign = name;
    playMusic(name, { rank: RANK.motif, delay: 0.6, gain: keeper && !first ? 0.85 + 0.3 * Math.random() : 1 });
  }
  addBlocker(() => !!stay.ev);
  /** Взять вещь: подойти, посмотреть и открыть лист. */
  function read(a) {
    const docs = byItem[a.item] || [];
    if (a.portrait) {
      const h = HANDS[a.portrait];
      return note(
        `Овальный портрет в золочёной раме. Лицо в тени, как будто художник писал по памяти. На табличке: «${h.name}». Годы в доме: ${h.years}.`,
        a
      );
    }
    const avail = docs.filter(open),
      fresh = avail.find(d => d.event && !found.has(d.id)) || avail.find(d => !found.has(d.id)),
      P = a.item === 'mailbox' && !fresh && palaces(),
      letter = P && P.mail();
    if (letter) {
      approach(a);
      show(letter);
      return;
    } // письмо дома о тускнеющем дворце: в книжку не идёт
    const next = fresh || avail[avail.length - 1];
    if (!next) {
      const d = docs.find(q => q.night && !q.event);
      return note(
        d && !night()
          ? 'Журнал раскрыт на странице с пометкой «читать при звёздах». Сейчас слишком светло, чтобы читать то, что тут записано про небо.'
          : a.item === 'mailbox'
            ? 'Ящик пуст. Загляните завтра.'
            : 'Здесь пока ничего нет.',
        a
      );
    }
    approach(a);
    show(next, avail);
  }
  function approach(a) {
    const fy = floorOf(a.zone),
      at = a.at;
    let eye;
    if (a.wall) eye = [at[0] + a.normal[0] * 0.95, Math.max(at[1], fy + 1.45), at[2] + a.normal[2] * 0.95];
    else {
      const d = [rig.pos[0] - at[0], rig.pos[2] - at[2]],
        l = Math.hypot(...d) || 1;
      eye = [at[0] + (d[0] / l) * 0.55, at[1] + 0.62, at[2] + (d[1] / l) * 0.55];
    }
    games.enter('paper', { eye, look: at }, { fov: 50 });
  }
  function note(t, a) {
    approach(a);
    $('paper-title').textContent = '';
    $('paper-who').textContent = '';
    $('paper-nav').replaceChildren();
    $('paper-text').replaceChildren(el('p', { textContent: t }));
    const p = $('paper');
    p.style.setProperty('--paper', '#2a221c');
    p.style.setProperty('--ink', '#f3ead9');
    p.style.setProperty('--hand', 'Cormorant, Georgia, serif');
    p.style.setProperty('--size', '21px');
    p.classList.remove('typed');
    p.hidden = false;
    cur = null;
  }
  function close() {
    $('paper').hidden = true;
    cur = null;
    // тот же лист служит карточкой взятой вещи: закрыть его — значит и положить вещь, и отпустить игрока
    if (S.play === 'paper' || S.play === 'belong') games.leave();
  }
  /** Финал: свет в кабинете, новая страница на столе, строка в книге хранителей. */
  function finale() {
    done = Date.now();
    store.set('finale', String(done));
    const E = engine(),
      i = GROUPS.indexOf('study'),
      lit = E.lampState(i);
    S.finaleLamp = 'study';
    if (lit) {
      E.setLamp(i, false, true);
      S.finaleFlicker = setTimeout(() => {
        S.finaleFlicker = null;
        E.setLamp(i, true);
      }, 380);
    } else E.setLamp(i, true);
    toast(
      lit
        ? 'Свет в кабинете мигнул и разгорелся снова. На столе, рядом с письмами, лежит страница, которой не было.'
        : 'Щёлкнул выключатель, хотя вы его не трогали: в кабинете зажёгся свет. На столе, рядом с письмами, лежит страница, которой не было.'
    );
    onFinale();
    renderList();
  }
  /** Записная книжка: найденное по порядку, сны, подсказка через два дня без находок. */
  function renderList() {
    engine().setEaselFigure(found.size >= 6);
    const box = $('found').querySelector('.body'),
      list = DOCS.filter(d => found.has(d.id));
    $('b-found').textContent = `Найдено ${list.length}`;
    $('b-found').dataset.n = `✉ ${list.length}`;
    if ($('help-found')) $('help-found').textContent = `Записная книжка: найдено ${list.length}`;
    const hint = hintNow();
    box.replaceChildren(
      el('p', {
        className: 'fine',
        textContent: `${list.length} из ${DOCS.length}. Бумаги хранителей лежат по всему дому; часть появляется не сразу — ночью, на другой день или после того, как прочитано прежнее.`,
      }),
      el(
        'ol',
        { className: 'docs' },
        ...list.map(d =>
          el(
            'li',
            {},
            el('button', {
              onclick: () => {
                sheet(null);
                show(d, list);
              },
              textContent: d.title,
            }),
            el('small', { textContent: HANDS[d.hand].name })
          )
        )
      ),
      ...(dreamt.length
        ? [
            el('h3', { textContent: 'Сны' }),
            el(
              'ol',
              { className: 'docs' },
              ...dreamt.map(q => el('li', {}, el('p', { className: 'fine', textContent: q.lines.join(' ') })))
            ),
          ]
        : []),
      ...(things() ? things().foundList() : []),
      ...(hint ? [el('p', { className: 'fine hint', textContent: hint })] : [])
    );
    // о новой подсказке — одна строка на экране, чтобы она не лежала в книжке незамеченной
    if (hint && store.get('hintSeen') !== hint) {
      store.set('hintSeen', hint);
      toast('В записной книжке — подсказка.');
    }
  }
  /**
   * Подсказка после двух дней посещений без находок. Сначала — бумага, которую можно прочесть прямо сейчас; если таких нет,
   * то ближайшая запертая одним условием, которое от посетителя зависит или придёт само: ночь, ночной знак, день посещения.
   * Подвал не подсказывается: о нём говорит карта.
   */
  function hintNow() {
    if (visits.length - +(store.get('lastNew') || 1) < 2) return null;
    const left = DOCS.filter(d => !found.has(d.id) && d.item !== 'cellar-note' && !d.finale),
      now = left.find(open);
    if (now) return `Подсказка: ${where(now.item)}.`;
    const chain = d => (d.after || []).every(a => found.has(a)) && (!d.need || found.size >= d.need);
    for (const d of left.filter(chain)) {
      const ev = d.event && !events.has(d.event),
        vis = d.visit && visits.length < d.visit;
      if (ev) return `Подсказка: ${EVENT_HOW[d.event]} — потом загляните: ${where(d.item)}.`;
      if (vis) return `Подсказка: ${where(d.item)} — там появится бумага на ${d.visit}-й день посещений.`;
      if (d.night) return `Подсказка: ночью — ${where(d.item)}.`;
    }
    const more = left.find(d => (d.after || []).every(a => found.has(a)) && d.need && found.size < d.need);
    return more ? `Подсказка: дальше откроется, когда найдёте ${more.need} бумаг — ищите по дому.` : null;
  }
  /** Ночные знаки: не больше одного за ночь (от вечера до утра, с датой и годом), рядом с вещью, после двадцати секунд ожидания у неё.
   *  Утро у зеркала — только после ночи, в которую что-то случилось. */
  let stay = { ev: null, t: 0 },
    lastSign = null;
  const dayKey = back => {
    const d = new Date(S.year || new Date().getFullYear(), 0, S.day - back);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  function tick(t) {
    const z = S.mode === 'visit' && !S.play ? S.zone : null,
      p = rig.pos,
      morning = S.hour >= 6 && S.hour < 9.5,
      nk = 'n|' + dayKey(S.hour < 12 ? 1 : 0),
      mk = 'm|' + dayKey(0),
      prev = nights['n|' + dayKey(1)];
    const near = q => {
      const a = q.at();
      return Math.hypot(a[0] - p[0], a[2] - p[2]) < 2.6 && Math.abs(a[1] - p[1]) < 2.2;
    };
    const ev =
      z &&
      EVENTS.find(
        q =>
          q.zone === z &&
          !events.has(q.id) &&
          near(q) &&
          (q.morning
            ? morning && !nights[mk] && prev && prev !== 'mirror'
            : night() && !nights[nk] && (q.id !== 'typewriter' || games.typed().trim()))
      );
    if (!ev) {
      stay = { ev: null, t };
      return;
    }
    if (stay.ev !== ev.id) {
      stay = { ev: ev.id, t };
      return;
    }
    if (t - stay.t < 20000) return;
    nights[ev.morning ? mk : nk] = ev.id;
    store.set('nights', JSON.stringify(nights));
    events.add(ev.id);
    store.set('events', JSON.stringify([...events]));
    stay = { ev: null, t };
    play(ev.id);
    renderList();
  }
  function play(id) {
    if (id === 'piano')
      PRELUDE.slice(0, 2)
        .flat()
        .forEach((m, i) =>
          setTimeout(() => {
            const n = noteOn(m, 0.45);
            if (n) setTimeout(() => n.stop(0.6), 900);
          }, i * 260)
        );
    if (id === 'typewriter') {
      reply();
      for (let i = 0; i < NINA.length; i++) setTimeout(() => click(1.1, 0.25), 400 + i * 120 + Math.random() * 60);
    }
    if (id === 'chess') click(1.1, 0.25);
    if (id === 'tap') [0, 0.5, 0.75, 1.0, 1.5, 2.5, 3.0].forEach(s => setTimeout(() => drip(1.4), 600 + s * 520)); // «тук, тук-тук, тук, тук… тук-тук»: так стучат свои
    if (id === 'scope') {
      click(0.3, 0.15);
      setTimeout(() => click(0.25, 0.12), 260);
      store.set('scopeEast', '1');
    }
    if (id === 'mirror') {
      store.set('fog', '1');
      engine().setMirrorFog(1);
      toast('Зеркало в ванной запотело, хотя воду никто не включал.');
    }
  }
  /** Строка Нины — на листе в машинке, ниже текста посетителя, другим оттиском. */
  function reply() {
    const E = engine();
    store.set('ninaOn', '1');
    E.games.reply = NINA;
    E.games.type(games.typed());
    rig.dirty = true;
  }
  function mount() {
    if (store.get('ninaOn') === '1' || (events.has('typewriter') && store.get('ninaOn') === null)) reply();
    if (store.get('fog') === '1') engine().setMirrorFog(1);
    engine().setEaselFigure(found.size >= 6);
    $('paper-close').onclick = close;
    $('paper-book').onclick = () => {
      close();
      sheet('found');
    };
    renderList();
  }
  return {
    read,
    close,
    /** Финал без чтения дневника — для проверок (dev/music.mjs). */
    finale: () => !done && finale(),
    /** Лист, который не идёт в счёт находок (конверт пластинки). */
    paper: d => show({ loose: true, ...d }),
    mount,
    renderList,
    addDream,
    tick,
    play,
    get open() {
      return !!cur || !$('paper').hidden;
    },
    found,
    events,
    get done() {
      return done;
    },
    get lastSign() {
      return lastSign;
    },
  };
}
