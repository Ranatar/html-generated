// Правая и левая панели: среда и жизнь выбранной планеты, группы на ней, субъекты.
import { h, num, show, text } from './dom.js';
import { app, body, command, nameOf, refresh, units } from './app.js';
import { confirmDialog } from './dialogs.js';
import {
  GUILD_COLORS,
  goalDialog,
  probeDialog,
  archiveDialog,
  bondDialog,
  carrierDialog,
  countText,
  groupDialog,
  implantDialog,
  noteDialog,
  orderDialog,
  treeDialog,
} from './dialogs-living.js';
import { CELL_NAMES, GUILDS, aliveIn, liquid, population, SUITABLE } from '../systems/life.js';
import { CRITERIA, POLICIES, sameAsBefore, MIND_GOALS, goalHolds } from '../systems/minds.js';
import { CLAIMS, DEEDS, GOALS } from '../systems/society.js';
import { TECHS, upkeepOf } from '../laws/techs.js';
import { CARGO, lineName } from './journal-living.js';

const small = (label, onclick, props) => h('button', { class: 'small', onclick, ...props }, label),
  list = rows => rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]),
  dl = rows => h('dl', { class: 'facts' }, list(rows));
/** Перерисовать блок, только если изменилось то, что он показывает, и в нём не работают. */
export function block(el, draw) {
  let key = null,
    timer = 0;
  const redraw = (k, ...args) => {
    clearTimeout(timer);
    if (k === key) return;
    const at = document.activeElement,
      inside = el.contains(at) && at !== el,
      left = 400 - (performance.now() - (el.at ?? 0));
    // под рукой не дёргать, но и не забыть: на паузе другого повода перерисоваться не будет
    if (key !== null && inside && k.split('|')[0] === key.split('|')[0] && left > 0) {
      timer = setTimeout(() => {
        if (!el.hidden) redraw(k, ...args);
      }, left + 1);
      return;
    }
    const hold = inside ? at.dataset.act : null,
      open = new Set([...el.querySelectorAll('details[open]')].map(d => d.dataset.key));
    key = k;
    el.at = performance.now();
    el.replaceChildren(
      ...draw(...args)
        .flat(9)
        .filter(Boolean)
    );
    for (const d of el.querySelectorAll('details')) if (open.has(d.dataset.key)) d.open = true;
    if (hold) el.querySelector(`[data-act="${CSS.escape(hold)}"]`)?.focus();
  };
  return redraw;
}

