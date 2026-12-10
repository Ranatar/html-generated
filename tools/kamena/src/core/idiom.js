// Распознавание идиом §9.5: сравнение «подписи» тела высказывания (без рангов) и металла.

import { parse } from './parse.js';
import { node } from './serialize.js';
import { IDIOMS } from '../data/texts.js';

export function signature(u) {
  return node(u.body, false).replace(/\[\d+\]/g, '') + ' @' + u.frame.metal;
}

let cache = null;
function idiomSigs() {
  if (!cache) cache = IDIOMS.map(i => ({ idiom: i, sig: signature(parse(i.text).ast) }));
  return cache;
}

export function matchIdiom(u) {
  if (!u || !u.body) return null;
  const sig = signature(u);
  const hit = idiomSigs().find(x => x.sig === sig);
  return hit ? hit.idiom : null;
}
