// Панели космоса: слева области, каналы и гало, справа — состояние пространства и выбранное.
import { h, $, num, plural, text, show } from './dom.js';
import { app, command, enter, refresh, units } from './app.js';
import { act } from './actions.js';
import { facts } from './panel-right.js';
import { channelDialog, domainDialog, sendDialog } from './dialogs-cosmos.js';
import { numberInput, field } from './forms.js';
import { PHASES, lambdaShare } from '../laws/cosmology.js';
import { PROFILES } from '../laws/params.js';
import { scaleText } from './journal.js';

const haloMass = q =>
  q.gas + q.past.m + q.past.disk + q.past.planets + q.stars.reduce((s, x) => s + x.m + x.disk + x.planets, 0);
const pick = id => {
  app.selected = app.selected === id ? null : id;
  refresh(true);
};
const item = (id, kind, name, note) =>
  h(
    'li',
    {},
    h(
      'button',
      { class: id === app.selected ? 'on' : '', 'aria-pressed': String(id === app.selected), onclick: () => pick(id) },
      h('i', { class: 'dot ' + kind }),
      h('b', {}, name),
      h('span', {}, note)
    )
  );

export function buildCosmosLeft(root, place) {
  const back = h(
      'button',
      {
        class: 'small',
        id: 'leave',
        onclick: () => enter(app.frame.where.length > 1 ? app.frame.where.at(-2).path : null),
      },
      '← Наружу'
    ),
    where = h('p', { class: 'dim' });
  const label = h('h2', {}, 'Область'),
    inside = h('div', { id: 'inside' }, label, where, back);
  const domains = h('ul', { class: 'bodies', id: 'domains' }),
    channels = h('ul', { class: 'tools-list', id: 'channels' }),
    halos = h('ul', { class: 'bodies' }),
    haloNote = h('p', { class: 'dim' });
  const areas = h(
    'div',
    {},
    h('h2', {}, 'Области'),
    h('p', { class: 'dim' }, 'У каждой свои законы, тела и часы. Без канала они не влияют друг на друга.'),
    domains,
    h(
      'div',
      { class: 'row' },
      h('button', { class: 'small', onclick: domainDialog }, 'Добавить область'),
      h('button', { class: 'small', id: 'newChannel', onclick: channelDialog }, 'Проложить канал')
    ),
    channels
  );
  const find = h('input', {
      type: 'text',
      placeholder: 'Область или тело в ней',
      'aria-label': 'Поиск по областям',
      id: 'findDomain',
      oninput: () => seekBodies(),
    }),
    hits = h('ul', { class: 'bodies' });
  domains.before(find, hits);
  /** Поиск по всем областям сразу: имя области или тяжёлого тела внутри неё. */
  function seekBodies() {
    const q = find.value.trim().toLowerCase(),
      c = app.frame?.cosmos;
    hits.replaceChildren(
      ...(!q || !c
        ? []
        : c.domains
            .flatMap(d => [
              ...(d.name.toLowerCase().includes(q) ? [[d, null]] : []),
              ...d.list.filter(b => b.name.toLowerCase().includes(q)).map(b => [d, b]),
            ])
            .slice(0, 30)
            .map(([d, b]) =>
              h(
                'li',
                {},
                h(
                  'button',
                  {
                    onclick: async () => {
                      if (!b) {
                        app.selected = d.id;
                        refresh(true);
                        return;
                      }
                      await enter(d.id);
                      app.selected = b.id;
                      refresh(true);
                    },
                  },
                  h('b', {}, b ? b.name : d.name),
                  h('span', {}, b ? d.name : 'область')
                )
              )
            ))
    );
    if (q && !hits.children.length) hits.replaceChildren(h('li', { class: 'dim' }, 'Ничего не найдено.'));
  }
  const halo = h('div', {}, h('h2', {}, 'Гало'), halos, haloNote);
  root.prepend(inside);
  place.before(areas, halo);
  let key = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const c = f.cosmos,
      top = !!c && !f.domain;
    show(inside, !!f.domain);
    show(areas, top);
    show(halo, top && !!c.grid);
    if (f.domain) text(label, f.outer ? 'Вложенный мир' : 'Область');
    if (f.outer)
      text(
        where,
        `«${f.where.at(-1).name}», уровень ${f.outer.level}. Своё время ${num(f.local.t, 5)}: идёт только на оплаченные шаги. Отсюда можно лишь толкнуть тело импульсом, остальное — сообщением из мира хоста.`
      );
    else if (f.domain) {
      const d = c.domains.find(x => x.id === f.domain);
      text(
        where,
        `«${d.name}», ${PROFILES[d.profile].label.toLowerCase()} профиль. Своё время ${num(f.local.t, 5)} ${units().T}, тактов на общий такт: ${d.per.num}/${d.per.den}.`
      );
    }
    if (!top) {
      key = '';
      return;
    }
    const k = [
      f.gen,
      app.selected,
      c.domains.map(d => d.id + d.name + d.bodies).join(),
      c.channels.map(q => q.id + q.name).join(),
      c.parcels.length,
      c.grid?.halos.map(q => q.id + q.stars.length + q.past.count).join(),
      f.past,
    ].join('|');
    if (k === key) return;
    key = k;
    domains.replaceChildren(
      ...c.domains.map(d => item(d.id, 'domain', d.name, `${d.bodies} ${plural(d.bodies, 'тело', 'тела', 'тел')}`))
    );
    show($('#newChannel'), c.domains.length > 1);
    channels.replaceChildren(
      ...c.channels.map(q =>
        h(
          'li',
          {},
          h('strong', {}, q.name),
          h(
            'button',
            {
              class: 'plain',
              'aria-label': `Снять канал «${q.name}»`,
              onclick: () => command('channel.remove', { id: q.id }),
            },
            '×'
          ),
          h(
            'p',
            { class: 'dim' },
            `${q.kind === 'mass' ? 'Вещество' : 'Сигнал'}, ${q.mode === 'light' ? 'задержка по расстоянию и c' : `задержка ${num(q.delay)}`}${q.every > 0 ? `, по ${num(q.amount)} каждые ${num(q.every)}` : ''}. В пути: ${c.parcels.filter(p => p.channel === q.id).length}.`
          ),
          h(
            'div',
            { class: 'row' },
            h(
              'button',
              {
                class: 'small',
                'data-send': q.id,
                onclick: () => (q.kind === 'mass' ? sendDialog(q) : command('channel.send', { channel: q.id })),
              },
              'Отправить'
            )
          )
        )
      )
    );
    const list = (c.grid?.halos ?? []).map(q => [q, haloMass(q)]).sort((a, b) => b[1] - a[1]);
    halos.replaceChildren(
      ...list.slice(0, 12).map(([q, m]) => item(q.id, 'halo', `Гало ${Number(q.id.slice(1))}`, `масса ${num(m, 3)}`))
    );
    text(
      haloNote,
      !list.length
        ? 'Пока ни одного: газ ещё не стал достаточно плотным и холодным.'
        : list.length > 12
          ? `Показаны 12 самых тяжёлых из ${list.length}.`
          : ''
    );
  });
}

