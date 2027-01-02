// Червоточины, струны и местные законы: расстановка на сцене, список, правка; карта возмущения.
import { h, num, show, text } from './dom.js';
import { app, ask, command, refresh, say, units } from './app.js';
import { confirmDialog, frameOf, openDialog } from './dialogs.js';
import { end, makeForm, makeField } from './kit.js';
import { numberInput } from './forms.js';
import { LOSS } from '../systems/gates.js';
import { STRING_MODES } from '../systems/strings.js';
import { KIND_INFO } from '../laws/components.js';
import { quoteText } from './panel-party.js';

const span = () => app.camera.state.distance;
const round = x => (Math.abs(x) < 1e-9 ? 0 : Number(x.toPrecision(3)));
// ---------- червоточина в два этапа ----------
/** Начать расстановку. Незаконченная точка живёт только здесь: мир меняет одна команда в самом конце. */
export function startGate() {
  const f = app.frame,
    r = round(span() * 0.03);
  app.draft = null;
  app.panel = app.panel ? 'right' : null;
  app.gateDraft = { gen: f.gen, branch: f.branch, stage: 'a', a: null, b: null, r, name: '', q: {} };
  refresh(true);
}
export const dropGate = () => {
  if (app.gateDraft) {
    app.gateDraft = null;
    refresh(true);
  }
};
/** Точка со сцены: сначала вход А, затем вход Б. Направление по умолчанию — к центру масс и от него. */
export function placeMouth(p) {
  const d = app.gateDraft,
    c = app.frame.balance.center,
    x = [round(p[0]), round(p[1]), d[d.stage]?.x[2] ?? 0],
    v = x.map((k, i) => c[i] - k),
    l = Math.hypot(...v),
    n = l > 1e-9 ? v.map(k => round(k / l)) : [0, 0, 1];
  d[d.stage] = { x, n: d[d.stage]?.n ?? n, r: d.r };
  if (d.stage === 'a' && !d.b) d.stage = 'b';
  refresh(true);
}
const QUESTIONS = (g = {}) => [
  { key: 'delay', label: 'Время в пути', unit: units().T, type: 'number', value: g.delay ?? 0.5 },
  {
    key: 'capacity',
    label: 'Пропускная способность',
    unit: `${units().M} в пути`,
    type: 'number',
    value: g.capacity ?? 1e12,
  },
  { key: 'cooldown', label: 'Не пускать вышедшего снова', unit: units().T, type: 'number', value: g.cooldown ?? 0.5 },
  {
    key: 'loss',
    label: 'Если выход исчезнет',
    type: 'choice',
    options: Object.entries(LOSS),
    value: g.loss ?? 'return',
  },
];
const kinds = (on = []) => {
  const list = [...Object.entries(KIND_INFO).map(([k, v]) => [k, v.title]), ['tracer', 'Трассер']].map(([k, l]) => [
    k,
    makeField({ type: 'flag', label: l, value: on.includes(k) }),
  ]);
  return {
    el: h(
      'details',
      {},
      h('summary', {}, 'Кого пропускать'),
      h('p', { class: 'dim' }, 'Ничего не отмечено — любых.'),
      h(
        'div',
        { class: 'checks' },
        list.map(([, f]) => f.el)
      )
    ),
    get: () => list.filter(([, f]) => f.get()).map(([k]) => k),
  };
};

