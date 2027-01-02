// Чтение документа Philosynth (§15.4): настоящий формат его выгрузки — HTML с разделами .doc-section и состоянием
// philosynth-state версии 2. Берётся только текст; сценарии страницы не исполняются. Обратно результаты вставляются
// отдельным блоком, который Philosynth при импорте не трогает, а «Архитектор» узнаёт и умеет убрать без следа.
import { diag } from '../laws/params.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']), RAW = new Set(['script', 'style', 'textarea', 'title']);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…', times: '×' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, k) => { if (k[0] !== '#') return NAMED[k.toLowerCase()] ?? m; const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1)); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''; });
/** Маленький разборщик разметки: дерево из тегов и текста. Незакрытые теги закрываются вместе с родителем. */
function parse(html) {
  const root = { tag: '#root', attrs: {}, kids: [] }, stack = [root], re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-z][a-z0-9-]*)\s*>|<([a-z][a-z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/gi; let last = 0, m;
  const text = (s) => { if (s) stack[stack.length - 1].kids.push(decode(s)); };
  while ((m = re.exec(html))) {
    text(html.slice(last, m.index)); last = re.lastIndex; if (m[1]) { const k = m[1].toLowerCase(); for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === k) { stack.length = i; break; } continue; } if (!m[2]) continue;
    const tag = m[2].toLowerCase(), attrs = {}; for (const a of (m[3] ?? '').matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? ''); const node = { tag, attrs, kids: [] }; stack[stack.length - 1].kids.push(node);
    if (RAW.has(tag)) { const end = new RegExp(`</${tag}\\s*>`, 'gi'); end.lastIndex = last; const e = end.exec(html); node.kids.push(html.slice(last, e ? e.index : html.length)); last = e ? end.lastIndex : html.length; re.lastIndex = last; } else if (!VOID.has(tag) && !m[4]) { if (stack.length > 400) throw new Error('глубина'); stack.push(node); }
  }
  text(html.slice(last)); return root;
}
const walk = function* (n) { for (const k of n.kids) if (typeof k !== 'string') { yield k; yield* walk(k); } };
const find = (n, ok) => { for (const k of walk(n)) if (ok(k)) return k; return null; }, all = (n, ok) => [...walk(n)].filter(ok);
const raw = (n) => (typeof n === 'string' ? n : ['script', 'style', 'button'].includes(n.tag) || /\btoc-back-btn\b/.test(n.attrs.class ?? '') ? '' : n.kids.map(raw).join('') + (/^(p|li|div|h\d|tr|td|br)$/.test(n.tag) ? ' ' : ''));
const textOf = (n) => (n ? raw(n).replace(/\s+/g, ' ').trim() : ''), has = (c) => (n) => (n.attrs.class ?? '').split(/\s+/).includes(c), id = (x) => (n) => n.attrs.id === x;
const SECTION = /Сводная таблица/i, LABEL = (h, label) => { const i = h.indexOf(label); return i >= 0 && !/[\p{L}\p{N}]/u.test(h[i + label.length] ?? ' ') && !/[\p{L}\p{N}]/u.test(h[i - 1] ?? ' '); };

export const isPhilosynth = (text) => /<script[^>]*id="philosynth-state"/.test(text);
const MARK = ['<!-- architect:begin -->', '<!-- architect:end -->'];

