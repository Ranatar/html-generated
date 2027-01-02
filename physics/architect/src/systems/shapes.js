import { diag } from '../laws/params.js';

/** Что может быть в описании новых команд: лишнее поле — отказ, а не молчаливая потеря. */
const FIELDS = {
  'life.implant': ['body', 'n', 'cell', 'traits'],
  'habitat.set': ['body', 'set'],
  'mind.add': ['name', 'body'],
  'mind.link': ['a', 'b', 'strength'],
  'mind.record': ['carrier', 'text'],
  'mind.replace': ['carrier', 'name', 'body'],
  'mind.copy': ['subject'],
  'mind.pause': ['subject', 'on'],
  'mind.remove': ['carrier'],
  'law.install': ['def'],
  'law.remove': ['id'],
  'gauge.add': ['def', 'body'],
  'gauge.remove': ['id'],
  'form.add': ['kind', 'nodes', 'links', 'name', 'charge', 'order'],
  'form.remove': ['id'],
  'form.link': ['id', 'a', 'b', 'on'],
  'nest.create': ['group', 'name', 'template', 'config', 'rate', 'keep'],
  'nest.copy': ['id', 'to'],
  'nest.restore': ['copy'],
  'nest.send': ['id', 'text'],
  'nest.push': ['id', 'body', 'j'],
  'nest.pace': ['id', 'rate', 'keep'],
  'nest.pause': ['id', 'on'],
  'nest.stop': ['id'],
  'nest.drop': ['copy'],
  'group.add': ['body', 'name', 'people', 'energy', 'goal', 'tech', 'line'],
  'group.edit': ['id', 'set'],
  'group.remove': ['id'],
  'group.link': ['a', 'b', 'on'],
  'group.order': ['id', 'deed', 'args'],
  'archive.lose': ['id'],
  'probe.intercept': ['id', 'by'],
  'probe.remove': ['id'],
  'instrument.edit': ['id', 'set'],
  'mind.goal': ['subject', 'goal'],
};
export function shapeOf(kind, p) {
  const known = FIELDS[kind];
  if (!known) return [];
  if (!p || typeof p !== 'object' || Array.isArray(p))
    return [diag('command.payload', 'payload', 'Нужен набор полей.', `Есть: ${known.join(', ')}.`)];
  return Object.keys(p)
    .filter(k => !known.includes(k))
    .map(k => diag('command.field', `payload.${k}`, `Поля «${k}» у этой команды нет.`, `Есть: ${known.join(', ')}.`))
    .concat(
      p.on !== undefined && typeof p.on !== 'boolean' && known.includes('on')
        ? [diag('command.on', 'payload.on', 'Нужно true или false.')]
        : []
    );
}
