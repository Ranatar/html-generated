// Потоки серии (§12.3): каждый — такой же исполнитель, что и главный, но без своего мира. Опыты раздаёт главный исполнитель,
// он же складывает строки по номерам плана, поэтому таблица не зависит от того, кто что посчитал.
import { app, WORKER } from './app.js';

let team = null;
function spawn() {
  const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })),
    w = new Worker(url),
    waiting = new Map();
  let n = 0;
  const fail = e => {
    for (const f of waiting.values()) f({ ok: false, broken: e?.message ?? 'поток остановлен' });
    waiting.clear();
    ready(false);
  };
  let ready;
  const up = new Promise(ok => {
    ready = ok;
    setTimeout(() => ok(false), 4000);
  });
  w.onmessage = ({ data: m }) => {
    if (m.type === 'ready') ready(true);
    else if (m.type === 'reply') {
      waiting.get(m.req)?.(m);
      waiting.delete(m.req);
    }
  };
  w.onerror = fail;
  return {
    up,
    ask: (type, data) =>
      new Promise(ok => {
        const req = ++n;
        waiting.set(req, ok);
        w.postMessage({ type, req, ...data });
      }),
    stop() {
      w.terminate();
      URL.revokeObjectURL(url);
      fail();
    },
  };
}
/** Сколько потоков предложить: один ядру страницы, не больше четырёх по умолчанию. */
export const cores = () => Math.max(1, Math.min(16, navigator.hardwareConcurrency || 2));
export const suggested = () => Math.max(1, Math.min(4, cores() - 1));
export const poolSize = () => team?.list.length ?? 0;
export function stopPool() {
  const t = team;
  team = null;
  t?.list.forEach(w => w.stop());
}

/** Поставить потоки на нынешнюю серию. Если ни один не запустился, серию досчитывает главный исполнитель. */
export async function runPool(threads) {
  stopPool();
  if (!(threads > 0)) {
    await app.client.ask('batch.threads', { threads: 0 });
    return 0;
  }
  const me = { list: [] };
  team = me;
  const first = await app.client.ask('batch.plan');
  if (!first.ok || team !== me) return 0;
  let made = [];
  try {
    made = Array.from({ length: threads }, spawn);
  } catch {
    /* потоки запрещены: посчитаем здесь */
  }
  me.list = made;
  const up = (await Promise.all(made.map(async w => ((await w.up) ? w : null)))).filter(Boolean);
  if (team !== me) return 0;
  made.filter(w => !up.includes(w)).forEach(w => w.stop());
  me.list = up;
  await app.client.ask('batch.threads', { threads: up.length });
  if (!up.length) {
    team = null;
    return 0;
  }
  for (const w of up) serve(w, me, first);
  return up.length;
}
async function serve(w, me, { id, plan }) {
  const on = () => team === me,
    loaded = await w.ask('job.load', { plan });
  if (!loaded.ok) {
    drop(w, me);
    return;
  }
  while (on()) {
    const q = await app.client.ask('batch.take', { id });
    if (!on()) return;
    if (!q.ok) {
      if (q.wait) {
        await new Promise(ok => setTimeout(ok, 200));
        continue;
      }
      break;
    }
    const r = await w.ask('job.run', { job: q.job });
    if (!on()) return;
    if (r.broken || !r.ok) {
      drop(w, me);
      return;
    }
    await app.client.ask('batch.put', { id, index: q.job.index, row: r.row, spent: r.spent });
  }
  drop(w, me, true);
}
/** Поток закончил или упал. Взятый упавшим опыт возвращается в очередь; если потоков не осталось, считает главный. */
async function drop(w, me, fine = false) {
  w.stop();
  me.list = me.list.filter(x => x !== w);
  if (team !== me) return;
  if (!fine) await runPool(me.list.length);
  else if (!me.list.length) team = null;
}
