// Панель роли (§11.1): запас демиурга и след, приборы и модель исследователя, хозяйство внутреннего наблюдателя.
import { PHASES_NEST } from '../systems/nested.js';
import { h, num, plural, show, text } from './dom.js';
import { app, ask, body, command, nameOf, refresh, say, units } from './app.js';
import { confirmDialog, frameOf, openDialog } from './dialogs.js';
import { archiveDialog, orderDialog } from './dialogs-living.js';
import { end, numbers, table } from './kit.js';
import { facts } from './panel-right.js';
import { zoneDialog } from './dialogs-structures.js';
import { numberInput } from './forms.js';
import { LEVELS } from '../roles/detect.js';
import { ROLES } from '../roles/roles.js';
import { CLAIMS, DEEDS, GOALS } from '../systems/society.js';
import { TECHS } from '../laws/techs.js';

const button = (label, onclick, c = '') => h('button', { class: 'small ' + c, onclick }, label);
/** Предпросмотр вмешательства: цена, остаток и кого оно затронет. Мир при этом не меняется. */
export async function quoteText(kind, payload) {
  const r = await app.client.ask('quote', { kind, payload });
  if (!r.ok) return r.diagnostics?.[0]?.message ?? '';
  const q = r.quote,
    list = q.touched
      .slice(0, 6)
      .map(
        t =>
          `${t.name}${t.share !== undefined ? ` (${num(100 * t.share, 2)} % притяжения)` : t.change !== undefined ? ` (скорость ${num(t.change, 3)})` : ''}`
      );
  return [
    q.left === null ? '' : `Цена ${q.cost ?? '—'}, в запасе ${q.left}.`,
    q.ok ? '' : q.reason,
    list.length
      ? `Затронет сразу: ${list.join(', ')}${q.touched.length > 6 ? ` и ещё ${q.touched.length - 6}` : ''}.`
      : 'Сразу никого не затронет.',
  ]
    .filter(Boolean)
    .join(' ');
}
export function impulseDialog(id = app.selected) {
  const b = body(id);
  if (!b) {
    say('Сначала выберите тело.');
    return;
  }
  if (!(b.m > 0)) {
    say('У трассера нет массы: импульс ему не передать.', 'error');
    return;
  }
  const j = numbers('Импульс', `${units().M}·${units().L}/${units().T}`, [0, 0, 0]),
    note = h('p', { class: 'preview' }, 'Введите импульс.');
  let n = 0;
  const tell = async () => {
    const k = ++n,
      v = j.get();
    if (v.some(Number.isNaN) || v.every(x => x === 0)) {
      text(note, 'Введите импульс.');
      return;
    }
    const s = await quoteText('body.impulse', { id, j: v });
    if (k === n) text(note, s);
  };
  j.els.forEach(e => e.addEventListener('input', tell));
  const d = frameOf(
    `Импульс: ${b.name}`,
    h(
      'p',
      { class: 'dim' },
      `Скорость изменится на импульс, делённый на массу ${num(b.m, 3)}. Приложенный импульс записывается во внешний счёт.`
    ),
    j.el,
    note,
    end(
      () => d,
      'Приложить',
      () => command('body.impulse', { id, j: j.get() })
    )
  );
  openDialog(d);
}
async function consequencesDialog() {
  say('Пересчитываю историю без вмешательств…');
  const r = await ask('consequences');
  if (!r.ok) return;
  app.toast = null;
  refresh(true);
  const q = [
    ['people', 'Людей'],
    ['groups', 'Групп'],
    ['records', 'Записей в архивах'],
    ['life', 'Живых особей'],
    ['bodies', 'Массивных тел'],
  ];
  openDialog(
    frameOf(
      'Чем кончилось бы без вас',
      h(
        'p',
        {},
        `Та же история до t = ${num(r.t, 4)}, но без единой вашей правки.${r.halted ? ' Этот расчёт остановился раньше срока.' : ''}`
      ),
      table(
        ['', 'С вмешательствами', 'Без них'],
        q.map(([k, l]) => [l, num(r.here[k]), num(r.without[k])])
      ),
      r.saved.length ? h('p', { class: 'good' }, `Спасены: ${r.saved.join(', ')}.`) : null,
      r.lost.length ? h('p', { class: 'bad' }, `Погибли из-за вас: ${r.lost.join(', ')}.`) : null,
      !r.saved.length && !r.lost.length ? h('p', { class: 'dim' }, 'Состав групп одинаков.') : null
    )
  );
}
function traceDialog() {
  const t = app.frame.trace;
  openDialog(
    frameOf(
      'След вмешательства',
      h(
        'p',
        {},
        `Судим только по архивам обсерваторий: что они сами измерили. Сейчас — ${LEVELS[t.level]}${t.sigma ? `, ${num(t.sigma, 3)} σ` : ''}.`
      ),
      t.clues.length
        ? table(
            ['Кто', 'Что увидели', 'Когда', 'σ'],
            t.clues
              .slice(0, 20)
              .map(c => [
                c.name,
                c.kind === 'orbit'
                  ? `размер орбиты: ${num(c.before, 5)} → ${num(c.after, 5)}`
                  : `новая планета: ${nameOf(c.about)}`,
                num(c.at, 4),
                num(c.sigma, 3),
              ])
          )
        : h('p', { class: 'dim' }, 'Улик нет.'),
      h(
        'p',
        { class: 'dim' },
        'До 2 σ — незаметно, от 2 до 5 — сомнительно, выше 5 — заметно. Поправка на число перебранных моментов учтена.'
      )
    )
  );
}
async function disclose() {
  if (
    await confirmDialog(
      'Раскрыть мир?',
      'Вы увидите всё скрытое. Партия запомнит, что мир раскрыт, и закрыть его снова нельзя.',
      'Раскрыть'
    )
  ) {
    const r = await ask('disclose');
    if (r.ok) {
      app.selected = null;
      say('Мир раскрыт.');
    }
  }
}

// ---------- исследователь ----------
const cut = x => Number(x.toPrecision(5)) + 0;
const fresh = () => ({ m: 0, x: [0, 0, 0], v: [0, 0, 0] });
function buildStudy() {
  const probe = { x: [1, 0, 0], v: [0, 1, 0] },
    inputs = [],
    vec = (label, o, k) => {
      const els = [0, 1, 2].map(i =>
        numberInput(
          () => o()[k][i],
          v => {
            o()[k][i] = v;
            touched();
          },
          { 'aria-label': `${label}, ${'xyz'[i]}` }
        )
      );
      inputs.push(...els);
      return h('div', { class: 'vec' }, h('span', {}, label), els);
    };
  const state = facts(),
    launch = h(
      'div',
      {},
      h('p', { class: 'sub' }, 'Проба'),
      h('p', { class: 'dim' }, 'Место можно указать щелчком по сцене.'),
      vec('Место', () => probe, 'x'),
      vec('Скорость', () => probe, 'v'),
      h(
        'div',
        { class: 'row' },
        button(
          'Запустить пробу',
          async () => {
            const r = await command('study.probe', probe);
            if (r.ok) say('Проба запущена.');
          },
          'primary'
        )
      )
    );
  let model = { bodies: [{ m: 1, x: [0, 0, 0], v: [0, 0, 0] }] },
    gen = null,
    verdict = '',
    mine = false;
  const list = h('div'),
    says = h('p', { class: 'preview' }),
    fits = h('div'),
    tests = h('div'),
    truth = h('div');
  const touched = () => {
    verdict = '';
    mine = true;
    refresh(true);
  };
  const draw = () => {
    inputs.splice(6);
    list.replaceChildren(
      ...model.bodies.map((b, i) => {
        const m = numberInput(
          () => b.m,
          v => {
            b.m = v;
            touched();
          },
          { 'aria-label': `Масса тела ${i + 1}` }
        );
        inputs.push(m);
        return h(
          'fieldset',
          {},
          h('legend', {}, i ? `Тёмное тело ${i}` : 'Светило'),
          h('label', { class: 'field' }, h('span', {}, 'Масса'), m),
          vec('Место при t = 0', () => b, 'x'),
          vec('Скорость при t = 0', () => b, 'v'),
          i
            ? button('Убрать', () => {
                model.bodies.splice(i, 1);
                draw();
                touched();
              })
            : null
        );
      }),
      model.bodies.length < 3
        ? button('Добавить тёмное тело', () => {
            model.bodies.push({ ...fresh(), m: 0.1, x: [1, 1, 0] });
            draw();
            touched();
          })
        : ''
    );
    inputs.forEach(i => i.sync());
  };
  const judge = async search => {
    if (search) say('Подбираю…');
    const r = await ask('study.fit', { model, search });
    if (!r.ok) return;
    if (search) {
      model = { bodies: r.model.bodies.map(b => ({ m: cut(b.m), x: b.x.map(cut), v: b.v.map(cut) })) };
      draw();
    }
    const all = r.fit.filter(q => q.per !== null);
    verdict = all.length
      ? `χ² на число: ${num(all.reduce((s, q) => s + q.chi2, 0) / all.reduce((s, q) => s + q.n, 0), 3)}. Около 1 — модель объясняет данные, заметно больше 2 — нет. Подбор идёт от вашей догадки: если не помог, сдвиньте тёмное тело.`
      : 'Проб ещё нет: сравнивать не с чем.';
    fits.replaceChildren(
      all.length
        ? table(
            ['Проба', 'Измерений', 'χ² на число'],
            all.map(q => [q.probe, String(q.n / 3), num(q.per, 3)])
          )
        : ''
    );
    app.modelShown = model;
    refresh(true);
  };
  const trial = async () => {
    if (
      !(await confirmDialog(
        'Отложенный опыт',
        'Модель предскажет путь пробы, которой в ваших данных не было. Число таких проверок ограничено; после последней или после удачной мир раскроется.',
        'Проверить'
      ))
    )
      return;
    const w = await command('study.model', { model });
    if (!w.ok) return;
    const r = await command('study.test', {});
    if (r.ok) {
      app.modelShown = model;
      refresh(true);
    }
  };
  const work = h(
      'div',
      {},
      h('p', { class: 'sub' }, 'Ваша модель'),
      list,
      says,
      fits,
      h(
        'div',
        { class: 'row' },
        button('Сравнить с данными', () => judge(false)),
        button('Подобрать', () => judge(true)),
        button('Записать модель', async () => {
          const r = await command('study.model', { model });
          if (r.ok) say('Модель записана в партию.');
        }),
        button('Проверить на новой пробе', trial, 'primary')
      )
    ),
    box = h('div', { id: 'study' }, state.dl, launch, work, tests, truth);
  app.probe = probe;
  return {
    el: box,
    update(f) {
      const s = f.study,
        past = f.past;
      show(launch, !past && s.left > 0);
      show(work, !past);
      if (gen !== f.gen) {
        gen = f.gen;
        model = s.model
          ? JSON.parse(JSON.stringify(s.model))
          : {
              bodies: [
                { m: 1, x: f.bodies[0] ? f.bodies[0].x.map(c => Number(c.toPrecision(3))) : [0, 0, 0], v: [0, 0, 0] },
              ],
            };
        verdict = '';
        mine = !!s.model;
        fits.replaceChildren();
        app.modelShown = s.model;
        draw();
      }
      if (!mine && f.sealed && f.bodies[0] && !model.bodies[0].x.some(c => c)) {
        model.bodies[0].x = f.bodies[0].x.map(c => Number(c.toPrecision(3)));
        draw();
      } // первое измерение светила — первая догадка о его месте
      const records = f.sealed ? s.records : null;
      state.set([
        ...(records === null ? [] : [['Измерений', String(records)]]),
        ['Осталось проб', String(s.left)],
        ['Погрешность измерения', num(s.noise, 3)],
        ['Отложенных опытов', `${s.spent ?? s.tests.length} из ${s.tries}`],
      ]);
      text(
        says,
        verdict || 'Светило видно, остальное — нет. Если одна звезда не объясняет путь проб, добавьте тёмное тело.'
      );
      inputs.forEach(i => i.sync());
      tests.replaceChildren(
        ...(s.tests.length
          ? [
              h('p', { class: 'sub' }, 'Отложенные опыты'),
              table(
                ['№', 'χ² на число', 'Вывод'],
                s.tests.map((q, i) => [
                  String(i + 1),
                  num(q.chi2 / Math.max(1, q.n), 3),
                  q.right ? 'модель предсказывает' : 'не предсказывает',
                ])
              ),
            ]
          : [])
      );
      truth.replaceChildren(
        ...(s.hidden
          ? [
              h('p', { class: 'sub' }, 'Что было скрыто'),
              ...s.hidden.map(id => {
                const b = body(id);
                return h(
                  'p',
                  {},
                  b ? `${b.name}: масса ${num(b.m, 4)}, сейчас в (${b.x.map(c => num(c, 3)).join('; ')})` : nameOf(id)
                );
              }),
            ]
          : [])
      );
    },
  };
}