/** @returns {{document, diagnostics}} document: {source, theses, comments} — для досье тезисов */
export function readPhilosynth(html) {
  const no = (code, m, fix) => ({ document: null, diagnostics: [diag(code, '', m, fix)] }); if (html.length > 32 * 1024 * 1024) return no('file.size', 'Файл больше 32 МиБ.'); if (!isPhilosynth(html)) return no('philosynth.format', 'Это не выгрузка Philosynth: в файле нет её состояния.', 'Нужен файл, сохранённый из Philosynth командой «HTML».');
  let root, state; try { root = parse(detachDossier(html)); state = JSON.parse(raw(Object.assign({}, find(root, id('philosynth-state')), { tag: 'pre' }))); } catch { return no('philosynth.state', 'Состояние документа повреждено.'); }
  if (!state || typeof state !== 'object' || state.version !== 2) return no('philosynth.version', `Версия состояния «${state?.version}»; проверена совместимость с версией 2.`, 'Выгрузите документ из нынешней версии Philosynth.');
  const meta = Object.fromEntries(all(root, has('doc-meta-item')).map((n) => [textOf(find(n, has('doc-meta-key'))), textOf(find(n, has('doc-meta-val')))])), v = state.docVersion ?? {}, title = textOf(find(root, id('docTitle')) ?? find(root, has('doc-title'))), concept = textOf(find(root, id('docNum'))) || meta['Документ №'] || '';
  if (!concept || concept === '—') return no('philosynth.id', 'В документе нет номера концепции: ссылаться будет не на что.');
  const host = all(root, (n) => SECTION.test(n.attrs['data-section'] ?? '')).find((n) => /№/.test(textOf(find(n, (k) => k.tag === 'thead')))), theses = [], ds = []; let cut = 0; const clip = (x, n) => { if (x.length <= n) return x; cut++; return x.slice(0, n - 1) + '…'; };
  // блоки «Тезис О-1 (…)»: обоснование, ограничения и толкование лежат под заголовком до следующего
  const blocks = all(root, (n) => n.attrs['data-section'] !== undefined && /тезисы/i.test(n.attrs['data-section'])).flatMap((s) => { const out = []; for (const k of s.kids) { if (typeof k === 'string') continue; if (/^h[45]$/.test(k.tag)) out.push({ head: textOf(k), body: [] }); else if (out.length) out[out.length - 1].body.push(k); } return out; });
  for (const [i, tr] of (host ? all(find(host, (k) => k.tag === 'tbody') ?? host, (k) => k.tag === 'tr') : []).entries()) {
    const td = tr.kids.filter((k) => k.tag === 'td').map(textOf); if (td.length < 2 || !td[1]) continue; const label = td[0] || String(i + 1), block = blocks.find((b) => LABEL(b.head, label)), part = (re) => block?.body.find((n) => n.tag === 'p' && re.test(textOf(n))), why = part(/^Обоснование/i);
    const points = (re) => { const k = block?.body.findIndex((n) => n.tag === 'p' && re.test(textOf(n))) ?? -1, ul = block?.body[k + 1]; return k >= 0 && ul && /^[uo]l$/.test(ul.tag) ? ul.kids.filter((x) => x.tag === 'li').map(textOf) : []; };
    // «Ограничения, преодолеваемые тезисом» — чужие: это пределы прежних концепций, а не условия самого тезиса
    const over = points(/^Ограничени[^.]*преодол/i), limits = points(/^Ограничени(?![^.]*преодол)/i);
    theses.push({ id: label.slice(0, 40), text: clip(td[1], 4000), kind: (td[2] ?? '').slice(0, 200), novelty: (td[3] ?? '').slice(0, 200), related: (td[4] ?? '').split(',').map((x) => x.trim().slice(0, 200)).filter(Boolean).slice(0, 50), interpretation: clip([why ? textOf(why).replace(/^Обоснование\.?\s*/i, '') : '', ...(over.length ? ['Ограничения, преодолеваемые тезисом', ...over] : [])].filter(Boolean).join('\n'), 8000), limits: limits.map((x) => clip(x, 2000)).slice(0, 50) });
  }
  if (!theses.length) ds.push(diag('philosynth.theses', '', 'В документе нет сводной таблицы тезисов: концепция прочитана без них.', 'Добавьте в Philosynth раздел «Корпус тезисов».', 'warning')); const seen = new Set(); for (const t of theses) { let k = t.id, n = 2; while (seen.has(k)) k = `${t.id} (${n++})`; seen.add(k); t.id = k; }
  if (cut) ds.push(diag('philosynth.cut', '', `Слишком длинных текстов укорочено: ${cut}.`, 'Полный текст остаётся в документе Philosynth.', 'warning'));
  const source = { system: 'philosynth', concept: concept.slice(0, 120), title: title.slice(0, 300), revision: [v.base ?? 1, v.sub ?? 0, v.modes ?? 0, v.modeRegen ?? 0].map(Number).join('.'), method: String(state.params?.method ?? '').slice(0, 60), participants: (Array.isArray(state.participants) ? state.participants : []).filter((p) => p && typeof p === 'object' && typeof p.name === 'string').map((p) => ({ kind: p.type === 'philosopher' ? 'philosopher' : 'concept', name: String(p.name).slice(0, 300), ...(typeof p.synthesisId === 'string' ? { id: p.synthesisId.slice(0, 120) } : {}) })).slice(0, 50), seed: String(state.params?.seed ?? '').slice(0, 2000) };
  return { document: { source, theses, attached: attachedDossier(html) }, diagnostics: ds };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Вставить досье в копию документа: остальной текст файла остаётся байт в байт. */
export function attachDossier(html, file, report) {
  const clean = detachDossier(html), i = clean.lastIndexOf('</body>'), at = i < 0 ? clean.length : i, json = JSON.stringify(file).replace(/</g, '\\u003c');
  const block = `${MARK[0]}<details id="architect-results" style="max-width:1100px;margin:20px auto;padding:14px 18px;border:1px solid #d8d4cc;background:#fff;color:#1a1814;font:15px/1.6 Georgia,serif"><summary>Опыты «Архитектора Вселенной»</summary><pre style="white-space:pre-wrap;font:inherit">${esc(report)}</pre></details><script type="application/json" id="architect-dossier">${json}</script>${MARK[1]}`;
  return clean.slice(0, at) + block + clean.slice(at);
}
/** Убрать вставленное: получается исходный файл. */
export function detachDossier(html) { const a = html.indexOf(MARK[0]), b = html.indexOf(MARK[1], a); return a < 0 || b < 0 ? html : html.slice(0, a) + html.slice(b + MARK[1].length); }
function attachedDossier(html) { const a = html.indexOf(MARK[0]); if (a < 0) return null; const m = /<script type="application\/json" id="architect-dossier">([\s\S]*?)<\/script>/.exec(html.slice(a)); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } }
