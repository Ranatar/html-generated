// Загружает ядро игры в Node: те же файлы, что и на странице, без рисования.
import fs from 'node:fs';

const src = new URL('../src/', import.meta.url);
const code = ['core', 'selftest', 'yard', 'story', 'voyage'].map(f => fs.readFileSync(new URL(f + '.js', src), 'utf8'));
export default new Function(
  code.join('\n') + ';return { SelfTest, Yard, Happenings, Story, Voyage, Bots, Design, Hull, Hydro };'
)();
