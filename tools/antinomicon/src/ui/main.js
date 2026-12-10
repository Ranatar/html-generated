// Антиномикон: сборка страницы.
import { h } from './dom.js';
import { S, onChange, emit, loadText, saveHash, loadHash, undo, redo, shareLink } from './state.js';
import { analyze } from '../core/analyze.js';
import { renderLeft } from './left.js';
import { renderRight } from './right.js';
import { renderField, resetFieldCaches } from './field.js';
import { renderAtlas, renderCases, helpBody } from './docs.js';
import { renderMatrix } from './matrix-editor.js';
import { renderPuzzles } from './puzzles.js';
import { exportReport, exportText, exportSvg } from './export.js';
import { CASES } from '../data/cases.js';
import { toast, copyText } from './dom.js';
import { workerState } from './compute.js';

const $ = (id) => document.getElementById(id);

function compute() {
  try {
    S.analysis = analyze(S.d, { logics: S.logics, userSpecs: S.userSpecs });
  } catch (e) {
    console.error(e);
    S.analysis = { mode: S.d.mode, queries: [], trivial: {}, error: e.message };
  }
}

// Фокус переживает перерисовку: поле ввода находится по data-key.
function withFocus(fn) {
  const el = document.activeElement;
  const k = el && el.dataset ? el.dataset.key : null;
  const a = el && 'selectionStart' in el ? el.selectionStart : null, b = el && 'selectionEnd' in el ? el.selectionEnd : null;
  fn();
  if (k) {
    const n = document.querySelector('[data-key="' + k + '"]');
    if (n && n !== document.activeElement) {
      S.restoring = true;
      n.focus();
      S.restoring = false;
      if (a !== null) try { n.setSelectionRange(a, b); } catch (e) { /* не текст */ }
    }
  }
}

function exportBar() {
  const bar = $('viewBar');
  bar.append(h('span', { style: { marginLeft: 'auto', display: 'flex', gap: '6px' } },
    h('button', { class: 'tool', title: 'Рисунок поля в SVG', onclick: exportSvg }, '⤓ SVG'),
    h('button', { class: 'tool', title: 'Отчёт: досье, вердикты, объяснения', onclick: exportReport }, '⤓ отчёт .md'),
    h('button', { class: 'tool', title: 'Текст досье', onclick: exportText }, '⤓ досье')));
}

let timer = 0;
function schedule(fn, ms = 140) { clearTimeout(timer); timer = setTimeout(fn, ms); }

function renderDossier(kind) {
  if (kind === 'all' || kind === 'tab') { compute(); withFocus(() => { renderLeft($('left')); renderRight($('right')); }); resetFieldCaches(); renderField(); exportBar(); }
  else if (kind === 'compute') { compute(); withFocus(() => renderRight($('right'))); resetFieldCaches(); renderField(); exportBar(); }
  else if (kind === 'select') { withFocus(() => renderRight($('right'))); renderField(); exportBar(); }
  else if (kind === 'view') { renderField(); exportBar(); }
}

function showTab() {
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', b.dataset.mode === S.tab ? 'true' : 'false');
  for (const m of document.querySelectorAll('main.mode')) m.hidden = m.id !== S.tab;
  if (S.tab === 'atlas') renderAtlas($('atlas'));
  if (S.tab === 'matrix') renderMatrix($('matrix'));
  if (S.tab === 'cases') renderCases($('cases'));
  if (S.tab === 'puzzles') renderPuzzles($('puzzles'));
}

onChange((kind) => {
  if (kind === 'save' || kind === 'save-soft') { schedule(saveHash, 300); if (kind === 'save-soft') schedule(() => { compute(); withFocus(() => renderRight($('right'))); renderField(); exportBar(); saveHash(); }, 400); return; }
  if (kind === 'compute') { schedule(() => { renderDossier('compute'); saveHash(); }); return; }
  if (kind === 'tab') { showTab(); if (S.tab === 'dossier') renderDossier('all'); saveHash(); return; }
  if (S.tab !== 'dossier' && kind === 'all') { compute(); }
  renderDossier(kind);
  if (kind === 'all') saveHash();
});

function init() {
  window.antinomiconWorker = workerState; // для проверки: где считается небо
  const stored = (() => { try { return localStorage.getItem('antinomicon-theme'); } catch (e) { return null; } })();
  if (stored === 'engraving') { document.body.className = 'theme-engraving'; S.theme = 'engraving'; }
  if (!loadHash()) loadText(CASES[0].text, { keepHistory: true });
  for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => { S.tab = b.dataset.mode; emit('tab'); });
  $('themeBtn').addEventListener('click', () => {
    S.theme = S.theme === 'night' ? 'engraving' : 'night';
    document.body.className = 'theme-' + S.theme;
    $('themeBtn').textContent = S.theme === 'night' ? '☾' : '☀';
    try { localStorage.setItem('antinomicon-theme', S.theme); } catch (e) { /* хранилище недоступно */ }
  });
  $('themeBtn').textContent = S.theme === 'night' ? '☾' : '☀';
  $('linkBtn').addEventListener('click', () => { copyText(shareLink()).then(() => toast('Ссылка на досье скопирована')); });
  $('helpBtn').addEventListener('click', () => { const b = $('helpBody'); b.replaceChildren(helpBody()); $('help').hidden = false; });
  $('help').addEventListener('click', (e) => { if (e.target === $('help') || e.target.hasAttribute('data-close')) $('help').hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('help').hidden = true;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
    if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey ? redo() : undo()) emit('all'); }
    if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === 'y') { e.preventDefault(); if (redo()) emit('all'); }
  });
  window.addEventListener('hashchange', () => { if (loadHash()) emit('all'); });
  showTab();
  renderDossier('all');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