// ---------- внутренний наблюдатель ----------
function buildInner() {
  const state = facts(),
    sky = h('div'),
    claims = h('div'),
    inside = h('div'),
    acts = h(
      'div',
      { class: 'row' },
      button('Попросить сделать', () => orderDialog({ ...app.frame.inner, id: 'self' }), 'primary'),
      button('Снять просьбу', () => command('group.order', { id: 'self', deed: null })),
      button('Архив', () => archiveDialog('self'))
    ),
    box = h(
      'div',
      { id: 'inner' },
      state.dl,
      acts,
      h('p', { class: 'sub' }, 'Что известно о небе'),
      sky,
      h('p', { class: 'sub' }, 'Догадки'),
      claims,
      inside
    );
  const WHAT = { flux: 'поток', place: 'температура', orbit: 'размер орбиты', end: 'конец' };
  return {
    el: box,
    update(f) {
      const q = f.inner;
      show(acts, q.alive);
      if (!q.alive) {
        state.set([['Сообщество', 'погибло']]);
        sky.replaceChildren();
        claims.replaceChildren(h('p', { class: 'dim' }, 'Раскройте мир, чтобы узнать, что произошло.'));
        return;
      }
      state.set([
        ['Сообщество', q.name],
        ['Людей', num(q.people, 4)],
        ['Запас энергии', num(q.energy, 3)],
        ['Умеет', q.tech.map(k => TECHS[k].label.toLowerCase()).join(', ') || 'ничего'],
        ['Цель', GOALS[q.goal] ?? q.goal],
        ['Просьба', q.order ? DEEDS[q.order.deed] : 'нет'],
        ['Записей', String(q.records)],
        ['Укрытие', num(q.shelter, 2)],
      ]);
      sky.replaceChildren(
        q.sky.length
          ? table(
              ['Что', 'Измерений', 'Последнее', 'Давность'],
              q.sky.map(s => [
                s.name,
                String(s.records),
                s.last
                  ? `${WHAT[s.last.topic]} ${num(s.last.value, 4)}${s.last.error ? ` ± ${num(s.last.error, 2)}` : ''}`
                  : '—',
                s.last ? `${num(s.last.age, 3)} ${units().T}` : '—',
              ])
            )
          : h('p', { class: 'dim' }, 'Наблюдений ещё не было.'),
        q.groups.length ? h('p', { class: 'dim' }, `На связи: ${q.groups.map(g => g.name).join(', ')}.`) : ''
      );
      inside.replaceChildren(
        ...(q.nested
          ? [
              h('p', { class: 'sub' }, 'Ваш вложенный мир'),
              table(
                ['Мир', 'Состояние', 'Его время', 'Потрачено', 'Ответов'],
                q.nested.sims.map(s => [
                  s.name,
                  `${PHASES_NEST[s.phase]}${s.why ? `: ${s.why}` : ''}`,
                  s.t === null ? '—' : num(s.t, 4),
                  num(s.paid, 3),
                  String(s.heard),
                ])
              ),
              ...q.nested.sims.flatMap(s =>
                s.mail.slice(-4).map(m => h('p', { class: 'dim' }, `${m.up ? 'От них' : 'К ним'}: «${m.text}»`))
              ),
              q.nested.copies.length ? h('p', { class: 'dim' }, `Копий на хранении: ${q.nested.copies.length}.`) : '',
            ]
          : [])
      );
      claims.replaceChildren(
        q.claims.length
          ? table(
              ['О чём', 'Предположение', 'Сошлось', 'Вывод'],
              q.claims.map(c => [
                c.about,
                CLAIMS[c.claim],
                `${c.hits} из ${c.hits + c.misses}`,
                { open: 'не проверена', confirmed: 'подтверждена', refuted: 'опровергнута' }[c.status],
              ])
            )
          : h('p', { class: 'dim' }, 'Пока нет: нужно не меньше трёх измерений светила.')
      );
    },
  };
}

