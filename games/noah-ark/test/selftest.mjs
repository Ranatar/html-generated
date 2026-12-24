// Самопроверка, та же, что на странице по адресу ?test. Около минуты.
import ark from './load.mjs';

const list = ark.SelfTest.run();
for (const t of list) console.log(t.pass ? '✓' : '✗', t.name, '|', t.got);
const good = list.filter(t => t.pass).length;
console.log(`${good} из ${list.length}`);
process.exitCode = good === list.length ? 0 : 1;
