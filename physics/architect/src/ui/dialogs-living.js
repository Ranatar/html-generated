// Окна: родословная жизни, занос, группа и её архив, носители, серия опытов.
import { h, num, parseNum, plural, text } from './dom.js';
import { app, ask, body, command, nameOf, units } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { choice, field } from './forms.js';
import { end, input, number, table, wide } from './kit.js';
import { CARGO, lineName, WHY } from './journal-living.js';
import { CELL_NAMES, GUILDS, TRAITS, baseTraits } from '../systems/life.js';
import { MIND_GOALS, goalHolds } from '../systems/minds.js';
import { CLAIMS, DEEDS, GOALS, INNER } from '../systems/society.js';
import { NEST_TEMPLATES } from '../systems/nested-commands.js';
import { TECHS, techClosed } from '../laws/techs.js';

const SVG = 'http://www.w3.org/2000/svg',
  svg = (tag, attrs, ...kids) => {
    const e = document.createElementNS(SVG, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    e.append(...kids);
    return e;
  };
export const GUILD_COLORS = { producer: '#9fca72', decomposer: '#e0ad4f', consumer: '#e57a62', parasite: '#b995e6' };

/** Родословная: строка — линия, длина — срок её жизни, дуга — от кого произошла. */
export function treeDialog(id) {
  const H = app.frame.life.find(x => x.body === id),
    t1 = app.frame.local.t,
    all = [...H.past.map(l => ({ ...l, end: l.gone })), ...H.lines.map(l => ({ ...l, end: t1, alive: true }))],
    kids = new Map(),
    ids = new Set(all.map(l => l.id)),
    order = [];
  for (const l of all) {
    const p = ids.has(l.parent) ? l.parent : '';
    kids.set(p, [...(kids.get(p) ?? []), l]);
  }
  const walk = p =>
    (kids.get(p) ?? [])
      .sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1))
      .forEach(l => {
        order.push(l);
        walk(l.id);
      });
  walk('');
  const t0 = Math.min(t1, ...all.map(l => l.born)),
    W = 560,
    R = 18,
    L = 78,
    X = t => L + ((W - L - 90) * (t - t0)) / Math.max(1e-9, t1 - t0),
    row = new Map(order.map((l, i) => [l.id, i * R + 12]));
  const pic = svg('svg', {
    viewBox: `0 0 ${W} ${order.length * R + 6}`,
    width: W,
    class: 'tree',
    role: 'img',
    'aria-label': `Родословная: линий ${order.length}`,
  });
  for (const l of order) {
    const y = row.get(l.id),
      c = GUILD_COLORS[l.guild];
    if (row.has(l.parent))
      pic.append(svg('path', { d: `M${X(l.born)} ${row.get(l.parent)}V${y}`, stroke: '#50658c', fill: 'none' }));
    pic.append(
      svg('text', { x: 2, y: y + 4, class: 'tree-name' }, lineName(l.id)),
      svg('line', {
        x1: X(l.born),
        x2: Math.max(X(l.end), X(l.born) + 2),
        y1: y,
        y2: y,
        stroke: c,
        'stroke-width': l.alive ? 5 : 2.5,
        'stroke-linecap': 'round',
      }),
      svg(
        'text',
        { x: Math.max(X(l.end), X(l.born) + 2) + 7, y: y + 4, class: 'tree-note' },
        l.alive ? 'жива' : WHY[l.why]
      )
    );
  }
  openDialog(
    frameOf(
      `Родословная: ${nameOf(id)}`,
      h(
        'p',
        { class: 'dim' },
        `Время слева направо: от ${num(t0, 3)} до ${num(t1, 3)} ${units().T}. Толстые — живые. Показаны последние 200 исчезнувших линий; всего исчезло ${H.gone}.`
      ),
      h(
        'p',
        { class: 'keyline' },
        Object.entries(GUILDS).map(([k, g]) =>
          h('span', { title: g.text }, h('i', { class: 'swatch', style: `background:${GUILD_COLORS[k]}` }), g.label)
        )
      ),
      order.length ? h('div', { class: 'scroll tall' }, pic) : h('p', {}, 'Здесь ещё никто не жил.')
    )
  );
}