export function buildCosmosRight(root) {
  const state = facts(),
    own = facts(),
    title = h('h2', {}, 'Выбрано'),
    rename = h('p', { class: 'dim' }),
    go = h(
      'button',
      { class: 'small primary', id: 'enterDomain', onclick: () => enter(app.selected) },
      'Открыть область'
    ),
    drop = h('button', { class: 'small danger', onclick: () => act('remove') }, 'Удалить область');
  const chosen = h('div', { id: 'chosen' }, title, rename, own.dl, h('div', { class: 'row' }, go, drop));
  // доля Λ — остаток, поэтому её правка делит остальные доли пропорционально и сначала показывает, что выйдет
  let want = null;
  const plan = h('p', { class: 'preview' }),
    lam = numberInput(
      () => lambdaShare(app.frame.params),
      v => {
        want = Math.min(1, Math.max(0, v));
        refresh(true);
      },
      { id: 'lambda' }
    ),
    apply = h(
      'button',
      {
        class: 'small primary',
        id: 'applyLambda',
        onclick: async () => {
          const [m, r] = split();
          want = null;
          await command('batch', {
            commands: [
              { kind: 'param.set', payload: { name: 'omegaR', value: 0 } },
              { kind: 'param.set', payload: { name: 'omegaM', value: m } },
              { kind: 'param.set', payload: { name: 'omegaR', value: r } },
            ],
          });
        },
      },
      'Применить'
    );
  const split = () => {
    const p = app.frame.params,
      rest = p.omegaM + p.omegaR,
      left = Number((1 - want).toPrecision(12));
    return rest > 0 ? [(left * p.omegaM) / rest, (left * p.omegaR) / rest] : [left, 0];
  };
  const shares = h('div', { id: 'shares' }, field('Доля Λ', 'остаток до единицы', lam), plan, apply);
  const box = h('div', { id: 'space' }, h('h2', {}, 'Пространство'), state.dl, shares);
  root.prepend(box, chosen);
  app.listeners.add(() => {
    const f = app.frame,
      c = f && !f.empty && !f.domain ? f.cosmos : null;
    show(box, !!c);
    const d = c?.domains.find(x => x.id === app.selected),
      q = c?.grid?.halos.find(x => x.id === app.selected);
    show(chosen, !!d || !!q);
    if (!c) return;
    const u = units();
    state.set([
      ['Масштаб a', scaleText(c.lnScale)],
      ['Темп H', `${num(c.hubble, 4)} 1/${u.T}`],
      ['Фаза', PHASES[c.phase]],
      ['Средняя плотность', `${num(c.density, 4)} ${u.M}/${u.L}³`],
      ['Температура фона', `${num(c.background, 4)} K`],
      ['Вещество', `${num(c.comoving, 5)} ${u.M}`],
      ...(c.made > 0 ? [['Создано источником', `${num(c.made, 4)} ${u.M}`]] : []),
      ...(c.grid
        ? [
            ['Связано в гало', `${num(100 * c.bound, 3)} %`],
            ['Энтропия', num(c.entropy, 4)],
          ]
        : []),
      ...(c.separation !== null ? [['Расстояние', `${num(c.separation, 4)} ${u.L}`]] : []),
    ]);
    show(shares, f.params.expansion === 'lcdm');
    lam.sync();
    show(plan, want !== null);
    show(apply, want !== null);
    if (want !== null) {
      const [m, r] = split();
      text(plan, `Станет: ΩΛ = ${num(want)}, Ωₘ = ${num(m)}, Ωᵣ = ${num(r)}.`);
    }
    show(go, !!d);
    show(drop, !!d);
    if (d) {
      text(title, d.name);
      text(rename, `${PROFILES[d.profile].label} профиль, ${PROFILES[d.profile].status}.`);
      own.set([
        ['Место x', d.x.map(v => num(v, 3)).join('; ')],
        ['Тел', String(d.bodies)],
        ['Масса', `${num(d.mass, 4)} ${d.units.mass}`],
        ['Своё время', `${num(d.t, 5)} ${d.units.time}`],
        ['Часы', `${d.per.num}/${d.per.den} такта на общий`],
      ]);
    }
    if (q) {
      const live = q.stars.filter(x => x.alive),
        born = q.past.count + q.stars.length;
      text(title, `Гало ${Number(q.id.slice(1))}`);
      text(rename, '');
      own.set([
        ['Возникло', `t = ${num(q.born, 4)}`],
        ['Масса', num(haloMass(q), 4)],
        ['Газ', num(q.gas, 4)],
        ['Тяжёлых элементов', `${num(100 * q.metal, 3)} %`],
        ['Поколений звёзд', String(born)],
        [
          'Горит',
          num(
            live.reduce((s, x) => s + x.m, 0),
            3
          ),
        ],
        ['Планеты', num(q.past.planets + q.stars.reduce((s, x) => s + x.planets, 0), 3)],
      ]);
    }
  });
}
