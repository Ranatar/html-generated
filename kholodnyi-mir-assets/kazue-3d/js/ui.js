// Интерфейс: индикатор загрузки, правая панель (комплекты, гардероб по слотам,
// варианты, реквизит, позы, выражение, отображение, свет, камера, снимок,
// «О персонаже»)
// и строка состояния. Логики гардероба здесь нет — только вызовы actions
// и отрисовка состояния, которое отдаёт Wardrobe.

// --- Мелкий помощник для DOM -------------------------------------------------

/** el('button', { class: 'chip', onclick: fn }, 'Текст', childNode, ...) */
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2), value);
    } else if (key === 'class') {
      node.className = value;
    } else if (key === 'dataset') {
      Object.assign(node.dataset, value);
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

// --- Индикатор загрузки и ошибки ---------------------------------------------

const loading = {
  root: () => document.getElementById('loading'),
  title: () => document.getElementById('loading-title'),
  text: () => document.getElementById('loading-text'),
  bar: () => document.getElementById('loading-bar'),
  details: () => document.getElementById('loading-details')
};

export function showLoading(text) {
  const root = loading.root();
  root.hidden = false;
  root.classList.remove('overlay--error');
  loading.title().textContent = 'Загрузка';
  loading.text().textContent = text;
  loading.details().textContent = '';
}

/** fraction — 0…1 или null, если размер неизвестен (полоса «бегает»). */
export function setLoadingProgress(fraction, text) {
  const bar = loading.bar();
  if (fraction === null || !isFinite(fraction)) {
    bar.classList.add('progress__bar--indeterminate');
    bar.style.width = '';
  } else {
    bar.classList.remove('progress__bar--indeterminate');
    bar.style.width = Math.round(Math.max(0, Math.min(1, fraction)) * 100) + '%';
  }
  if (text) loading.text().textContent = text;
}

export function hideLoading() {
  loading.root().hidden = true;
}

/** Ошибка на весь экран: заголовок, пояснение и подробности (стек, адрес). */
export function showFatal(title, message, details) {
  const root = loading.root();
  root.hidden = false;
  root.classList.add('overlay--error');
  loading.title().textContent = title;
  loading.text().textContent = message;
  const box = loading.details();
  box.textContent = '';
  if (Array.isArray(details)) {
    for (const line of details) box.appendChild(el('p', null, line));
  } else if (details) {
    box.appendChild(el('pre', null, String(details)));
  }
}

// --- Строка состояния --------------------------------------------------------

let statusTimer = 0;

export function setStatus(text, kind = 'info') {
  const node = document.getElementById('status');
  node.textContent = text || '';
  node.dataset.kind = kind;
  clearTimeout(statusTimer);
  if (text && kind !== 'error') {
    statusTimer = setTimeout(() => { node.textContent = ''; }, 6000);
  }
}

// --- Панель ------------------------------------------------------------------

function section(title, open, ...content) {
  return el('details', { class: 'section', open },
    el('summary', { class: 'section__title' }, title),
    el('div', { class: 'section__body' }, ...content));
}

function checkbox(label, checked, onchange) {
  const input = el('input', { type: 'checkbox', checked });
  input.addEventListener('change', () => onchange(input.checked));
  return { node: el('label', { class: 'check' }, input, el('span', null, label)), input };
}

/** Группа взаимоисключающих кнопок; возвращает узел и функцию подсветки. */
function segmented(options, onpick) {
  const buttons = new Map();
  const node = el('div', { class: 'seg' });
  for (const opt of options) {
    const button = el('button', { type: 'button', class: 'seg__btn', title: opt.title, onclick: () => onpick(opt.id) }, opt.name);
    buttons.set(opt.id, button);
    node.appendChild(button);
  }
  const highlight = (id) => {
    for (const [key, button] of buttons) button.classList.toggle('is-active', key === id);
  };
  return { node, highlight, buttons };
}

/**
 * Строит панель. actions — функции из main.js; возвращает { refresh }.
 */
export function buildPanel({ manifest, wardrobe, poses, expressions, lightPresets, actions, initial }) {
  const body = document.getElementById('panel-body');
  body.textContent = '';

  const character = manifest.character || {};
  document.getElementById('panel-name').textContent = character.name || 'Персонаж';
  if (character.name) document.title = character.name + ' — просмотрщик модели';

  // Функции, которые обновляют подсветку по текущему состоянию.
  const refreshers = [];

  // --- Комплекты -------------------------------------------------------------
  if (wardrobe.outfits.length > 0) {
    const list = el('div', { class: 'outfits' });
    const cards = new Map();
    for (const outfit of wardrobe.outfits) {
      const card = el('button', { type: 'button', class: 'outfit', onclick: () => actions.applyOutfit(outfit.id) },
        el('span', { class: 'outfit__name' }, outfit.name || outfit.id),
        outfit.source ? el('span', { class: 'outfit__source' }, 'Источник: ' + outfit.source) : null,
        outfit.description ? el('span', { class: 'outfit__desc' }, outfit.description) : null);
      cards.set(outfit.id, card);
      list.appendChild(card);
    }
    refreshers.push(() => {
      const match = wardrobe.matchingOutfit();
      for (const [id, card] of cards) card.classList.toggle('is-active', id === match);
    });
    body.appendChild(section('Комплекты', true, list));
  }

  // --- Гардероб по слотам ----------------------------------------------------
  const slotsBox = el('div', { class: 'slots' });

  /** Ряд кнопок вариантов для гармента (показывается, пока он надет). */
  function variantRow(g) {
    const options = [{ id: '__model', name: 'исходная', title: 'Текстура, как в файле модели' }]
      .concat(g.variants.map((v) => ({ id: v.id, name: v.name || v.id, title: v.texture })));
    const seg = segmented(options, (id) => actions.setVariant(g.id, id === '__model' ? null : id));
    const row = el('div', { class: 'variants' }, el('span', { class: 'variants__label' }, g.name + ':'), seg.node);
    refreshers.push(() => {
      row.hidden = !wardrobe.isEquipped(g.id);
      const current = wardrobe.variantOf(g.id);
      seg.highlight(current === null ? '__model' : current);
    });
    return row;
  }

  function garmentButton(g) {
    const needs = g.requires.map((r) => wardrobe.nameOf(r));
    const title = [
      g.slots.length > 1 ? 'Занимает: ' + g.slots.map(slotName).join(', ') : null,
      needs.length ? 'Требует: ' + needs.join(', ') : null
    ].filter(Boolean).join('\n');
    const button = el('button', { type: 'button', class: 'chip', title: title || null, onclick: () => actions.toggleGarment(g.id) },
      g.name,
      needs.length ? el('span', { class: 'chip__mark', 'aria-hidden': 'true' }, '*') : null);
    refreshers.push(() => {
      const on = wardrobe.isEquipped(g.id);
      button.classList.toggle('is-active', on);
      // Вещь, не подходящая к текущей позе, отмечена; объяснение — во всплывающей подсказке.
      const fits = wardrobe.allowsPose(g.id, poses.currentId);
      button.classList.toggle('is-blocked', !on && !fits);
      button.title = [title || null,
        !fits ? 'В этой позе не надевается: ' + wardrobe.poseNote(g.id, poses.currentId) : null]
        .filter(Boolean).join('\n') || '';
    });
    return button;
  }

  function slotName(id) {
    const slot = wardrobe.slots.find((s) => s.id === id);
    return slot ? slot.name : id;
  }

  /** Строка слота: «нет», кнопки вещей и ряды вариантов. */
  function slotRow(slot) {
    const garments = wardrobe.garmentsForSlot(slot.id);
    const none = el('button', { type: 'button', class: 'chip chip--none', onclick: () => actions.clearSlot(slot.id) }, 'нет');
    refreshers.push(() => none.classList.toggle('is-active', wardrobe.occupantsOf(slot.id).length === 0));
    const chips = el('div', { class: 'chips' }, none, garments.map(garmentButton));
    // Варианты показываем в первом слоте гармента, чтобы комбинезон не повторялся.
    const variants = garments.filter((g) => g.variants.length > 0 && g.slots[0] === slot.id).map(variantRow);
    return el('div', { class: 'slot' },
      el('div', { class: 'slot__name' }, slot.name || slot.id),
      chips,
      variants);
  }

  // Слоты реквизита ("kind": "prop") — отдельным разделом ниже.
  const propSlots = wardrobe.slots.filter((slot) => wardrobe.isPropSlot(slot.id));
  for (const slot of wardrobe.slots) {
    if (!wardrobe.isPropSlot(slot.id)) slotsBox.appendChild(slotRow(slot));
  }

  const slotless = wardrobe.slotlessGarments();
  if (slotless.length > 0) {
    slotsBox.appendChild(el('div', { class: 'slot' },
      el('div', { class: 'slot__name' }, 'Прочее'),
      el('div', { class: 'chips' }, slotless.map(garmentButton)),
      slotless.filter((g) => g.variants.length > 0).map(variantRow)));
  }
  const hasRequires = [...wardrobe.garments.values()].some((g) => g.requires.length > 0);
  body.appendChild(section('Гардероб', true, slotsBox,
    hasRequires ? el('p', { class: 'hint' }, '* надевается вместе с тем, что требует; снимается вместе с ним') : null));

  // --- Реквизит ------------------------------------------------------------------
  if (propSlots.length > 0) {
    const propsBox = el('div', { class: 'slots' }, propSlots.map(slotRow));
    body.appendChild(section('Реквизит', true, propsBox,
      el('p', { class: 'hint' }, 'Реквизит приходит вместе с позой и снимается, когда новая поза его не допускает. '
        + 'Вручную надевается только в подходящих позах; неподходящие зачёркнуты.')));
  }

  // --- Позы --------------------------------------------------------------------
  if (poses.poses.length > 0) {
    const seg = segmented(poses.poses.map((p) => ({
      id: p.id,
      name: p.name + (p.loop ? ' (цикл)' : ''),
      title: p.available ? 'Клип ' + p.clip : 'Клипа ' + p.clip + ' нет в модели'
    })), (id) => actions.setPose(id));
    seg.node.classList.add('seg--wrap');
    for (const p of poses.poses) {
      if (!p.available) seg.buttons.get(p.id).disabled = true;
    }
    const poseHint = el('p', { class: 'hint' });
    refreshers.push(() => {
      seg.highlight(poses.currentId);
      // Позы, которые не допускает надетое, отмечены; почему — в подсказке.
      const blocked = [];
      for (const p of poses.poses) {
        const button = seg.buttons.get(p.id);
        const blockers = wardrobe.poseBlockers(p.id);
        button.classList.toggle('is-blocked', blockers.length > 0);
        // Что поза приносит с собой: реквизит и выражение.
        const brings = [
          p.props.length ? 'Реквизит: ' + p.props.map((id) => wardrobe.nameOf(id)).join(', ') : null,
          p.expression && expressions ? 'Выражение: ' + expressions.nameOf(p.expression) : null
        ].filter(Boolean);
        button.title = (blockers.length
          ? 'Не подходит к надетому: ' + blockers.map((b) => `${b.name} — ${b.note}`).join('; ')
          : (p.available ? 'Клип ' + p.clip : 'Клипа ' + p.clip + ' нет в модели'))
          + (brings.length ? '\n' + brings.join('\n') : '');
        if (blockers.length) blocked.push(p.name);
      }
      poseHint.textContent = blocked.length
        ? 'К надетому не подходят: ' + blocked.join(', ') + '. Подробности — в подсказке на кнопке.'
        : '';
    });
    body.appendChild(section('Поза', true, seg.node, poseHint));
  }

  // --- Выражение -----------------------------------------------------------------
  if (expressions && expressions.expressions.length > 0) {
    const seg = segmented(expressions.expressions.map((e) => ({
      id: e.id,
      name: e.name,
      title: e.source ? 'Источник: ' + e.source : null
    })), (id) => actions.setExpression(id));
    seg.node.classList.add('seg--wrap');
    refreshers.push(() => seg.highlight(expressions.currentId));
    body.appendChild(section('Выражение', true, seg.node,
      el('p', { class: 'hint' }, 'Поза может сама выставить выражение; потом его можно сменить вручную.')));
  }

  // --- Отображение -------------------------------------------------------------
  const shading = segmented([
    { id: 'toon', name: 'Тун', title: 'Ступенчатое освещение, как в анимации' },
    { id: 'pbr', name: 'PBR', title: 'Исходные материалы модели' }
  ], (id) => { actions.setShading(id); shading.highlight(id); });
  shading.highlight(initial.shading);

  const steps = segmented([
    { id: '3', name: '3 ступени' },
    { id: '4', name: '4 ступени' }
  ], (id) => { actions.setSteps(Number(id)); steps.highlight(id); });
  steps.highlight(String(initial.steps));

  const thickness = el('input', { type: 'range', min: '0.001', max: '0.012', step: '0.0005', value: String(initial.outlineThickness) });
  const thicknessValue = el('span', { class: 'range__value' });
  const showThickness = () => { thicknessValue.textContent = (Number(thickness.value) * 1000).toFixed(1); };
  showThickness();
  thickness.addEventListener('input', () => { actions.setOutlineThickness(Number(thickness.value)); showThickness(); });

  const outlineCheck = checkbox('Контур', initial.outline, (on) => {
    actions.setOutline(on);
    thickness.disabled = !on;
  });

  body.appendChild(section('Отображение', true,
    el('div', { class: 'row' }, el('span', { class: 'row__label' }, 'Материалы'), shading.node),
    el('div', { class: 'row' }, el('span', { class: 'row__label' }, 'Тени тун'), steps.node),
    el('div', { class: 'row' }, outlineCheck.node,
      el('label', { class: 'range', title: 'Толщина контура' }, thickness, thicknessValue)),
    el('div', { class: 'checks' },
      checkbox('Каркас', false, actions.setWireframe).node,
      checkbox('Скелет', false, actions.setSkeleton).node,
      checkbox('Автоповорот', false, actions.setAutoRotate).node,
      checkbox('Сетка пола', initial.grid, actions.setGrid).node)));

  // --- Свет ----------------------------------------------------------------------
  const lights = el('div', { class: 'list' });
  const lightButtons = new Map();
  for (const preset of lightPresets) {
    const button = el('button', { type: 'button', class: 'listbtn', onclick: () => { actions.setLight(preset.id); highlightLight(preset.id); } },
      el('span', { class: 'listbtn__name' }, preset.name),
      el('span', { class: 'listbtn__note' }, preset.note));
    lightButtons.set(preset.id, button);
    lights.appendChild(button);
  }
  function highlightLight(id) {
    for (const [key, button] of lightButtons) button.classList.toggle('is-active', key === id);
  }
  highlightLight(initial.light);
  body.appendChild(section('Свет', true, lights));

  // --- Камера и снимок -----------------------------------------------------------
  const views = el('div', { class: 'grid2' },
    [['full', 'Во весь рост'], ['portrait', 'Портрет'], ['side', 'Сбоку'], ['back', 'Сзади']].map(([id, name]) =>
      el('button', { type: 'button', class: 'btn', onclick: () => actions.setView(id) }, name)));
  const shot = el('button', { type: 'button', class: 'btn btn--accent', onclick: () => actions.screenshot() }, 'Снимок в PNG');
  body.appendChild(section('Камера', true, views, shot));

  // --- О персонаже -------------------------------------------------------------
  const sources = Array.isArray(character.sources) ? character.sources : [];
  body.appendChild(section('О персонаже', false,
    el('div', { class: 'about' },
      el('div', { class: 'about__name' }, character.name || '—'),
      character.summary ? el('p', { class: 'about__summary' }, character.summary) : null,
      sources.length ? el('div', { class: 'about__label' }, 'Источники') : null,
      sources.length ? el('ul', { class: 'about__sources' }, sources.map((s) => el('li', null, s))) : null)));

  // --- Сворачивание панели -------------------------------------------------------
  const panel = document.getElementById('panel');
  const toggle = document.getElementById('panel-toggle');
  const flip = () => {
    panel.classList.toggle('is-collapsed');
    // Область холста зависит от панели (см. viewer.css); scene.js следит за ней сам.
    document.body.classList.toggle('panel-collapsed', panel.classList.contains('is-collapsed'));
  };
  toggle.addEventListener('click', flip);
  window.addEventListener('keydown', (event) => {
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (event.key === 'h' || event.key === 'H' || event.key === 'р' || event.key === 'Р') flip();
  });

  function refresh() {
    for (const fn of refreshers) fn();
  }
  refresh();
  return { refresh };
}