/** Блок справа, пока ставятся входы. */
export function buildGateDraft(root) {
  const inputs = [],
    D = () => app.gateDraft,
    step = h('p', {}),
    form = h('div'),
    rows = {};
  let f = null,
    k = null,
    born = null;
  const vec = (key, label, part) => {
    const els = [0, 1, 2].map(i =>
      numberInput(
        () => D()?.[key]?.[part][i],
        v => {
          const e = D()[key];
          if (!e) return;
          e[part] = e[part].map((c, j) => (j === i ? v : c));
          refresh(true);
        },
        { 'aria-label': `${label}, ${'xyz'[i]}` }
      )
    );
    inputs.push(...els);
    return h('div', { class: 'vec' }, h('span', {}, label), els);
  };
  for (const key of ['a', 'b']) {
    const again = h(
      'button',
      {
        class: 'small',
        onclick: () => {
          D().stage = key;
          refresh(true);
        },
      },
      'Поставить заново'
    );
    rows[key] = h(
      'fieldset',
      {},
      h('legend', {}, key === 'a' ? 'Вход А' : 'Вход Б'),
      vec(key, 'Место', 'x'),
      vec(key, 'Направление наружу', 'n'),
      again
    );
  }
  const r = numberInput(
    () => D()?.r,
    v => {
      const d = D();
      d.r = v;
      for (const key of ['a', 'b']) if (d[key]) d[key].r = v;
      refresh(true);
    },
    { 'aria-label': 'Радиус входов' }
  );
  inputs.push(r);
  const go = h(
    'button',
    {
      class: 'primary',
      id: 'openGate',
      onclick: async () => {
        const d = D(),
          q = await command('gate.add', { a: d.a, b: d.b, ...f.get(), classes: k.get() });
        if (q.ok) {
          app.gateDraft = null;
          say('Червоточина открыта.');
          refresh(true);
        }
      },
    },
    'Открыть'
  );
  const box = h(
    'div',
    { id: 'gateDraft' },
    h('h2', {}, 'Новая червоточина'),
    step,
    rows.a,
    rows.b,
    h('label', { class: 'field' }, h('span', {}, 'Радиус входов'), r),
    form,
    h('div', { class: 'row' }, h('button', { onclick: dropGate }, 'Отмена'), go)
  );
  root.prepend(box);
  app.listeners.add(() => {
    const d = D(),
      q = app.frame;
    if (
      d &&
      (q.gen !== d.gen || q.branch !== d.branch || q.empty || app.draft || q.domain !== (d.domain ?? q.domain))
    ) {
      app.gateDraft = null;
      show(box, false);
      return;
    }
    show(box, !!d);
    if (!d) {
      born = null;
      return;
    }
    if (born !== d) {
      born = d;
      f = makeForm([{ key: 'name', label: 'Имя', type: 'text', optional: true, max: 120 }, ...QUESTIONS()]);
      k = kinds();
      form.replaceChildren(...f.els, k.el);
    }
    text(
      step,
      d.a && d.b && d.stage !== 'a'
        ? 'Оба входа на месте. Щелчок по сцене передвинет вход Б.'
        : d.stage === 'a'
          ? 'Щёлкните по сцене, где будет вход А.'
          : 'Теперь щёлкните, где будет вход Б.'
    );
    show(rows.a, !!d.a);
    show(rows.b, !!d.b);
    go.disabled = !(d.a && d.b);
    inputs.forEach(i => i.sync());
  });
}
function gateEdit(g) {
  const f = makeForm([
      { key: 'name', label: 'Имя', type: 'text', value: g.name, max: 120 },
      ...QUESTIONS(g),
      ...['a', 'b'].flatMap(e => [
        { key: e + 'x', label: `Вход ${e === 'a' ? 'А' : 'Б'}: место`, type: 'vector', value: g[e].x },
        { key: e + 'n', label: 'Направление наружу', type: 'vector', value: g[e].n },
        { key: e + 'r', label: 'Радиус', type: 'number', value: g[e].r },
      ]),
    ]),
    k = kinds(g.classes),
    d = frameOf(
      g.name,
      f.els,
      k.el,
      end(
        () => d,
        'Изменить',
        () => {
          const { ax, an, ar, bx, bn, br, ...q } = f.get(),
            same = (x, n, r, e) =>
              r === Number(num(e.r, 6).replace(',', '.')) &&
              x.every((c, i) => Math.abs(c - e.x[i]) < 1e-4 * Math.max(1, Math.abs(c))) &&
              n.every((c, i) => Math.abs(c - e.n[i]) < 1e-4);
          return command('gate.edit', {
            id: g.id,
            set: {
              ...q,
              classes: k.get(),
              ...(same(ax, an, ar, g.a) ? {} : { a: { x: ax, n: an, r: ar } }),
              ...(same(bx, bn, br, g.b) ? {} : { b: { x: bx, n: bn, r: br } }),
            },
          });
        }
      )
    );
  openDialog(d);
}

