// Правая панель: новое тело, выбранное тело, пара, законы, баланс.
import { h, $, num, parseNum, text, show } from './dom.js';
import { app, ask, command, refresh, body, say, units, unitFor, nameOf } from './app.js';
import { act } from './actions.js';
import { confirmDialog } from './dialogs.js';
import { draftBody } from './draft.js';
import { field, numberInput, notNegative, vector, choice } from './forms.js';
import { traits, originOf } from './traits.js';
import { buildLiving } from './panel-living.js';
import { buildCosmosRight } from './panel-cosmos.js';
import { lawsOf } from '../laws/modules.js';
import { PARAMS, PROFILES, GROUPS, isActive } from '../laws/params.js';
import { KIND_INFO, COMPONENTS } from '../laws/components.js';
import { starState, outlook, inRange } from '../laws/stellar.js';
import { KINDS } from '../core/world.js';
import { buildNetRight } from './panel-net.js';
import { translateDialog } from './dialogs-translate.js';
import { buildParty, impulseDialog, quoteText } from './panel-party.js';
import { buildGateDraft } from './dialogs-structures.js';
import { buildR6 } from './panel-r6.js';
import { buildSpeculative } from './panel-speculative.js';
import { levelTag } from './constructor-parts.js';
import { cross, dot, norm, scale, sub, unit } from '../core/vec.js';
import { levelOf } from '../observation/axes.js';

export const facts = () => {
  const dl = h('dl', { class: 'facts' }),
    rows = new Map();
  return {
    dl,
    set(list) {
      const keys = list.map(x => x[0]).join('|');
      if (dl.dataset.keys !== keys) {
        dl.dataset.keys = keys;
        rows.clear();
        dl.replaceChildren(
          ...list.flatMap(([k]) => {
            const dd = h('dd');
            rows.set(k, dd);
            return [h('dt', {}, k), dd];
          })
        );
      }
      for (const [k, v] of list) text(rows.get(k), v);
    },
  };
};

/** Где на орбите второе тело: угол от перицентра, а у круга, где перицентра нет, — от оси x. */
function phaseOf(f, o) {
  const [a, b] = f.pair.map(body);
  if (!a || !b || !o.normal || !(norm(o.normal) > 0)) return ['Фаза', '—'];
  const round = !(o.e >= 1e-3),
    n = unit(o.normal),
    from = round ? [1, 0, 0] : o.eVec,
    e1 = sub(from, scale(n, dot(from, n)));
  if (!(norm(e1) > 1e-12)) return ['Фаза', '—'];
  const r = sub(b.x, a.x),
    q = ((Math.atan2(dot(r, cross(n, unit(e1))), dot(r, unit(e1))) * 180) / Math.PI + 360) % 360;
  return [round ? 'Фаза от оси x' : 'Фаза от перицентра', `${num(q, 3)}°`];
}

