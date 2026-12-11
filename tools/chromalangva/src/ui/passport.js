// Паспорт листа: запись (её можно править), опись, глосс, подстрочник, замечания, чтение по шагам.
import { checkLayout } from '../core/layout.js';

const LEVEL = { unrendered: ['не рисуется', 'lv-0'], unreadable: ['не читается', 'lv-1'], disputed: ['спорно', 'lv-2'], marked: ['маркировано', 'lv-3'] };

export function createPassport(host, hooks) {
  host.innerHTML = `
  <div class="pp-card">
    <h2>Паспорт листа</h2>
    <label class="pp-label" for="record">Запись</label>
    <textarea id="record" spellcheck="false" rows="4"></textarea>
    <div id="perr" class="perr" hidden></div>
    <div class="pp-actions">
      <button id="undoBtn" title="Отменить (Ctrl+Z)">↶</button><button id="redoBtn" title="Повторить (Ctrl+Y)">↷</button>
      <button id="linkBtn" title="Скопировать ссылку на лист">⎘ ссылка</button>
      <button id="pngBtn" title="Сохранить лист картинкой (без движения)">⤓ PNG</button>
      <button id="svgBtn" title="Схема листа: поля, связки, роли, слова">⤓ SVG схемы</button>
      <button id="webmBtn" title="Четыре секунды движения: прогрессив, вспышка, колебание, «или»">⤓ WebM</button>
    </div>
    <h3>Опись</h3><p id="describe" class="pp-text"></p>
    <h3>Глосс</h3><p id="gloss" class="pp-text mono"></p>
    <h3>Подстрочник</h3><p id="inter" class="pp-text tr"></p>
    <h3>Замечания</h3><ul id="notes" class="notes"></ul>
    <h3>Чтение по шагам</h3><ol id="steps" class="steps"></ol>
  </div>`;
  const $ = (id) => host.querySelector('#' + id);
  const rec = $('record');
  let timer = null;
  rec.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => hooks.typed(rec.value), 350);
  });
  rec.addEventListener('keydown', (ev) => { if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { clearTimeout(timer); hooks.typed(rec.value); } });
  $('undoBtn').onclick = hooks.undo; $('redoBtn').onclick = hooks.redo;
  $('linkBtn').onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); $('linkBtn').textContent = '✓ скопировано'; } catch (e) { prompt('Ссылка на лист:', location.href); }
    setTimeout(() => { $('linkBtn').textContent = '⎘ ссылка'; }, 1400);
  };
  $('pngBtn').onclick = hooks.png; $('svgBtn').onclick = hooks.svg;
  $('webmBtn').onclick = async () => { $('webmBtn').textContent = '● запись…'; await hooks.webm(); $('webmBtn').textContent = '⤓ WebM'; };

  return {
    show(P, text, opt = {}) {
      if (!opt.keepRecord && document.activeElement !== rec) rec.value = text;
      rec.style.height = 'auto'; rec.style.height = Math.min(320, rec.scrollHeight + 4) + 'px';
      const err = $('perr');
      if (P.errors && P.errors.length) { err.hidden = false; err.textContent = P.errors.join('; '); return; }
      err.hidden = true;
      $('describe').textContent = P.description;
      $('gloss').textContent = P.gloss;
      $('inter').textContent = P.interlinear;
      const ul = $('notes'); ul.innerHTML = '';
      const all = [...P.problems.map((t) => ({ level: 'unrendered', text: t })), ...P.notes];
      try { for (const t of checkLayout(P.realized, hooks.layout())) all.push({ level: 'disputed', text: 'раскладка: ' + t }); } catch (e) { /* без раскладки */ }
      if (!all.length) { const li = document.createElement('li'); li.className = 'ok'; li.textContent = 'Всё читается.'; ul.append(li); }
      for (const n of all) {
        const li = document.createElement('li');
        const [name, cls] = LEVEL[n.level] || [n.level, ''];
        li.className = cls;
        const b = document.createElement('b'); b.textContent = name + ': ';
        li.append(b, document.createTextNode(n.text));
        if (n.field) { li.classList.add('link'); li.onclick = () => hooks.focusField(n.field); }
        ul.append(li);
      }
      const ol = $('steps'); ol.innerHTML = '';
      for (const [k, v] of P.steps) { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = k + ': '; li.append(b, document.createTextNode(v)); ol.append(li); }
    },
    error(msg) { const err = $('perr'); err.hidden = false; err.textContent = msg; },
  };
}
