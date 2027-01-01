import { diag } from '../laws/params.js';

/** Что может быть в описании новых команд: лишнее поле — отказ, а не молчаливая потеря. */
const FIELDS = {
  'life.implant': ['body', 'n', 'cell', 'traits'], 'habitat.set': ['body', 'set'], 'mind.add': ['name', 'body'], 'mind.link': ['a', 'b', 'strength'], 'mind.record': ['carrier', 'text'], 'mind.replace': ['carrier', 'name', 'body'], 'mind.copy': ['subject'], 'mind.pause': ['subject', 'on'], 'mind.remove': ['carrier'],
  'group.add': ['body', 'name', 'people', 'energy', 'goal', 'tech', 'line'], 'group.edit': ['id', 'set'], 'group.remove': ['id'], 'group.link': ['a', 'b', 'on'], 'group.order': ['id', 'deed', 'args'], 'archive.lose': ['id'],
};
export function shapeOf(kind, p) {
  const known = FIELDS[kind]; if (!known) return []; if (!p || typeof p !== 'object' || Array.isArray(p)) return [diag('command.payload', 'payload', 'Нужен набор полей.', `Есть: ${known.join(', ')}.`)];
  return Object.keys(p).filter((k) => !known.includes(k)).map((k) => diag('command.field', `payload.${k}`, `Поля «${k}» у этой команды нет.`, `Есть: ${known.join(', ')}.`)).concat(p.on !== undefined && typeof p.on !== 'boolean' && known.includes('on') ? [diag('command.on', 'payload.on', 'Нужно true или false.')] : []);
}