export function buildLiving(root) {
  const env = h('div', { id: 'living' }),
    groups = h('div', { id: 'groups' }),
    minds = h('div', { id: 'minds' });
  root.append(env, groups, minds);

  const drawLife = block(env, (H, b) => {
    const p = app.frame.params,
      T = [b.climate.north, b.climate.north, b.climate.south, b.climate.south],
      all = population(H),
      sum = k => H.cells.reduce((s, c) => s + c[k], 0),
      lines = [...H.lines].sort((x, y) => aliveIn(y) - aliveIn(x) || (x.id < y.id ? -1 : 1));
    const ready = H.cells
      .map((c, i) => (i % 2 === 0 && c.area > 0 ? [CELL_NAMES[i], liquid(T[i]), c.ready] : null))
      .filter(Boolean);
    return [
      h('h2', {}, `${b.name}: среда и жизнь`),
      p.life === 'script' ? h('p', { class: 'warn' }, 'Учебная лестница: стадии заданы заранее.') : null,
      h(
        'p',
        { class: 'dim' },
        all ? `Особей ${all}, линий ${lines.length}. Родилось ${H.births}, погибло ${H.deaths}.` : 'Жизни нет.'
      ),
      h(
        'table',
        { class: 'data cells' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ['', 'K', 'Сырьё', 'Отходы', 'Особей'].map(x => h('th', {}, x))
          )
        ),
        h(
          'tbody',
          {},
          H.cells
            .map((c, i) =>
              c.area > 0
                ? h(
                    'tr',
                    {},
                    [
                      CELL_NAMES[i],
                      num(T[i], 3),
                      num(c.material, 3),
                      num(c.waste, 3),
                      String(H.lines.reduce((s, l) => s + l.n[i], 0)),
                    ].map(x => h('td', {}, x))
                  )
                : null
            )
            .filter(Boolean)
        )
      ),
      dl([
        ['Отходов на место', `${num(sum('waste') / p.lifeCapacity, 3)} при пороге ${num(p.wasteLimit)}`],
        ...(H.air || H.made ? [['Поправка парника', num(H.air + H.made, 3)]] : []),
        ...(!all && p.life === 'on'
          ? ready.map(([n, l, t]) => [
              `Условия: ${n}`,
              l > 0 ? (t > 0 ? `держатся ${num(t, 3)} из ${num(p.originTime)}` : 'пока не сошлись') : 'нет жидкой воды',
            ])
          : []),
      ]),
      !all && p.life === 'on'
        ? h(
            'p',
            { class: 'dim' },
            `Условия сошлись, когда каждый из четырёх факторов — энергия, сырьё, устойчивость, среда — больше ${num(SUITABLE)}; ниже порога зарождение не начинается, хотя темп λ и не равен нулю.`
          )
        : null,
      lines.length
        ? h(
            'ul',
            { class: 'lines' },
            lines
              .slice(0, 8)
              .map(l =>
                h(
                  'li',
                  {},
                  h('i', { class: 'swatch', style: `background:${GUILD_COLORS[l.guild]}` }),
                  h('b', {}, lineName(l.id)),
                  h(
                    'span',
                    {},
                    `${GUILDS[l.guild].label}, ${aliveIn(l)}${l.rest.some(x => x) ? ` (в покое ${l.rest.reduce((a, x) => a + x, 0)})` : ''}`
                  ),
                  h(
                    'span',
                    { class: 'dim' },
                    `${num(l.tOpt, 3)} ± ${num(l.tWidth, 2)} K, поколений ${num(l.gen, 3)}${l.complexity ? `, сложность ${l.complexity}` : ''}${l.origin === 'implant' || l.origin === 'migration' ? ', занесена' : ''}`
                  )
                )
              ),
            lines.length > 8 ? h('li', { class: 'dim' }, `и ещё ${lines.length - 8}`) : null
          )
        : null,
      h(
        'div',
        { class: 'row' },
        small('Родословная', () => treeDialog(b.id), { 'data-act': 'tree' }),
        small('Занести жизнь', () => implantDialog(b.id), { 'data-act': 'implant' })
      ),
    ];
  });

  const drawGroups = block(groups, (own, b) => [
    h('h2', {}, `${b.name}: группы`),
    !own.length ? h('p', { class: 'dim' }, 'Никого.') : null,
    own.map(g => {
      const links = app.frame.society.links
          .filter(q => q.a === g.id || q.b === g.id)
          .map(q => (q.a === g.id ? q.b : q.a)),
        others = app.frame.society.groups.filter(x => x.id !== g.id);
      return h(
        'section',
        { class: 'group' },
        h('h3', {}, g.name),
        dl([
          ['Людей', String(g.people)],
          ['Запас энергии', `${num(g.energy, 3)}, содержание ${num(upkeepOf(g), 2)}`],
          ['Цель', GOALS[g.goal]],
          ['Сейчас', g.order ? `просьба: ${DEEDS[g.order.deed]}` : g.last ? DEEDS[g.last] : 'только начала'],
          ['Укрытие', g.shelter >= 1 ? 'готово' : g.shelter > 0 ? `${num(100 * g.shelter, 2)} %` : 'нет'],
          [
            'Знает',
            `${countText(g.records, 'запись', 'записи', 'записей')}${
              g.hypotheses.length
                ? `; ${g.hypotheses
                    .slice(-2)
                    .map(
                      q =>
                        `${CLAIMS[q.claim]} — ${{ open: 'не проверено', confirmed: 'подтверждено', refuted: 'опровергнуто' }[q.status]}`
                    )
                    .join('; ')}`
                : ''
            }`,
          ],
        ]),
        h(
          'p',
          { class: 'dim' },
          g.tech.length
            ? g.tech.map(k => h('span', { class: 'chip', title: TECHS[k].effect }, TECHS[k].label))
            : 'Пока ничего не умеет.'
        ),
        others.length
          ? h(
              'details',
              { 'data-key': 'links' + g.id },
              h('summary', {}, `Каналы: ${links.length}`),
              h(
                'div',
                { class: 'checks' },
                others.map(o =>
                  h(
                    'label',
                    { class: 'check' },
                    h('input', {
                      type: 'checkbox',
                      checked: links.includes(o.id),
                      onchange: () => command('group.link', { a: g.id, b: o.id, on: !links.includes(o.id) }),
                    }),
                    o.name
                  )
                )
              )
            )
          : null,
        h(
          'div',
          { class: 'row' },
          small('Архив', () => archiveDialog(g.id), { 'data-act': 'archive' + g.id }),
          small('Просьба', () => orderDialog(g), { 'data-act': 'order' + g.id }),
          g.order
            ? small('Снять просьбу', () => command('group.order', { id: g.id, deed: null }), {
                'data-act': 'free' + g.id,
              })
            : null,
          small(
            'Уничтожить архив',
            async () => {
              if (
                await confirmDialog(
                  `Уничтожить архив «${g.name}»?`,
                  'Группа забудет всё, чего не успела передать другим. Гипотезы исчезнут вместе с записями.',
                  'Уничтожить'
                )
              )
                command('archive.lose', { id: g.id });
            },
            { class: 'small danger', 'data-act': 'lose' + g.id }
          ),
          small(
            'Удалить',
            async () => {
              if (
                await confirmDialog(
                  `Удалить группу «${g.name}»?`,
                  `Людей ${g.people}, записей ${g.records}. Отправленные ею передачи и корабли останутся в пути.`,
                  'Удалить'
                )
              )
                command('group.remove', { id: g.id });
            },
            { class: 'small danger', 'data-act': 'drop' + g.id }
          )
        )
      );
    }),
    h(
      'div',
      { class: 'row' },
      small('Поселить группу', () => groupDialog(b.id), { 'data-act': 'settle' })
    ),
  ]);

  /** Доступное восприятие: что происходит с телами своих носителей. Чужого субъект не видит, пока не объединится. */
  const perceives = (s, m) => {
    const on = m.carriers.filter(c => s.members.includes(c.id)),
      at = [...new Set(on.filter(c => c.running && c.body).map(c => nameOf(c.body)))];
    return !on.some(c => c.running)
      ? 'ничего: носители остановлены'
      : at.length
        ? `состояние тел: ${at.join(', ')}; память своих носителей`
        : 'только память своих носителей';
  };
  const drawMinds = block(minds, m => [
    h('h2', {}, 'Субъекты'),
    h('p', { class: 'dim' }, `Память при распаде: ${POLICIES[app.frame.params.memoryPolicy]}.`),
    m.subjects.map(s => {
      const q = sameAsBefore(s, m.past),
        t = units().T;
      return h(
        'section',
        { class: 'group' },
        h('h3', {}, cap(nameOf(s.id)), s.running ? null : h('span', { class: 'warn' }, ' остановлен')),
        h(
          'p',
          { class: 'dim' },
          `С t = ${num(s.born, 4)} ${t}${s.parents.length ? `, из: ${s.parents.map(nameOf).join(', ')}` : ''}${s.copyOf ? `, копия: ${nameOf(s.copyOf)}` : ''}`
        ),
        h(
          'ul',
          { class: 'carriers' },
          s.members.map(id => {
            const c = m.carriers.find(x => x.id === id);
            return h(
              'li',
              {},
              h('span', { class: s.core.includes(id) ? '' : 'warn' }, c.name),
              c.body ? h('span', { class: 'dim' }, nameOf(c.body)) : null,
              h(
                'button',
                { class: 'small', 'data-act': 'swap' + id, onclick: () => command('mind.replace', { carrier: id }) },
                'Заменить'
              ),
              h(
                'button',
                {
                  class: 'plain',
                  'aria-label': `Убрать носитель «${c.name}»`,
                  'data-act': 'cut' + id,
                  onclick: async () => {
                    if (
                      await confirmDialog(
                        `Убрать носитель «${c.name}»?`,
                        s.members.length === 1
                          ? 'Это последний носитель: субъект прекратится.'
                          : 'Остальные носители продолжат.',
                        'Убрать'
                      )
                    )
                      command('mind.remove', { carrier: id });
                  },
                },
                '×'
              )
            );
          })
        ),
        dl([
          [
            'Цель',
            s.goal
              ? `${MIND_GOALS[s.goal.kind]}: ${goalHolds(s) ? (s.goal.kind === 'grow' ? 'достигнута' : 'держится') : s.goal.kind === 'grow' ? 'ещё нет' : 'не удержана'}`
              : 'не задана',
          ],
          ['Воспринимает', perceives(s, m)],
        ]),
        h('p', { class: 'sub' }, 'Тот же, что в начале?'),
        h(
          'ul',
          { class: 'criteria' },
          Object.entries(CRITERIA).map(([k, label]) =>
            h('li', {}, label, ': ', h('b', { class: q[k] ? 'good' : 'bad' }, q[k] ? 'тот же' : 'другой'))
          )
        ),
        h(
          'details',
          { 'data-key': 'mem' + s.id },
          h('summary', {}, `Память: ${s.memory.length}`),
          h(
            'ul',
            { class: 'log' },
            s.memory
              .slice(-40)
              .map(r => h('li', {}, `${num(r.t, 4)} — ${r.text}`, h('span', { class: 'dim' }, ` (${nameOf(r.by)})`)))
          )
        ),
        h(
          'div',
          { class: 'row' },
          small('Запись', () => noteDialog(s), { 'data-act': 'note' + s.id }),
          small('Цель', () => goalDialog(s), { 'data-act': 'goal' + s.id }),
          small('Связь', () => bondDialog(s.members[0]), { 'data-act': 'bond' + s.id }),
          small('Копия', () => command('mind.copy', { subject: s.id }), { 'data-act': 'copy' + s.id }),
          small(
            s.running ? 'Остановить' : 'Возобновить',
            () => command('mind.pause', { subject: s.id, on: s.running }),
            { 'data-act': 'pause' + s.id }
          )
        )
      );
    }),
    m.links.length
      ? h(
          'details',
          { 'data-key': 'links' },
          h('summary', {}, `Связи: ${m.links.length}`),
          h(
            'ul',
            { class: 'log' },
            m.links.map(q =>
              h(
                'li',
                {},
                `${nameOf(q.a)} — ${nameOf(q.b)}: ${num(q.strength)}${q.bound ? '' : q.hold > 0 ? `, крепнет ${num(q.hold, 2)}` : ', не держит'}${q.bound && q.slack > 0 ? `, слабеет ${num(q.slack, 2)}` : ''}`
              )
            )
          )
        )
      : null,
    h(
      'div',
      { class: 'row' },
      small('Новый носитель', carrierDialog, { 'data-act': 'carrier' }),
      m.carriers.length > 1 ? small('Связь', () => bondDialog(), { 'data-act': 'bond' }) : null
    ),
  ]);
  const cap = s => s[0].toUpperCase() + s.slice(1);

  let slow = 0;
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const b = body(app.selected),
      H = b?.climate && f.life?.find(x => x.body === b.id),
      space = !!f.cosmos && !f.domain,
      inhabited = f.params.society === 'on' || !!f.society;
    show(env, !!H && !app.draft);
    show(groups, !!b?.climate && !space && inhabited && !app.draft);
    show(minds, !!f.minds && !space && !app.draft);
    // цифры в движущемся мире обновляются раз в полсекунды: чаще их всё равно не прочесть
    const beat = f.running ? Math.floor(performance.now() / 500) : `${f.tick}.${f.revision}`;
    if (f.running && beat === slow) return;
    slow = beat;
    const base = `${f.gen}.${f.domain}.${f.branch}.${app.selected}|${beat}`;
    if (H && !env.hidden) drawLife(base, H, b);
    if (!groups.hidden)
      drawGroups(
        base,
        (f.society?.groups ?? []).filter(g => g.body === b.id),
        b
      );
    if (!minds.hidden) drawMinds(`${f.gen}.${f.branch}|${beat}`, f.minds);
  });
}

