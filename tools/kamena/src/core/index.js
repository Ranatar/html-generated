// Точка входа ядра: всё, что страница и тесты знают о языке.

import { parse } from './parse.js';
import { serialize } from './serialize.js';
import { analyze } from './analyze.js';
import { validate, LEVELS } from './validate.js';
import { read } from './read.js';
import { describe } from './describe.js';
import { translate } from './translate.js';

export { parse, serialize, analyze, validate, read, describe, translate, LEVELS };

// Полная обработка записи: разбор, проверка, чтение, опись, подстрочник.
export function processText(text, opts = {}) {
  const { ast, errors } = parse(text);
  if (!ast) return { ast: null, errors, issues: [], reading: null, description: '', translation: '', canonical: '' };
  return processAst(ast, opts);
}

export function processAst(ast, opts = {}) {
  const info = analyze(ast);
  const issues = validate(ast, info);
  const reading = read(ast, Object.assign({}, opts, { info }));
  return {
    ast, errors: [], issues, reading, info,
    description: describe(ast, info),
    translation: translate(ast, Object.assign({}, opts, { info })),
    canonical: serialize(ast),
  };
}