// ---------- струна и местный закон ----------
export function stringDialog(s) {
  const R = round(span() * 0.3),
    f = makeForm([
      { key: 'name', label: 'Имя', type: 'text', optional: !s, value: s?.name, max: 120 },
      { key: 'a', label: 'Один конец', unit: units().L, type: 'vector', value: s?.a ?? [R, -R, 0] },
      { key: 'b', label: 'Другой конец', unit: units().L, type: 'vector', value: s?.b ?? [R, R, 0] },
      {
        key: 'mode',
        label: 'Что делает',
        type: 'choice',
        options: Object.entries(STRING_MODES),
        value: s?.mode ?? 'active',
      },
      {
        key: 'tension',
        label: 'Натяжение',
        unit: `${units().M} на ${units().L}`,
        type: 'number',
        value: s?.tension ?? 0.1,
      },
      { key: 'core', label: 'Толщина', unit: units().L, type: 'number', value: s?.core ?? 0.05 },
    ]);
  const d = frameOf(
    s ? s.name : 'Новая струна',
    h(
      'p',
      { class: 'dim' },
      'Действующая струна притягивает тела как тонкая тяжёлая нить; переданный ею импульс идёт во внешний счёт. Украшение не действует ни на что.'
    ),
    f.els,
    end(
      () => d,
      s ? 'Изменить' : 'Натянуть',
      () => (s ? command('string.edit', { id: s.id, set: f.get() }) : command('string.add', f.get()))
    )
  );
  openDialog(d);
}
export function zoneDialog(z) {
  const at = app.frame.bodies.find(b => b.id === app.selected)?.x ?? [0, 0, 0],
    note = h('p', { class: 'preview' }),
    q = () => {
      const { until, ...v } = f.get();
      return { ...v, until: until ?? null };
    };
  let n = 0;
  const tell = async () => {
    const k = ++n,
      s = await quoteText(z ? 'zone.edit' : 'zone.add', z ? { id: z.id, set: q() } : q());
    if (k === n) text(note, s);
  };
  const f = makeForm([
    { key: 'name', label: 'Имя', type: 'text', optional: !z, value: z?.name, max: 120 },
    { key: 'x', label: 'Центр', unit: units().L, type: 'vector', value: z?.x ?? at.map(round) },
    { key: 'r', label: 'Радиус', unit: units().L, type: 'number', value: z?.r ?? round(span() * 0.1) },
    { key: 'drag', label: 'Торможение', unit: `1/${units().T}`, type: 'number', value: z?.drag ?? 0.1 },
    { key: 'push', label: 'Постоянное ускорение', type: 'vector', value: z?.push ?? [0, 0, 0] },
    { key: 'from', label: 'Действует с', unit: units().T, type: 'number', value: z?.from ?? app.frame.local.t },
    { key: 'until', label: 'До', unit: units().T, type: 'number', optional: true, value: z?.until ?? null },
  ]);
  const d = frameOf(
    z ? z.name : 'Местный закон',
    h('p', { class: 'dim' }, 'Внутри шара тела тормозятся или получают постоянное ускорение. Снаружи законы прежние.'),
    f.els,
    note,
    end(
      () => d,
      z ? 'Изменить' : 'Ввести',
      () => (z ? command('zone.edit', { id: z.id, set: q() }) : command('zone.add', q()))
    )
  );
  d.addEventListener('input', tell);
  openDialog(d);
  tell();
}

// ---------- список слева и карта ----------
let mapping = 0,
  mapAt = -1;
async function drawMap() {
  const c = app.camera.state,
    r = await ask('perturbation', { center: [c.target[0], c.target[1], 0], half: c.distance * 0.45, n: 40 });
  app.map = app.mapOn && r.ok ? r.map : null;
}
export function buildStructures(root) {
  const list = h('ul', { class: 'tools-list', id: 'structures' }),
    map = h(
      'button',
      {
        class: 'small',
        id: 'map',
        onclick: () => {
          app.mapOn = !app.mapOn;
          app.map = null;
          mapAt = -1;
          refresh(true);
        },
      },
      'Карта возмущения'
    ),
    mapNote = h('p', { class: 'dim' }),
    small = (t, run, c = '') => h('button', { class: 'small ' + c, onclick: run }, t),
    add = h(
      'div',
      { class: 'row' },
      small('Червоточина', startGate),
      small('Струна', () => stringDialog()),
      small('Местный закон', () => zoneDialog())
    ),
    box = h(
      'details',
      {},
      h('summary', {}, h('h2', {}, 'Сооружения')),
      list,
      mapNote,
      h('div', { class: 'row' }, map),
      add
    );
  let key = '';
  root.append(box);
  const drop = async (kind, q, name) => {
    if (await confirmDialog(`Убрать «${name}»?`, 'Вернуть можно ветвью до правки.', 'Убрать'))
      command(kind, { id: q.id });
  };
  app.listeners.add(() => {
    const f = app.frame,
      on = f && !f.empty && !f.sealed && !f.net && (!f.cosmos || !!f.domain);
    show(box, on);
    if (!on) {
      app.map = null;
      app.mapOn = false;
      return;
    }
    const s = f.structures,
      strung = !!s?.strings.some(x => x.mode === 'active' && x.tension > 0);
    show(map, strung);
    if (!strung) {
      app.mapOn = false;
      app.map = null;
    }
    map.setAttribute('aria-pressed', String(!!app.mapOn));
    show(add, f.role !== 'demiurge');
    show(mapNote, !!app.map);
    text(mapNote, 'Чем краснее место, тем больше доля струн в притяжении там: до 100 %.');
    if (app.mapOn && performance.now() - mapping > 400 && mapAt !== f.tick + f.revision * 1e9) {
      mapping = performance.now();
      mapAt = f.tick + f.revision * 1e9;
      drawMap();
    }
    const k =
      f.gen +
      f.role +
      JSON.stringify(
        s && [s.gates.map(({ cool, ...g }) => g), s.strings, s.zones, s.transit.map(q => [q.id, q.waiting])]
      );
    if (k === key) return;
    const first = key === '';
    key = k;
    if (!s) {
      list.replaceChildren(h('li', { class: 'dim' }, 'Пока ничего.'));
      return;
    }
    if (first && s.gates.length + s.strings.length + s.zones.length) box.open = true;
    const free = f.role !== 'demiurge',
      item = (q, note, acts) =>
        h('li', {}, h('strong', {}, q.name), h('p', { class: 'dim' }, note), h('div', { class: 'row' }, acts));
    list.replaceChildren(
      ...s.gates.map(g =>
        item(
          g,
          `В пути ${num(g.delay)} ${units().T}, прошло тел: ${g.passed}. ${s.transit
            .filter(q => q.gate === g.id)
            .map(q => `${q.body.name}: ${q.waiting ? 'ждёт выхода' : `выйдет при t = ${num(q.due, 4)}`}.`)
            .join(' ')}`,
          !free
            ? []
            : [
                ...['a', 'b'].map(e =>
                  small(`${g[e].open ? 'Разрушить' : 'Восстановить'} ${e === 'a' ? 'А' : 'Б'}`, () =>
                    command(g[e].open ? 'gate.cut' : 'gate.restore', { id: g.id, end: e })
                  )
                ),
                small('Изменить', () => gateEdit(g)),
                small('Убрать', () => drop('gate.remove', g, g.name), 'danger'),
              ]
        )
      ),
      ...s.strings.map(x =>
        item(
          x,
          x.mode === 'active' ? `Действует, натяжение ${num(x.tension)}.` : 'Только украшение.',
          !free
            ? []
            : [
                small('Изменить', () => stringDialog(x)),
                small('Убрать', () => drop('string.remove', x, x.name), 'danger'),
              ]
        )
      ),
      ...s.zones.map(z =>
        item(
          z,
          `Радиус ${num(z.r)}, торможение ${num(z.drag)}. С t = ${num(z.from, 4)}${z.until === null ? '' : ` до ${num(z.until, 4)}`}.`,
          [small('Изменить', () => zoneDialog(z)), small('Убрать', () => drop('zone.remove', z, z.name), 'danger')]
        )
      )
    );
  });
}

