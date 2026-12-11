// Режимы этапа 6: Диалекты и регистры (§10, с правилом 1.0 буквально) и Загадки.
import { processText, parse, serialize } from '../core/index.js';
import { setFrame } from '../core/edit.js';
import { DIALECTS, STYLES, LITERAL, literal10 } from '../core/dialects.js';
import { whatSaid, draw, slip, distinguish } from '../core/riddles.js';
import { sheetCanvas } from './modes.js';
import { swatch } from './swatch.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const withFrame = (text, patch) => { const t = parse(text); setFrame(t, { dia: undefined, reg: undefined, ...patch }); return serialize(t); };

export function renderDialects(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page');
  box.append(el('h2', null, 'Диалекты и регистры'));
  box.append(el('p', 'hint', 'Диалект — выговор, а не смысл: он двигает тон только внутри сектора корня (не дальше трети пути к краю), ширину связок и стилизацию силуэтов. Светлоту, хрому, кромку, фактуру и размер не трогает — подстрочник у всех листов один. Запись: ⟦dia: north⟧, ⟦reg: poetic⟧.'));
  const base = ctx.text.replace(/^⟦[^⟧]*⟧\n?/, '');
  const P = processText(base);
  if (P.errors.length) { box.append(el('p', 'perr', P.errors.join('; '))); host.append(box); return; }
  const g = el('div', 'dialects');
  const variants = [[null, 'обычный'], ...Object.entries(DIALECTS).map(([k, v]) => [{ dia: k }, v.name]), ...Object.entries(STYLES).map(([k, v]) => [{ reg: k }, v + ' регистр'])];
  for (const [patch, name] of variants) {
    const text = patch ? withFrame(base, patch) : base;
    const c = el('div', 'eyecard');
    c.append(el('b', null, name));
    c.append(sheetCanvas(text, 420, 260, { maxK: 1, autoH: true, maxH: 340 }));
    const same = processText(text).interlinear === P.interlinear;
    c.append(el('p', 'small ' + (same ? 'v-ok' : 'v-n'), same ? 'подстрочник тот же' : 'подстрочник изменился!'));
    const b = el('button', 'mini', 'на холст'); b.onclick = () => ctx.toCanvas(text, true); c.append(b);
    g.append(c);
  }
  box.append(g);
  box.append(el('h3', null, 'Правило 1.0 буквально: какие прочтения переворачиваются'));
  box.append(el('p', 'hint', 'В 1.0 диалекты и регистры меняли грамматические каналы: у северного «больше резких границ» значило бы перфектив, у формального «приглушённые тона» — оптатив. Вот что стало бы с этим листом.'));
  const lg = el('div', 'dialects');
  for (const [k, v] of Object.entries(LITERAL)) {
    const r = literal10(base, k);
    const c = el('div', 'eyecard');
    c.append(el('b', null, v.name));
    c.append(sheetCanvas(r.text, 420, 260, { maxK: 1, autoH: true, maxH: 340 }));
    const bl = r.before.trim().split('\n'), al = r.after.trim().split('\n');
    const t = el('table', 'flip');
    const hd = el('tr'); hd.append(el('th', null, 'было'), el('th', null, 'стало')); t.append(hd);
    bl.forEach((line, i) => { const tr = el('tr', line !== al[i] ? 'changed' : ''); tr.append(el('td', null, line), el('td', null, al[i] || '')); t.append(tr); });
    c.append(el('p', 'small', r.changed ? `перевернулось полей: ${r.changed}` : 'на этом листе прочтения не меняются'), t);
    lg.append(c);
  }
  box.append(lg);
  host.append(box);
}

// ── Загадки ──
export function renderRiddles(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page');
  box.append(el('h2', null, 'Загадки'));
  box.append(el('p', 'hint', 'Все загадки проверяются чтением: верно любое изделие, которое читается так же. Это и упражнение, и честное напоминание, что язык требует глаза.'));
  const grid = el('div', 'riddles');
  let seed = (Date.now() % 100000) + 1;
  const card = (title, render) => {
    const c = el('div', 'eyecard rcard');
    const head = el('div', 'rhead'); head.append(el('b', null, title));
    const nb = el('button', 'mini', 'другая'); head.append(nb);
    const body = el('div');
    c.append(head, body);
    const go = () => { body.innerHTML = ''; render(body, seed++); };
    nb.onclick = go; go();
    return c;
  };
  grid.append(card('Что сказано?', (b, s) => {
    const r = whatSaid(s);
    b.append(sheetCanvas(r.text, 440, 220, { maxK: 1 }));
    const opts = el('div', 'ropts');
    r.options.forEach((o, i) => {
      const bt = el('button', null, o.trim().replace(/\n\s*/g, ' · '));
      bt.onclick = () => { bt.classList.add(i === r.answer ? 'right' : 'wrong'); if (i !== r.answer) opts.children[r.answer].classList.add('right'); };
      opts.append(bt);
    });
    b.append(opts);
  }));
  grid.append(card('Нарисуйте', (b, s) => {
    const r = draw(s);
    b.append(el('p', 'tr big', r.target.trim().replace(/\n\s*/g, ' · ')));
    b.append(el('p', 'hint', 'Соберите на холсте лист с этим подстрочником. Подойдёт любой — с другим порядком признаков, другими связками, лишь бы читался так же.'));
    const go = el('button', 'mini', 'решать на холсте'); go.dataset.example = r.example; go.onclick = () => ctx.startDraw(r); b.append(go);
  }));
  grid.append(card('Найдите оговорку', (b, s) => {
    const r = slip(s);
    b.append(el('p', 'tr', 'Сказать хотели: ' + r.said.trim().replace(/\n\s*/g, ' · ')));
    b.append(el('p', 'hint', 'Одно поле нарисовано с ошибкой. Щёлкните по нему.'));
    const c = sheetCanvas(r.text, 440, 240, { maxK: 1 });
    c.dataset.answer = r.addr;
    const v = el('p', 'verdict');
    c.style.cursor = 'pointer';
    c.onclick = (ev) => {
      const hit = c.hitAt(ev);
      if (!hit) return;
      const ok = hit === r.addr;
      v.textContent = ok ? 'Верно: оговорка здесь.' : 'Нет, это поле нарисовано верно.';
      v.className = 'verdict ' + (ok ? 'right' : 'wrong');
      if (ok) { const sh = el('p', 'small mono', 'верно было бы: ' + r.right); b.append(sh); }
    };
    b.append(c, v);
  }));
  grid.append(card('Различите', (b, s) => {
    const r = distinguish(s);
    b.append(el('p', 'tr big', r.ask));
    const row = el('div', 'dist');
    [r.a, r.b].forEach((t, i) => {
      const bt = el('button', 'distbtn'); bt.append(swatch(t, 120, { zoom: 1.05 }));
      bt.onclick = () => { bt.classList.add(i === r.answer ? 'right' : 'wrong'); row.children[r.answer].classList.add('right'); note.textContent = r.note; };
      row.append(bt);
    });
    const note = el('p', 'small');
    b.append(row, note);
  }));
  box.append(grid);
  host.append(box);
}