export function buildParty(root) {
  const title = h('h2'),
    about = h('p', { class: 'dim' }),
    rules = h('p', { class: 'dim' }),
    bar = h('div', { class: 'bar' }, h('i')),
    left = h('p'),
    acts = h(
      'div',
      { class: 'row' },
      button('Импульс', () => impulseDialog(), 'primary'),
      button('Местный закон', () => zoneDialog())
    ),
    after = h('div', { class: 'row' }, button('Чем кончилось бы без меня', consequencesDialog)),
    trace = h('p', {}, button('', traceDialog)),
    study = buildStudy(),
    inner = buildInner(),
    open = button('Раскрыть мир', disclose);
  const god = h('div', {}, bar, left, acts),
    box = h(
      'div',
      { id: 'party' },
      title,
      about,
      rules,
      god,
      after,
      trace,
      study.el,
      inner.el,
      h('div', { class: 'row' }, open)
    );
  root.prepend(box);
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const { role } = f,
      p = f.party,
      lawful = p.rules && (p.rules.allow || p.rules.max !== null || p.rules.after),
      on = role !== 'sandbox' || !!f.trace || !!lawful || !!f.study;
    show(box, on);
    if (!on) return;
    text(title, ROLES[role].label);
    text(about, role === 'sandbox' ? '' : ROLES[role].text);
    show(god, role === 'demiurge' && !p.disclosed);
    show(after, ['demiurge', 'sandbox'].includes(role) && !f.cosmos && !f.net && !f.sealed);
    show(study.el, !!f.study);
    show(inner.el, !!f.inner);
    show(open, !!f.sealed);
    show(rules, !!lawful);
    if (lawful)
      text(
        rules,
        [
          p.rules.after ? `Вмешиваться можно с t = ${num(p.rules.after)}.` : '',
          p.rules.max !== null ? `Вмешательств сделано ${p.acts ?? 0} из ${p.rules.max}.` : '',
          p.rules.allow ? `Разрешено правок видов: ${p.rules.allow.length}.` : '',
        ]
          .filter(Boolean)
          .join(' ')
      );
    if (role === 'demiurge') {
      const spent = p.spent ?? 0;
      bar.firstChild.style.width = `${p.budget ? (100 * p.left) / p.budget : 0}%`;
      text(
        left,
        `Запас: ${p.left} из ${p.budget}. Потрачено ${spent}${p.acts ? ` за ${p.acts} ${plural(p.acts, 'вмешательство', 'вмешательства', 'вмешательств')}` : ''}.`
      );
      acts.firstChild.disabled = !body(app.selected);
      acts.firstChild.title = body(app.selected) ? '' : 'Сначала выберите тело';
    }
    show(trace, !!f.trace);
    if (f.trace) {
      text(
        trace.firstChild,
        `След в архивах: ${LEVELS[f.trace.level]}${f.trace.sigma ? `, ${num(f.trace.sigma, 2)} σ` : ''}`
      );
      trace.firstChild.className = 'small ' + { hidden: 'good', doubtful: 'warn', plain: 'bad' }[f.trace.level];
    }
    if (f.study) study.update(f);
    if (f.inner) inner.update(f);
  });
}