export function implantDialog(id) {
  const c = body(id).climate,
    T = (c.north + c.south) / 2,
    base = baseTraits({ tOpt: Math.round(T) }),
    guild = choice(
      Object.entries(GUILDS).map(([k, g]) => [k, g.label]),
      () => {
        note.textContent = GUILDS[guild.value].text;
      }
    ),
    medium = choice(
      [
        ['sea', 'водная'],
        ['land', 'сухопутная'],
      ],
      () => {
        cell.value = medium.value === 'sea' ? '0' : '1';
      }
    ),
    cell = choice(
      CELL_NAMES.map((x, i) => [String(i), x]),
      () => {}
    ),
    n = number('20'),
    note = h('p', { class: 'dim' }, GUILDS.producer.text);
  const fields = Object.entries(TRAITS).map(([k, [label, unit, lo, hi]]) => {
    const el = number(num(base[k]), { title: `От ${num(lo)} до ${num(hi)}` });
    return [k, el, field(label, unit, el)];
  });
  const d = frameOf(
    `Занести жизнь: ${nameOf(id)}`,
    h('p', { class: 'dim' }, 'Это вмешательство: хроника запишет занос, а задание на зарождение его не засчитает.'),
    h('div', { class: 'two' }, field('Роль', '', guild), field('Среда', '', medium)),
    note,
    h('div', { class: 'two' }, field('Куда', '', cell), field('Особей', '', n)),
    h(
      'details',
      {},
      h('summary', {}, 'Признаки'),
      h(
        'div',
        { class: 'two wrap' },
        fields.map(f => f[2])
      )
    ),
    end(
      () => d,
      'Занести',
      () =>
        command('life.implant', {
          body: id,
          n: parseNum(n.value),
          cell: Number(cell.value),
          traits: {
            guild: guild.value,
            medium: medium.value,
            ...Object.fromEntries(fields.map(([k, el]) => [k, parseNum(el.value)])),
          },
        })
    )
  );
  openDialog(d);
}

export function groupDialog(id) {
  const boxes = Object.entries(TECHS).map(([k, t]) => {
    const el = h('input', {
      type: 'checkbox',
      onchange: () => {
        if (el.checked)
          for (const n of t.needs) {
            const b = boxes.find(x => x[0] === n)[1];
            if (!b.checked) {
              b.checked = true;
              b.dispatchEvent(new Event('change'));
            }
          }
        else
          for (const [q, b] of boxes)
            if (b.checked && TECHS[q].needs.includes(k)) {
              b.checked = false;
              b.dispatchEvent(new Event('change'));
            }
      },
    });
    return [k, el, t];
  });
  const where = choice(
      app.frame.bodies.filter(b => b.climate).map(b => [b.id, b.name]),
      () => {}
    ),
    name = input('', { maxlength: 60, placeholder: 'Можно не указывать' }),
    people = number('100'),
    energy = number('20'),
    goal = choice(Object.entries(GOALS), () => {});
  if (id) where.value = id;
  goal.value = 'know';
  const d = frameOf(
    'Поселить группу',
    field('Где', '', where),
    field('Имя', '', name),
    h('div', { class: 'two' }, field('Людей', '', people), field('Запас энергии', '', energy)),
    field('Цель', '', goal),
    h('p', { class: 'sub' }, 'Что уже умеет'),
    h(
      'div',
      { class: 'checks' },
      boxes.map(([, el, t]) => h('label', { class: 'check', title: t.effect }, el, t.label))
    ),
    end(
      () => d,
      'Поселить',
      async () => {
        const list = boxes.filter(b => b[1].checked).map(b => b[0]),
          on = app.frame.params.society === 'on',
          add = {
            kind: 'group.add',
            payload: {
              body: where.value,
              ...(name.value.trim() ? { name: name.value.trim() } : {}),
              people: parseNum(people.value),
              energy: parseNum(energy.value),
              goal: goal.value,
              tech: techClosed(list) ? list : [],
            },
          };
        return command('batch', {
          commands: on ? [add] : [{ kind: 'param.set', payload: { name: 'society', value: 'on' } }, add],
        });
      }
    )
  );
  openDialog(d);
}

