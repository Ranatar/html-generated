// Бумаги хранителей одним текстом для чтения и правки: node dev/story.mjs → docs/story.md
import fs from 'node:fs';
import { DOCS, HANDS } from '../src/story/texts.js';
import { STORY_ITEMS } from '../src/rooms/story.js';
import { zoneById } from '../src/core/house.js';
const where = id => {
  const s = STORY_ITEMS.find(q => q.id === id);
  return s ? `${zoneById[s.zone].title}: ${s.title.toLowerCase()}` : id === 'piano' ? 'Гостиная: пюпитр рояля' : id;
};
const out = [
  '# Бумаги хранителей',
  '',
  'Собрано из `src/story/texts.js` командой `node dev/story.mjs`. Правьте тексты там; этот файл — для чтения.',
  '',
];
for (const act of [1, 2, 3]) {
  out.push(
    `## Действие ${['I. «Будто хозяин вышел»', 'II. «Слишком много почерков»', 'III. «Тебя ждали»'][act - 1]}`,
    ''
  );
  for (const d of DOCS.filter(q => q.act === act)) {
    const h = HANDS[d.hand];
    out.push(
      `### ${d.title}`,
      '',
      `*${h.name}${h.years ? ', ' + h.years : ''}. ${where(d.item)}.${d.night ? ' Читается ночью.' : ''}${d.after ? ' После: ' + d.after.join(', ') + '.' : ''}*`,
      '',
      ...d.text.split('\n').map(l => (l ? '> ' + l : '>')),
      ''
    );
  }
}
fs.writeFileSync('docs/story.md', out.join('\n'));
console.log('docs/story.md', DOCS.length, 'бумаг');