export function buildRight() {
  const root = $('#right'),
    inputs = [],
    sel = () => body(app.selected);
  // ---------- пара ----------
  const pairFacts = facts(),
    pairTitle = h('p', { class: 'dim' }),
    factor = h('input', {
      type: 'text',
      inputmode: 'decimal',
      value: '0,8',
      'aria-label': 'Доля круговой скорости',
      id: 'factor',
    });
  const withFactor = inCopy => async () => {
    const v = parseNum(factor.value);
    if (Number.isNaN(v)) {
      say('Нужно число, например 0,8.', 'error');
      return;
    }
    const r = await ask('pairSpeed', { factor: v, inCopy });
    if (r.ok) say(inCopy ? `Копия от начала, скорость × ${num(v)}.` : `Скорость пары теперь ${num(v)} круговой.`);
  };
  const pair = h(
    'div',
    { id: 'pair' },
    h('h2', {}, 'Пара'),
    pairTitle,
    pairFacts.dl,
    h(
      'div',
      { class: 'inline' },
      h('span', {}, 'Скорость ×'),
      factor,
      h('button', { class: 'small primary', id: 'copyFactor', onclick: withFactor(true) }, 'В копии от начала'),
      h('button', { class: 'small', id: 'hereFactor', onclick: withFactor(false) }, 'Здесь')
    ),
    h('p', { class: 'dim', id: 'noCircle', hidden: true }, 'Без тяготения круговой скорости нет: тела летят по прямой.')
  );

  // ---------- выбранное тело ----------
  const edit = (set, extra) => command('body.edit', { id: app.selected, set, ...extra });
  const name = h('input', {
    type: 'text',
    maxlength: 60,
    onchange: () => edit({ name: name.value.trim() || sel().name }),
  });
  const preview = h('p', { class: 'preview' }),
    fuelPolicy = choice(
      [
        ['fraction', 'сохранить долю топлива'],
        ['absolute', 'сохранить запас топлива'],
      ],
      () => {},
      { 'aria-label': 'Что сохранить при смене массы' }
    );
  /** Предпросмотр: чем станет звезда при новой массе, ещё до подтверждения. */
  const foresee = m => {
    const b = sel(),
      p = app.frame.params;
    if (m === null || !b || !(m > 0)) {
      text(preview, '');
      show(preview, false);
      return;
    }
    const lines = [`Масса мира изменится на ${num(m - b.m, 3)} ${units().M}.`];
    if (b.star) {
      const fuel = fuelPolicy.value === 'absolute' ? Math.min(m, b.star.fuel) : (b.star.fuel / b.m) * m,
        next = { ...b, m, star: { ...b.star, fuel } },
        s = starState(m, next.star, p);
      lines.push(`Светимость ${num(s.L, 3)}, температура ${num(s.T, 4)} K.`);
      if (p.evolution === 'on') {
        if (!inRange(m)) lines.push('Такой массы модель звёзд не описывает: правка будет отклонена.');
        else {
          const o = outlook(next, p);
          lines.push(
            `Радиус ${num(s.R, 3)} ${units().L}, жить ещё ${num(o.total, 3)} ${units().T}, в конце — ${KINDS[o.kind]}. Топлива внесётся ${num(fuel - b.star.fuel, 3)}.`
          );
        }
      }
    }
    if (app.frame.tasks.some(t => t.status === 'active' && Object.values(t.args).includes(b.id)))
      lines.push('Отсчёт задания начнётся заново.');
    text(preview, lines.join(' '));
    show(preview, true);
  };
  const mass = numberInput(
      () => sel()?.m,
      v => edit({ m: v }, sel()?.star ? { fuel: fuelPolicy.value } : {}),
      { live: foresee, id: 'mass', check: notNegative('Масса') }
    ),
    radius = numberInput(
      () => sel()?.r,
      v => edit({ r: v }),
      { check: notNegative('Величина радиуса') }
    );
  inputs.push(mass, radius);
  const fuelField = field('При смене массы', '', fuelPolicy),
    past = h('p', { class: 'warn' }, 'Открыто прошлое: правка создаст новую ветвь отсюда.');
  const own = facts(),
    origin = h('p', { class: 'dim' }),
    parts = h('div'),
    title = h('h2', {}, 'Выбранное тело');
  const unitsRow = { m: h('i'), r: h('i') },
    label = (t, i, el) => h('label', { class: 'field' }, h('span', {}, t, i), el);
  const push = h('button', { class: 'small', id: 'push', onclick: () => impulseDialog() }, 'Импульс');
  const inspector = h(
    'div',
    { id: 'inspector' },
    title,
    past,
    own.dl,
    origin,
    field('Имя', '', name),
    h('div', { class: 'two' }, label('Масса', unitsRow.m, mass), label('Радиус', unitsRow.r, radius)),
    fuelField,
    preview,
    h(
      'details',
      {},
      h('summary', {}, 'Положение и скорость'),
      vector(
        'Положение',
        '',
        () => sel()?.x,
        x => edit({ x }),
        inputs
      ),
      vector(
        'Скорость',
        '',
        () => sel()?.v,
        v => edit({ v }),
        inputs
      )
    ),
    parts,
    h(
      'div',
      { class: 'row' },
      h('button', { class: 'small', onclick: () => act('follow') }, 'Следить'),
      push,
      h(
        'button',
        {
          class: 'small',
          onclick: () => {
            app.origin = app.origin === app.selected ? 'inertial' : app.selected;
            refresh(true);
          },
        },
        'Отсчёт от него'
      ),
      h('button', { class: 'small danger', onclick: () => act('remove') }, 'Удалить')
    )
  );
  let partKey = '';
  const partInputs = [];
  /** Поля компонентов: из реестра, поэтому новый закон сразу получает форму. */
  function partForm(kind, get, set, into) {
    return KIND_INFO[kind].parts.map(id => {
      const d = COMPONENTS[id];
      return h(
        'details',
        {},
        h('summary', {}, d.label),
        Object.entries(d.fields).map(([k, x]) => {
          const i = numberInput(
            () => get()?.[id]?.[k],
            v => set(id, k, v)
          );
          into.push(i);
          return field(x.label, unitFor(x.unit), i, x.note);
        })
      );
    });
  }

  // ---------- новое тело ----------
  const D = () => app.draft,
    upd = k => v => {
      D()[k] = v;
      refresh(true);
    };
  const kind = choice(
    Object.entries(KIND_INFO).map(([k, v]) => [k, v.title]),
    v => {
      Object.assign(D(), { kind: v, ...DRAFT[v], parts: {} });
      refresh(true);
    },
    { 'aria-label': 'Вид тела' }
  );
  const motion = choice(
      [
        ['circular', 'По кругу вокруг опорного тела'],
        ['rest', 'Как опорное тело'],
        ['custom', 'Задать числами'],
      ],
      upd('motion')
    ),
    anchor = h('select', { onchange: () => upd('anchor')(anchor.value) });
  const back = h('input', { type: 'checkbox', onchange: () => upd('back')(back.checked) }),
    dName = h('input', {
      type: 'text',
      maxlength: 60,
      placeholder: 'Можно не указывать',
      oninput: () => {
        D().name = dName.value.trim();
      },
    });
  const dM = numberInput(() => D()?.m, upd('m'), { check: notNegative('Масса') }),
    dR = numberInput(() => D()?.r, upd('r'), { check: notNegative('Величина радиуса') }),
    tilt = numberInput(() => D()?.tilt, upd('tilt'));
  inputs.push(dM, dR, tilt);
  const dParts = h('div'),
    dPartInputs = [],
    turn = h(
      'div',
      { class: 'two' },
      field('Наклон орбиты', '°', tilt),
      h('label', { class: 'check' }, back, 'В обратную сторону')
    );
  const place = async () => {
    if ([dM, dR].some(i => i.getAttribute('aria-invalid') === 'true')) {
      say('Масса и радиус не могут быть отрицательными: исправьте отмеченное поле.', 'error');
      return;
    }
    const b = draftBody();
    const r = await command('body.add', b);
    if (r.ok) {
      app.draft = null;
      say(`Добавлено: ${b.name}.`);
      refresh(true);
    }
  };
  const plane = choice(
      [
        ['2', 'xy, вид сверху'],
        ['1', 'xz'],
        ['0', 'yz'],
      ],
      v => {
        D().axis = Number(v);
        refresh(true);
      },
      { 'aria-label': 'Плоскость щелчка', id: 'plane' }
    ),
    price = h('p', { class: 'preview', id: 'price' });
  let priceKey = '',
    priceAt = 0;
  /** Демиург видит цену и кого затронет новое тело ещё до подтверждения. */
  async function tellPrice() {
    const b = draftBody(),
      k = JSON.stringify([b.kind, b.m, b.r, b.x, b.v, app.frame.tick]);
    if (k === priceKey) return;
    priceKey = k;
    const n = ++priceAt,
      s = await quoteText('body.add', b);
    if (n === priceAt) text(price, s);
  }
  const sizes = h('div', { class: 'two' }, label('Масса', h('i'), dM), label('Радиус', h('i'), dR));
  const draft = h(
    'div',
    { id: 'draft' },
    h('h2', {}, 'Новое тело'),
    h(
      'p',
      { class: 'dim' },
      'Щёлкните по сцене, чтобы поставить его в выбранную плоскость, или введите числа. Масса 0 — трассер: он чувствует тяготение, но никого не притягивает.'
    ),
    field('Вид', '', kind),
    field('Имя', '', dName),
    sizes,
    dParts,
    vector(
      'Положение',
      '',
      () => D()?.x,
      x => {
        D().x = x;
        refresh(true);
      },
      inputs
    ),
    field('Плоскость щелчка', '', plane),
    field('Движение', '', motion),
    field('Опорное тело', '', anchor),
    turn,
    vector(
      'Скорость',
      '',
      () => D() && draftBody().v,
      v => {
        Object.assign(D(), { v, motion: 'custom' });
        refresh(true);
      },
      inputs
    ),
    price,
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          onclick: () => {
            app.draft = null;
            refresh(true);
          },
        },
        'Отмена'
      ),
      h('button', { class: 'primary', onclick: place }, 'Поставить')
    )
  );
  let draftKey = '',
    anchors = '';

  // ---------- законы ----------
  const laws = h('div', { id: 'laws' }),
    lawRows = [],
    acting = h('details', { id: 'acting' });
  let lawKey = '',
    actingKey = '';
  /** Доля Λ — остаток: правка вещества или излучения меняет и её, поэтому итог показан заранее. */
  const shareText = (id, v) => {
    const q = { ...app.frame.params, [id]: v },
      l = 1 - q.omegaM - q.omegaR;
    return l < 0
      ? `Доли больше единицы на ${num(-l)}: такая правка будет отклонена.`
      : `Станет: Ωₘ = ${num(q.omegaM)}, Ωᵣ = ${num(q.omegaR)}, ΩΛ = ${num(l)} (было ${num(1 - app.frame.params.omegaM - app.frame.params.omegaR)}).`;
  };
  /** Регулятор рядом с числом: у величин с большим размахом шкала логарифмическая, у нуля — от нуля до десяти шагов. */
  function slider(p, get, set) {
    const d = Math.abs(p.def),
      log = d > 0 && p.max / Math.max(p.min, d / 100) > 100,
      lo = log ? Math.max(p.min, d / 100) : Math.max(p.min, d ? 0 : p.min, -10 * p.step),
      hi = log ? Math.min(p.max, d * 100) : Math.min(p.max, d ? d * 5 : 10 * p.step),
      to = k => (log ? lo * (hi / lo) ** k : lo + (hi - lo) * k),
      from = v =>
        Math.min(1, Math.max(0, log ? Math.log(Math.max(v, lo) / lo) / Math.log(hi / lo) : (v - lo) / (hi - lo)));
    let held = false;
    const el = h('input', { type: 'range', min: 0, max: 1, step: 0.005, 'aria-label': `${p.label}: регулятор` }),
      val = () => {
        const v = Number(to(Number(el.value)).toPrecision(2));
        return p.int ? Math.round(v) : Math.min(p.max, Math.max(p.min, v));
      };
    el.addEventListener('input', () => {
      held = true;
      el.title = num(val());
      el.setAttribute('aria-valuetext', num(val()));
    });
    el.addEventListener('change', async () => {
      await set(val());
      held = false;
    });
    el.sync = () => {
      if (!held) {
        const k = String(Math.round(from(get()) / 0.005) * 0.005);
        if (Math.abs(Number(el.value) - Number(k)) > 1e-9) el.value = k;
      }
    };
    return el;
  }
  function buildLaws(f) {
    lawRows.length = 0;
    laws.replaceChildren(
      h('h2', {}, 'Законы мира'),
      h(
        'p',
        { class: 'dim' },
        `${PROFILES[f.profile].label} профиль, ${PROFILES[f.profile].status}. ${PROFILES[f.profile].note}`
      ),
      h('button', { class: 'small', id: 'translate', onclick: translateDialog }, 'Перевести в другой профиль'),
      ...Object.entries(GROUPS)
        .map(([g, title]) => {
          const ids = PROFILES[f.profile].params.filter(id => PARAMS[id].group === g);
          if (!ids.length) return null;
          return h(
            'details',
            { open: g === 'gravity' || g === 'space' },
            h('summary', {}, title),
            ids.map(id => {
              const p = PARAMS[id],
                set = async value => {
                  const r = await command('param.set', { name: id, value });
                  if (r.ok && levelOf(id, app.frame.params) === 'meaning')
                    say('Сменился только словарь: этот параметр меняет истолкование, а ход мира тот же.');
                  return r;
                };
              if (p.fixed) return null;
              const input = p.values
                  ? choice(Object.entries(p.values), set)
                  : numberInput(
                      () => app.frame.params[id],
                      async v => {
                        if (
                          ['omegaM', 'omegaR'].includes(id) &&
                          !(await confirmDialog('Изменить доли?', shareText(id, v), 'Изменить'))
                        )
                          return;
                        return set(v);
                      },
                      {
                        inc: p.step,
                        live: ['omegaM', 'omegaR'].includes(id)
                          ? v => text(aside, v === null || Number.isNaN(v) ? '' : shareText(id, v))
                          : undefined,
                      }
                    ),
                knob = p.values ? null : slider(p, () => app.frame.params[id], set),
                aside = h('p', { class: 'preview' });
              if (p.values)
                input.sync = () => {
                  if (input.value !== app.frame.params[id] && document.activeElement !== input)
                    input.value = app.frame.params[id];
                };
              const el = h(
                'div',
                { class: 'law' },
                field(p.label, unitFor(p.unit), input),
                knob,
                aside,
                h(
                  'p',
                  {
                    class: 'dim',
                    title: `Появился в 0.${p.since}: ${p.legacy}.${p.values ? '' : ` Шаг ввода ${num(p.step)}: стрелки вверх и вниз, с Shift — вдесятеро.`}`,
                  },
                  levelTag(id),
                  ' ',
                  p.effect
                )
              );
              lawRows.push({ el, input, knob, p });
              return el;
            })
          );
        })
        .filter(Boolean)
    );
  }
  const balance = facts(),
    epoch = h('p', { class: 'dim' });
  const warn = h('ul', { class: 'diags' }),
    keep = h(
      'div',
      {},
      h('h2', {}, 'Сохранение величин'),
      balance.dl,
      h(
        'p',
        { class: 'dim' },
        'Дрейф — ошибка счёта. Тепло ударов, сдвиг масс и ваши правки в него не входят: они записаны отдельно.'
      )
    );
  const living = h('div', { id: 'inhabited' });
  const special = h('div', { class: 'contents' }),
    role = h('div', { class: 'contents' }),
    netBox = h('div', { class: 'contents' }),
    gates = h('div', { class: 'contents' });
  root.append(draft, living, inspector, pair, special, laws, warn, keep);
  buildLiving(living);
  buildSpeculative(special);
  buildR6(special);
  buildCosmosRight(root);
  buildNetRight(netBox);
  buildParty(role);
  buildGateDraft(gates);
  root.prepend(gates, role, netBox);
  let warned = '';

  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const b = sel(),
      o = f.orbit,
      u = units();
    show(keep, !f.net && !f.sealed && (!f.cosmos || !!f.domain));
    show(laws, !f.sealed && !f.outer);
    show(living, !f.sealed);
    if (f.sealed) {
      [inspector, draft, pair, warn].forEach(el => show(el, false));
      app.draft = null;
      return;
    }
    show(warn, true);
    const notes = [...lawsOf({ ...f, net: undefined, laws: [] }).diagnostics, ...(f.net?.warnings ?? [])]
      .filter(d => d.severity !== 'info')
      .map(d => d.message + (d.fix ? ' ' + d.fix : ''));
    if (notes.join() !== warned) {
      warned = notes.join();
      warn.replaceChildren(...notes.map(t => h('li', { class: 'warning' }, t)));
    }
    if (lawKey !== f.gen + f.profile) {
      lawKey = f.gen + f.profile;
      buildLaws(f);
      laws.append(epoch, acting);
    }
    const actors = [
        ...lawsOf({ ...f, net: undefined, laws: [] }).list,
        ...(f.laws ?? []).map(q => ({ id: q.id, label: q.title ?? q.id })),
      ],
      lw = actors.map(m => m.id).join();
    if (lw !== actingKey) {
      actingKey = lw;
      acting.replaceChildren(
        h('summary', {}, `Сейчас действует законов: ${actors.length}`),
        h(
          'ul',
          { class: 'log' },
          actors.map(m => h('li', {}, h('strong', {}, m.label), ` — ${m.status ?? 'закон из файла'}`))
        )
      );
    }
    show(inspector, !!b && !app.draft && !app.gateDraft);
    show(push, !!b && b.m > 0 && ['sandbox', 'demiurge'].includes(f.role));
    show(draft, !!app.draft);
    show(pair, !!o && f.total <= 60 && !f.outer);
    show(past, f.past);
    if (b) {
      text(title, KIND_INFO[b.kind].title);
      if (document.activeElement !== name) name.value = b.name;
      text(unitsRow.m, u.M);
      text(unitsRow.r, u.L);
      own.set([
        ['Расстояние до центра масс', `${num(Math.hypot(...b.x.map((x, i) => x - f.balance.center[i])), 4)} ${u.L}`],
        ['Скорость', `${num(Math.hypot(...b.v), 4)} ${u.L}/${u.T}`],
        ...traits(b, f, u),
      ]);
      text(origin, originOf(b, f, nameOf));
      mass.disabled = !!b.galaxy;
      radius.disabled = !!(KIND_INFO[b.kind].extended || (f.params.evolution === 'on' && (b.star || b.dwarf)));
      show(fuelField, !!b.star && f.params.evolution === 'on');
      if (document.activeElement !== mass) show(preview, false);
      const k = f.gen + b.id + b.kind;
      if (k !== partKey) {
        partKey = k;
        partInputs.length = 0;
        parts.replaceChildren(...partForm(b.kind, sel, (id, field_, v) => edit({ [id]: { [field_]: v } }), partInputs));
      }
      partInputs.forEach(i => i.sync());
    }
    if (app.draft) {
      const k = f.bodies
        .filter(x => !x.tracer)
        .map(x => x.id + x.name)
        .join();
      if (k !== anchors) {
        anchors = k;
        anchor.replaceChildren(
          h('option', { value: 'center' }, 'Центр масс мира'),
          ...f.bodies
            .filter(x => !x.tracer)
            .slice(0, 100)
            .map(x => h('option', { value: x.id }, x.name))
        );
      }
      if (anchor.value !== app.draft.anchor) anchor.value = app.draft.anchor;
      kind.value = app.draft.kind;
      motion.value = app.draft.motion;
      back.checked = !!app.draft.back;
      show(turn, app.draft.motion === 'circular');
      plane.value = String(app.draft.axis ?? 2);
      show(price, f.role === 'demiurge');
      if (f.role === 'demiurge') tellPrice();
      const dk = f.gen + app.draft.kind;
      if (dk !== draftKey) {
        draftKey = dk;
        dPartInputs.length = 0;
        dParts.replaceChildren(
          ...partForm(
            app.draft.kind,
            () => D() && draftBody(),
            (id, k2, v) => {
              D().parts = { ...D().parts, [id]: { ...D().parts?.[id], [k2]: v } };
              refresh(true);
            },
            dPartInputs
          )
        );
      }
      dPartInputs.forEach(i => i.sync());
      dM.disabled = app.draft.kind === 'galaxy';
      dR.disabled = !!KIND_INFO[app.draft.kind].extended;
    }
    inputs.forEach(i => i.sync());
    for (const { el, input, knob, p } of lawRows) {
      show(el, isActive(p, f.params));
      input.sync();
      knob?.sync();
    }
    {
      const free = !(f.params.G > 0);
      for (const el of [factor, $('#copyFactor'), $('#hereFactor')]) el.disabled = free;
      show($('#noCircle'), free);
      const round = [...motion.options].find(x => x.value === 'circular');
      round.disabled = free;
      if (free && app.draft?.motion === 'circular') app.draft.motion = 'rest';
    }
    if (o) {
      text(pairTitle, f.pair.map(id => body(id)?.name).join(' и '));
      if (!(o.distance > 0)) pairFacts.set([['Состояние', 'тела в одной точке: у орбиты нет размеров']]);
      else
        pairFacts.set([
          ['Скорость / круговая', o.circular > 0 ? num(o.speed / o.circular, 4) : '—'],
          ['Эксцентриситет e', o.e !== null && o.e < 1e-6 ? 'меньше 10⁻⁶' : num(o.e, 4)],
          ['Перицентр', `${num(o.periapsis)} ${u.L}`],
          ['Апоцентр', o.bound ? `${num(o.apoapsis)} ${u.L}` : 'нет'],
          ['Период', o.bound ? `${num(o.period, 5)} ${u.T}` : 'нет'],
          phaseOf(f, o),
          ['Энергия орбиты', num(o.energy)],
          [
            'Движение',
            !o.bound ? 'улетает' : o.e <= 0.02 ? 'почти круг' : o.e > 0.999 ? 'падение по прямой' : 'эллипс',
          ],
        ]);
    }
    show(epoch, f.params.evolution === 'on' && !!o?.period);
    if (o?.period) text(epoch, `Один оборот пары — это ${num(o.period / f.params.tau0, 3)} эпохи τ₀.`);
    balance.set([
      ['Дрейф энергии', num(f.balance.energy, 2)],
      ['Дрейф момента', num(f.balance.angular, 2)],
      ['Дрейф импульса', num(f.balance.momentum, 2)],
      ['Внесено правками', num(f.balance.external, 4)],
      ['Ушло из движения', num(-f.balance.exchange, 4)],
      ['Тепло ударов', num(f.balance.heat, 4)],
      ['Масса мира', `${num(f.balance.mass, 6)} ${u.M}`],
    ]);
  });
}
/** Исходные размеры нового тела по видам. */
export const DRAFT = {
  star: { m: 1, r: 0.02 },
  planet: { m: 1e-5, r: 0.005 },
  moon: { m: 1e-7, r: 0.002 },
  whitedwarf: { m: 0.6, r: 0.003 },
  neutronstar: { m: 1.4, r: 0.01 },
  blackhole: { m: 10, r: 0.1 },
  quasar: { m: 20, r: 0.2 },
  galaxy: { m: 6.35, r: 0 },
  halo: { m: 5, r: 0 },
  cloud: { m: 5, r: 0 },
  body: { m: 0.001, r: 0.004 },
};