/** Просьба группе: выполнит на ближайшем шаге, если сможет. */
export function orderDialog(g) {
  const { inner } = app.frame,
    groups = inner ? inner.groups : app.frame.society.groups,
    planets = inner
      ? inner.sky.filter(q => q.kind === 'planet')
      : app.frame.bodies.filter(b => b.climate && b.id !== g.body),
    near = inner ? [] : groups.filter(x => x.body === g.body && x.id !== g.id),
    world = choice(
      Object.entries(NEST_TEMPLATES).map(([k, t]) => [k, t.label]),
      () => {}
    ),
    said = input('Вы слышите?', { maxlength: 200 }),
    deed = choice(
      Object.entries(DEEDS).filter(([k]) =>
        inner
          ? inner.deeds.includes(k)
          : INNER.includes(k)
            ? app.frame.params.nesting === 'on' && g.tech.includes('computing')
            : k !== 'warn' && (k !== 'trade' || groups.length > 1)
      ),
      () => shape()
    ),
    to = choice(
      planets.map(b => [b.id, b.name]),
      () => {}
    ),
    share = number('50'),
    tech = choice(
      Object.entries(TECHS)
        .filter(([k]) => !g.tech.includes(k))
        .map(([k, t]) => [k, t.label]),
      () => shape()
    ),
    friend = choice(
      groups.filter(x => x.id !== g.id).map(x => [x.id, x.name]),
      () => {}
    ),
    cargo = choice(
      [
        ['records', 'архив'],
        ['life', 'живое с этой планеты'],
      ],
      () => {}
    ),
    take = choice([['', `своих: ${g.name}`], ...near.map(x => [x.id, `соседей: ${x.name}`])], () => {
      share.value = take.value ? '100' : '50';
    }),
    note = h('p', { class: 'dim' });
  const rows = {
      to: field('Куда', '', to),
      share: field('Какую долю', '%', share),
      tech: field('Что', '', tech),
      cargo: field('Груз', '', cargo),
      take: field('Кого', '', take),
      friend: field('Кому', '', friend),
      world: field('Какой мир', '', world),
      said: field('Что сказать', '', said),
    },
    want = {
      nest: ['world'],
      backup: ['friend'],
      speak: ['said'],
      migrate: ['take', 'to', 'share'],
      probe: ['to', 'cargo'],
      learn: ['tech'],
      trade: ['friend', 'share'],
    };
  const shape = () => {
    const on = want[deed.value] ?? [];
    for (const [k, el] of Object.entries(rows)) el.hidden = !on.includes(k);
    note.textContent =
      deed.value === 'learn' && tech.value
        ? `${TECHS[tech.value].effect} Цена ${num(TECHS[tech.value].cost)}, запас ${num(g.energy, 3)}.`
        : deed.value === 'rest'
          ? 'Группа будет только копить силы, пока просьбу не снимут.'
          : 'Группа сделает это на ближайшем шаге, если умений и запаса хватит; до тех пор просьба остаётся в силе.';
  };
  const d = frameOf(
    `Просьба: ${g.name}`,
    field('Что сделать', '', deed),
    Object.values(rows),
    note,
    end(
      () => d,
      'Попросить',
      () => {
        const on = want[deed.value] ?? [],
          args = {};
        if (on.includes('to')) args.to = to.value;
        if (on.includes('friend')) args.to = friend.value;
        if (on.includes('share')) args.share = parseNum(share.value) / 100;
        if (on.includes('tech')) args.tech = tech.value;
        if (on.includes('cargo')) args.cargo = cargo.value;
        if (on.includes('world')) args.template = world.value;
        if (on.includes('said') && said.value.trim()) args.text = said.value.trim();
        if (on.includes('take') && take.value) args.take = take.value;
        return command('group.order', { id: g.id, deed: deed.value, args });
      }
    )
  );
  deed.value = 'observe';
  shape();
  openDialog(d);
}

const TOPIC = {
    flux: 'поток звезды',
    flash: 'вспышка',
    end: 'конец звезды',
    place: 'температура планеты',
    claim: 'чужой вывод',
    orbit: 'размер своей орбиты',
    voice: 'голос',
    push: 'толчок без причины',
  },
  VIA = { own: 'сама', message: 'из передачи', probe: 'с корабля' };
