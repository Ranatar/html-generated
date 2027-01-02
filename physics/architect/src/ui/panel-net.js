// Панели событийного мира: слева узлы, справа выбранный узел, таблицы парадигмы, её паспорт и смена модели.
import { h, num, text, show } from './dom.js';
import { app, ask, command, nameOf, refresh, say } from './app.js';
import { facts } from './panel-right.js';
import { addNodeDialog, editNodeDialog, FORMS, linkDialog, meetDialog } from './net-forms.js';
import { end, table } from './kit.js';
import { frameOf, openDialog } from './dialogs.js';
import { passportOf } from './axes-view.js';
import { choice, field } from './forms.js';
import { NET_METRICS } from '../history/metrics-net.js';
import { PARADIGMS } from '../paradigms/index.js';

const pick = id => {
  app.selected = app.selected === id ? null : id;
  refresh(true);
};

export function buildNetLeft(root) {
  const title = h('h2'),
    list = h('ul', { class: 'bodies', id: 'nodes' }),
    note = h('p', { class: 'dim' }),
    pairs = h('ul', { class: 'tools-list' }),
    meet = h('button', { class: 'small', onclick: meetDialog }, 'Связать сообщества');
  const box = h(
    'div',
    { id: 'netList' },
    title,
    note,
    list,
    pairs,
    h('div', { class: 'row' }, h('button', { class: 'small', id: 'addNode', onclick: addNodeDialog }, 'Добавить'), meet)
  );
  let key = '';
  root.append(box);
  app.listeners.add(() => {
    const f = app.frame,
      n = f && !f.empty ? f.net : null;
    show(box, !!n);
    if (!n) {
      key = '';
      return;
    }
    text(
      title,
      {
        idealism: 'Потоки опыта',
        panpsychism: 'Элементы',
        process: 'Процессы',
        information: 'Узлы',
        emergentism: 'Носители',
        holography: 'Метки',
        twolevel: 'Системы',
        agent: 'Места',
      }[n.kind]
    );
    text(note, FORMS[n.kind].note);
    show(meet, n.kind === 'idealism' && n.communities.length > 1);
    const k = [
      f.gen,
      app.selected,
      n.kind,
      n.nodes.map(x => x.id + x.name + x.mark).join(),
      n.grid?.marks.join(),
      JSON.stringify(n.pairs),
    ].join('|');
    if (k === key) return;
    key = k;
    list.replaceChildren(
      ...n.nodes.slice(0, 120).map(x =>
        h(
          'li',
          {},
          h(
            'button',
            {
              class: x.id === app.selected ? 'on' : '',
              'aria-pressed': String(x.id === app.selected),
              onclick: () => pick(x.id),
            },
            h('i', { class: 'dot body' }),
            h('b', {}, x.name),
            h('span', {}, x.mark ?? '')
          )
        )
      ),
      ...(n.grid
        ? n.grid.marks.map(c =>
            h(
              'li',
              {},
              h(
                'button',
                { title: 'Снять метку', onclick: () => command('net.remove', { cell: c }) },
                h('i', { class: 'dot star' }),
                h('b', {}, `Ячейка ${c + 1}`),
                h('span', {}, 'снять')
              )
            )
          )
        : [])
    );
    pairs.replaceChildren(
      ...(n.pairs ?? []).map(q =>
        h(
          'li',
          {},
          h('strong', {}, `${q.a} — ${q.b}`),
          h(
            'button',
            {
              class: 'plain',
              'aria-label': `Разъединить: ${q.a} и ${q.b}`,
              onclick: () => command('net.unlink', { a: q.a, b: q.b }),
            },
            '×'
          )
        )
      )
    );
  });
}

