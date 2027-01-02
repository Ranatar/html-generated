// Местный каталог сценариев: лежит в браузере, каждая запись — тот же файл, что выгружается. Читается с полной проверкой.
import { indexedBackend } from '../io/storage.js';
import { readScenario, scenarioFile } from '../scenarios/editor.js';

const KEY = 'scenarios',
  LIMIT = 60;
let backend = null;
const kv = () => (backend ??= indexedBackend());
const raw = async () => {
  const list = await kv().get(KEY);
  return Array.isArray(list) ? list.filter(x => typeof x === 'string') : [];
};
/** @returns {{list: [{scenario, puzzle, id}], bad: число негодных записей}} */
export async function shelf() {
  let list = [];
  try {
    list = await raw();
  } catch {
    return { list: [], bad: 0, closed: true };
  }
  const out = [],
    seen = [];
  for (const t of list) {
    let d = null;
    try {
      d = JSON.parse(t);
    } catch {
      /* повреждена */
    }
    const r = d && readScenario(d);
    if (r?.scenario) out.push({ scenario: r.scenario, puzzle: r.puzzle, id: d.contentHash });
    else seen.push(t);
  }
  return { list: out, bad: seen.length };
}
/** Положить сценарий: одинаковый по содержанию заменяется. */
export async function putOnShelf(s) {
  const file = scenarioFile(s),
    list = (await raw()).filter(t => {
      try {
        const d = JSON.parse(t);
        return d.contentHash !== file.contentHash && d.scenario?.title !== s.title;
      } catch {
        return false;
      }
    });
  if (list.length >= LIMIT) throw new Error(`В каталоге уже ${LIMIT} сценариев.`);
  await kv().set(KEY, [...list, JSON.stringify(file)]);
  const back = await shelf();
  return back.list.some(x => x.id === file.contentHash);
}
export async function dropFromShelf(id) {
  await kv().set(
    KEY,
    (await raw()).filter(t => {
      try {
        return JSON.parse(t).contentHash !== id;
      } catch {
        return false;
      }
    })
  );
}
