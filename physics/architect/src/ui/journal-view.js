// Хроника: фильтры, группировка повторов и карточка события с предысторией и парным опытом.
import { h, num, fixed, show } from './dom.js';
import { app, ask, refresh, nameOf, namesIn, units, colorOf, body } from './app.js';
import { INNER_KINDS } from '../roles/project.js';
import { tickOf } from '../history/causes.js';
import { describe, ORIGIN, CATEGORIES, RULE_TEXT, FACTS, changes } from './journal.js';

const SHOWN = 300;
/** Подряд идущие события одного вида с тем же телом собираются в одну строку. */
function grouped(list) {
  const out = [];
  for (const e of list) {
    const g = out[out.length - 1],
      key = e.kind.replace('entered', 'left') + e.participants[0];
    if (g && g.key === key && !e.kind.startsWith('task')) g.items.push(e);
    else out.push({ key, items: [e] });
  }
  return out;
}

/** Что из хроники знает группа: её собственные дела, измерения и принятые передачи. Остальное видит только автор. */
const knownTo = (e, id) => e.participants[0] === id && INNER_KINDS.has(e.kind);
export function buildJournal(seek) {
  const kind = h(
    'select',
    {
      'aria-label': 'Какие события',
      onchange: () => {
        app.journal.kind = kind.value;
        refresh(true);
      },
    },
    Object.entries(CATEGORIES).map(([k, [l]]) => h('option', { value: k }, l))
  );
  const who = h('select', {
    'aria-label': 'С каким телом',
    onchange: () => {
      app.journal.body = who.value;
      refresh(true);
    },
  });
  const find = h('input', {
    type: 'text',
    placeholder: 'Поиск',
    'aria-label': 'Поиск по хронике',
    oninput: () => {
      app.journal.text = find.value;
      refresh();
    },
  });
  const pickOf = (label, key_) => {
      const el = h('select', {
        'aria-label': label,
        onchange: () => {
          app.journal[key_] = el.value;
          refresh(true);
        },
      });
      return el;
    },
    rule = pickOf('По какому правилу', 'rule'),
    source = pickOf('Источник события', 'source'),
    watcher = pickOf('Чьими глазами: наблюдатель', 'watcher'),
    whole = h('p', { class: 'dim' }),
    more = h(
      'details',
      { class: 'more-filters' },
      h('summary', {}, 'Ещё отбор'),
      h('div', { class: 'filters' }, rule, source, watcher)
    );
  source.append(
    h('option', { value: '' }, 'Любой источник'),
    ...Object.entries(ORIGIN).map(([k, l]) => h('option', { value: k }, l))
  );
  let full = { key: '', events: null, total: 0, dropped: 0 },
    rulesKey = '';
  /** Вся хроника: в кадре только последние события, остальное приходит по просьбе. */
  async function fetchAll() {
    const r = await ask('events');
    if (r.ok) {
      full = { key: app.frame.gen + app.frame.branch, events: r.events, total: r.total, dropped: r.dropped };
      refresh(true);
    }
  }
  const list = h('div', { class: 'scroll pane' }),
    card = h('div', { class: 'scroll pane card-pane' });
  const root = h(
    'div',
    { class: 'journal' },
    h('div', { class: 'journal-main' }, h('div', { class: 'filters' }, kind, who, find), more, whole, list),
    card
  );
  let key = '',
    bodiesKey = '',
    cardKey = '';
  const open = new Set();

  async function openCard(id) {
    const r = await ask('explain', { event: id });
    app.card = r.ok ? { ...r, branch: app.frame.branch } : null;
    refresh(true);
  }
  const before = async (e, branch) => {
    const tick = Math.max(0, tickOf(e) - 1);
    const r = await ask('fork', { from: branch, tick, name: `До события t = ${num(e.time, 4)}` });
    if (r.ok) {
      app.card = null;
      refresh(true);
    }
  };
  const line = e =>
    h(
      'li',
      {},
      h(
        'button',
        { class: 'small', title: 'Показать этот момент', onclick: () => seek(app.frame.branch, tickOf(e)) },
        `${fixed(e.at?.t ?? e.time, 2)} ${units().T}`
      ),
      h(
        'button',
        {
          class: 'plain' + (app.card?.event.id === e.id ? ' on' : ''),
          onclick: () => e.id !== 'halt' && openCard(e.id),
        },
        h('span', { class: 'tag ' + e.origin }, ORIGIN[e.origin] ?? e.origin),
        e.domain && !app.frame.domain ? h('span', { class: 'tag' }, nameOf(e.domain)) : null,
        describe(e, namesIn(e))
      )
    );

  function drawCard() {
    const c = app.card;
    if (!c) {
      card.replaceChildren();
      return;
    }
    const e = c.event,
      u = units();
    const facts = Object.entries(e.facts)
      .filter(([k, v]) => FACTS[k] && typeof v === 'number')
      .map(([k, v]) => [h('dt', {}, FACTS[k]), h('dd', {}, num(v, 4))]);
    const diff =
      e.kind === 'body.edited'
        ? changes(e.facts.before, e.facts.after).map(([n, a, b]) => [h('dt', {}, n), h('dd', {}, `${a} → ${b}`)])
        : [];
    card.replaceChildren(
      h(
        'div',
        { class: 'card-head' },
        h('strong', {}, describe(e, namesIn(e))),
        h(
          'button',
          {
            class: 'icon',
            'aria-label': 'Закрыть карточку',
            onclick: () => {
              app.card = null;
              refresh(true);
            },
          },
          '×'
        )
      ),
      h(
        'p',
        { class: 'dim' },
        `t = ${num(e.time, 6)} ${u.T}, такт ${e.tick}. ${e.origin === 'author' ? 'Ваша правка.' : (RULE_TEXT[e.ruleId] ?? '')}`
      ),
      diff.length || facts.length ? h('dl', { class: 'facts' }, diff, facts) : null,
      h('p', { class: 'sub' }, 'Что было раньше'),
      c.before.length
        ? h('ul', { class: 'log' }, c.before.map(line))
        : h('p', { class: 'dim' }, 'Предшествующих событий с этими телами нет: причина — в начальных условиях.'),
      h('p', { class: 'sub' }, 'То же в соседних ветвях'),
      c.pairs.length
        ? h(
            'ul',
            { class: 'pairs' },
            c.pairs.map(p =>
              h(
                'li',
                {},
                h('i', { class: 'swatch', style: `background:${colorOf(p.branch)}` }),
                p.name,
                ': ',
                p.found
                  ? `случилось при t = ${num(p.found.time, 4)} ${u.T}`
                  : p.reached
                    ? 'к этому времени не случилось'
                    : 'ветвь не досчитана до этого времени',
                p.verdict === 'cause'
                  ? h(
                      'strong',
                      { class: 'good' },
                      ` Ветви отличаются одной правкой${p.change ? ` (${p.change.label} × ${num(p.change.value)})` : ''}: она и есть причина различия.`
                    )
                  : p.verdict === 'unclear' && !p.found && p.reached
                    ? h('span', { class: 'dim' }, ' Правок несколько, поэтому причину отсюда вывести нельзя.')
                    : null
              )
            )
          )
        : h(
            'p',
            { class: 'dim' },
            'Сравнивать не с чем. Создайте ветвь, измените одно условие и досчитайте её до этого времени.'
          ),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'small primary', onclick: () => before(e, c.branch) }, 'Ветвь до события'),
        body(e.participants[0])
          ? h(
              'button',
              {
                class: 'small',
                onclick: () => {
                  app.selected = e.participants[0];
                  refresh(true);
                },
              },
              'Выбрать тело'
            )
          : null
      )
    );
  }

  return {
    el: root,
    update(f) {
      const bk = f.gen + f.bodies.map(b => b.id + b.name).join();
      if (bk !== bodiesKey && document.activeElement !== who) {
        bodiesKey = bk;
        const ids = [
          ...new Set([...f.bodies.filter(b => !b.tracer).map(b => b.id), ...f.events.flatMap(e => e.participants)]),
        ].slice(0, 200);
        who.replaceChildren(
          h('option', { value: '' }, 'Любое тело'),
          ...ids.map(id => h('option', { value: id }, nameOf(id) + (body(id) ? '' : ' (нет в мире)')))
        );
        who.value = ids.includes(app.journal.body) ? app.journal.body : '';
      }
      const here = full.key === f.gen + f.branch && full.events && !f.domain,
        old = here
          ? full.events.filter(
              e =>
                !f.events.length ||
                e.tick < f.events[0].tick ||
                (e.tick === f.events[0].tick && !f.events.some(x => x.id === e.id))
            )
          : [],
        all = [
          ...old,
          ...f.events,
          ...(f.halted
            ? [
                {
                  id: 'halt',
                  kind: 'world.halted',
                  tick: f.tick,
                  time: f.t,
                  origin: 'law',
                  participants: [],
                  causes: [],
                  facts: { message: f.halted.message },
                },
              ]
            : []),
        ];
      const rk = [f.gen, f.eventCount, f.society?.groups.length ?? 0, old.length].join();
      if (rk !== rulesKey && ![rule, watcher].includes(document.activeElement)) {
        rulesKey = rk;
        const ids = [...new Set(all.map(e => e.ruleId).filter(Boolean))].sort();
        rule.replaceChildren(
          h('option', { value: '' }, 'Любое правило'),
          ...ids.map(id => h('option', { value: id }, (RULE_TEXT[id] ?? id).split(/[.:]/)[0].slice(0, 60)))
        );
        rule.value = ids.includes(app.journal.rule) ? app.journal.rule : '';
        const gs = f.society?.groups ?? [];
        watcher.replaceChildren(
          h('option', { value: '' }, 'Автор: видно всё'),
          ...gs.map(g => h('option', { value: g.id }, `Группа «${g.name}»`))
        );
        watcher.value = gs.some(g => g.id === app.journal.watcher) ? app.journal.watcher : '';
      }
      const lack = f.eventCount - f.events.length,
        part = !f.domain && lack > 0;
      show(whole, part);
      if (part) {
        const t = here
          ? `Показана вся хроника${full.dropped ? `, кроме ${full.dropped} самых старых событий: они уже не хранятся` : ''}.`
          : `Показаны последние ${f.events.length} событий из ${f.eventCount}. `;
        if (whole.dataset.t !== t) {
          whole.dataset.t = t;
          whole.replaceChildren(t, here ? '' : h('button', { class: 'small', onclick: fetchAll }, 'Показать все'));
        }
      }
      const j = app.journal,
        k = [
          f.gen,
          f.branch,
          f.eventCount,
          j.kind,
          who.value,
          j.text,
          rule.value,
          source.value,
          watcher.value,
          old.length,
          f.halted?.code,
          app.card?.event.id,
          [...open].join(),
        ].join('|');
      if (k !== key) {
        key = k;
        const q = j.text.trim().toLowerCase(),
          found = all
            .reverse()
            .filter(
              e =>
                (!rule.value || e.ruleId === rule.value) &&
                (!source.value || e.origin === source.value) &&
                (!watcher.value || knownTo(e, watcher.value)) &&
                CATEGORIES[j.kind][1](e.kind, e) &&
                (!who.value || e.participants.includes(who.value)) &&
                (!q || describe(e, namesIn(e)).toLowerCase().includes(q))
            );
        const rows = grouped(found).slice(0, SHOWN);
        list.replaceChildren(
          rows.length
            ? h(
                'ul',
                { class: 'log' },
                rows.map(g => {
                  const id = g.items[0].id,
                    n = g.items.length;
                  if (n < 3) return g.items.map(line);
                  return [
                    line(g.items[0]),
                    h(
                      'li',
                      { class: 'more' },
                      h(
                        'button',
                        {
                          class: 'small',
                          'aria-expanded': String(open.has(id)),
                          onclick: () => {
                            if (!open.delete(id)) open.add(id);
                            refresh(true);
                          },
                        },
                        open.has(id)
                          ? 'Свернуть'
                          : `Ещё ${n - 1} таких же, примерно раз в ${num((g.items[0].time - g.items[n - 1].time) / (n - 1), 3)} ${units().T}`
                      )
                    ),
                    open.has(id) ? g.items.slice(1).map(line) : null,
                  ];
                })
              )
            : h(
                'p',
                { class: 'dim' },
                f.events.length || f.halted ? 'По этому отбору событий нет.' : 'В этой ветви пока ничего не случилось.'
              )
        );
      }
      const ck = app.card ? app.card.event.id + f.eventCount : '';
      show(card, !!app.card);
      root.classList.toggle('with-card', !!app.card);
      if (ck !== cardKey) {
        cardKey = ck;
        drawCard();
      }
    },
    openCard,
  };
}