/** Мир глазами группы: только её архив и её выводы. */
export async function archiveDialog(id) {
  const r = await ask('archive', { group: id });
  if (!r.ok) return;
  const g = r.group,
    who = q => q.aboutName ?? (app.frame.sealed ? q.about : nameOf(q.about)),
    by = q => (app.frame.sealed ? q.by : nameOf(q.by)),
    own = q => q.by === (app.frame.sealed ? g.name : g.id),
    u = units().T,
    list = [...g.archive].reverse();
  openDialog(
    wide(
      frameOf(
        `Архив: ${g.name}`,
        h(
          'p',
          { class: 'dim' },
          'Больше группа ничего не знает. «Когда случилось» — по её собственной оценке; «узнали» — когда сведения дошли.'
        ),
        h('p', { class: 'sub' }, 'Гипотезы'),
        g.hypotheses.length
          ? table(
              ['О чём', 'Предположение', 'Сошлось', 'Не сошлось', 'Последняя ошибка', 'Вывод'],
              g.hypotheses.map(q => [
                who(q),
                CLAIMS[q.claim],
                String(q.hits),
                String(q.misses),
                q.last === null ? '—' : `${num(100 * q.last, 3)} %`,
                { open: 'не проверена', confirmed: 'подтверждена', refuted: 'опровергнута' }[q.status],
              ])
            )
          : h('p', { class: 'dim' }, 'Пока нет: нужно не меньше трёх измерений одной звезды.'),
        h('p', { class: 'sub' }, `Записи: ${list.length}`),
        list.length
          ? h(
              'div',
              { class: 'scroll tall' },
              table(
                ['Что', 'О ком', `Случилось, ${u}`, `Узнали, ${u}`, 'Значение', 'Погрешность', 'Прибор', 'Откуда'],
                list.map(q => [
                  TOPIC[q.topic],
                  q.topic === 'flash' ? '—' : who(q),
                  `${num(q.event, 4)}${q.span ? ` ± ${num(q.span, 2)}` : ''}`,
                  num(q.received, 4),
                  q.missed
                    ? `нет регистрации: ниже ${num(q.limit, 2)}`
                    : q.topic === 'claim'
                      ? CLAIMS[q.text]
                      : q.said
                        ? `«${q.said}»`
                        : num(q.value, 4),
                  num(q.error, 2),
                  q.device ?? '—',
                  `${VIA[q.via]}${own(q) ? '' : `, измерила ${by(q)}`}`,
                ])
              )
            )
          : h('p', { class: 'dim' }, 'Архив пуст.')
      )
    )
  );
}

/** Носители: новый, связь. */
export function carrierDialog() {
  const name = input('', { maxlength: 60, placeholder: 'Можно не указывать' }),
    where = choice(
      [
        ['', 'нигде'],
        ...app.frame.bodies
          .filter(b => !b.tracer)
          .slice(0, 100)
          .map(b => [b.id, b.name]),
      ],
      () => {}
    );
  if (body(app.selected)) where.value = app.selected;
  const d = frameOf(
    'Новый носитель',
    h('p', { class: 'dim' }, 'Каждый новый носитель — отдельный субъект, пока связь не соединит его с другими.'),
    field('Имя', '', name),
    field('На каком теле', '', where),
    end(
      () => d,
      'Добавить',
      () =>
        command('mind.add', {
          ...(name.value.trim() ? { name: name.value.trim() } : {}),
          ...(where.value ? { body: where.value } : {}),
        })
    )
  );
  openDialog(d);
}
export function bondDialog(a0) {
  const m = app.frame.minds,
    opts = m.carriers.map(c => [c.id, c.name]),
    a = choice(opts, () => now()),
    b = choice(opts, () => now()),
    k = number('1'),
    note = h('p', { class: 'dim' });
  if (a0) a.value = a0;
  b.value = opts.find(([id]) => id !== a.value)?.[0] ?? '';
  const now = () => {
    const q = m.links.find(x => (x.a === a.value && x.b === b.value) || (x.a === b.value && x.b === a.value));
    if (q) k.value = num(q.strength);
    note.textContent = `${q ? `Сейчас ${num(q.strength)}.` : 'Сейчас связи нет.'} Соединяет не слабее ${num(app.frame.params.joinAt)} в течение ${num(app.frame.params.joinTime)}, разъединяет слабее ${num(app.frame.params.partAt)} в течение ${num(app.frame.params.partTime)} ${units().T}.`;
  };
  const d = frameOf(
    'Связь между носителями',
    h('div', { class: 'two' }, field('Первый', '', a), field('Второй', '', b)),
    field('Сила', 'от 0 до 1', k),
    note,
    end(
      () => d,
      'Задать',
      () => command('mind.link', { a: a.value, b: b.value, strength: parseNum(k.value) })
    )
  );
  now();
  openDialog(d);
}
export function noteDialog(s) {
  const who = choice(
      s.members.map(c => [c, nameOf(c)]),
      () => {}
    ),
    what = input('', { maxlength: 200 }),
    d = frameOf(
      `Запись: ${nameOf(s.id)}`,
      field('Кто переживает', '', who),
      field('Что запомнить', '', what),
      end(
        () => d,
        'Записать',
        () => command('mind.record', { carrier: who.value, text: what.value })
      )
    );
  openDialog(d);
  what.focus();
}