/** Карточка червоточины, струны или местного закона, выбранных на сцене: откуда взялись, что делают, правка и удаление. */
export function structureCard(id) {
  const f = app.frame,
    s = f.structures,
    u = units(),
    found = [
      ['gate', s?.gates, gateEdit],
      ['string', s?.strings, stringDialog],
      ['zone', s?.zones, zoneDialog],
    ]
      .map(([k, list, edit]) => [k, list?.find(x => x.id === id), edit])
      .find(([, x]) => x);
  if (!found) return;
  const [kind, x, edit] = found,
    born = f.events.find(e => e.kind === `${kind}.added` && e.facts[kind] === id),
    free = f.role !== 'demiurge' || kind === 'zone';
  const facts =
    kind === 'gate'
      ? [
          ['Вид', 'червоточина'],
          ['Время в пути', `${num(x.delay)} ${u.T}`],
          ['Прошло тел', String(x.passed)],
          ['Входы', `${x.a.open ? 'А открыт' : 'А разрушен'}, ${x.b.open ? 'Б открыт' : 'Б разрушен'}`],
        ]
      : kind === 'string'
        ? [
            ['Вид', 'космическая струна'],
            ['Что делает', STRING_MODES[x.mode]?.label ?? String(STRING_MODES[x.mode])],
            ['Натяжение', num(x.tension)],
          ]
        : [
            ['Вид', 'местный закон'],
            ['Радиус', `${num(x.r)} ${u.L}`],
            ['Торможение', num(x.drag)],
          ];
  const d = frameOf(
    x.name,
    h(
      'dl',
      { class: 'facts' },
      [
        ...facts,
        ['Происхождение', born ? `поставлено правкой при t = ${num(born.time, 4)} ${u.T}` : 'есть с начала мира'],
      ].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])
    ),
    free
      ? h(
          'div',
          { class: 'row end' },
          h(
            'button',
            {
              class: 'danger',
              onclick: async () => {
                d.close();
                if (await confirmDialog(`Убрать «${x.name}»?`, 'Вернуть можно ветвью до правки.', 'Убрать'))
                  command(`${kind}.remove`, { id });
              },
            },
            'Убрать'
          ),
          h(
            'button',
            {
              class: 'primary',
              onclick: () => {
                d.close();
                edit(x);
              },
            },
            'Изменить'
          )
        )
      : null
  );
  openDialog(d);
}
