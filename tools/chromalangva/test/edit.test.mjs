import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, serialize, processText } from '../src/core/index.js';
import * as E from '../src/core/edit.js';
import { SAMPLES } from '../src/data/texts.js';

const S = (t) => serialize(t);

test('адреса покрывают все поля реализации', () => {
  for (const s of SAMPLES) {
    const t = parse(s.text);
    const w = E.walk(t);
    const r = processText(s.text);
    assert.equal(w.length, r.realized.fields.length, s.id);
    const addrs = new Set(w.map((e) => e.addr));
    assert.equal(addrs.size, w.length, s.id + ': адреса уникальны');
    for (const e of w) assert.equal(E.find(t, e.addr).node, e.node);
  }
});

test('пример 8 собирается правками по шагам', () => {
  const t = E.emptyTree();
  E.setLex(t, '0.0', E.lexOf('speak'));
  E.setGram(t, '0.0', 'aspect', 'ipf'); E.setGram(t, '0.0', 'tense', 'now');
  const man = E.addDep(t, '0.0', 'ag', E.fieldOf('man'));
  E.setGram(t, man, 'def', 'def');
  const see = E.addDep(t, man, 'rel', E.fieldOf('see'), { clause: true });
  assert.equal(see, '0.0/0/0@');
  E.setGram(t, see, 'aspect', 'pf'); E.setGram(t, see, 'tense', 'pst');
  E.addDep(t, see, 'pt', E.fieldOf('bird'));
  assert.equal(S(t), SAMPLES.find((s) => s.id === 'ex8').text);
});

test('местоимение при правке скрытого признака становится словом', () => {
  const t = parse('run { ag: i }');
  E.setGram(t, '0.0/0', 'person', 'p2');
  assert.equal(S(t), 'run { ag: man.def.p2 }');
});

test('смена слова снимает недопустимую грамматику', () => {
  const t = parse('fly.pf.pst { ag: bird.pl.joint }');
  E.setLex(t, '0.0/0', E.lexOf('stone'));
  assert.equal(S(t), 'fly.pf.pst { ag: stone.pl.joint }');
  E.setLex(t, '0.0', E.lexOf('big'));
  assert.equal(S(t), 'big.pst { ag: stone.pl.joint }');
  E.setGram(t, '0.0/0', 'num', 'sg');
  assert.equal(S(t), 'big.pst { ag: stone.sg }');
});

test('связки, роли, вложение, перестановка, удаление', () => {
  const t = parse('see { ag: man ; pt: star ; pt: sun }');
  E.setDep(t, '0.0/1', { link: 'bridge' });
  E.setDep(t, '0.0/2', { rel: 'over', role: 'circ' });
  assert.equal(S(t), 'see { ag: man ; pt: …star ; circ[over]: sun }');
  const a = E.wrapClause(t, '0.0/0');
  assert.equal(a, '0.0/0@');
  E.setDep(t, a, { register: 'say' });
  assert.equal(S(t), 'see { ag: @say(man) ; pt: …star ; circ[over]: sun }');
  E.unwrapClause(t, a);
  const moved = E.moveDep(t, '0.0/2', 0);
  assert.equal(moved, '0.0/0');
  assert.equal(S(t), 'see { circ[over]: sun ; ag: man ; pt: …star }');
  E.remove(t, '0.0/2');
  assert.equal(S(t), 'see { circ[over]: sun ; ag: man }');
});

test('строки, сочинение, швы, операторы, возглас, лист', () => {
  const t = parse('run { ag: i }');
  E.addLine(t, E.fieldOf('fear'), 'cause');
  E.addCoordinate(t, 0, E.fieldOf('sing'));
  E.setOps(t, '1.0', [{ illoc: 'ver', grade: 'W2' }]);
  E.setExpr(t, 1, 'joy');
  E.setFrame(t, { tune: true });
  assert.equal(S(t), '⟦tune⟧\nrun { ag: i } | sing\n⟨cause⟩\n?W2 fear ‹joy›');
  E.remove(t, '0.1');
  E.remove(t, '1.0');
  assert.equal(S(t), '⟦tune⟧\nrun { ag: i }');
  E.remove(t, '0.0');
  assert.equal(S(t), '⟦tune⟧\n_');
});

test('роль по углу', () => {
  const d = (x) => (x * Math.PI) / 180;
  assert.equal(E.roleAt(d(180), true), 'ag');
  assert.equal(E.roleAt(d(0), true), 'pt');
  assert.equal(E.roleAt(d(-90), true), 'mod');
  assert.equal(E.roleAt(d(90), true), 'circ');
  assert.equal(E.roleAt(d(45), false), 'rel');
  assert.equal(E.roleAt(d(45), true), 'circ');
});

test('носитель из лотка и переподчинение', () => {
  const t = parse('see { ag: man ; pt: star }');
  E.setLex(t, '0.0/1', E.lexOf('"Вена"@place'));
  assert.equal(S(t), 'see { ag: man ; pt: "Вена"@place }');
  const a = E.reparent(t, '0.0/1', '0.0/0', 'mod');
  assert.equal(a, '0.0/0/0');
  assert.equal(S(t), 'see { ag: man { mod: "Вена"@place } }');
  assert.equal(E.reparent(t, '0.0/0', '0.0/0/0', 'mod'), '0.0/0', 'в своё поддерево нельзя');
});