export function goalDialog(s) {
  const pick = choice([['', 'без цели'], ...Object.entries(MIND_GOALS)], () => {}, { 'aria-label': 'Цель' });
  pick.value = s.goal?.kind ?? '';
  const d = frameOf(
    `Цель: ${nameOf(s.id)}`,
    h(
      'p',
      { class: 'dim' },
      'Цель проверяется по модели: по составу носителей и записям, считая с этого момента. Силы она не придаёт и поступков не совершает.'
    ),
    s.goal ? h('p', {}, goalHolds(s) ? 'Сейчас цель выполняется.' : 'Сейчас цель не выполняется.') : null,
    field('Чего добивается', '', pick),
    end(
      () => d,
      'Задать',
      () => command('mind.goal', { subject: s.id, goal: pick.value || null })
    )
  );
  openDialog(d);
}
/** Когда быстрый корабль из точки from встретит того, кто летит к to: наименьшее время либо null. Планеты движутся, поэтому это оценка. */
function meeting(from, q, to, p) {
  const d = q.x.map((c, i) => c - from[i]),
    way = to.map((c, i) => c - q.x[i]),
    l = Math.hypot(...way),
    v = p.probeSpeed,
    V = v * p.chaseSpeed;
  if (!(l > 0)) return null;
  const u = way.map(c => (c * v) / l),
    A = u.reduce((s, c) => s + c * c, 0) - V * V,
    B = d.reduce((s, c, i) => s + c * u[i], 0),
    C = d.reduce((s, c) => s + c * c, 0);
  const t = A < 0 ? (B + Math.sqrt(B * B - A * C)) / -A : B < 0 ? -C / (2 * B) : Infinity;
  return t < l / v ? t : null;
}
/** Корабль в пути: что везёт, сколько ещё пролетит; перехват и удаление. */
export function probeDialog(id) {
  const f = app.frame,
    q = f.society?.probes.find(x => x.id === id);
  if (!q) return;
  const u = units(),
    prey = f.society.probes.find(x => x.id === q.target),
    to = prey ?? body(q.target),
    hunters = new Set(f.society.probes.filter(x => x.target === q.id).map(x => x.from)),
    able =
      q.cargo === 'catch'
        ? []
        : f.society.groups.filter(g => g.tech.includes('flight') && g.id !== q.take && !hunters.has(g.id)),
    free = ['sandbox', 'architect'].includes(f.role),
    by = choice(
      able.map(g => [g.id, g.name]),
      () => tell(),
      { 'aria-label': 'Кто перехватывает' }
    ),
    odds = h('p');
  const tell = () => {
    const g = able.find(x => x.id === by.value),
      home = g && body(g.body),
      t = home && to && meeting(home.x, q, to.x, f.params);
    if (g)
      text(
        odds,
        t === null
          ? 'По нынешним местам он не успеет: корабль долетит раньше.'
          : `По нынешним местам догонит через ${num(t, 3)} ${u.T}.`
      );
  };
  const d = frameOf(
    `Корабль ${Number(q.id.slice(1))}`,
    h(
      'dl',
      { class: 'facts' },
      [
        ['Везёт', `${CARGO[q.cargo]}${q.people ? `, людей ${q.people}` : ''}`],
        ['Отправила', nameOf(q.from)],
        ['Летит к', prey ? `кораблю ${Number(prey.id.slice(1))}` : nameOf(q.target)],
        ['До цели', to ? `${num(Math.hypot(...to.x.map((c, i) => c - q.x[i])), 4)} ${u.L}` : 'цель исчезла'],
        ['Запас хода', q.range === undefined ? 'не ограничен' : `${num(q.range, 4)} ${u.L}`],
        ['В пути с', `t = ${num(q.t, 4)} ${u.T}`],
      ].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])
    ),
    free
      ? able.length
        ? [
            field('Кто перехватывает', '', by),
            odds,
            h(
              'p',
              { class: 'dim' },
              `Группа пошлёт быстрый корабль: он догонит этот и приведёт к себе, груз достанется ей. Запуск стоит 5 единиц энергии, скорость больше в ${num(f.params.chaseSpeed, 3)} раза. Можно и не успеть.`
            ),
          ]
        : h(
            'p',
            { class: 'dim' },
            q.cargo === 'catch'
              ? 'Это перехватчик: он догоняет другой корабль.'
              : hunters.size
                ? 'Погоня уже идёт.'
                : 'Перехватить некому: ни одна другая группа не умеет летать.'
          )
      : null,
    free
      ? h(
          'div',
          { class: 'row end' },
          h(
            'button',
            {
              class: 'danger',
              onclick: async () => {
                const r = await command('probe.remove', { id });
                if (r.ok) d.close();
              },
            },
            'Убрать корабль'
          ),
          able.length
            ? h(
                'button',
                {
                  class: 'primary',
                  onclick: async () => {
                    const r = await command('probe.intercept', { id, by: by.value });
                    if (r.ok) d.close();
                  },
                },
                'Послать перехватчик'
              )
            : null
        )
      : null
  );
  openDialog(d);
  if (free && able.length) tell();
}

export const countText = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;