/** Слева: сводка групп и кораблей в пути — чтобы найти их, не перебирая планеты. */
export function buildLivingLeft() {
  const box = h('div', { id: 'people' }),
    title = h('h2', {}, 'Группы'),
    ul = h('ul', { class: 'bodies' }),
    way = h('p', { class: 'dim' }),
    ships = h('ul', { class: 'bodies', id: 'ships' });
  const clubs = h('ul', { class: 'log', id: 'clubs' });
  box.append(title, ul, clubs, way, ships);
  let key = '',
    shipKey = '';
  app.listeners.add(() => {
    const f = app.frame,
      s = f && !f.empty && !(f.cosmos && !f.domain) ? f.society : null;
    show(box, !!s);
    if (!s) return;
    const k = [f.gen, app.selected, s.groups.map(g => g.id + g.name + g.people + g.body).join()].join('|');
    if (k !== key && !ul.contains(document.activeElement)) {
      key = k;
      ul.replaceChildren(
        ...s.groups.map(g =>
          h(
            'li',
            {},
            h(
              'button',
              {
                'aria-pressed': String(app.selected === g.body),
                onclick: () => {
                  app.selected = g.body;
                  app.panel = 'right';
                  refresh(true);
                },
              },
              h('i', { class: 'dot group' }),
              h('b', {}, g.name),
              h('span', {}, String(g.people))
            )
          )
        )
      );
    }
    clubs.replaceChildren(
      ...(f.watch?.groups ?? []).map(c =>
        h(
          'li',
          {},
          `Коллектив: ${c.members.map(nameOf).join(', ')}. Записей на всех ${c.memory}, держится ${num(f.t - c.born, 3)} ${units().T}`
        )
      )
    );
    show(clubs, !!f.watch?.groups.length);
    text(
      way,
      `${s.groups.length ? '' : s.ended ? 'Цивилизации больше нет. ' : 'Групп пока нет. '}В пути: передач ${s.messages.length}, кораблей ${s.probes.length}.`
    );
    const pk =
      s.probes.map(q => q.id + q.target + (q.take ?? '')).join() + s.groups.map(g => g.id + g.tech.length).join();
    if (pk !== shipKey && !ships.contains(document.activeElement)) {
      shipKey = pk;
      ships.replaceChildren(
        ...s.probes
          .slice(0, 20)
          .map(q =>
            h(
              'li',
              {},
              h(
                'button',
                { 'data-probe': q.id, onclick: () => probeDialog(q.id) },
                h('i', { class: 'dot probe' }),
                h('b', {}, `${CARGO[q.cargo]}${q.people ? `, ${q.people}` : ''}`),
                h('span', {}, `→ ${nameOf(q.target)}`)
              )
            )
          )
      );
    }
  });
  return box;
}