export function buildNetRight(root) {
  const title = h('h2'),
    note = h('p', { class: 'dim' }),
    acts = h('div', { class: 'row' }),
    links = h('ul', { class: 'tools-list' }),
    node = h('div', { id: 'node' }, title, note, acts, links);
  const label = h('h2'),
    now = facts(),
    tables = h('div'),
    passport = h('details', {}, h('summary', {}, 'Паспорт модели')),
    world = h(
      'div',
      { id: 'netWorld' },
      label,
      now.dl,
      tables,
      passport,
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'small', id: 'reform', onclick: reformDialog }, 'Сменить парадигму')
      )
    );
  root.prepend(node, world);
  let nodeKey = '',
    tableKey = '',
    kind = '';
  app.listeners.add(() => {
    const f = app.frame,
      n = f && !f.empty ? f.net : null;
    show(world, !!n);
    const x = n?.nodes.find(q => q.id === app.selected);
    show(node, !!x);
    if (!n) {
      kind = '';
      return;
    }
    text(label, n.label);
    if (kind !== f.gen + n.kind) {
      kind = f.gen + n.kind;
      passport.replaceChildren(
        passport.firstChild,
        passportOf(n.passport),
        PARADIGMS[n.kind]?.quorumNote ? h('p', { class: 'dim' }, PARADIGMS[n.kind].quorumNote) : ''
      );
    }
    now.set(
      [
        ...Object.entries(n.measures)
          .filter(([k]) => NET_METRICS[k] && !NET_METRICS[k].hidden)
          .map(([k, v]) => [NET_METRICS[k].label, v === null ? 'нет' : num(v, 4)]),
        ...n.facts,
      ].filter(([k], i, all) => all.findIndex(q => q[0] === k) === i)
    );
    const tk = JSON.stringify(n.tables);
    if (tk !== tableKey) {
      tableKey = tk;
      const top = [...tables.children].map(c => c.open);
      tables.replaceChildren(
        ...n.tables.map((t, i) =>
          h(
            'details',
            { open: top[i] ?? i === 0 },
            h('summary', {}, t.title),
            t.rows.length
              ? h('div', { class: 'short-table' }, table(t.head, t.rows))
              : h('p', { class: 'dim' }, 'Пока пусто.')
          )
        )
      );
    }
    if (!x) {
      nodeKey = '';
      return;
    }
    text(title, x.name);
    text(note, [x.mark ? `${x.mark[0].toUpperCase()}${x.mark.slice(1)}.` : '', x.note].filter(Boolean).join(' '));
    const F = FORMS[n.kind],
      own = n.edges.filter(e => e.a === x.id || e.b === x.id),
      nk = [
        f.gen,
        n.kind,
        x.id,
        x.mark,
        JSON.stringify(n.raw[x.id]),
        JSON.stringify(own),
        n.nodes.length,
        n.agents?.map(a => a.id + a.at).join(),
        n.subjects?.map(s => s.id + s.running).join(),
      ].join('|');
    if (nk === nodeKey) return;
    nodeKey = nk;
    const b = (t, run, c = '') =>
      h(
        'button',
        {
          class: 'small ' + c,
          onclick: async () => {
            const r = await run();
            if (r?.ok) say('Готово.');
          },
        },
        t
      );
    acts.replaceChildren(
      ...F.acts(x.id, n.raw[x.id]).map(([t, run], i) => b(t, run, i ? '' : 'primary')),
      b('Изменить', () => {
        editNodeDialog(x.id);
      }),
      ...(F.link && n.nodes.length > 1
        ? [
            b('Связать с другим', () => {
              linkDialog(x.id);
            }),
          ]
        : []),
      b('Удалить', () => command('net.remove', { id: x.id }), 'danger')
    );
    links.replaceChildren(
      ...own.map(e => {
        const to = e.a === x.id ? e.b : e.a,
          q = n.links.find(l => l.a === e.a && l.b === e.b),
          says =
            e.ab !== undefined
              ? `туда ${num(e.a === x.id ? e.ab : e.ba)}, обратно ${num(e.a === x.id ? e.ba : e.ab)}`
              : (q?.note ?? '');
        return h(
          'li',
          {},
          h(
            'button',
            { class: 'plain link', onclick: () => (F.link([]).length ? linkDialog(x.id, to) : pick(to)) },
            nameOf(to)
          ),
          h(
            'button',
            {
              class: 'plain',
              'aria-label': `Убрать связь с «${nameOf(to)}»`,
              onclick: () => command('net.unlink', { a: x.id, b: to }),
            },
            '×'
          ),
          says ? h('p', { class: 'dim' }, says) : null
        );
      })
    );
  });
}

/** Смена парадигмы (§8.4): только новой ветвью и с отчётом о том, чего новая модель не знает. */
export function reformDialog() {
  const n = app.frame.net,
    to = choice(
      Object.entries(PARADIGMS)
        .filter(([k]) => k !== n.kind)
        .map(([k, p]) => [k, p.label]),
      () => tell()
    ),
    box = h('div'),
    tell = () => box.replaceChildren(passportOf(PARADIGMS[to.value].passport));
  const d = frameOf(
    'Сменить парадигму',
    h(
      'p',
      {},
      'Это другой мир, а не другой рисунок, поэтому он начнётся новой ветвью из показанного момента. Нынешняя ветвь останется как есть.'
    ),
    field('Новая модель', '', to),
    box,
    end(
      () => d,
      'Создать ветвь',
      async () => {
        const r = await ask('reform', { paradigm: to.value });
        if (r.ok) {
          app.selected = null;
          setTimeout(() => reformReport(r.report), 0);
        }
        return r;
      }
    )
  );
  openDialog(d);
  tell();
}
const reformReport = r =>
  openDialog(
    frameOf(
      `${r.from} → ${r.to}`,
      h('p', {}, `Перенесено узлов: ${r.kept.nodes}, связей: ${r.kept.links}.`),
      h('p', { class: 'sub' }, 'Потеряно: в новой модели этого нет'),
      r.lost.length
        ? h(
            'ul',
            {},
            r.lost.map(x => h('li', {}, x))
          )
        : h('p', { class: 'dim' }, 'Ничего.'),
      h('p', { class: 'sub' }, 'Введено заново: в прежней модели этого не было'),
      r.invented?.length
        ? h(
            'ul',
            {},
            r.invented.map(x => h('li', {}, x))
          )
        : h('p', { class: 'dim' }, 'Ничего.'),
      h('p', { class: 'dim' }, 'Сходство картинок после замены ничего не говорит о тождестве миров.')
    )
  );
